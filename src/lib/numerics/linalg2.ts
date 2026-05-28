/**
 * Minimalna algebra liniowa dla macierzy 2×2 i wektorów 2D.
 *
 * Wystarcza do MPC na plant drugiego rzędu (mass-spring-damper) — pełne
 * solver-y QP i ARE z bibliotek byłyby przesadzone, a w 2D operacje są
 * tanie i przejrzyste pedagogicznie.
 */

export type Mat2 = readonly [readonly [number, number], readonly [number, number]];
export type Vec2 = readonly [number, number];

export const I2: Mat2 = [
  [1, 0],
  [0, 1],
];

export function add2(A: Mat2, B: Mat2): Mat2 {
  return [
    [A[0][0] + B[0][0], A[0][1] + B[0][1]],
    [A[1][0] + B[1][0], A[1][1] + B[1][1]],
  ];
}

export function sub2(A: Mat2, B: Mat2): Mat2 {
  return [
    [A[0][0] - B[0][0], A[0][1] - B[0][1]],
    [A[1][0] - B[1][0], A[1][1] - B[1][1]],
  ];
}

export function mul2(A: Mat2, B: Mat2): Mat2 {
  return [
    [
      A[0][0] * B[0][0] + A[0][1] * B[1][0],
      A[0][0] * B[0][1] + A[0][1] * B[1][1],
    ],
    [
      A[1][0] * B[0][0] + A[1][1] * B[1][0],
      A[1][0] * B[0][1] + A[1][1] * B[1][1],
    ],
  ];
}

export function transpose2(A: Mat2): Mat2 {
  return [
    [A[0][0], A[1][0]],
    [A[0][1], A[1][1]],
  ];
}

export function matVec2(A: Mat2, v: Vec2): Vec2 {
  return [
    A[0][0] * v[0] + A[0][1] * v[1],
    A[1][0] * v[0] + A[1][1] * v[1],
  ];
}

export function dot2(a: Vec2, b: Vec2): number {
  return a[0] * b[0] + a[1] * b[1];
}

export function scalarMul2(s: number, A: Mat2): Mat2 {
  return [
    [s * A[0][0], s * A[0][1]],
    [s * A[1][0], s * A[1][1]],
  ];
}

export function outer2(a: Vec2, b: Vec2): Mat2 {
  return [
    [a[0] * b[0], a[0] * b[1]],
    [a[1] * b[0], a[1] * b[1]],
  ];
}
