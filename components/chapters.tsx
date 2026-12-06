import { motion } from "motion/react";
import { ArrowUpRight, CircleDot, Heart, Hand, Laugh, Lightbulb, MessageCircle, PartyPopper, ThumbsUp } from "lucide-react";
import type { Report } from "../lib/archive";
import { group, reveal } from "../lib/motion";
import { dayName, longWeekdays, months, number, reactionNames, shortDate, type Slide, type StoryDetails } from "../lib/slides";
import { NetworkPlot, RhythmChart, YearGrid } from "./charts";
import { ConnectionPrint, ContourPrint, DatePrint, DayWheel, Glint, PersonaPrint, PostPrint, StreakCaption, ThreadPrint } from "./print-art";
import { ChapterHeading, Count, Metric, SmallStat } from "./typography";

const reactionIcons = { LIKE: ThumbsUp, PRAISE: PartyPopper, APPRECIATION: Hand, EMPATHY: Heart, INTEREST: Lightbulb, CURIOSITY: CircleDot, ENTERTAINMENT: Laugh };
const listFormat = new Intl.ListFormat("en-GB");

function nameReaction(name: string) {
  return Object.hasOwn(reactionNames, name) ? reactionNames[name] : name;
}

function ReactionPrint({ name }: { name?: string }) {
  const Icon = name && Object.hasOwn(reactionIcons, name) ? reactionIcons[name as keyof typeof reactionIcons] : MessageCircle;
  return <div className="reaction-print" aria-hidden="true">
    <span className="reaction-orbit"/><span className="reaction-orbit"/>
    <div><Icon strokeWidth={1.2}/></div>
    <svg viewBox="0 0 270 230"><Glint x={222} y={44} size={.87}/><Glint x={42} y={181} size={.51}/></svg>
  </div>;
}

function RhythmDial({ detail }: { detail: StoryDetails }) {
  const hourly = detail.timedTotal > 0;
  const activeIndexes = hourly ? [detail.busiestHour] : detail.busiestDays;
  const values = hourly ? detail.hours : longWeekdays.map((_, i) => activeIndexes.includes(i) ? 1 : .28);
  const tied = !hourly && activeIndexes.length > 1;
  const max = Math.max(1, ...values);
  return <div className="rhythm-dial">
    <svg viewBox="0 0 240 240" aria-hidden="true">
      <circle cx="120" cy="120" r="89" stroke="currentColor" strokeWidth="1" fill="none" opacity=".25"/>
      {values.map((value, index) => {
        const active = activeIndexes.includes(index);
        return <path key={index} d={`M120 23v${(7 + 25 * value / max).toFixed(1)}`} transform={`rotate(${index / values.length * 360} 120 120)`}
          stroke={active ? "var(--accent)" : "currentColor"} strokeWidth="4" strokeLinecap="round" opacity={active ? 1 : .48}/>;
      })}
    </svg>
    <div><strong>{hourly ? detail.peakHour : tied ? activeIndexes.length : longWeekdays[activeIndexes[0]].slice(0, 3)}</strong><span className="micro">{hourly ? "Peak hour" : tied ? "Tied weekdays" : "Top weekday"}</span></div>
  </div>;
}

function Receipt({ report, detail }: { report: Report; detail: StoryDetails }) {
  return <article className="receipt">
    <header><strong>LinkedIn Wrapped</strong><span className="micro">Activity record · {report.year}</span></header>
    <dl>{detail.rankedKinds.map((row) => <div key={row.kind}><dt>{row.name}</dt><dd>{number.format(row.count)}</dd></div>)}</dl>
    <footer><span className="micro">Total activities</span><Count value={report.total}/></footer>
    <div className="barcode" aria-hidden="true"/>
  </article>;
}

