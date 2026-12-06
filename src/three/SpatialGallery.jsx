import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sparkles, useTexture } from "@react-three/drei";
import * as THREE from "three";
import Avatar from "./Avatar";
import { projects } from "../data/projects";
import { media } from "../lib/media";
import { tooltip } from "../lib/tooltip";

const RADIUS = 9; // the cylinder the screens sit on
const ARC = 0.5; // width of one screen, in radians
const PANEL_W = RADIUS * ARC;
const PANEL_H = PANEL_W / (16 / 9);
const ROWS = [4.2, 1.5];
const PEDESTAL_TOP = 0.6;
const LOOK_AT = new THREE.Vector3(0, 2.05, 0);

/* ---------- small value noise for the rock ---------- */
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const zf = smooth(z - zi);
  const lerp = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf
  );
}
const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.12 - 0.5;

function radialTexture(stops) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- scenery ---------- */
function Backdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color("#020617") },
          glow: { value: new THREE.Color("#1d4ed8") },
          bottom: { value: new THREE.Color("#020617") },
        },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 glow; uniform vec3 bottom; varying vec3 vDir;
          void main(){
            float h = vDir.y;
            vec3 c = mix(glow, top, smoothstep(0.02, 0.55, h));
            c = mix(c, bottom, smoothstep(0.0, -0.25, h));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    []
  );
  return (
    <mesh material={material} renderOrder={-1}>
      <sphereGeometry args={[60, 32, 24]} />
    </mesh>
  );
}

function Floor() {
  const glow = useMemo(
    () => radialTexture([
      [0, "rgba(147,197,253,1)"],
      [0.18, "rgba(59,130,246,0.75)"],
      [0.45, "rgba(29,78,216,0.28)"],
      [1, "rgba(29,78,216,0)"],
    ]),
    []
  );
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]}>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color="#061338" roughness={0.82} metalness={0.25} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} raycast={() => null}>
        <planeGeometry args={[26, 26]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} opacity={0.9} />
      </mesh>
    </group>
  );
}

function Pedestal() {
  const geometry = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 5);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = fbm(v.x * 2.3 + 4, v.y * 2.3, v.z * 2.3);
      v.multiplyScalar(1 + n * 0.32);
      v.set(v.x * 1.3, v.y * 0.58, v.z * 1.18);
      if (v.y > 0.28) v.y = 0.3 + (v.y - 0.3) * 0.12; // a flat-ish top to stand on
      pos.setXYZ(i, v.x, v.y, v.z);
      const shade = Math.max(0.15, 0.45 + n * 1.1 + (v.y > 0.24 ? 0.12 : 0));
      colors.push(shade * 0.2, shade * 0.25, shade * 0.4);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geometry} position={[0, PEDESTAL_TOP - 0.31, 0]}>
      <meshStandardMaterial vertexColors roughness={1} metalness={0.05} flatShading envMapIntensity={0.35} />
    </mesh>
  );
}

function Lights() {
  const rim = useRef();
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    // keep a blue rim light behind the figure, wherever the camera is
    const az = Math.atan2(camera.position.x, camera.position.z) + Math.PI;
    rim.current.position.set(Math.sin(az) * 3.2, 3.4, Math.cos(az) * 3.2);
  });
  return (
    <>
      <ambientLight intensity={0.35} color="#3b5bdb" />
      <hemisphereLight args={["#60a5fa", "#020617", 0.55]} />
      <spotLight position={[0, 8.5, 1.2]} angle={0.36} penumbra={0.75} intensity={160} distance={22} decay={2} color="#c7dbff" />
      <pointLight ref={rim} intensity={26} distance={12} decay={2} color="#3b82f6" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#93c5fd" position={[0, 5, -6]} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#2563eb" position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#1d4ed8" position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="circle" intensity={3} color="#ffffff" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={3} />
      </Environment>
    </>
  );
}

