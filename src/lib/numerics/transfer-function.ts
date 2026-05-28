/**
 * Operacje na transmitancjach LTI w postaci pole-zero-gain.
 *
 * Reprezentacja: G(s) = K · Π(s − z_i) / Π(s − p_j)
 *
 * Bieguny i zera są zespolone (każde z parą sprzężoną dla rzeczywistych
 * współczynników). Dla uproszczenia używamy reprezentacji jako
 * `Complex = { re: number, im: number }`.
 */

export type Complex = { re: number; im: number };

export type TransferFunction = {
  zeros: Complex[];
  poles: Complex[];
  gain: number;
};

export function complex(re: number, im = 0): Complex {
  return { re, im };
}

export function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}
export function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}
export function cMul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
export function cDiv(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}
export function cAbs(a: Complex): number {
  return Math.sqrt(a.re * a.re + a.im * a.im);
}
export function cArg(a: Complex): number {
  return Math.atan2(a.im, a.re);
}

/** Ewaluacja G(s) w punkcie zespolonym s. */
export function evalTF(tf: TransferFunction, s: Complex): Complex {
  let num: Complex = { re: tf.gain, im: 0 };
  for (const z of tf.zeros) num = cMul(num, cSub(s, z));
  let den: Complex = { re: 1, im: 0 };
  for (const p of tf.poles) den = cMul(den, cSub(s, p));
  return cDiv(num, den);
}

/** |G(jω)| i ∠G(jω) — odpowiedź częstotliwościowa. */
export function frequencyResponse(
  tf: TransferFunction,
  omega: number,
): { mag: number; phase: number } {
  const s: Complex = { re: 0, im: omega };
  const G = evalTF(tf, s);
  return { mag: cAbs(G), phase: cArg(G) };
}

/**
 * Odpowiedź skokowa układu w czasie. Dla transmitancji 2. rzędu z parą
 * sprzężonych biegunów wzór analityczny; dla ogólnej — używamy całkowania
 * numerycznego state-space realizacji.
 *
 * Tutaj prosta implementacja: zakładamy że TF jest właściwa (deg(N) <
 * deg(D)), realizujemy ją w postaci controllable canonical, całkujemy
 * Eulerem.
 */
export function stepResponse(
  tf: TransferFunction,
  T: number,
  dt: number,
  uStep = 1.0,
): { t: number; y: number }[] {
  // Polynomial coefficients z [z₁, z₂, ...] i [p₁, p₂, ...] (z, p mogą być
  // zespolone — wtedy parami sprzężonymi).
  const num = polyFromRoots(tf.zeros, tf.gain);
  const den = polyFromRoots(tf.poles, 1);
  const n = den.length - 1;
  if (n === 0) {
    // statyczna transmitancja
    return Array.from({ length: Math.ceil(T / dt) + 1 }, (_, i) => ({
      t: i * dt,
      y: (num[0] / den[0]) * uStep,
    }));
  }

  // controllable canonical form
  // dane: den = [a_n, a_{n-1}, ..., a_0] po normalizacji a_n = 1
  // controllable: A = [[0, 1, 0, ...], [0, 0, 1, ...], ..., [-a_0, -a_1, ..., -a_{n-1}]]
  // B = [[0], [0], ..., [1]], C = [b_0 - b_n a_0, ...] — zakładamy strict proper (b_n = 0)
  const aNorm = den.map((c) => c / den[0]);
  const bNorm = num.map((c) => c / den[0]);
  // pad bNorm do długości n+1
  while (bNorm.length < aNorm.length) bNorm.unshift(0);

  let state: number[] = new Array(n).fill(0);
  const samples: { t: number; y: number }[] = [];
  const steps = Math.ceil(T / dt);
  for (let i = 0; i <= steps; i++) {
    // wyjście C·x  (strict proper: y = b_0 x_1 + b_1 x_2 + ...; ale b indeksy zależą)
    // Dla strict proper TF z polynomial num = b_{n-1} s^{n-1} + ... + b_0 i
    // controllable form, C = [b_0, b_1, ..., b_{n-1}].
    // bNorm jest tu w porządku malejących potęg po pad: bNorm[i] = współczynnik s^{n-i}
    // Czyli C[k] = bNorm[n-k]
    let y = 0;
    for (let k = 0; k < n; k++) {
      y += (bNorm[n - k] ?? 0) * state[k];
    }
    samples.push({ t: i * dt, y });
    if (i === steps) break;
    // krok Eulera
    const dx: number[] = new Array(n).fill(0);
    for (let k = 0; k < n - 1; k++) dx[k] = state[k + 1];
    let last = 0;
    for (let k = 0; k < n; k++) last -= aNorm[n - k] * state[k];
    last += 1 * uStep; // B = e_n, input = uStep
    dx[n - 1] = last;
    for (let k = 0; k < n; k++) state[k] += dx[k] * dt;
  }
  return samples;
}

/** Wielomian = K · Π(s − r_i). Zwraca współczynniki [a_n, a_{n-1}, ..., a_0]. */
export function polyFromRoots(roots: Complex[], K: number): number[] {
  let coeffs: Complex[] = [{ re: K, im: 0 }]; // 1.0 (stała)
  for (const r of roots) {
    // mnożymy aktualny wielomian przez (s - r)
    const next: Complex[] = new Array(coeffs.length + 1)
      .fill(0)
      .map(() => ({ re: 0, im: 0 }));
    for (let i = 0; i < coeffs.length; i++) {
      // (s - r) ⊕ coeffs[i] = coeffs[i] (s^{deg+1}) - r*coeffs[i] (s^deg)
      next[i] = cAdd(next[i], coeffs[i]);
      next[i + 1] = cSub(next[i + 1], cMul(coeffs[i], r));
    }
    coeffs = next;
  }
  // Powinno być rzeczywiste (jeśli roots zawiera pary sprzężone) — bierzemy re.
  return coeffs.map((c) => c.re);
}
