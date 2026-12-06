import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { profile } from "../data/profile";

const MENU = [
  { label: "Work", href: "#works" },
  { label: "About", href: "#about" },
  { label: "Path", href: "#experience" },
  { label: "Craft", href: "#craft" },
  { label: "Certificates", href: "#certificates" },
  { label: "Contact", href: "#contact" },
];

export default function TopBar({ onHome }) {
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setSolid(scrollY > innerHeight * 1.2);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "pointerdown" && menuRef.current?.contains(e.target)) return;
      setMenu(false);
    };
    addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", close);
    };
  }, [menu]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background,backdrop-filter,border-color] duration-500 ${
        solid ? "border-b border-white/10 bg-[#020617]/70 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onHome} className="group flex items-center gap-3 text-left" aria-label="Back to the start">
          <span className="glass grid size-10 place-items-center rounded-full transition group-hover:border-white/40 group-hover:bg-white/10">
            <span className="font-serif text-[22px] italic leading-none text-white">M</span>
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-[15px] font-semibold tracking-[-0.01em]">{profile.name}</span>
            <span className="block text-[12px] text-white/55">
              {profile.role} · {profile.city}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <a
            href={`mailto:${profile.email}`}
            className="hidden h-10 items-center rounded-full bg-blue-600 px-4 text-[13px] font-semibold shadow-[0_0_30px_rgba(37,99,235,0.55)] transition hover:bg-blue-500 sm:flex"
          >
            Let’s talk
          </a>
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-expanded={menu}
              aria-haspopup="true"
              onClick={() => setMenu((v) => !v)}
              className="glass flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition hover:bg-white/10"
            >
              <span className="flex w-3.5 flex-col gap-[3px]" aria-hidden="true">
                <span className={`h-px bg-white transition ${menu ? "translate-y-[2px] rotate-45" : ""}`} />
                <span className={`h-px bg-white transition ${menu ? "-translate-y-[2px] -rotate-45" : ""}`} />
              </span>
              Menu
            </button>
            <AnimatePresence>
              {menu && (
                <motion.nav
                  aria-label="Sections"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 top-12 w-56 origin-top-right rounded-2xl border border-white/15 bg-[#06123a]/90 p-2 shadow-2xl backdrop-blur-xl"
                >
                  {MENU.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenu(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] text-white/80 transition hover:bg-white/10 hover:text-white"
                    >
                      {item.label}
                      <span className="text-white/30">→</span>
                    </a>
                  ))}
                  <a
                    href={`mailto:${profile.email}`}
                    className="mt-1 flex items-center justify-center rounded-xl bg-blue-600 px-3 py-2.5 text-[14px] font-semibold sm:hidden"
                  >
                    Let’s talk
                  </a>
                </motion.nav>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
