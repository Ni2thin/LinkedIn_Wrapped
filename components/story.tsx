"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { AnimatePresence, motion, MotionConfig, useIsPresent, useReducedMotion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, Ellipsis, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { defaultCardStyle, type CardStyle } from "../lib/card-styles";
import { isProfileRecap, profileChapters, type Recap } from "../lib/profile-recap";
import { chapterTransition, easeOut, group, reveal } from "../lib/motion";
import { film, getStoryDetails, type Slide } from "../lib/slides";
import { ChapterContents } from "./chapters";
import { usePlayer } from "./player";
import { ProfileChapter } from "./profile-chapters";
import { ShareCard } from "./share-card";
import { StoryTransition } from "./story-transition";

const compactControlsQuery = "(max-width: 540px), (pointer: coarse)";

function ChapterFrame({ slide, direction, index, total, reduce, theme, children }: {
  slide: Pick<Slide, "tone" | "cut"> & { id: string; name: string }; direction: number; index: number; total: number;
  reduce: boolean; theme?: CardStyle; children: ReactNode;
}) {
  const isPresent = useIsPresent();
  return (
    <motion.section className="story-chapter" data-tone={slide.tone} data-slide={slide.id}
      variants={chapterTransition(slide.cut, direction, reduce, theme)} initial="hidden" animate="show" exit="exit"
      aria-label={`${index + 1} of ${total}: ${slide.name}`} aria-hidden={isPresent ? undefined : true} inert={!isPresent}>
      <div className="chapter-atmosphere" aria-hidden="true"/>
      <motion.div className="chapter-shell" variants={group} initial="hidden" animate="show">
        {slide.id !== "card" && <motion.p className="chapter-label micro" variants={reveal}><span>{String(index + 1).padStart(2, "0")}</span><i/>{slide.name}</motion.p>}
        <motion.div className="chapter-body" variants={reveal} transition={{ ease: easeOut }}>
          {children}
        </motion.div>
      </motion.div>
    </motion.section>
  );
}

