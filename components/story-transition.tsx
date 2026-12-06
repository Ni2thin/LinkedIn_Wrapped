import type { CardStyle } from "../lib/card-styles";
import { ThunderStrike } from "./thunder-strike";

export function StoryTransition({ style, direction, audible }: { style: CardStyle; direction: number; audible: boolean }) {
  if (style === "doomsday") return <ThunderStrike direction={direction} audible={audible}/>;
  return <div className="story-transition" data-transition={style}
    data-direction={direction < 0 ? "backward" : "forward"} aria-hidden="true"/>;
}