/* ---------- screens ---------- */
function usePanelGeometry() {
  return useMemo(() => {
    const make = (r, h, arc) => {
      const g = new THREE.CylinderGeometry(r, r, h, 28, 1, true, -arc / 2, arc);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); // seen from inside: un-mirror
      return g;
    };
    return {
      screen: make(RADIUS, PANEL_H, ARC),
      frame: make(RADIUS + 0.06, PANEL_H + 0.16, ARC + 0.022),
    };
  }, []);
}

function Panel({ project, poster, angle, y, index, geometry, onOpen }) {
  const inner = useRef();
  const screen = useRef();
  const frame = useRef();
  const hoverRef = useRef(false);
  const [hover, setHover] = useState(false);
  const video = useRef(null);
  const videoTex = useRef(null);
  hoverRef.current = hover;

  useFrame((state, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 7);
    inner.current.position.z += ((hover ? -0.6 : 0) - inner.current.position.z) * k;
    inner.current.position.y = Math.sin(state.clock.elapsedTime * 0.55 + index * 1.3) * 0.09;
    const c = screen.current.color.r + ((hover ? 1.08 : 0.84) - screen.current.color.r) * k;
    screen.current.color.setScalar(c);
    frame.current.opacity += ((hover ? 0.95 : 0.2) - frame.current.opacity) * k;
  });

  // the screen plays the project's video while it is hovered
  useEffect(() => {
    const mat = screen.current;
    if (!hover) {
      video.current?.pause();
      if (mat.map !== poster) {
        mat.map = poster;
        mat.needsUpdate = true;
      }
      return;
    }
    let v = video.current;
    if (!v) {
      v = document.createElement("video");
      v.src = media(project.slug, "video.mp4");
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.setAttribute("muted", "");
      v.preload = "auto";
      video.current = v;
      videoTex.current = new THREE.VideoTexture(v);
      videoTex.current.colorSpace = THREE.SRGBColorSpace;
    }
    const show = () => {
      if (!hoverRef.current) return;
      mat.map = videoTex.current;
      mat.needsUpdate = true;
    };
    v.addEventListener("playing", show, { once: true });
    v.play().catch(() => {});
    return () => v.removeEventListener("playing", show);
  }, [hover, poster, project.slug]);

  useEffect(
    () => () => {
      if (video.current) {
        video.current.pause();
        video.current.removeAttribute("src");
        video.current.load();
      }
      videoTex.current?.dispose();
    },
    []
  );

  return (
    <group rotation-y={angle} position-y={y}>
      <group ref={inner}>
        <mesh geometry={geometry.frame} raycast={() => null}>
          <meshBasicMaterial
            ref={frame}
            color="#3b82f6"
            transparent
            opacity={0.2}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh
          geometry={geometry.screen}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(true);
            document.body.style.cursor = "pointer";
            if (e.pointerType === "mouse") tooltip.show({ key: project.slug, name: project.name, category: project.category });
          }}
          onPointerOut={() => {
            setHover(false);
            document.body.style.cursor = "";
            tooltip.hide(project.slug);
          }}
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onOpen(project.slug);
          }}
        >
          {/* only the inside face shows the image; from outside the screen is just its glowing frame */}
          <meshBasicMaterial ref={screen} map={poster} side={THREE.BackSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Panels({ onOpen }) {
  const posters = useTexture(projects.map((p) => media(p.slug, "poster.webp")));
  const gl = useThree((s) => s.gl);
  const geometry = usePanelGeometry();
  useMemo(() => {
    posters.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    });
  }, [posters, gl]);

  // two rings of screens, alternating; each ring spreads its own screens evenly, the upper one offset by half a step
  const perRow = [Math.ceil(projects.length / 2), Math.floor(projects.length / 2)];
  return projects.map((p, i) => {
    const row = i % 2;
    const slot = Math.floor(i / 2);
    const step = (Math.PI * 2) / perRow[row];
    const angle = Math.PI + slot * step + (row ? step / 2 : 0);
    return (
      <Panel
        key={p.slug}
        project={p}
        poster={posters[i]}
        angle={angle}
        y={ROWS[row] + (slot % 2 ? 0.18 : -0.12)}
        index={i}
        geometry={geometry}
        onOpen={onOpen}
      />
    );
  });
}

