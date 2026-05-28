import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function deg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function clamp(x: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, x));
}

export function wrapToPi(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/**
 * Zaokrąglenie do 2 miejsc po przecinku — używaj zawsze przed zapisaniem
 * współrzędnej do atrybutu SVG, który mógłby się różnić bitowo między
 * SSR (Node) a klientem (V8). Patrz CLAUDE.md § 6.1.
 */
export function r2(n: number): number {
  return Math.round(n * 100) / 100;
}
