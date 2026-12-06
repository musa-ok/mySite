import { useState } from "react";
import { motion } from "motion/react";
import { projects } from "../data/projects";
import { lab } from "../data/profile";
import { media } from "../lib/media";

const pad = (n) => String(n).padStart(2, "0");

function WorkCard({ project, index, onOpen }) {
  const [preview, setPreview] = useState(false);
  return (
    <motion.li
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: (index % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
    >
      <button
        type="button"
        onClick={() => onOpen(project.slug)}
        onPointerEnter={(e) => e.pointerType === "mouse" && setPreview(true)}
        onPointerLeave={() => setPreview(false)}
        onFocus={() => setPreview(true)}
        onBlur={() => setPreview(false)}
        className="group block w-full text-left"
        aria-label={`${project.name}: ${project.category}. Open case study`}
      >
        <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition duration-500 group-hover:border-blue-300/50 group-hover:shadow-[0_0_0_1px_rgba(147,197,253,0.25),0_20px_60px_-20px_rgba(59,130,246,0.7)]">
          <img
            src={media(project.slug, "poster.webp")}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.03]"
          />
          {preview && (
            <video
              src={media(project.slug, "video.mp4")}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 size-full object-cover"
              aria-hidden="true"
            />
          )}
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-4">
          <h3 className="text-[18px] font-semibold tracking-[-0.01em]">{project.name}</h3>
          <span className="text-[12px] tabular-nums text-white/40">{pad(index + 1)}</span>
        </div>
        <p className="mt-1 text-[14px] text-white/55">{project.category}</p>
      </button>
    </motion.li>
  );
}

export default function Works({ onOpen }) {
  return (
    <section id="works" className="relative mx-auto max-w-[1320px] px-4 pt-10 sm:px-8 md:pt-16">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-14">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-blue-200/70">Selected work</p>
          <h2 className="mt-3 max-w-[16ch] font-serif text-[clamp(40px,6vw,80px)] leading-[0.95] tracking-[-0.015em]">
            Thirteen systems, <em>end to end.</em>
          </h2>
        </div>
        <p className="max-w-[38ch] text-[15px] leading-relaxed text-white/60">
          Models, agents, apps, a game and two from-scratch course projects. Each one opens with its own short film.
        </p>
      </header>
      <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, i) => (
          <WorkCard key={p.slug} project={p} index={i} onOpen={onOpen} />
        ))}
      </ul>
      <div className="mt-16 flex flex-wrap items-center gap-2 border-t border-white/10 pt-8">
        <span className="mr-2 text-[13px] text-white/50">More on GitHub:</span>
        {lab.map((l) => (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noreferrer"
            className="chip rounded-full px-3 py-1.5 text-[13px] text-white/75 transition hover:border-white/30 hover:text-white"
          >
            {l.label}
          </a>
        ))}
        <a
          href="https://github.com/musa-ok?tab=repositories"
          target="_blank"
          rel="noreferrer"
          className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-blue-300 hover:text-blue-200"
        >
          All repositories →
        </a>
      </div>
    </section>
  );
}
