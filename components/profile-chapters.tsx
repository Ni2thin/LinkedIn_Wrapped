import { ArrowUpRight } from "lucide-react";
import type { ProfileRecap } from "../lib/profile-recap";
import { number } from "../lib/slides";
import { ConnectionPrint } from "./print-art";
import { ChapterHeading } from "./typography";

export function ProfileChapter({ chapter, recap }: { chapter: string; recap: ProfileRecap }) {
  switch (chapter) {
    case "profile-intro":
      return <div className="chapter-pair identity-pair">
        <div className="profile-story-intro">
          <p className="identity-lead">A quick look back at {recap.year}</p>
          <ChapterHeading lead={recap.name ? `${recap.name} on LinkedIn.` : "Your year on LinkedIn."}/>
          <a className="profile-story-link" href={recap.profile.url} target="_blank" rel="noopener noreferrer">
            linkedin.com/in/{recap.profile.handle} <ArrowUpRight size={17} aria-hidden="true"/>
          </a>
        </div>
        <ConnectionPrint/>
      </div>;
    case "profile-highlight":
      return <div className="closing-line profile-quote">
        <p className="micro">Your highlight</p>
        <blockquote>{recap.highlight}</blockquote>
      </div>;
    case "profile-numbers":
      return <>
        <ChapterHeading lead="Your year," italic="by the numbers."/>
        <dl className="profile-story-stats">
          {recap.stats.map(({label, value}) => <div key={label}>
            <dt className="micro">{label}</dt><dd>{number.format(value)}</dd>
          </div>)}
        </dl>
        <p className="micro">Self-reported activity · {recap.year}</p>
      </>;
    default:
      return null;
  }
}