export function Story({ report, classicDemo, style, onStyleChange, onClose }: {
  report: Recap;
  classicDemo: boolean;
  style: CardStyle;
  onStyleChange: (style: CardStyle) => void;
  onClose: () => void;
}) {
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [compactControls, setCompactControls] = useState(() => matchMedia(compactControlsQuery).matches);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [menu, setMenu] = useState(false);
  const [coverage, setCoverage] = useState(false);
  const [hideNames, setHideNames] = useState(false);
  const [playingSound, setPlayingSound] = useState(false);
  const [soundNote, setSoundNote] = useState("");
  const [demoAppearance, setDemoAppearance] = useState(() => ({
    classic: classicDemo,
    style: classicDemo ? defaultCardStyle : style,
  }));
  const [styleSelectedAt, setStyleSelectedAt] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const previousTouch = useRef<{ x: number; y: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const options = useRef<HTMLButtonElement>(null);
  const menuStart = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const reduce = Boolean(useReducedMotion());
  const quick = isProfileRecap(report);
  const demo = !quick && report.demo;
  const classic = demo && demoAppearance.classic;
  const cardStyle = demo ? demoAppearance.style : style;
  const theme = classic ? undefined : cardStyle;
  const chapters = useMemo(() => quick ? profileChapters(report) : film, [quick, report]);
  const player = usePlayer(chapters, !paused && visible && !menu && !coverage);
  const { index, direction, revision, progress, goTo } = player;
  const slide = chapters[index];
  const isCard = slide.id === "card";
  const transitioning = !reduce && revision > styleSelectedAt;
  const details = useMemo(() => quick ? null : getStoryDetails(report), [quick, report]);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    const controls = matchMedia(compactControlsQuery);
    const updateControls = () => setCompactControls(controls.matches);
    const soundtrack = audio.current;
    document.addEventListener("visibilitychange", update);
    controls.addEventListener("change", updateControls);
    close.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("visibilitychange", update);
      controls.removeEventListener("change", updateControls);
      soundtrack?.pause();
    };
  }, []);

  useEffect(() => {
    if (menu) menuStart.current?.focus();
  }, [menu]);

  useEffect(() => {
    if (coverage) dialog.current?.showModal();
  }, [coverage]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (coverage || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") {
        if (event.target instanceof HTMLSelectElement && event.target.closest(".chapter-picker")) return;
        if (menu) { setMenu(false); options.current?.focus(); }
        else onClose();
        return;
      }
      const target = event.target;
      if (menu || (target instanceof HTMLElement && target.closest("input, select, textarea, [contenteditable]"))) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        goTo(index + (event.key === "ArrowRight" ? 1 : -1));
      }
      if (event.code === "Space" && !isCard && !(target instanceof HTMLElement && target.closest("button, a"))) {
        event.preventDefault();
        setPaused((value) => !value);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [coverage, goTo, index, isCard, menu, onClose]);

  function select(index: number) {
    setMenu(false);
    goTo(index);
  }

  function rewind() {
    setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches);
    options.current?.focus({ preventScroll: true });
    select(0);
  }

  function changeStyle(nextStyle: CardStyle) {
    setStyleSelectedAt(revision);
    if (demo) {
      setDemoAppearance((current) => ({ ...current, style: nextStyle }));
      return;
    }
    onStyleChange(nextStyle);
  }

  function replayWithStyle() {
    setDemoAppearance((current) => ({ ...current, classic: false }));
    rewind();
  }

  async function toggleSound() {
    const soundtrack = audio.current;
    if (!soundtrack) return;
    if (!soundtrack.paused) {
      soundtrack.pause();
      return;
    }
    try {
      setSoundNote("");
      soundtrack.volume = .58;
      await soundtrack.play();
    } catch (error) {
      if (audio.current !== soundtrack || (error instanceof DOMException && error.name === "AbortError")) return;
      setPlayingSound(false);
      setSoundNote("The soundtrack could not start.");
    }
  }

  function startTouch(event: TouchEvent) {
    if (event.target instanceof Element && event.target.closest("button, a, input, label, select, textarea")) return;
    const touch = event.changedTouches[0];
    previousTouch.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function endTouch(event: TouchEvent) {
    const start = previousTouch.current;
    const end = event.changedTouches[0];
    previousTouch.current = null;
    if (!start || !end) return;
    const horizontal = end.clientX - start.x;
    if (Math.abs(horizontal) > 50 && Math.abs(horizontal) > Math.abs(end.clientY - start.y) * 1.5) {
      select(index + (horizontal < 0 ? 1 : -1));
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="story" aria-label="Your Wrapped story" data-tone={slide.tone} data-theme={theme} data-compact-controls={compactControls}
        onTouchStart={startTouch} onTouchEnd={endTouch} onTouchCancel={() => { previousTouch.current = null; }}>
        <audio ref={audio} src="/paper-lanterns.mp3" loop preload="none" hidden
          onPlay={() => setPlayingSound(true)} onPause={() => setPlayingSound(false)}/>
        <div className="story-stage">
          <AnimatePresence initial={false}>
            <ChapterFrame key={revision} slide={slide} direction={direction} index={index} total={chapters.length} reduce={reduce} theme={theme}>
              {isCard ? <ShareCard report={report} chapterNumber={index + 1} style={cardStyle} onStyleChange={changeStyle} onReplay={rewind}
                onThemedReplay={classic ? replayWithStyle : undefined}
                replayLabel={theme && theme !== defaultCardStyle ? "Replay with this theme" : "Replay from the start"}/>
                : quick ? <ProfileChapter chapter={slide.id} recap={report}/>
                  : details && <ChapterContents slide={film[index]} report={report} detail={details} hideNames={hideNames}/>}
            </ChapterFrame>
          </AnimatePresence>
        </div>
        {theme && transitioning && <StoryTransition key={revision} style={theme} direction={direction} audible={playingSound && visible}/>}
        <header className="story-header">
          <nav className={compactControls ? "chapter-picker" : undefined} aria-label="Story chapters">
            <div className="progress flex" aria-hidden={compactControls || undefined}>
              {chapters.map((item, i) => {
                const active = i === index;
                const full = i < index || (isCard && active);
                const indicator = <span className="progress-track"><motion.span className="progress-fill" initial={false} style={{ scaleX: full ? 1 : active ? progress : 0 }}/></span>;
                return compactControls ? <span className="progress-button" data-current={active} key={item.id}>{indicator}</span>
                  : <button className="progress-button" type="button" key={item.id}
                    aria-current={active ? "step" : undefined} aria-label={`Chapter ${i + 1}: ${item.name}`} title={item.name} onClick={() => select(i)}>{indicator}</button>;
              })}
            </div>
            {compactControls && <>
              <span className="chapter-picker-label micro" aria-hidden="true">Chapter {index + 1} of {chapters.length} <ChevronDown size={13}/></span>
              <select aria-label="Jump to chapter" value={index} onChange={(event) => select(Number(event.target.value))}>
                {chapters.map((item, i) => <option key={item.id} value={i}>{i + 1}. {item.name}</option>)}
              </select>
            </>}
          </nav>
          <div className="story-toolbar flex items-center justify-between">
            <div className="story-wordmark micro flex items-center gap-2"><span className="wordmark-dot"/> LinkedIn Wrapped {quick ? <span className="demo-chip">Quick</span> : report.demo && <span className="demo-chip">Demo</span>}</div>
            <div className="story-buttons flex items-center">
              <button type="button" className="icon-button" disabled={isCard} aria-label={paused ? "Play" : "Pause"} title={paused ? "Play" : "Pause"} onClick={() => setPaused((value) => !value)}>
                {paused ? <Play size={17} fill="currentColor"/> : <Pause size={17} fill="currentColor"/>}
              </button>
              <button type="button" className="icon-button" aria-pressed={playingSound} aria-label={playingSound ? "Pause music" : "Play music"} title={playingSound ? "Pause music" : "Play music"} onClick={toggleSound}>
                {playingSound ? <Volume2 size={17}/> : <VolumeX size={17}/>}
              </button>
              <button type="button" className="icon-button" aria-label="Story options" aria-expanded={menu} aria-controls="story-options" ref={options} onClick={() => setMenu((value) => !value)}><Ellipsis size={21}/></button>
              <button type="button" className="icon-button" aria-label="Close story" ref={close} onClick={onClose}><X size={20}/></button>
            </div>
          </div>
        </header>
        {index > 0 && <button type="button" className="story-arrow arrow-prev" aria-label="Previous chapter" onClick={() => select(index - 1)}><ChevronLeft size={25}/></button>}
        {!isCard && <button type="button" className="story-arrow arrow-next" aria-label="Next chapter" onClick={() => select(index + 1)}><ChevronRight size={25}/></button>}
        {paused && !isCard && <p className="paused-note micro">Paused · {compactControls ? "Tap Play to resume" : "Press Space to resume"}</p>}
        <p className="sr-only" role="status">{soundNote || `Chapter ${index + 1} of ${chapters.length}. ${slide.name}.`}</p>
        {menu && <>
          <div className="options-backdrop" aria-hidden="true" onClick={() => setMenu(false)}/>
          <div className="story-menu" id="story-options">
            <button type="button" ref={menuStart} onClick={() => { options.current?.focus(); select(index); }}>Replay this chapter</button>
            <button type="button" onClick={rewind}>Restart from the top</button>
            <button type="button" onClick={() => { options.current?.focus(); select(chapters.length - 1); }}>Skip to my card</button>
            {!quick && <button type="button" onClick={() => { setHideNames((value) => !value); setMenu(false); options.current?.focus(); }}>{hideNames ? "Show company names" : "Hide company names"}</button>}
            <button type="button" onClick={() => { setCoverage(true); setMenu(false); }}>Coverage &amp; methodology</button>
            <button type="button" onClick={onClose}>Reset &amp; clear data</button>
          </div>
        </>}
        <dialog ref={dialog} className="modal method-modal" aria-labelledby="method-title" onClose={() => { setCoverage(false); options.current?.focus(); }}>
          <div className="modal-heading flex items-start justify-between gap-4"><h2 id="method-title">Behind the <em>numbers.</em></h2><form method="dialog"><button type="submit" className="close-label">Close <X size={14}/></button></form></div>
          {quick ? <p>This quick recap uses the highlight and totals you entered for {report.year}. The link identifies your profile.</p> : <>
            <p>{report.demo ? "This demo uses simulated LinkedIn activity." : `Based on the files you imported. Included categories: ${report.coverage.join(", ").toLowerCase()}.`}</p>
            <p>Dates use UTC. The hourly view includes records with a time. A streak counts consecutive days with at least one record. Messages include both sides of conversations.</p>
            <p>Company names come from your new connections. Your recap title reflects the type of activity you recorded most often.</p>
            {report.skipped > 0 && <p>{report.skipped} rows with a missing or unreadable date were skipped.</p>}
          </>}
        </dialog>
      </main>
    </MotionConfig>
  );
}
