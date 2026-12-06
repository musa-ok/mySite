import { useEffect, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { tooltip } from "../lib/tooltip";

/** A black pill that trails the cursor: "Project — Category". */
export default function CursorTooltip() {
  const tip = useSyncExternalStore(tooltip.subscribe, tooltip.get, tooltip.get);
  const ref = useRef(null);
  const visible = useRef(false);
  visible.current = !!tip;

  useEffect(() => {
    let x = innerWidth / 2;
    let y = innerHeight / 2;
    let cx = x;
    let cy = y;
    let raf;
    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!visible.current) {
        cx = x;
        cy = y;
      }
    };
    const frame = () => {
      cx += (x - cx) * 0.28;
      cy += (y - cy) * 0.28;
      const el = ref.current;
      if (el) {
        const w = el.offsetWidth;
        const left = cx + 18 + w > innerWidth - 12 ? cx - 18 - w : cx + 18;
        el.style.transform = `translate3d(${left.toFixed(1)}px, ${(cy + 20).toFixed(1)}px, 0)`;
      }
      raf = requestAnimationFrame(frame);
    };
    addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="pointer-events-none fixed left-0 top-0 z-[70]" aria-hidden="true">
      <AnimatePresence>
        {tip && (
          <motion.div
            key={tip.key}
            initial={{ opacity: 0, scale: 0.92, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.1 } }}
            transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
            className="whitespace-nowrap rounded-full bg-black/90 px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] text-white shadow-[0_8px_30px_rgba(0,0,0,0.45)] ring-1 ring-white/10"
          >
            {tip.name} <span className="text-white/55">— {tip.category}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
