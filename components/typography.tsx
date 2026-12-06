import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { easeOut, reveal, word, wordGroup } from "../lib/motion";
import { number } from "../lib/slides";

function Words({ text }: { text: string }) {
  const words = text.split(" ");
  return words.map((item, index) => (
    <span key={index}><span className="word-mask"><motion.span variants={word}>{item}</motion.span></span>{index < words.length - 1 ? " " : ""}</span>
  ));
}

export function ChapterHeading({ lead, italic, className = "" }: { lead: string; italic?: string; className?: string }) {
  return (
    <motion.h2 className={`story-heading ${className}`} variants={wordGroup} initial="hidden" animate="show" aria-label={[lead, italic].filter(Boolean).join(" ")}>
      <span aria-hidden="true"><Words text={lead}/>{italic && <> <em><Words text={italic}/></em></>}</span>
    </motion.h2>
  );
}

export function Count({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const raw = useMotionValue(reduce ? value : 0);
  const display = useTransform(raw, (point) => number.format(Math.round(point)));
  useEffect(() => {
    if (reduce) { raw.set(value); return; }
    const animation = animate(raw, value, { duration: 1.3, ease: easeOut, delay: .3 });
    return () => animation.stop();
  }, [raw, reduce, value]);

  return <span className={`animated-count ${className}`}><span className="sr-only">{number.format(value)}</span><motion.span aria-hidden="true">{display}</motion.span></span>;
}

export function SmallStat({ label, value }: { label: string; value: string | number }) {
  return <motion.div variants={reveal} className="small-stat">
    <dt className="micro">{label}</dt><dd>{typeof value === "number" ? number.format(value) : value}</dd>
  </motion.div>;
}

export function Metric({ value, label }: { value: number | undefined; label: string }) {
  if (value === undefined) return <div className="missing-data"><p>{label}</p><span>No file for this activity was imported.</span></div>;
  return <div className="big-metric"><Count value={value}/><p className="micro">{label}</p></div>;
}
