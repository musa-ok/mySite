import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { projectIndex, projects } from "../data/projects";
import { media } from "../lib/media";

const pad = (n) => String(n).padStart(2, "0");

function Showcase({ project }) {
  const video = useRef(null);
  const [muted, setMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);

  // iOS only autoplays when "muted" is an attribute, and Low Power Mode refuses autoplay outright:
  // set it explicitly, try to play, and offer a play button if the browser says no.
  useEffect(() => {
    setMuted(true);
    setBlocked(false);
    const v = video.current;
    if (!v) return;
    v.muted = true;
    v.setAttribute("muted", "");
    v.play().catch(() => setBlocked(true));
  }, [project.slug]);

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[#030a24] shadow-[0_40px_120px_-30px_rgba(29,78,216,0.65)]">
      <div
        className="pointer-events-none absolute -inset-px rounded-[28px] opacity-60"
        style={{ background: `radial-gradient(60% 50% at 50% 100%, ${project.accent}33, transparent 70%)` }}
        aria-hidden="true"
      />
      <video
        ref={video}
        key={project.slug}
        className="relative block aspect-video w-full bg-black object-cover"
        src={media(project.slug, "video.mp4")}
        poster={media(project.slug, "poster.webp")}
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="auto"
        aria-label={`${project.name}: project video`}
      />
      {blocked && (
        <button
          type="button"
          onClick={() => {
            video.current?.play().then(() => setBlocked(false), () => {});
          }}
          className="absolute inset-0 grid place-items-center bg-black/25"
          aria-label={`Play the ${project.name} video`}
        >
          <span className="glass grid size-16 place-items-center rounded-full">
            <svg viewBox="0 0 24 24" className="ml-1 size-7 fill-white" aria-hidden="true">
              <path d="M7 4.5v15l12.5-7.5z" />
            </svg>
          </span>
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          const v = video.current;
          if (!v) return;
          setBlocked(false);
          v.muted = !v.muted;
          setMuted(v.muted);
          if (!v.muted) v.play().catch(() => {});
        }}
        className="absolute bottom-4 right-4 rounded-full bg-black/70 px-3.5 py-2 text-[12px] font-semibold text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-black/90"
      >
        {muted ? "Sound on" : "Sound off"}
      </button>
    </div>
  );
}

