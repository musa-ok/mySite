import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { projects } from "../data/projects";
import { media } from "../lib/media";
import { tooltip } from "../lib/tooltip";

// All geometry is in a 1000 × 1000 viewBox centred on (500, 500).
const C = 500;
const RINGS = [
  { r0: 372, r1: 490, count: 14, period: 150, dir: 1, depth: 0 },
  { r0: 262, r1: 362, count: 12, period: 118, dir: -1, depth: 36 },
  { r0: 176, r1: 252, count: 10, period: 92, dir: 1, depth: 72 },
];
const GAP = 8; // space between neighbouring cards, measured along the middle of the ring

const polar = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];
const pt = (r, a) =>
  polar(r, a)
    .map((n) => n.toFixed(2))
    .join(" ");

/** An annular sector centred on the top of the circle, with softly rounded corners. */
function sectorPath(r0, r1, half, c = 10) {
  const a1 = -Math.PI / 2 - half;
  const a2 = -Math.PI / 2 + half;
  const dR = c / r1;
  const dr = c / r0;
  return [
    `M ${pt(r1, a1 + dR)}`,
    `A ${r1} ${r1} 0 0 1 ${pt(r1, a2 - dR)}`,
    `Q ${pt(r1, a2)} ${pt(r1 - c, a2)}`,
    `L ${pt(r0 + c, a2)}`,
    `Q ${pt(r0, a2)} ${pt(r0, a2 - dr)}`,
    `A ${r0} ${r0} 0 0 0 ${pt(r0, a1 + dr)}`,
    `Q ${pt(r0, a1)} ${pt(r0 + c, a1)}`,
    `L ${pt(r1 - c, a1)}`,
    `Q ${pt(r1, a1)} ${pt(r1, a1 + dR)}`,
    "Z",
  ].join(" ");
}

function ringGeometry(ring) {
  const step = (Math.PI * 2) / ring.count;
  const mid = (ring.r0 + ring.r1) / 2;
  const half = (step - GAP / mid) / 2;
  const box = {
    x: C - ring.r1 * Math.sin(half),
    y: C - ring.r1,
    width: 2 * ring.r1 * Math.sin(half),
    height: ring.r1 - ring.r0 * Math.cos(half),
  };
  return { shape: sectorPath(ring.r0, ring.r1, half), box, step: 360 / ring.count };
}

// Every project's three stills in turn fill the 36 cards: 14 outside, 12 in the middle, 10 inside.
function buildTiles() {
  const all = [];
  for (const frame of [1, 2, 3]) for (const p of projects) all.push({ p, frame });
  let i = 0;
  return RINGS.map((ring) => Array.from({ length: ring.count }, () => all[i++ % all.length]));
}

const Card = memo(function Card({ tile, index, geo, clipId, ringIndex, handlers }) {
  return (
    <g transform={`rotate(${index * geo.step} ${C} ${C})`}>
      <g
        className="ring-card"
        data-ring={ringIndex}
        data-index={index}
        onPointerEnter={handlers.enter}
        onPointerLeave={handlers.leave}
        onPointerDown={handlers.down}
      >
        <image
          href={media(tile.p.slug, `f${tile.frame}.webp`)}
          {...geo.box}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />
        <path d={geo.shape} fill={`url(#${clipId}-shade)`} />
        <path d={geo.shape} className="ring-card-edge" />
      </g>
    </g>
  );
});

function Ring({ ring, ringIndex, tiles, hot, handlers, registerEl, glowId }) {
  const uid = useId().replace(/:/g, "");
  const clipId = `ring-clip-${uid}`;
  const geo = useMemo(() => ringGeometry(ring), [ring]);
  const hotTile = hot != null ? tiles[hot] : null;

  return (
    <svg
      ref={(el) => registerEl(ringIndex, el)}
      viewBox="0 0 1000 1000"
      className="orbit-ring absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={geo.shape} />
        </clipPath>
        {/* darken the inner edge of each card so the rings read like a tunnel */}
        <radialGradient id={`${clipId}-shade`} gradientUnits="userSpaceOnUse" cx={C} cy={C} r={ring.r1}>
          <stop offset={ring.r0 / ring.r1} stopColor="#020617" stopOpacity="0.55" />
          <stop offset={(ring.r0 / ring.r1 + 1) / 2} stopColor="#020617" stopOpacity="0.12" />
          <stop offset="1" stopColor="#020617" stopOpacity="0" />
        </radialGradient>
        {ringIndex === 0 && (
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        )}
      </defs>

      {tiles.map((tile, i) => (
        <Card key={i} tile={tile} index={i} geo={geo} clipId={clipId} ringIndex={ringIndex} handlers={handlers} />
      ))}

      {hotTile && (
        <g transform={`rotate(${hot * geo.step} ${C} ${C})`} style={{ pointerEvents: "none" }}>
          <g className="ring-hot" key={`${hot}`}>
            <path d={geo.shape} fill="#3b82f6" opacity="0.85" filter={`url(#${glowId})`} />
            <image
              href={media(hotTile.p.slug, `f${hotTile.frame}.webp`)}
              {...geo.box}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            <path d={geo.shape} className="ring-card-edge" />
          </g>
        </g>
      )}
    </svg>
  );
}

