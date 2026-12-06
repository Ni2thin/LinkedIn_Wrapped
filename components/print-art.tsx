import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { dayMs, number, shortDate } from "../lib/slides";

export function Glint({ x = 0, y = 0, size = 1, opacity = 1 }: { x?: number; y?: number; size?: number; opacity?: number }) {
  return (
    <path
      d="M0-21C2-7 7-2 21 0C7 2 2 7 0 21C-2 7-7 2-21 0C-7-2-2-7 0-21Z"
      transform={`translate(${x} ${y}) scale(${size})`}
      fill="currentColor"
      opacity={opacity}
    />
  );
}

export function HeroPrint() {
  const id = useId();
  return (
    <svg className="hero-print" viewBox="0 0 780 710" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-clay`} x1="0%" y1="18%" x2="100%" y2="80%">
          <stop stopColor="#e2a28c"/><stop offset=".5" stopColor="#ac5a52"/><stop offset="1" stopColor="#6c323d"/>
        </linearGradient>
        <linearGradient id={`${id}-rose`} x1="0%" y1="84%" x2="100%" y2="0%">
          <stop stopColor="#5a2e40"/><stop offset=".52" stopColor="#a65e68"/><stop offset="1" stopColor="#f0c2a2"/>
        </linearGradient>
        <linearGradient id={`${id}-paper`} x1="0%" y1="0%" x2="95%" y2="100%">
          <stop stopColor="#fff2d7"/><stop offset="1" stopColor="#bd7e66"/>
        </linearGradient>
      </defs>
      <g transform="rotate(-15 390 355)" fill="none" stroke="#8b4951" strokeWidth="1">
        {[239, 216, 193, 170, 147].map((radius) => <ellipse key={radius} cx="396" cy="345" rx={radius} ry={radius * 1.34} opacity=".22"/>)}
        <path d="M120 345H674M396 24V668" opacity=".36" strokeDasharray="2 9"/>
      </g>
      <g className="print-ribbon">
        <path d="M316 649C484 646 643 512 666 354C686 219 608 126 493 119C394 114 331 179 326 245C320 314 388 355 454 329C505 309 547 264 575 215L526 174C496 226 469 257 434 277C394 300 371 278 375 248C382 201 437 178 489 182C565 187 606 258 592 338C573 467 447 565 302 585Z" fill={`url(#${id}-rose)`}/>
        <path d="M141 516C65 441 75 317 171 236C254 166 364 150 464 183C547 211 579 275 552 346C516 440 400 508 313 490C239 475 196 418 210 353C220 311 251 279 300 255L322 312C292 328 270 355 268 386C266 412 285 431 326 436C397 445 472 398 496 337C512 297 490 261 442 246C361 221 276 233 217 285C153 341 142 416 190 467Z" fill={`url(#${id}-clay)`}/>
        <path d="M141 516C210 584 324 557 395 513C458 474 502 425 522 376C504 419 459 455 404 476C305 514 217 504 190 467Z" fill={`url(#${id}-paper)`}/>
        <path d="M172 486C248 548 352 513 428 474M307 619C473 606 602 480 628 364M212 267C319 193 428 213 483 244" fill="none" stroke="#fff0d7" strokeWidth="2" opacity=".55"/>
      </g>
      <g className="hero-glints"><Glint x={623} y={153} size={1.6}/><Glint x={675} y={226} size={.51}/><Glint x={166} y={563} size={.76} opacity={.9}/></g>
      <circle cx="221" cy="148" r="4" fill="#833e4a"/><circle cx="674" cy="495" r="4" fill="#833e4a"/>
    </svg>
  );
}

export function DatePrint({ stamp }: { stamp: number }) {
  const date = new Date(stamp);
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).getUTCDay();
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((start + last) / 7) * 7;
  return (
    <svg className="story-ink-art date-print" viewBox="0 0 540 370" aria-hidden="true">
      <path d="M70 299c82-28 180-111 218-163s65-72 162-72M81 323c122-33 218-103 265-165s76-73 130-77" fill="none" stroke="currentColor" opacity=".3" strokeDasharray="2 7"/>
      <rect x="143" y="83" width="286" height="234" rx="24" transform="rotate(14 283 196)" fill="var(--accent)" opacity=".24"/>
      <g transform="rotate(-10 265 181)">
        <rect x="129" y="64" width="267" height="228" rx="21" fill="var(--accent)"/>
        <rect x="129" y="102" width="267" height="190" rx="0" fill="var(--print-paper, #f7e9ce)"/>
        <path d="M184 51v28m153-28v28" stroke="var(--print-ink, #6d3943)" strokeWidth="7" strokeLinecap="round"/>
        {Array.from({ length: cellCount }, (_, i) => {
          const x = 170 + i % 7 * 30;
          const y = 136 + Math.floor(i / 7) * 29;
          const active = i === start + date.getUTCDate() - 1;
          return active
            ? <g key={i}><circle cx={x} cy={y} r="11" fill="var(--print-ink, var(--accent))"/><circle cx={x} cy={y} r="3" fill="var(--print-paper, #f7e9ce)"/></g>
            : <rect key={i} x={x - 4} y={y - 3} width="8" height="6" rx="2" fill="var(--print-ink, #ad735f)" opacity={i < start || i >= start + last ? .13 : .49}/>;
        })}
      </g>
      <Glint x={426} y={140} size={1.3}/><Glint x={105} y={253} size={.56}/>
    </svg>
  );
}

