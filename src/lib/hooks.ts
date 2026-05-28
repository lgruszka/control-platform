"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Zwraca `true` dopiero po pierwszym mount na kliencie. Służy do bramkowania
 * komputacji, które mogą zwrócić różne wartości na serwerze i w przeglądarce
 * (np. `performance.now()`, `Math.random()`, ostatnie bity Math.cos/sin),
 * i w ten sposób zapobiega hydration mismatch.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/**
 * Wywołuje `callback(dt)` na każdym kroku rAF gdy `running === true`.
 * `dt` w sekundach, clipowane do 0.1 s (żeby symulacja nie skoczyła
 * po powrocie z nieaktywnej karty). Najnowszy callback jest zawsze
 * używany — nie trzeba odbudowywać efektu, gdy zmienia się closure.
 */
export function useAnimationFrame(
  callback: (dt: number) => void,
  running: boolean,
): void {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last === 0 ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      cbRef.current(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
