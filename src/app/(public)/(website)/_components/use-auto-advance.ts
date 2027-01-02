import { type RefObject, useEffect, useRef, useState } from "react";

/**
 * Cycles through a short list while it is on screen. It pauses under the
 * pointer or keyboard focus, stops for good after an explicit choice, and
 * never starts for people who prefer reduced motion.
 */
export function useAutoAdvance(
  ref: RefObject<HTMLElement | null>,
  length: number,
  interval: number,
) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState(false);
  const held = useRef(false);
  const visible = useRef(false);

  useEffect(() => {
    const box = ref.current;
    if (!box || chosen) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hold = () => {
      held.current = true;
    };
    const release = () => {
      held.current = false;
    };
    const observer = new IntersectionObserver(
      entries => {
        visible.current = entries.at(-1)?.isIntersecting ?? false;
      },
      { threshold: 0.35 },
    );
    observer.observe(box);
    box.addEventListener("mouseenter", hold);
    box.addEventListener("focusin", hold);
    box.addEventListener("mouseleave", release);
    box.addEventListener("focusout", release);
    const timer = setInterval(() => {
      if (visible.current && !held.current)
        setIndex(current => (current + 1) % length);
    }, interval);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      box.removeEventListener("mouseenter", hold);
      box.removeEventListener("focusin", hold);
      box.removeEventListener("mouseleave", release);
      box.removeEventListener("focusout", release);
    };
  }, [ref, length, interval, chosen]);

  function choose(next: number) {
    setChosen(true);
    setIndex(next);
  }
  return { index, chosen, choose };
}
