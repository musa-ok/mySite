import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { certificates, craft, education, experience, facts, profile, socials } from "../data/profile";
import { asset } from "../lib/media";

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

function Head({ kicker, title, children }) {
  return (
    <motion.header {...reveal} className="mb-10 md:mb-14">
      <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-blue-200/70">{kicker}</p>
      <h2 className="mt-3 max-w-[20ch] font-serif text-[clamp(36px,5vw,64px)] leading-[0.98] tracking-[-0.015em]">{title}</h2>
      {children}
    </motion.header>
  );
}

const shell = "relative mx-auto max-w-[1320px] px-4 pt-28 sm:px-8 md:pt-40";

export function About() {
  return (
    <section id="about" className={shell}>
      <Head kicker="About" title={<>I work on NLP, RAG and <em>edge AI.</em></>}>
        <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-white/65">
          I train and publish models, and build production systems around local LLMs and vector memory. Then I put
          them inside things people use: dashboards, phone apps, a game.
        </p>
      </Head>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map((f, i) => {
          const body = (
            <>
              <b className="block font-serif text-[30px] font-normal leading-none">{f.title}</b>
              <span className="mt-3 block text-[14px] text-white/60">{f.text}</span>
            </>
          );
          const cls =
            "glass block rounded-2xl p-6 transition hover:border-white/25 hover:bg-white/[0.09]";
          return (
            <motion.div key={f.title} {...reveal} transition={{ ...reveal.transition, delay: i * 0.05 }}>
              {f.href ? (
                <a href={f.href} target="_blank" rel="noreferrer" className={cls}>
                  {body}
                </a>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export function Experience() {
  return (
    <section id="experience" className={shell}>
      <Head kicker="Path" title={<>Learning on the job, <em>organising</em> in the club.</>} />
      <ol className="border-t border-white/10">
        {experience.map((e) => (
          <motion.li
            key={e.org}
            {...reveal}
            className="grid gap-2 border-b border-white/10 py-7 md:grid-cols-[160px_1fr_1.2fr] md:gap-8"
          >
            <time className="text-[13px] tabular-nums text-white/45">{e.when}</time>
            <div>
              <h3 className="text-[20px] font-semibold tracking-[-0.01em]">{e.org}</h3>
              <p className="mt-1 text-[14px] text-blue-200/75">{e.role}</p>
            </div>
            <p className="text-[15px] leading-relaxed text-white/60">{e.text}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

export function Craft() {
  return (
    <section id="craft" className={shell}>
      <Head kicker="Craft" title={<>A plain stack. The depth is <em>in the models.</em></>} />
      <div className="grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
        {craft.map((c) => (
          <motion.div key={c.title} {...reveal} className="bg-[#030b2c] p-7">
            <h3 className="font-serif text-[28px] leading-none">{c.title}</h3>
            <p className="mt-4 text-[14px] leading-relaxed text-white/60">{c.text}</p>
          </motion.div>
        ))}
      </div>
      <motion.div
        {...reveal}
        className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-r from-blue-700/30 to-transparent p-7"
      >
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-blue-200/70">Education</p>
          <h3 className="mt-2 font-serif text-[32px] leading-none">{education.school}</h3>
        </div>
        <p className="text-[15px] text-white/65">{education.degree}</p>
      </motion.div>
    </section>
  );
}

export function Certificates() {
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (!open) return;
    const key = (e) => e.key === "Escape" && setOpen(null);
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);

  return (
    <section id="certificates" className={shell}>
      <Head kicker="Certificates" title={<>Certificates and a <em>reference.</em></>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {certificates.map((c, i) => (
          <motion.button
            key={c.file}
            type="button"
            {...reveal}
            transition={{ ...reveal.transition, delay: (i % 3) * 0.05 }}
            onClick={() => setOpen(c)}
            className="group overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-2 transition hover:border-blue-300/40"
            aria-label={`Open: ${c.alt}`}
          >
            <img
              src={asset(`certs/${c.file}`)}
              alt={c.alt}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-xl object-cover object-top transition duration-500 group-hover:scale-[1.02]"
            />
          </motion.button>
        ))}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-[#020617]/85 p-4 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            role="dialog"
            aria-modal="true"
            aria-label={open.alt}
          >
            <motion.img
              src={asset(`certs/${open.file}`)}
              alt={open.alt}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              className="max-h-[86vh] max-w-full rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="glass fixed right-5 top-5 rounded-full px-4 py-2 text-[13px] font-semibold"
              autoFocus
            >
              Close
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" className="relative mx-auto max-w-[1320px] px-4 pb-10 pt-32 sm:px-8 md:pt-48">
      <motion.div
        {...reveal}
        className="relative overflow-hidden rounded-[36px] border border-white/10 px-6 py-16 text-center sm:px-12 md:py-24"
        style={{
          background:
            "radial-gradient(60% 80% at 50% 100%, rgba(59,130,246,0.55), rgba(29,78,216,0.2) 45%, transparent 75%), #030b2c",
        }}
      >
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-blue-200/80">Contact</p>
        <h2 className="mx-auto mt-4 max-w-[14ch] font-serif text-[clamp(44px,7vw,96px)] leading-[0.95] tracking-[-0.015em]">
          Let’s build the next system <em>together.</em>
        </h2>
        <p className="mx-auto mt-5 max-w-[40ch] text-[16px] text-white/65">An internship, research or a product. One note is enough.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a
            href={`mailto:${profile.email}`}
            className="rounded-full bg-white px-6 py-3 text-[14px] font-semibold text-[#04103a] transition hover:bg-blue-100"
          >
            {profile.email}
          </a>
          <a href={profile.phone.href} className="glass rounded-full px-6 py-3 text-[14px] font-semibold transition hover:bg-white/15">
            {profile.phone.label}
          </a>
        </div>
        <ul className="mt-10 flex flex-wrap justify-center gap-2">
          {socials.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="chip block rounded-full px-4 py-2 text-[13px] text-white/80 transition hover:border-white/30 hover:text-white"
              >
                {s.label} ↗
              </a>
            </li>
          ))}
        </ul>
      </motion.div>
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 text-[12px] text-white/40">
        <span>
          {profile.name} · {profile.city} · 2026
        </span>
        <span>Built with React, Three.js and a lot of blue.</span>
      </footer>
    </section>
  );
}