export function DayWheel({ year, activeDates }: { year: number; activeDates: number[] }) {
  const start = Date.UTC(year, 0, 1);
  const length = (Date.UTC(year + 1, 0, 1) - start) / dayMs;
  const active = new Set(activeDates.map((time) => (time - start) / dayMs));
  return (
    <svg className="day-wheel" viewBox="0 0 450 415" role="img" aria-label={`${number.format(activeDates.length)} active days marked around the year`}>
      <g fill="none" stroke="currentColor">
        <circle cx="225" cy="208" r="145" opacity=".23"/><circle cx="225" cy="208" r="124" opacity=".21"/>
        {Array.from({ length }, (_, i) => {
          const isActive = active.has(i);
          return <path key={i} d={`M225 ${isActive ? 52 : 59}v${isActive ? (i % 3 + 1) * 7 + 10 : 5}`}
            transform={`rotate(${(i * 360 / length).toFixed(2)} 225 208)`} strokeWidth={isActive ? 1.65 : 1} opacity={isActive ? .91 : .21}/>;
        })}
      </g>
      <g fill="currentColor" className="svg-monolabel">
        <text x="225" y="25" textAnchor="middle">JAN</text>
        <text x="421" y="212" textAnchor="end">APR</text>
        <text x="225" y="401" textAnchor="middle">JUL</text>
        <text x="20" y="212">OCT</text>
      </g>
      <Glint x={225} y={208} size={2.35}/><Glint x={258} y={161} size={.46} opacity={.69}/>
    </svg>
  );
}

export function PostPrint() {
  return (
    <svg className="story-ink-art post-print" viewBox="0 0 520 375" aria-hidden="true">
      <g fill="none" stroke="currentColor" opacity=".36">
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={105 + i * 11} y={64 + i * 6} width="265" height="248" rx="5" transform={`rotate(${28 - i * 5} 260 188)`}/>)}
      </g>
      <g transform="rotate(-12 263 185)">
        <rect x="137" y="66" width="258" height="238" rx="7" fill="var(--print-paper, #eed6ad)"/>
        <rect x="158" y="89" width="216" height="101" rx="4" fill="var(--theme-foil, #9d4b54)"/>
        <path d="M158 167c66-57 117-58 146-24s45 20 70-21v68H158Z" fill="var(--print-ink, #4e2333)"/>
        <path d="M161 219h185M161 240h164M161 262h100" stroke="var(--print-ink, #70383c)" strokeWidth="5" opacity=".74"/>
      </g>
      <Glint x={412} y={89} size={1.25}/><Glint x={106} y={283} size={.65}/>
    </svg>
  );
}

export function ConnectionPrint() {
  return (
    <svg className="story-ink-art" viewBox="0 0 500 385" aria-hidden="true">
      <g fill="none" stroke="currentColor" opacity=".29">
        {[85, 110, 135, 160].map((r) => <ellipse key={r} cx="255" cy="191" rx={r * 1.27} ry={r} transform="rotate(-19 255 191)"/>)}
      </g>
      <g stroke="var(--accent)" strokeDasharray="4 7" strokeWidth="1.5">
        <path d="M122 145 237 218 371 121M237 218 398 277M237 218 136 284M237 218 244 85" fill="none"/>
      </g>
      {([[122,145,27],[371,121,33],[398,277,22],[136,284,24],[244,85,17],[237,218,52]]).map(([x,y,r]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={r} fill="var(--accent)" opacity={x === 237 ? 1 : .8}/>
          <circle cy={-r * .18} r={r * .22} fill="var(--paper)"/>
          <path d={`M-${r * .47} ${r * .52}a${r * .47} ${r * .38} 0 0 1 ${r * .94} 0Z`} fill="var(--paper)"/>
        </g>
      ))}
      <Glint x={363} y={322} size={.58}/>
    </svg>
  );
}

