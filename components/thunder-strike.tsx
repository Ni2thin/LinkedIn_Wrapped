import { useEffect, useRef, useState } from "react";

const bolt = "M677 -30 650 55 669 88 608 153 625 184 551 262 575 289 518 352 541 379 472 451 485 485 421 560 438 580 380 673";
const forks = "M650 55 709 105 693 144 750 187 743 217 788 243 M608 153 561 169 537 200 488 212 462 257 418 269 M551 262 502 266 477 306 436 296 402 336 362 342 328 380 M518 352 574 356 601 401 654 396 682 425 719 419 M472 451 428 455 406 492 365 499 342 552 311 561 M421 560 472 570 494 618 536 641 561 695";

export function ThunderStrike({ direction, audible }: { direction: number; audible: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playOnMount] = useState(audible);

  useEffect(() => {
    const sound = audio.current;
    if (!sound) return;
    sound.volume = .4;
    void sound.play().catch(() => {});
    return () => sound.pause();
  }, []);

  return (
    <div className="thunder-strike" data-transition="doomsday" data-direction={direction < 0 ? "backward" : "forward"} aria-hidden="true">
      <div className="thunder-draw">
        <svg viewBox="0 0 1000 760" preserveAspectRatio="xMidYMid slice" focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path className="thunder-aura" d={bolt}/>
          <path className="thunder-forks" d={forks}/>
          <path className="thunder-bolt" d={bolt}/>
        </svg>
      </div>
      {playOnMount && <audio ref={audio} src="/thunder-strike.mp3" muted={!audible} preload="auto" hidden/>}
    </div>
  );
}
