"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { ArrowUpRight, FolderArchive, Link2, LockKeyhole, Upload, X } from "lucide-react";
import type { Report } from "../lib/archive";
import { defaultCardStyle, type CardStyle } from "../lib/card-styles";
import type { Recap } from "../lib/profile-recap";
import { HeroPrint } from "./print-art";
import { ProfileDialog } from "./profile-dialog";
import { StylePicker } from "./style-picker";

const Story = dynamic(() => import("./story").then((module) => module.Story), {
  ssr: false,
  loading: () => <main className="loading-cover" aria-live="polite">Opening your story…</main>,
});
const topics = ["New connections", "Ideas shared", "Good conversations", "Career moves", "Small wins", "Showing up"];
type DemoEntry = "demo" | "preview";

function Landing({ onImport, onProfile, onDemo, starting, style, onStyleChange }: {
  onImport: () => void;
  onProfile: () => void;
  onDemo: (entry: DemoEntry) => void;
  starting: DemoEntry | null;
  style: CardStyle;
  onStyleChange: (style: CardStyle) => void;
}) {
  return (
    <main className="landing">
      <header className="masthead flex items-center justify-between gap-4">
        <div className="wordmark micro flex items-center gap-2"><span className="brand-mark" aria-hidden="true">in</span> LinkedIn Wrapped ’26</div>
        <div className="masthead-aside">
          <a className="masthead-credit" href="https://www.linkedin.com/in/nitthinkumar/" target="_blank" rel="noopener noreferrer">By Nitthin</a>
          <p className="micro">Independent project · 2026 edition</p>
        </div>
      </header>
      <section className="landing-hero" aria-labelledby="hero-title">
        <HeroPrint/>
        <div className="hero-copy">
          <p className="micro hero-kicker"><span/>The year in connections</p>
          <h1 id="hero-title">You made<br/>moves<span>.</span></h1>
          <p className="hero-signoff">Your year on LinkedIn.</p>
        </div>
      </section>
      <section className="landing-actions" aria-label="Start LinkedIn Wrapped">
        <p>The people you met, the ideas you shared, and all the small moments that made 2026 yours.</p>
        <div className="hero-buttons">
          <div className="hero-style-choice">
            <StylePicker label="Story style" style={style} onStyleChange={onStyleChange}/>
            <button type="button" className="pill pill-outline style-preview-button" data-entry="preview" onClick={() => onDemo("preview")} disabled={starting !== null}>
              {starting === "preview" ? "Opening preview…" : "Preview selected style"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className="pill pill-primary" data-entry="import" onClick={onImport}><span>Import my LinkedIn archive</span><ArrowUpRight size={17} aria-hidden="true"/></button>
            <button type="button" className="pill pill-outline" data-entry="demo" onClick={() => onDemo("demo")} disabled={starting !== null}>
              {starting === "demo" ? "Opening demo…" : "Play classic demo"}
            </button>
          </div>
          <div className="hero-entry-options flex flex-wrap items-center">
            <button type="button" className="profile-entry flex items-center gap-1.5" data-entry="profile" onClick={onProfile}><Link2 size={17} aria-hidden="true"/> Create a manual recap</button>
            <p className="micro privacy-line flex items-center gap-2"><LockKeyhole size={13} aria-hidden="true"/> Your data stays on this device</p>
          </div>
        </div>
      </section>
      <div className="ticker" aria-hidden="true"><div>{[0, 1, 2, 3].map((group) => (
        <span className="ticker-group" key={group}>{topics.map((topic) => <span key={topic}>{topic}<b>✧</b></span>)}</span>
      ))}</div></div>
    </main>
  );
}

function ImportDialog({ open, onClose, onReport }: { open: boolean; onClose: () => void; onReport: (report: Report) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileField = useRef<HTMLInputElement>(null);
  const attempt = useRef(0);
  const [year, setYear] = useState(2026);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  function close() {
    attempt.current += 1;
    setStatus("");
    setDragging(false);
    onClose();
  }

  async function load(files: File[]) {
    if (!files.length) return;
    const id = ++attempt.current;
    setError(false);
    setStatus("Reading your archive…");
    try {
      const { readExport } = await import("../lib/archive");
      const report = await readExport(files, year);
      if (attempt.current === id && dialog.current?.open) {
        dialog.current.close();
        onReport(report);
      }
    } catch (issue) {
      if (attempt.current !== id) return;
      setError(true);
      setStatus(issue instanceof Error ? issue.message : "Couldn’t read those files. Try another export.");
    }
  }

  function dropFiles(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void load(Array.from(event.dataTransfer.files));
  }

  return (
    <dialog ref={dialog} className="modal import-modal" aria-labelledby="import-title" onClose={close}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) event.currentTarget.close();
      }}>
      <div className="modal-heading flex items-start justify-between gap-4">
        <div><p className="micro">Your LinkedIn archive</p><h2 id="import-title">Bring your <em>year in.</em></h2></div>
        <form method="dialog"><button type="submit" className="close-label">Close <X size={15}/></button></form>
      </div>
      <div className="import-grid grid">
        <section className="export-guide">
          <p className="micro"><FolderArchive size={16}/> Get your archive</p>
          <h3>Download your LinkedIn data.</h3>
          <p>On a computer, go to Settings &amp; Privacy, then Data privacy and Download your data. The larger archive gives you the most complete recap and can take up to 24 hours to arrive by email.</p>
          <a className="pill pill-primary" href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noopener noreferrer">Open LinkedIn settings <ArrowUpRight size={17}/></a>
        </section>
        <section className="drop-zone" data-dragging={dragging} onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false); }} onDrop={dropFiles}>
          <p className="micro"><Upload size={16}/> Read it in your browser</p>
          <div><h3>Drop your ZIP or CSV files.</h3><button type="button" className="text-button" onClick={() => fileField.current?.click()}>Browse files</button></div>
          <input ref={fileField} type="file" accept=".zip,.csv" multiple hidden onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void load(files);
          }}/>
        </section>
      </div>
      <div className="import-settings">
        <label className="micro">Recap year<select value={year} onChange={(event) => setYear(Number(event.target.value))}>
          {Array.from({ length: 24 }, (_, i) => 2026 - i).map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <p>Use the ZIP as downloaded, or select CSVs for connections, posts, messages, reactions, comments, and job applications. Your recap covers the files you import.</p>
      </div>
      {status && <p className="import-status" data-error={error} role="status" aria-live="polite">{status}</p>}
      <p className="import-note flex items-center gap-2"><LockKeyhole size={15}/> Files are read in this tab. This project is independent of LinkedIn.</p>
    </dialog>
  );
}

