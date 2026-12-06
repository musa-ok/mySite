import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValue, useTransform } from "motion/react";
import OrbitRings from "./OrbitRings";
import { profile, socials } from "../data/profile";

const loadGallery = () => import("../three/SpatialGallery");
const SpatialGallery = lazy(loadGallery);
const preloadGallery = () => loadGallery();

function Loading3D() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[13px] text-white/70 backdrop-blur">
        <span className="size-2 animate-ping rounded-full bg-blue-300" />
        Stepping into 3D…
      </div>
    </div>
  );
}

/** Streaks and a flash that play over the hero whenever the mode changes. */
function Warp({ playKey, reduced }) {
  if (reduced || playKey === 0) return null;
  return (
    <div key={playKey} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      <motion.div
        className="warp-streaks absolute left-1/2 top-1/2 size-[180vmax] -translate-x-1/2 -translate-y-1/2"
        initial={{ scale: 0.35, opacity: 0, rotate: 0 }}
        animate={{ scale: [0.35, 1.1, 2.2], opacity: [0, 1, 0], rotate: 8 }}
        transition={{ duration: 1.05, ease: [0.4, 0, 0.2, 1], times: [0, 0.45, 1] }}
      />
      <motion.div
        className="warp-flash absolute left-1/2 top-1/2 size-[120vmax] -translate-x-1/2 -translate-y-1/2"
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 1, 1.4], opacity: [0, 0.85, 0] }}
        transition={{ duration: 0.95, ease: "easeOut", times: [0, 0.4, 1] }}
      />
    </div>
  );
}

function Socials() {
  return (
    <div className="flex flex-col items-end gap-2">
      <span className="text-[12px] text-white/50">Visit my socials</span>
      <div className="flex gap-1.5">
        {socials.map((s) => (
          <a
            key={s.label}
            href={s.href}
            target="_blank"
            rel="noreferrer"
            className="glass whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium text-white/85 transition hover:bg-white/15 hover:text-white"
          >
            → {s.label}
          </a>
        ))}
      </div>
    </div>
  );
}