function Article({ project }) {
  const i = projectIndex[project.slug];
  return (
    <>
      <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium uppercase tracking-[0.14em] text-blue-200/70">
        <span>Case study</span>
        <span className="text-white/25">·</span>
        <span>
          {pad(i + 1)} / {pad(projects.length)}
        </span>
        <span className="text-white/25">·</span>
        <span>{project.category}</span>
      </p>

      <Showcase project={project} />

      <section className="mt-14 grid gap-10 md:mt-20 md:grid-cols-[1fr_1.15fr] md:gap-16">
        <div>
          <h2 id="case-title" className="font-serif text-[clamp(52px,8vw,108px)] leading-[0.92] tracking-[-0.02em]">
            {project.name}
          </h2>
          <p className="mt-4 font-serif text-[clamp(22px,2.4vw,30px)] italic leading-tight text-blue-100/80">{project.tagline}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {project.links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#04103a] transition hover:bg-blue-100"
              >
                {l.label} ↗
              </a>
            ))}
          </div>
          <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Stack">
            {project.stack.map((s) => (
              <li key={s} className="chip rounded-full px-3 py-1 text-[12px] text-white/70">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-5 text-[17px] leading-[1.65] text-white/75">
          {project.overview.map((p, k) => (
            <p key={k}>{p}</p>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-10 rounded-[32px] border border-white/10 bg-white/[0.03] p-6 sm:p-10 md:mt-24 md:grid-cols-[1.05fr_1fr] md:gap-14 lg:p-14">
        <div className="flex flex-col">
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-blue-200/70">About {project.name}</p>
          <h3 className="mt-4 font-serif text-[clamp(32px,3.6vw,48px)] leading-[1.02] tracking-[-0.01em]">{project.aboutTitle}</h3>
          <div className="mt-6 space-y-4 text-[16px] leading-[1.65] text-white/70">
            {project.about.map((p, k) => (
              <p key={k}>{p}</p>
            ))}
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-8 md:mt-auto">
            {project.kpis.map((k) => (
              <div key={k.label}>
                <dt className="sr-only">{k.label}</dt>
                <dd className="whitespace-nowrap font-serif text-[clamp(26px,3.6vw,52px)] leading-none tracking-[-0.02em]">{k.value}</dd>
                <dd className="mt-2 text-[12px] leading-snug text-white/55">{k.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure className="flex flex-col gap-4">
          <img
            src={media(project.slug, "f3.webp")}
            alt={`${project.name}, a still from the project video`}
            className="w-full rounded-2xl border border-white/10 object-cover"
            loading="lazy"
          />
          <img
            src={media(project.slug, "f2.webp")}
            alt=""
            className="hidden w-full rounded-2xl border border-white/10 object-cover md:block"
            loading="lazy"
          />
        </figure>
      </section>
    </>
  );
}

/** Full-screen case study for one project, opened from the rings, the 3D gallery or the works grid. */
export default function CaseStudy({ slug, onClose, onNavigate }) {
  const project = projects[projectIndex[slug]];
  const scroller = useRef(null);
  const closeBtn = useRef(null);
  const i = projectIndex[slug];
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];

  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const lastFocus = document.activeElement;
    closeBtn.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = before;
      if (lastFocus instanceof HTMLElement) lastFocus.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && !(e.target instanceof HTMLVideoElement)) onNavigate(next.slug);
      if (e.key === "ArrowLeft" && !(e.target instanceof HTMLVideoElement)) onNavigate(prev.slug);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose, onNavigate, next.slug, prev.slug]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [slug]);

  return (
    <motion.div
      ref={scroller}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-title"
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#020617]/90 backdrop-blur-2xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.35 }}
    >
      <div
        className="pointer-events-none fixed inset-0 opacity-70"
        style={{ background: "radial-gradient(70% 50% at 50% 0%, rgba(29,78,216,0.35), transparent 70%)" }}
        aria-hidden="true"
      />
      <button
        ref={closeBtn}
        type="button"
        onClick={onClose}
        aria-label="Close case study"
        className="glass fixed right-4 top-4 z-10 grid size-12 place-items-center rounded-full text-white transition hover:rotate-90 hover:bg-white/15 sm:right-6 sm:top-5"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <motion.article
        className="relative mx-auto max-w-[1240px] px-4 pb-16 pt-20 sm:px-8 md:pt-24"
        initial={{ y: 48, opacity: 0, scale: 0.985 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, transition: { duration: 0.25 } }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slug}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <Article project={project} />
          </motion.div>
        </AnimatePresence>

        <nav className="mt-14 grid gap-3 sm:grid-cols-2" aria-label="More projects">
          {[
            { p: prev, dir: "Previous" },
            { p: next, dir: "Next" },
          ].map(({ p, dir }) => (
            <button
              key={dir}
              type="button"
              onClick={() => onNavigate(p.slug)}
              className={`group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-blue-300/40 hover:bg-white/[0.06] ${
                dir === "Next" ? "sm:flex-row-reverse sm:text-right" : ""
              }`}
            >
              <img src={media(p.slug, "f1.webp")} alt="" className="h-16 w-28 shrink-0 rounded-xl object-cover" loading="lazy" />
              <span className="min-w-0">
                <span className="block text-[12px] uppercase tracking-[0.14em] text-white/45">
                  {dir === "Next" ? "Next →" : "← Previous"}
                </span>
                <span className="block truncate font-serif text-[26px] leading-tight">{p.name}</span>
              </span>
            </button>
          ))}
        </nav>
      </motion.article>
    </motion.div>
  );
}