/* ---------- camera ---------- */
function Rig({ reduced }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const s = useRef({ az: 0, vel: 0, dragging: false, lastX: 0, lastT: 0, px: 0, py: 0, spx: 0, spy: 0, start: 0, home: false });

  useEffect(() => {
    const el = gl.domElement;
    const k = s.current;
    const down = (e) => {
      k.dragging = true;
      k.home = false;
      k.lastX = e.clientX;
      k.lastT = performance.now();
      k.vel = 0;
    };
    const move = (e) => {
      k.px = (e.clientX / innerWidth) * 2 - 1;
      k.py = (e.clientY / innerHeight) * 2 - 1;
      if (!k.dragging) return;
      const now = performance.now();
      const d = -(e.clientX - k.lastX) * 0.0055;
      k.az += d;
      k.vel = d / Math.max(0.008, (now - k.lastT) / 1000);
      k.lastX = e.clientX;
      k.lastT = now;
    };
    const up = () => {
      k.dragging = false;
      k.vel = Math.max(-3, Math.min(3, k.vel));
    };
    const home = () => {
      k.home = true;
      k.vel = 0;
    };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    addEventListener("portfolio:home", home);
    return () => {
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("portfolio:home", home);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const k = s.current;
    const dt = Math.min(delta, 0.05);
    // the fly-in runs on wall-clock time, so a slow first frame does not stretch it
    const now = performance.now();
    if (!k.start) k.start = now;
    const intro = reduced ? 1 : Math.min(1, (now - k.start) / 2200);
    const e = 1 - Math.pow(1 - intro, 3);
    if (!k.dragging) {
      if (k.home) {
        const target = Math.round(k.az / (Math.PI * 2)) * Math.PI * 2;
        k.az += (target - k.az) * (1 - Math.exp(-dt * 3));
        if (Math.abs(target - k.az) < 0.001) k.home = false;
      } else {
        k.vel *= Math.exp(-dt * 2.6);
        k.az += k.vel * dt + (reduced ? 0 : 0.035 * dt);
      }
    }
    const f = 1 - Math.exp(-dt * 2.5);
    k.spx += (k.px - k.spx) * f;
    k.spy += (k.py - k.spy) * f;
    const az = k.az + k.spx * 0.14;
    // portrait screens stand further back and see wider, so the screens stay in frame
    const portrait = THREE.MathUtils.clamp((1.1 - size.width / size.height) / 0.65, 0, 1);
    const radius = THREE.MathUtils.lerp(15.5, 6.6 + portrait * 1.4, e);
    const height = THREE.MathUtils.lerp(3.4, 2.35 + portrait * 0.35, e) - k.spy * 0.4;
    camera.position.set(Math.sin(az) * radius, height, Math.cos(az) * radius);
    camera.lookAt(LOOK_AT);
    const fov = THREE.MathUtils.lerp(92, 54 + portrait * 22, e);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** The 3D mode: a designer figure on a rock, project screens floating on a cylinder around it. */
export default function SpatialGallery({ onOpen, active = true, reduced = false }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 92, near: 0.1, far: 140, position: [0, 3.4, 15.5] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      style={{ position: "absolute", inset: 0, touchAction: "pan-y" }}
      onPointerMissed={() => tooltip.hide()}
    >
      <color attach="background" args={["#020617"]} />
      <fogExp2 attach="fog" args={["#0a1f66", 0.034]} />
      <Lights />
      <Backdrop />
      <Floor />
      <Pedestal />
      <Avatar position={[0, PEDESTAL_TOP, 0]} />
      <Panels onOpen={onOpen} />
      <Sparkles count={reduced ? 0 : 320} scale={[30, 9, 30]} position={[0, 4, 0]} size={2.6} speed={0.3} opacity={0.75} color="#bfdbfe" />
      <Rig reduced={reduced} />
    </Canvas>
  );
}

useTexture.preload(projects.map((p) => media(p.slug, "poster.webp")));
