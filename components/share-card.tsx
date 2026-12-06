import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Palette, RotateCcw, Share2 } from "lucide-react";
import { isProfileRecap, type Recap } from "../lib/profile-recap";
import { drawCard, formats, getCardMetrics, type CardFormat } from "../lib/card";
import { cardStyles, defaultCardStyle, loadCardArtwork, type CardStyle } from "../lib/card-styles";
import { number } from "../lib/slides";
import { StylePicker } from "./style-picker";

export function ShareCard({ report, chapterNumber, style, onStyleChange, onReplay, onThemedReplay, replayLabel }: {
  report: Recap;
  chapterNumber: number;
  style: CardStyle;
  onStyleChange: (style: CardStyle) => void;
  onReplay: () => void;
  onThemedReplay?: () => void;
  replayLabel: string;
}) {
  const quick = isProfileRecap(report);
  const [format, setFormat] = useState<CardFormat>("story");
  const [include, setInclude] = useState(false);
  const [project, setProject] = useState(!quick && report.demo ? "Studio Notes" : "");
  const [attempt, setAttempt] = useState(0);
  const [sharedDownload, setSharedDownload] = useState<File | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const { width, height, description } = formats[format];
  const projectOnCard = include ? project.trim() : "";
  const selection = useMemo(() => ({ report, format, style, projectOnCard, attempt }), [report, format, style, projectOnCard, attempt]);
  const [exportResult, setExportResult] = useState<{ selection: typeof selection; export: { file: File; url: string } | null } | null>(null);
  const currentExport = exportResult?.selection === selection ? exportResult : null;
  const cardExport = currentExport?.export;
  const file = cardExport?.file;
  const label = [`LinkedIn Wrapped ${report.year}`, cardStyles[style].label, ...(quick ? [report.name, report.highlight, "Self-reported recap"] : [report.title, report.demo ? null : "Based on imported files"]), ...getCardMetrics(report).map(([name, value]) => `${name}: ${number.format(value)}`), projectOnCard].filter(Boolean).join(" · ");

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    let url: string | undefined;
    const fonts = Promise.allSettled([
      document.fonts.load('780 100px "Bricolage Grotesque Variable"'),
      document.fonts.load('400 171px "Instrument Serif"'),
      document.fonts.load('italic 400 171px "Instrument Serif"'),
    ]);
    const { report, format, style, projectOnCard } = selection;
    const styleSuffix = style === defaultCardStyle ? "" : `-${style}`;

    void Promise.all([loadCardArtwork(style), fonts]).then(([artwork]) => {
      if (cancelled) return;
      drawCard(element, report, format, projectOnCard, style, artwork);
      element.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          setExportResult({ selection, export: null });
          return;
        }
        const file = new File([blob], `linkedin-wrapped-${report.year}${styleSuffix}-${format}.png`, { type: "image/png" });
        url = URL.createObjectURL(file);
        setExportResult({ selection, export: { file, url } });
      }, "image/png");
    }).catch(() => {
      if (!cancelled) setExportResult({ selection, export: null });
    });
    return () => {
      cancelled = true;
      const previousUrl = url;
      if (previousUrl) setTimeout(() => URL.revokeObjectURL(previousUrl), 1000);
    };
  }, [selection]);

  async function share() {
    if (!file) return;
    setSharedDownload(null);
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `LinkedIn Wrapped ${report.year}` });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    if (downloadLink.current?.download === file.name && downloadLink.current.href === cardExport?.url) {
      downloadLink.current.click();
      setSharedDownload(file);
    }
  }

  return (
    <div className="share-layout grid">
      <div className="card-preview grid place-items-center" aria-busy={!currentExport}>
        <canvas ref={canvas} width={width} height={height} data-format={format} data-style={style} role="img" aria-label={label}/>
      </div>
      <div className="card-controls">
        <p className="chapter-label micro"><span>{String(chapterNumber).padStart(2, "0")}</span><i/>Your Wrapped card</p>
        <h2 className="story-heading">Made to <em>keep.</em></h2>
        <StylePicker label="Card style" style={style} onStyleChange={onStyleChange}/>
        <fieldset className="format-picker flex">
          <legend className="sr-only">Card format</legend>
          {(Object.keys(formats) as CardFormat[]).map((key) => (
            <label key={key}><input type="radio" name="format" value={key} checked={format === key}
              onChange={() => setFormat(key)}/><span>{formats[key].name}</span></label>
          ))}
        </fieldset>
        <p className="micro format-caption">{width} × {height} · {description}</p>
        <label className="card-check flex items-center gap-2"><input type="checkbox" checked={include} onChange={(event) => setInclude(event.target.checked)}/> Include a project name</label>
        {include && <label className="project-field"><span className="sr-only">Project name</span><input type="text" placeholder="Project name" maxLength={78} value={project}
          onChange={(event) => setProject(event.target.value)}/></label>}
        <p className="card-note">{quick ? "Your card uses the name, highlight, and totals you entered." : report.demo ? "Your card includes activity totals and your recap title. A project name is optional." : "Your card uses activity totals from the files you imported. A project name is optional."}</p>
        <div className="flex flex-wrap gap-2">
          {cardExport ? <a ref={downloadLink} className="pill pill-primary" href={cardExport.url} download={cardExport.file.name}><Download size={17} aria-hidden="true"/> Download PNG</a>
            : <button className="pill pill-primary" type="button" disabled><Download size={17} aria-hidden="true"/> Download PNG</button>}
          <button className="pill pill-outline" type="button" disabled={!file} onClick={share}><Share2 size={17} aria-hidden="true"/> Share</button>
        </div>
        {!currentExport && <p className="sr-only" role="status">Preparing the card preview.</p>}
        {currentExport && !file && (
          <p className="card-note" role="status">
            This card couldn’t load. <button type="button" className="card-retry" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
          </p>
        )}
        {file && sharedDownload === file && <p className="card-note" role="status">Download started. Attach the PNG to your LinkedIn post to share it.</p>}
        <div className="card-replay-actions flex flex-wrap">
          <button className="card-replay micro flex items-center gap-2" type="button" onClick={onReplay}>
            <RotateCcw size={14} aria-hidden="true"/> {replayLabel}
          </button>
          {onThemedReplay && <button className="card-replay micro flex items-center gap-2" type="button" onClick={onThemedReplay}>
            <Palette size={14} aria-hidden="true"/> Replay with this theme
          </button>}
        </div>
      </div>
    </div>
  );
}
