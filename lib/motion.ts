import type { Variants } from "motion/react";
import type { CardStyle } from "./card-styles";
import type { Slide } from "./slides";

export const easeOut = [0.22, 1, 0.36, 1] as const;
export const group: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.1, staggerChildren: 0.085 } },
};
export const reveal: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.62, ease: easeOut } },
};
export const word: Variants = {
  hidden: { y: "108%", opacity: 0 },
  show: { y: "0%", opacity: 1, transition: { duration: 0.7, ease: easeOut } },
};
export const wordGroup: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.08, staggerChildren: 0.048 } },
};

function classicChapterTransition(cut: Slide["cut"], direction: number): Variants {
  if (cut === "focus") return {
    hidden: { opacity: 0, scale: 1.035 },
    show: { opacity: 1, scale: 1, transition: { duration: 0.58, ease: easeOut } },
    exit: { opacity: 0, scale: 0.985, transition: { duration: 0.35, ease: easeOut } },
  };
  const shift = (distance: number) => cut === "rise" ? { x: 0, y: distance } : { x: distance, y: 0 };
  const open = "inset(0% 0% 0% 0%)";
  const closed = cut === "rise" ? "inset(12% 0% 0% 0%)" : direction > 0 ? "inset(0% 0% 0% 18%)" : "inset(0% 18% 0% 0%)";
  return {
    hidden: { ...shift(direction * (cut === "rise" ? 46 : 70)), clipPath: closed, opacity: 0 },
    show: { ...shift(0), clipPath: open, opacity: 1, transition: { duration: 0.56, ease: easeOut } },
    exit: { ...shift(-direction * 34), opacity: 0, transition: { duration: 0.33, ease: easeOut } },
  };
}

export function chapterTransition(cut: Slide["cut"], direction: number, reduce: boolean, style?: CardStyle): Variants {
  if (reduce) return { hidden: { opacity: 1 }, show: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } } };
  if (!style) return classicChapterTransition(cut, direction);
  switch (style) {
    case "annual":
      return {
        hidden: { x: direction * (cut === "focus" ? 16 : 40), skewY: direction * -1.4, opacity: 0 },
        show: { x: 0, skewY: 0, opacity: 1, transition: { delay: .05, duration: .51, ease: easeOut } },
        exit: { x: -direction * 23, opacity: 0, transition: { duration: .27, ease: easeOut } },
      };
    case "record-sleeve":
      return {
        hidden: { x: direction * 51, rotate: direction * 2.4, scale: 1.04, opacity: 0 },
        show: { x: 0, rotate: 0, scale: 1, opacity: 1, transition: { delay: .09, duration: .56, ease: easeOut } },
        exit: { x: -direction * 38, rotate: -direction * 1.8, opacity: 0, transition: { duration: .28, ease: easeOut } },
      };
    case "constellation":
      return {
        hidden: { scale: .955, opacity: 0 },
        show: { scale: 1, opacity: 1, transition: { delay: .11, duration: .61, ease: easeOut } },
        exit: { scale: 1.045, opacity: 0, transition: { duration: .31, ease: easeOut } },
      };
    case "anime-chapter":
      return {
        hidden: { x: direction * 90, skewX: direction * -4, opacity: 0 },
        show: { x: 0, skewX: 0, opacity: 1, transition: { delay: .045, duration: .34, ease: easeOut } },
        exit: { x: -direction * 59, opacity: 0, transition: { duration: .21, ease: easeOut } },
      };
    case "doomsday":
      return {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { delay: .075, duration: .46, ease: easeOut } },
        exit: { opacity: 0, transition: { duration: .23, ease: easeOut } },
      };
    case "creature-card":
      return {
        hidden: { x: direction * 25, scaleX: .90, scaleY: .985, opacity: 0 },
        show: { x: 0, scaleX: 1, scaleY: 1, opacity: 1, transition: { delay: .095, duration: .58, ease: easeOut } },
        exit: { scaleX: .94, opacity: 0, transition: { duration: .25, ease: easeOut } },
      };
    case "after-dark":
      return {
        hidden: { scale: 1.025, filter: "blur(6px)", opacity: 0 },
        show: { scale: 1, filter: "blur(0px)", opacity: 1, transition: { delay: .16, duration: .65, ease: easeOut } },
        exit: { filter: "blur(4px)", opacity: 0, transition: { duration: .24, ease: easeOut } },
      };
  }
}