export function ChapterContents({ slide, report, detail, hideNames }: {
  slide: Slide; report: Report; detail: StoryDetails; hideNames: boolean;
}) {
  switch (slide.id) {
    case "first":
      return <>
        <ChapterHeading lead={`It began with ${detail.openingMove}.`} italic="Every year starts somewhere."/>
        <div className="chapter-pair date-pair">
          <div><p className="micro">Your first recorded activity</p><p className="date-type">{shortDate.format(report.first.date).toUpperCase()}</p><p className="date-note micro">{dayName.format(report.first.date)} <span>·</span> {report.year}</p>
            {!report.demo && <p className="archive-coverage">Based on the files you imported. <strong>Includes {listFormat.format(report.coverage.map((category) => category.toLowerCase()))}.</strong></p>}
          </div>
          <DatePrint stamp={report.first.date}/>
        </div>
      </>;
    case "days":
      return <div className="chapter-pair days-pair">
        <div><ChapterHeading lead="You kept" italic="showing up."/><Metric value={report.days} label="Days with activity"/></div>
        <DayWheel year={report.year} activeDates={report.activeDates}/>
        <motion.dl variants={group} initial="hidden" animate="show" className="stats-row">
          <SmallStat label="Recorded moves" value={report.total}/><SmallStat label="Busiest month" value={months[detail.busiestMonth]}/><SmallStat label="Longest streak" value={`${report.longest} ${report.longest === 1 ? "day" : "days"}`}/>
        </motion.dl>
      </div>;
    case "posts":
      return <div className="chapter-pair posts-pair">
        <div><ChapterHeading lead="You had ideas." italic="You put them out there." className="headline-oversize"/><Metric value={report.counts.posts} label="Posts and shares"/></div>
        <PostPrint/>
      </div>;
    case "connections":
      return <>
        <ChapterHeading lead="Your world got" italic="a little wider."/>
        <div className="chapter-pair">
          <div><Metric value={report.counts.connections} label="New connections"/>
            {report.companyRank.length > 0 && <motion.dl variants={group} initial="hidden" animate="show" className="stats-row compact-stats">
              <SmallStat label="Companies represented" value={report.companyRank.length}/><SmallStat label="Most represented" value={hideNames ? "Company hidden" : report.companyRank[0][0]}/>
            </motion.dl>}
          </div>
          <ConnectionPrint/>
        </div>
      </>;
    case "rhythm": {
      const tied = detail.busiestDays.length > 1;
      const topDays = detail.busiestDays.length === longWeekdays.length ? "All seven days" : listFormat.format(detail.busiestDays.map((day) => longWeekdays[day]));
      return <>
        <ChapterHeading lead="You found" italic="your own rhythm."/>
        <div className="chapter-pair rhythm-pair">
          <RhythmDial detail={detail}/><RhythmChart report={report} detail={detail}/>
        </div>
        <motion.dl variants={group} initial="hidden" animate="show" className="stats-row rhythm-stats">
          <SmallStat label={tied ? "Joint busiest weekdays" : "Busiest weekday"} value={topDays}/>
          <SmallStat label={tied ? "Recorded activities each" : "Recorded activity that day"} value={detail.peakWeekdayCount}/>
          {detail.timedTotal > 0 && <SmallStat label="Activity with timestamps" value={detail.timedTotal}/>}
        </motion.dl>
      </>;
    }
    case "messages":
      return <>
        <div className="thread-loop" aria-hidden="true">{[0,1,2,3].map((line) => <div key={line}><span>Let’s keep in touch. &nbsp; Let’s keep in touch. &nbsp;</span><span>Let’s keep in touch. &nbsp; Let’s keep in touch. &nbsp;</span></div>)}</div>
        <div className="message-panel">
          <ChapterHeading lead="You kept the" italic="conversation going."/>
          <Metric value={report.counts.messages} label="Messages exchanged"/>
          {report.counts.messages !== undefined && <p className="chapter-copy">Messages sent and received in your LinkedIn archive.</p>}
        </div>
      </>;
    case "reactions": {
      const top = report.reactionRank[0];
      return <>
        <ChapterHeading lead="You had a" italic="signature reaction."/>
        <div className="chapter-pair reaction-pair">
          <ReactionPrint name={top?.[0]}/>
          <div>
            {top ? <>
              <p className="reaction-name">{nameReaction(top[0])}</p>
              <motion.dl className="reaction-ranking" variants={group} initial="hidden" animate="show">
                {report.reactionRank.slice(0, 5).map(([name, count]) => (
                  <motion.div key={name} variants={reveal}><dt>{nameReaction(name)}</dt><dd>{number.format(count)}</dd></motion.div>
                ))}
              </motion.dl>
            </> : <Metric value={report.counts.reactions} label="Reactions given"/>}
          </div>
        </div>
      </>;
    }
    case "network":
      return <div className="chapter-pair network-pair">
        <div><ChapterHeading lead="Connections became" italic="a constellation."/>
          {report.companyRank.length ? <>
            <Metric value={report.companyRank.length} label="Different companies"/>
            <p className="chapter-copy">Pick a point to see how many new connections listed that company.</p>
          </> : <div className="missing-data"><p>No company names to map</p><span>Company names appear here when your connections file includes them.</span></div>}
        </div>
        {report.companyRank.length ? <NetworkPlot ranking={report.companyRank} hideNames={hideNames}/> : <ConnectionPrint/>}
      </div>;
    case "mix":
      return <>
        <ChapterHeading lead="The year had" italic="your fingerprints."/>
        <div className="chapter-pair mix-pair">
          <motion.ol className="ranked-activity" variants={group} initial="hidden" animate="show">
            {detail.rankedKinds.map((row) => <motion.li variants={reveal} key={row.kind}><span>{row.name}</span><span>{Math.round(row.count / report.total * 100)}%</span></motion.li>)}
          </motion.ol>
          <ContourPrint/>
        </div>
      </>;
    case "streak":
      return <>
        <ChapterHeading lead="Little habits make" italic="a long run."/>
        <YearGrid report={report}/>
        <div className="streak-footer"><div><Count value={report.longest}/> <em>{report.longest === 1 ? "day" : "days"} in a row</em></div><p className="micro"><StreakCaption start={report.streakStart} end={report.streakEnd}/></p></div>
      </>;
    case "comments":
      return <>
        <ChapterHeading lead="You joined in" italic="below the fold."/>
        <div className="chapter-pair comment-pair">
          <div><Metric value={report.counts.comments} label="Comments you left"/>
            {report.counts.comments !== undefined && <p className="chapter-copy">A reply can be the start of something.</p>}
          </div>
          <ThreadPrint/>
        </div>
      </>;
    case "personality":
      return <div className="chapter-pair identity-pair">
        <div><p className="identity-lead">This year, you were</p><ChapterHeading lead={report.title} className="persona-title"/><p className="chapter-copy">{detail.persona}</p>
          <motion.dl className="stats-row compact-stats" variants={group} initial="hidden" animate="show">
            <SmallStat label="Your most frequent activity" value={detail.rankedKinds[0].name}/><SmallStat label="Share of activity" value={`${Math.round(detail.rankedKinds[0].count / report.total * 100)}%`}/>
          </motion.dl>
        </div>
        <PersonaPrint/>
      </div>;
    case "receipt":
      return <div className="chapter-pair receipt-pair">
        <div><ChapterHeading lead="Here’s what" italic="it all added up to."/><p className="chapter-copy">One record of the ways you showed up this year.</p></div>
        <Receipt report={report} detail={detail}/>
      </div>;
    case "sentence":
      return <div className="closing-line">
        <svg viewBox="0 0 500 340" aria-hidden="true"><Glint x={383} y={136} size={3.4}/><Glint x={98} y={293} size={1.2}/><Glint x={408} y={274} size={.7}/></svg>
        <ChapterHeading lead={detail.ending.split(". ")[0] + "."} italic={detail.ending.split(". ")[1]} />
        <p className="micro">{report.demo ? `From your ${report.year} LinkedIn activity` : `From the files you imported for ${report.year}`}</p>
      </div>;
    case "card":
      return null;
  }
}
