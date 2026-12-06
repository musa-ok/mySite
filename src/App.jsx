import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, useReducedMotion } from "motion/react";
import TopBar from "./components/TopBar";
import Hero from "./components/Hero";
import Works from "./components/Works";
import { About, Certificates, Contact, Craft, Experience } from "./components/Sections";
import CaseStudy from "./components/CaseStudy";
import CursorTooltip from "./components/CursorTooltip";
import Dust from "./components/Dust";
import { projectIndex } from "./data/projects";
import { tooltip } from "./lib/tooltip";

// A case study is addressable as #/work/<slug>, so it can be linked and closed with the back button.
const slugFromHash = () => {
  const m = location.hash.match(/^#\/work\/([\w-]+)/);
  return m && m[1] in projectIndex ? m[1] : null;
};

export default function App() {
  const reduced = !!useReducedMotion();
  const [mode, setMode] = useState("2d");
  const [warpKey, setWarpKey] = useState(0);
  const [open, setOpen] = useState(slugFromHash);
  const pushed = useRef(false);

  useEffect(() => {
    const sync = () => {
      const slug = slugFromHash();
      setOpen(slug);
      if (!slug) pushed.current = false;
    };
    addEventListener("popstate", sync);
    addEventListener("hashchange", sync);
    return () => {
      removeEventListener("popstate", sync);
      removeEventListener("hashchange", sync);
    };
  }, []);

  const openProject = useCallback((slug) => {
    tooltip.hide();
    document.body.style.cursor = "";
    if (!pushed.current) {
      history.pushState(null, "", `#/work/${slug}`);
      pushed.current = true;
    } else history.replaceState(null, "", `#/work/${slug}`);
    setOpen(slug);
  }, []);

  const navigate = useCallback((slug) => {
    history.replaceState(null, "", `#/work/${slug}`);
    setOpen(slug);
  }, []);

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
    }
    setOpen(null);
  }, []);

  const changeMode = useCallback(
    (next) => {
      if (next === mode) return;
      tooltip.hide();
      if (scrollY > 8) scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      setMode(next);
      setWarpKey((k) => k + 1);
    },
    [mode, reduced]
  );
  const enter3d = useCallback(() => changeMode("3d"), [changeMode]);
  const exit3d = useCallback(() => changeMode("2d"), [changeMode]);

  // the logo: back to the rings from 3D, otherwise back to the top with a spin of the rings
  const goHome = useCallback(() => {
    if (mode === "3d") return changeMode("2d");
    scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    dispatchEvent(new Event("portfolio:home"));
  }, [mode, changeMode, reduced]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="page-glow relative min-h-svh overflow-x-clip">
        <Dust reduced={reduced} />
        <TopBar onHome={goHome} />
        <main>
          <Hero
            mode={mode}
            warpKey={warpKey}
            onEnter3d={enter3d}
            onExit3d={exit3d}
            onOpen={openProject}
            reduced={reduced}
            modalOpen={!!open}
          />
          <Works onOpen={openProject} />
          <About />
          <Experience />
          <Craft />
          <Certificates />
          <Contact />
        </main>
        <CursorTooltip />
        <AnimatePresence>{open && <CaseStudy key="case" slug={open} onClose={close} onNavigate={navigate} />}</AnimatePresence>
      </div>
    </MotionConfig>
  );
}