export function ThreadPrint() {
  return (
    <svg className="story-ink-art" viewBox="0 0 530 365" aria-hidden="true">
      <path d="M106 103v137q0 36 39 36h46M106 175h36q38 0 38 28v10" stroke="var(--accent)" fill="none" strokeWidth="2"/>
      {([[76,62,365,94],[168,170,306,77],[222,264,241,55]]).map(([x,y,w,h], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect width={w} height={h} rx="14" fill={i === 1 ? "var(--accent)" : "var(--paper)"} stroke="var(--accent)" strokeWidth="1.2"/>
          <circle cx={h / 2} cy={h / 2} r={h * .18} fill={i === 1 ? "var(--paper)" : "var(--accent)"}/>
          <path d={`M${h * .9} ${h * .4}h${w * .49}m-${w * .49} ${h * .22}h${w * .32}`} stroke={i === 1 ? "var(--paper)" : "var(--accent)"} strokeWidth="4" opacity=".67" strokeLinecap="round"/>
        </g>
      ))}
      <Glint x={463} y={103} size={.73}/>
    </svg>
  );
}

export function ContourPrint() {
  const reduce = useReducedMotion();
  return (
    <svg className="story-ink-art contour-print" viewBox="0 0 460 380" aria-hidden="true">
      {Array.from({ length: 13 }, (_, ring) => {
        const radius = 28 + ring * 10.9;
        const path = Array.from({ length: 55 }, (_, i) => {
          const angle = i * Math.PI * 2 / 54;
          const ripple = radius + Math.sin(angle * 3 + ring * .19) * radius * .14 + Math.cos(angle * 5) * radius * .083;
          return `${i ? "L" : "M"}${(230 + Math.cos(angle) * ripple).toFixed(1)} ${(191 + Math.sin(angle) * ripple * .89).toFixed(1)}`;
        }).join("");
        return <motion.path key={ring} d={path + "Z"} fill="none" stroke="currentColor" strokeWidth={ring % 3 ? 1 : 1.75}
          initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .28 + ring * .035 }}
          transition={reduce ? { duration: 0 } : { duration: 1, delay: .15 + ring * .045, ease: "easeOut" }}/>;
      })}
      <Glint x={231} y={191} size={.82}/>
    </svg>
  );
}

export function PersonaPrint() {
  const id = useId();
  return (
    <svg className="persona-print" viewBox="0 0 535 510" aria-hidden="true">
      <defs><linearGradient id={`${id}-foil`} x1="7%" y1="13%" x2="87%" y2="94%"><stop stopColor="var(--print-paper, #fae8af)"/><stop offset=".47" stopColor="var(--theme-foil, #db9a74)"/><stop offset="1" stopColor="var(--print-ink, #93475d)"/></linearGradient></defs>
      {[0,1,2,3,4,5,6,7].map((i) => <path key={i} d={`M${55 + i * 5} 474C${110 + i * 8} 304 ${270 + i * 13} 102 ${482 - i * 3} ${60 + i * 12}`} stroke="var(--theme-trace, #cda89d)" fill="none" opacity=".24"/>)}
      <g className="foil-symbol">
        <path d="M253 56c59 39 142 42 162 113 16 57-20 80-50 126-38 58-54 133-114 147-54 12-77-49-117-98-39-50-97-71-90-128 7-62 82-67 134-113 29-25 51-57 75-47Z" fill={`url(#${id}-foil)`}/>
        <path d="M245 128c35 33 44 76 109 84-56 12-73 36-88 79-14 42-24 76-45 95 9-39 6-101-18-127-27-29-69-30-98-40 46-10 81-31 111-60 11-11 20-26 29-31Z" fill="var(--print-ink, #4b2c44)"/>
        <path d="M240 173c13 28 33 45 55 52-35 10-53 53-59 78 2-48-38-62-62-67 32-13 53-42 66-63Z" fill="var(--theme-foil, #e9ad83)"/>
      </g>
      <g style={{ color: "var(--print-paper, #ffe9b3)" }}><Glint x={412} y={118} size={1.32}/><Glint x={426} y={383} size={.55}/><Glint x={106} y={111} size={.45}/></g>
    </svg>
  );
}

export function StreakCaption({ start, end }: { start: number; end: number }) {
  return <span>{shortDate.format(start)}{start !== end && <> – {shortDate.format(end)}</>}</span>;
}