/**
 * Three concentric rings of project stills. The outer and inner rings turn clockwise, the middle one the
 * other way. Hovering a card slows its ring and lifts the card; a ring can be dragged and flicked.
 */
export default function OrbitRings({ onOpen, reduced }) {
  const tiles = useMemo(buildTiles, []);
  const [hot, setHot] = useState([null, null, null]);
  const els = useRef([]);
  const tiltRef = useRef(null);
  const stageRef = useRef(null);
  const glowId = `ring-glow-${useId().replace(/:/g, "")}`;
  const state = useRef(
    RINGS.map((r) => ({ angle: Math.random() * 360, vel: (r.dir * 360) / r.period, hover: false }))
  );
  const drag = useRef(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const registerEl = (i, el) => {
    els.current[i] = el;
  };

  // one loop drives the three rotations and the pointer tilt
  useEffect(() => {
    let raf;
    let last = performance.now();
    let tx = 0;
    let ty = 0;
    let px = 0;
    let py = 0;
    const move = (e) => {
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
    };
    addEventListener("pointermove", move, { passive: true });

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      state.current.forEach((s, i) => {
        const ring = RINGS[i];
        if (!(drag.current && drag.current.ring === i)) {
          const base = reduced ? 0 : (ring.dir * 360) / ring.period;
          const target = s.hover ? base * 0.06 : base;
          s.vel += (target - s.vel) * (1 - Math.exp(-dt * 2.4));
          s.angle += s.vel * dt;
        }
        const el = els.current[i];
        if (el) el.style.transform = `translateZ(${ring.depth}px) rotate(${s.angle.toFixed(3)}deg)`;
      });
      if (!reduced) {
        tx += (px * 7 - tx) * (1 - Math.exp(-dt * 3));
        ty += (-py * 6 - ty) * (1 - Math.exp(-dt * 3));
      }
      if (tiltRef.current) tiltRef.current.style.transform = `rotateX(${ty.toFixed(3)}deg) rotateY(${tx.toFixed(3)}deg)`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
    };
  }, [reduced]);

  // the rings go back to a fresh start when the logo is pressed
  useEffect(() => {
    const home = () => state.current.forEach((s, i) => (s.vel = ((RINGS[i].dir * 360) / RINGS[i].period) * 6));
    addEventListener("portfolio:home", home);
    return () => removeEventListener("portfolio:home", home);
  }, []);

  const handlers = useMemo(() => {
    const pointerAngle = (e) => {
      const r = stageRef.current.getBoundingClientRect();
      return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    };
    const read = (e) => {
      const g = e.currentTarget;
      return { ring: Number(g.dataset.ring), index: Number(g.dataset.index) };
    };
    return {
      enter(e) {
        const { ring, index } = read(e);
        state.current[ring].hover = true;
        if (e.pointerType === "mouse") {
          setHot((h) => h.map((v, i) => (i === ring ? index : v)));
          const p = tiles[ring][index].p;
          tooltip.show({ key: p.slug, name: p.name, category: p.category });
        }
      },
      leave(e) {
        const { ring } = read(e);
        state.current[ring].hover = false;
        setHot((h) => h.map((v, i) => (i === ring ? null : v)));
        tooltip.hide();
      },
      down(e) {
        if (e.button !== 0) return;
        const { ring, index } = read(e);
        const s = state.current[ring];
        const a = pointerAngle(e);
        drag.current = {
          ring,
          slug: tiles[ring][index].p.slug,
          start: a,
          last: a,
          lastT: performance.now(),
          startAngle: s.angle,
          x: e.clientX,
          y: e.clientY,
          moved: 0,
          vel: 0,
        };
        const move = (ev) => {
          const d = drag.current;
          if (!d) return;
          d.moved = Math.max(d.moved, Math.hypot(ev.clientX - d.x, ev.clientY - d.y));
          if (d.moved < 6) return;
          const now = performance.now();
          const cur = pointerAngle(ev);
          let delta = cur - d.last;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          state.current[d.ring].angle += delta;
          d.vel = delta / Math.max(0.008, (now - d.lastT) / 1000);
          d.last = cur;
          d.lastT = now;
        };
        const up = (ev) => {
          removeEventListener("pointermove", move);
          removeEventListener("pointerup", up);
          removeEventListener("pointercancel", up);
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          // a cancelled pointer (the page started scrolling under a finger) never opens a project
          if (d.moved < 6) {
            if (ev.type === "pointerup") onOpenRef.current(d.slug);
          }
          else state.current[d.ring].vel = Math.max(-240, Math.min(240, d.vel));
        };
        addEventListener("pointermove", move);
        addEventListener("pointerup", up);
        addEventListener("pointercancel", up);
      },
    };
  }, [tiles]);

  return (
    <div ref={stageRef} className="rings-stage relative aspect-square w-full select-none touch-pan-y">
      <div ref={tiltRef} className="rings-tilt absolute inset-0">
        {RINGS.map((ring, i) => (
          <Ring
            key={i}
            ring={ring}
            ringIndex={i}
            tiles={tiles[i]}
            hot={hot[i]}
            handlers={handlers}
            registerEl={registerEl}
            glowId={glowId}
          />
        ))}
      </div>
    </div>
  );
}