export default function Hero({ mode, warpKey, onEnter3d, onExit3d, onOpen, reduced, modalOpen }) {
  const ref = useRef(null);
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);

  // Desktop fetches the 3D code shortly after load so the jump is instant; phones wait for a tap on the name.
  useEffect(() => {
    if (touch) return;
    const t = setTimeout(preloadGallery, 2500);
    return () => clearTimeout(t);
  }, [touch]);

  // Esc leaves the 3D gallery (unless a case study is open: Esc closes that first)
  useEffect(() => {
    if (mode !== "3d") return;
    const key = (e) => e.key === "Escape" && !modalOpen && onExit3d();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [mode, modalOpen, onExit3d]);
  const inView = useInView(ref, { margin: "0px 0px -20% 0px" });
  // Progress through the hero (0 at the top, 1 when it has scrolled past). Computed by hand: Motion's
  // accelerated useScroll measured opacity against the whole page instead of this section.
  const scrollYProgress = useMotionValue(0);
  useEffect(() => {
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const max = el.offsetHeight - innerHeight;
      scrollYProgress.set(max > 0 ? Math.min(1, Math.max(0, (scrollY - el.offsetTop) / max)) : 0);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [scrollYProgress]);
  const ringScale = useTransform(scrollYProgress, [0, 1], [1, reduced ? 1 : 2.5]);
  const ringOpacity = useTransform(scrollYProgress, [0.45, 0.95], [1, 0]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.22], [1, 0]);
  const textY = useTransform(scrollYProgress, [0, 0.22], [0, -30]);
  // once the name has faded out while scrolling it must stop catching clicks meant for the rings
  const namePointer = useTransform(textOpacity, (v) => (v > 0.5 ? "auto" : "none"));
  const chromeOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const galleryOpacity = useTransform(scrollYProgress, [0.35, 0.95], [1, 0]);

  return (
    <section ref={ref} className="relative h-[185svh]" aria-label="Introduction">
      <div className="atmosphere sticky top-0 h-svh overflow-hidden">
        <AnimatePresence initial={false}>
          {mode === "2d" ? (
            <motion.div
              key="2d"
              className="absolute inset-0"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 2.4, filter: "blur(10px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 3.2, filter: "blur(10px)", transition: { duration: 0.8, ease: [0.55, 0, 0.75, 0.2] } }
              }
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.div style={{ opacity: ringOpacity }} className="absolute inset-0 grid place-items-center pt-6">
                <motion.div
                  style={{ scale: ringScale }}
                  className="relative w-[min(94vw,calc(100svh-150px),1000px)] [--ring:min(94vw,calc(100svh-150px),1000px)]"
                >
                  <OrbitRings onOpen={onOpen} reduced={reduced} />
                  <motion.div
                    style={{ opacity: textOpacity, y: textY }}
                    className="pointer-events-none absolute inset-0 grid place-items-center"
                  >
                    <h1 className="hero-title text-center text-[calc(var(--ring)*0.054)] font-medium leading-[1.02] tracking-[-0.035em]">
                      <motion.button
                        type="button"
                        style={{ pointerEvents: namePointer }}
                        onClick={onEnter3d}
                        onPointerEnter={preloadGallery}
                        onPointerDown={preloadGallery}
                        aria-label={`I’m ${profile.first}, an AI engineer. Step inside the 3D gallery`}
                        className="name-portal group relative grid cursor-pointer place-items-center rounded-full"
                      >
                        {/* the hole in the middle of the rings glows and pulses: it is the way in */}
                        <span aria-hidden="true" className="name-portal-glow" />
                        {!reduced && <span aria-hidden="true" className="name-portal-pulse" />}
                        <span className="relative block transition-transform duration-500 ease-out group-hover:scale-[1.04] group-active:scale-[0.97]">
                          I’m <em className="font-serif text-[1.12em] font-normal italic tracking-[-0.01em]">{profile.first}.</em>
                          <br />
                          An <em className="font-serif text-[1.12em] font-normal italic tracking-[-0.01em]">AI</em> engineer.
                        </span>
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-full mt-[calc(var(--ring)*0.022)] flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-[max(10px,calc(var(--ring)*0.014))] py-[max(4px,calc(var(--ring)*0.006))] text-[max(11px,calc(var(--ring)*0.0145))] font-semibold tracking-normal text-white/90 backdrop-blur transition group-hover:border-blue-200/60 group-hover:bg-blue-500/30"
                        >
                          <span className="size-1.5 rounded-full bg-blue-300 shadow-[0_0_10px_#93c5fd]" />
                          {touch ? "Tap" : "Click"} to step inside
                        </span>
                      </motion.button>
                    </h1>
                  </motion.div>
                </motion.div>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="3d"
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.9, delay: reduced ? 0 : 0.3 } }}
              exit={{ opacity: 0, scale: reduced ? 1 : 1.15, transition: { duration: 0.6 } }}
            >
              <motion.div style={{ opacity: galleryOpacity }} className="absolute inset-0">
                <Suspense fallback={<Loading3D />}>
                  <SpatialGallery onOpen={onOpen} active={inView && !modalOpen} reduced={reduced} />
                </Suspense>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: [0, 1, 1, 0], y: 0 }}
                transition={{ duration: 4.6, times: [0, 0.15, 0.78, 1], delay: reduced ? 0 : 0.6 }}
                className="pointer-events-none absolute inset-x-0 top-[92px] px-6 text-center"
              >
                <p className="font-serif text-[clamp(28px,3.4vw,46px)] italic leading-none tracking-[-0.01em] text-white/90">
                  Step inside the work.
                </p>
                <p className="mt-3 text-[13px] text-white/65">
                  {touch ? "Swipe sideways to look around · tap a screen to open it" : "Drag to look around · click a screen to open it"}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Warp playKey={warpKey} reduced={reduced} />

        {/* side notes */}
        <motion.div style={{ opacity: chromeOpacity }} className="pointer-events-none absolute inset-0 z-10">
          <AnimatePresence>
            {mode === "2d" && (
              <motion.div
                key="sides"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-y-0 left-0 right-0 hidden items-center justify-between px-8 xl:flex"
              >
                <p className="max-w-[210px] text-[14px] leading-snug text-white/75">{profile.intro}</p>
                <p className="max-w-[210px] text-right text-[14px] leading-snug text-white/75">{profile.promise}</p>
              </motion.div>
            )}
            {mode === "2d" && (
              <motion.p
                key="intro-small"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-x-0 bottom-[84px] mx-auto max-w-[30ch] px-6 text-center text-[14px] leading-snug text-white/70 xl:hidden [@media(min-aspect-ratio:5/4)]:hidden"
              >
                {profile.intro}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
            {mode === "2d" ? (
              <p className="text-[12px] text-white/60 sm:text-[13px]">
                <span className="mr-1.5 inline-block animate-bounce">↓</span>Scroll to step into my work
                <span className="hidden lg:inline"> · drag a ring to spin it</span>
              </p>
            ) : (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={onExit3d}
                  className="glass flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-white/15"
                >
                  <span aria-hidden="true">←</span> Back to rings
                </button>
                <p className="hidden text-[13px] text-white/55 lg:block">
                  {touch ? "Swipe sideways to look around · tap a screen" : "Drag to look around · click a screen to open it"}
                </p>
              </div>
            )}
            <div className="flex items-end gap-3">
              <a
                href="#works"
                className="glass flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-white/15"
              >
                <span className="grid grid-cols-2 gap-[2px]" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="size-[4px] rounded-[1px] bg-white" />
                  ))}
                </span>
                All works
              </a>
              <div className="hidden md:block">
                <Socials />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