export function Wrapped() {
  const [session, setSession] = useState<{ report: Recap; classicDemo: boolean } | null>(null);
  const [style, setStyle] = useState<CardStyle>(defaultCardStyle);
  const [importing, setImporting] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [starting, setStarting] = useState<DemoEntry | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const focusAfter = useRef<"import" | "profile" | DemoEntry | null>(null);
  const landing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session || !focusAfter.current) return;
    const action = focusAfter.current;
    const button = landing.current?.querySelector<HTMLButtonElement>(`[data-entry="${action}"]`);
    button?.focus();
    focusAfter.current = null;
  }, [session]);

  const closeStory = useCallback(() => setSession(null), []);

  async function openDemo(entry: DemoEntry) {
    setStarting(entry);
    try {
      const { demoReport } = await import("../lib/archive");
      focusAfter.current = entry;
      setSession({ report: demoReport(), classicDemo: entry === "demo" });
    } finally {
      setStarting(null);
    }
  }

  return (
    <>
      {session ? <Story report={session.report} classicDemo={session.classicDemo} style={style} onStyleChange={setStyle} onClose={closeStory}/> : <div ref={landing}>
        <Landing starting={starting} style={style} onStyleChange={setStyle} onImport={() => { opener.current = document.activeElement as HTMLElement; setImporting(true); }}
          onProfile={() => { opener.current = document.activeElement as HTMLElement; setProfileOpen(true); }} onDemo={openDemo}/>
      </div>}
      <ImportDialog open={importing} onClose={() => { setImporting(false); opener.current?.focus(); }}
        onReport={(report) => { focusAfter.current = "import"; setImporting(false); setSession({ report, classicDemo: false }); }}/>
      <ProfileDialog open={profileOpen} onClose={() => { setProfileOpen(false); opener.current?.focus(); }}
        onRecap={(report) => { focusAfter.current = "profile"; setProfileOpen(false); setSession({ report, classicDemo: false }); }}/>
    </>
  );
}
