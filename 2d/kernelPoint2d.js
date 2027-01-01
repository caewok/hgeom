/* globals

*/
"use strict";
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
/* eslint-disable no-multi-spaces */


/* Scalar kernels

No classes. Only numbers and (array, offset)

*/

/**
 * Multiply a row vector by a row-major 3x3 matrix: p • M.
 * @param {TypedArray} m      Matrix
 * @param {number} mo         Offset for start of matrix in array
 * @param {number} x          X coordinate
 * @param {number} y          Y coordinate
 * @param {number} w          W coordinate
 * @returns {number}
 */
export const mulX = (m, mo, x, y, w) => (x * m[mo]) + (y * m[mo + 3]) + (w * m[mo + 6]);
export const mulY = (m, mo, x, y, w) => (x * m[mo + 1]) + (y * m[mo + 4]) + (w * m[mo + 7]);
export const mulW = (m, mo, x, y, w) => (x * m[mo + 2]) + (y * m[mo + 5]) + (w * m[mo + 8]);

/**
 * Transform a 2d homogenous point by a 3x3 matrix.
 * Transforms data in source array and stores in the destination array.
 * @param {TypedArray} m      Matrix
 * @param {number} mo         Offset for start of matrix in array
 * @param {TypedArray} src    Source array
 * @param {number} so         Start of the data (offset) in the source array
 */
export function transform(m, mo, src, so) {
  const x = src[so];
  const y = src[so + 1];
  const w = src[so + 2];
  src[so]     = mulX(m, mo, x, y, w);
  src[so + 1] = mulY(m, mo, x, y, w);
  src[so + 2] = mulW(m, mo, x, y, w);
}

/**
 * Transform an array of bulk 2d homogenous points, stored with stride 3.
 * @param {TypedArray} m      Matrix
 * @param {number} mo         Offset for start of matrix in array
 * @param {TypedArray} src    Source array
 * @param {number} so         Start of the data (offset) in the source array
 * @param {number} n          Number of points
 */
export function transformPoints(m, mo, src, so, n) {
  for (let i = 0; i < n; i++, so += 3) transform(m, mo, src, so);
}


// ----- NOTE: Add, subtract, multiply, divide ----- //

/**
 * Apply a function to multiple points.
 * @param {function} fn       Function to apply
 * @param {number} n          Number of points
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} n          Number of points
 */
export function applyMathOp(fn, n, a, ao, b, bo) {
  for ( let i = 0; i < n; i++, ao += 3, bo += 3) fn(a, ao, b, bo);
}

export function applySelfOp(fn, n, a, ao) {
  for ( let i = 0; i < n; i++, ao += 3) fn(a, ao);
}

export function applyScalarOp(fn, n, a, ao, c) {
  for ( let i = 0; i < n; i++, ao += 3) fn(a, ao, c);
}

/**
 * Add b to a and store in a.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function add(a, ao, b, bo) {
  a[ao]     += b[bo];
  a[ao + 1] += b[bo + 1];
  a[ao + 2] += b[bo + 2];
}

/**
 * Subtract b to a and store in a.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function subtract(a, ao, b, bo) {
  a[ao]     -= b[bo];
  a[ao + 1] -= b[bo + 1];
  a[ao + 2] -= b[bo + 2];
}

/**
 * Multiply b times a and store in a.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function multiply(a, ao, b, bo) {
  a[ao]     *= b[bo];
  a[ao + 1] *= b[bo + 1];
  a[ao + 2] *= b[bo + 2];
}


/**
 * Divide b from a and store in a.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function divide(a, ao, b, bo) {
  a[ao]     /= b[bo];
  a[ao + 1] /= b[bo + 1];
  a[ao + 2] /= b[bo + 2];
}

/**
 * Take the min of this and another, element-wise, and store in a.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function min(a, ao, b, bo) {
  a[ao]     = Math.min(a[ao], b[bo]);
  a[ao + 1] = Math.min(a[ao + 1], b[bo + 1]);
  a[ao + 2] = Math.min(a[ao + 2], b[bo + 2]);
}

/**
 * Take the max of this and another, element-wise, and store in a.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function max(a, ao, b, bo) {
  a[ao]     = Math.max(a[ao], b[bo]);
  a[ao + 1] = Math.max(a[ao + 1], b[bo + 1]);
  a[ao + 2] = Math.max(a[ao + 2], b[bo + 2]);
}


// ----- NOTE: Scalar ----- //

/**
 * Multiply point by a scalar
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {number} c          Scalar
 */
export function multiplyScalar(a, ao, c) {
  a[ao]     *= c;
  a[ao + 1] *= c;
  a[ao + 2] *= c;
}

// ------ NOTE: Self math ops ----- //

/**
 * Invert point components.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function invert(a, ao) {
  a[ao]     = 1 / a[ao];
  a[ao + 1] = 1 / a[ao + 1];
  a[ao + 2] = 1 / a[ao + 2];
}

/**
 * Absolute value of point components.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function abs(a, ao) {
  a[ao]     = Math.abs(a[ao]);
  a[ao + 1] = Math.abs(a[ao + 1]);
  a[ao + 2] = Math.abs(a[ao + 2]);
}

/**
 * Floor of point components.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function floor(a, ao) {
  a[ao]     = Math.floor(a[ao]);
  a[ao + 1] = Math.floor(a[ao + 1]);
  a[ao + 2] = Math.floor(a[ao + 2]);
}

/**
 * Ceil of point components.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function ceil(a, ao) {
  a[ao]     = Math.ceil(a[ao]);
  a[ao + 1] = Math.ceil(a[ao + 1]);
  a[ao + 2] = Math.ceil(a[ao + 2]);
}

/**
 * Round point components.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function round(a, ao) {
  a[ao]     = Math.round(a[ao]);
  a[ao + 1] = Math.round(a[ao + 1]);
  a[ao + 2] = Math.round(a[ao + 2]);
}

/**
 * Round point components to specific number of decimals.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {number} places
 */
export function roundDecimals(a, ao, places) {
  a[ao]     = Number(a[ao].toFixed(places));
  a[ao + 1] = Number(a[ao + 1].toFixed(places));
  a[ao + 2] = Number(a[ao + 2].toFixed(places));
}

/**
 * Square root of point components.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function squareRoot(a, ao) {
  a[ao]     = Math.sqrt(a[ao]);
  a[ao + 1] = Math.sqrt(a[ao + 1]);
  a[ao + 2] = Math.sqrt(a[ao + 2]);
}

// ----- NOTE: Dot, Magnitude and normalize ----- //

// dotSelf = dot(a, a)
// magnitudeSquared = dotSelf
// magnitude = sqrt(dotSelf)
// normalize = 1 / magnitude

/**
 * Dot product of two points
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @returns {number}
 */
export function dot(a, ao, b, bo) {
  return (a[ao] * b[bo]) + (a[ao + 1] * b[bo + 1]) + (a[ao + 2] * b[bo + 2]);
}

/**
 * Normalize point
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function normalize(a, ao) {
  const s = 1 / Math.sqrt(dot(a, ao, a, ao));
  return multiplyScalar(a, ao, s);
}

// ----- NOTE: Equality ------ //

/**
 * Are two points equal?
 * Does not test for GCD of the w coordinate.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @returns {boolean}
 */
export function equals(a, ao, b, bo) {
  return a[ao]     === b[bo]
      && a[ao + 1] === b[bo + 1]
      && a[ao + 2] === b[bo + 2];
}

/**
 * Are two points almost equal?
 * Does not test for GCD of the w coordinate.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} [epsilon=1e-06]
 * @returns {boolean}
 */
export function almostEqual(a, ao, b, bo, epsilon = 1e-06) {
  return a[ao].almostEqual(b[bo], epsilon)
      && a[ao + 1].almostEqual(b[bo + 1], epsilon)
      && a[ao + 2].almostEqual(b[bo + 2], epsilon);
}

// ----- NOTE: Cartesian math ----- //

/**
 * Perspective divide this point to convert it to standard 2D Cartesian point p.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function euclideanNormalization(a, ao) {
  const w = a[ao + 2];
  multiplyScalar(a, ao, w);
}

/**
 * Add b to a and store in a.
 * If w > 1, adjusts points to greatest common denominator.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function cAdd(a, ao, b, bo) {
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  if ( w1 === w2 ) {
    add(a, ao, b, bo);
    a[ao + 2] = 1;
  } else {
    // GCD
    a[ao]     = (a[ao]     * w2) + (b[bo]     * w1);
    a[ao + 1] = (a[ao + 1] * w2) + (b[bo + 1] * w1);
    a[ao + 2] = w1 * w2;
  }
}

/**
 * Subtract b from a and store in a.
 * If w > 1, adjusts points to greatest common denominator.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function cSubtract(a, ao, b, bo) {
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  if ( w1 === w2 ) subtract(a, ao, b, bo);
  else {
    // GCD
    a[ao]     = (a[ao]     * w2) - (b[bo]     * w1);
    a[ao + 1] = (a[ao + 1] * w2) - (b[bo + 1] * w1);
    a[ao + 2] = 0;
  }
}

/**
 * Multiply a by a scalar, not multiplying w.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {number} c          Scalar
 */
export function cMultiplyScalar(a, ao, c) {
  const w = a[ao + 2];
  multiplyScalar(a, ao, c);
  a[ao + 2] = w;
}

/**
 * Divide a by a scalar, not multiplying w.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {number} c          Scalar
 */
export function cDivideScalar(a, ao, c) {
  const w = a[ao + 2];
  a[ao + 2] = w * c;
}

/**
 * Cartesian dot product.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @returns {number}
 */
export function cDot(a, ao, b, bo) {
  // (x*x' + y*y') / (w * w')
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  let out = (a[ao] * b[bo]) + (a[ao + 1] * b[bo + 1]);
  out /= w1 * w2;
  return out;
}

/**
 * Is this point exactly equal to another, accounting for greatest common denominator.
 * Alternatively, call perspectiveDivide and equals.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @returns {boolean}
 */
export function cEquals(a, ao, b, bo) {
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  if ( w1 === w2 ) return equals(a, ao, b, bo);
  if ( !(w1 && w2) ) return false; // A vector will never equal a point.
  return a[ao]     * w2 === b[bo]     * w1
      && a[ao + 1] * w2 === b[bo + 1] * w1;
}

/**
 * Is this point almost equal to another, accounting for greatest common denominator.
 * Alternatively, call perspectiveDivide and equals.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} [epsilon=1e-06]
 * @returns {boolean}
 */
export function cAlmostEqual(a, ao, b, bo, epsilon = 1e-06) {
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  if ( w1 === w2 ) return almostEqual(a, ao, b, bo);
  if ( !(w1 && w2) ) return false; // A vector will never equal a point.
  return (a[ao]     * w2).almostEqual(b[bo]     * w1, epsilon)
      && (a[ao + 1] * w2).almostEqual(b[bo + 1] * w1, epsilon);
}

/**
 * Take the min of this and another in terms of x, y, and z.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function cMin(a, ao, b, bo) {
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  if ( w1 === w2 ) return min(a, ao, b, bo);

  // If either w is negative, multiply through so the signs are correct.
  if ( w1 < 0 ) { cMultiplyScalar(a, ao, -1); w1 *= -1; }
  if ( w2 < 0 ) { cMultiplyScalar(a, ao, -1); w2 *= -1; }

  // Now the ws should both be positive, so use GCD to compare.
  a[ao]     = Math.min(a[ao] * w2, b[bo] * w1);
  a[ao + 1] = Math.min(a[ao + 1] * w2 , b[bo + 1] * w1);
  a[ao + 2] = w1 * w2;
}

/**
 * Take the max of this and another in terms of x, y, and z.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 */
export function cMax(a, ao, b, bo) {
  let w1 = a[ao + 2];
  let w2 = b[bo + 2];
  if ( w1 === w2 ) return max(a, ao, b, bo);

  // If either w is negative, multiply through so the signs are correct.
  if ( w1 < 0 ) { cMultiplyScalar(a, ao, -1); w1 *= -1; }
  if ( w2 < 0 ) { cMultiplyScalar(a, ao, -1); w2 *= -1; }

  // Now the ws should both be positive, so use GCD to compare.
  a[ao]     = Math.max(a[ao] * w2, b[bo] * w1);
  a[ao + 1] = Math.max(a[ao + 1] * w2 , b[bo + 1] * w1);
  a[ao + 2] = w1 * w2;
}

// [1, 2, -3] = [-1/3, -2/3, 1] ~ [-1, -2, 3] ~ [-6, -4, 6]
// [2, 4, 2] = [1, 2, 1]        ~ [2, 4, 2]   ~ [12, 24, 6]


// ----- NOTE: Static math ----- //

/**
 * Interpolate between this geometry and another by a parameter t.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} t          Value, typically between 0 and 1
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Offset for start in dst
 */
export function lerpProject(a, ao, b, bo, t, dst, dof) {
  const w1 = a[ao + 2];
  const w2 = b[bo + 2];
  const invT = 1 - t;

  // Linearly interpolate the weights.
  const wT = (w1 * invT) + (w2 * t);

  // Rational interpolation for the coordinates.
  dst[dof]     = ((a[ao]     * w1 * invT) + (b[bo]     * w2 * t)) / wT;
  dst[dof + 1] = ((a[ao + 1] * w1 * invT) + (b[bo + 1] * w2 * t)) / wT;
  dst[dof + 2] = 1; // The result is normalized.
}

/**
 * Scalar triple of three homogenous points.
 * Scalar triple of three vectors a, b, c is a • (b x c).
 * In 2d, equals the determinant of the 2x2 matrix formed by the two vectors.
 * Cyclic permutations remain unchanged: a • (b × c) = b • (c × a) = c • (a × b).
 * Switching any two vectors changes the sign: a • (b × c) = -a • (c × b).
 * In 2d, the product equals 0 if the two vectors are parallel.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the c array
 * @returns {number}
 */
export function scalarTriple(a, ao, b, bo, c, co) {
  // Vectors, so w should be 0 and is ignored here.
  const ax = a[ao], ay = a[ao + 1], az = a[ao + 2]; /* eslint-disable-line one-var */
  const bx = b[bo], by = b[bo + 1], bz = b[bo + 2]; /* eslint-disable-line one-var */
  const cx = c[bo], cy = c[co + 1], cz = c[co + 2]; /* eslint-disable-line one-var */
  return (ax * ((by * cz) - (bz * cy)))
       - (ay * ((bx * cz) - (bz * cx)))
       + (az * ((bx * cy) - (by * cx)));
}

/**
 * Cross two axes of two points
 * E.g., p1.x * p2.y - p2.x * p1.y or equally, p1.x * p2.y - p1.y * p2.x.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} idx1       First axis
 * @param {number} idx2       Second axis
 * @returns {number}
 */
export function cross2d(a, ao, b, bo, idx1 = 0, idx2 = 1) {
  return (a[ao + idx1] * b[bo + idx2]) - (a[ao + idx2] * b[bo + idx1]);
}

/**
 * Determinant of a 2x2 submatrix formed by two points/vectors and two column indices.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} i          First axis index
 * @param {number} j          Second axis index
 * @returns {number}
 */
export function det2d(a, ao, b, bo, i, j) {
  return (a[ao + i] * b[bo + j]) - (a[ao + j] * b[bo + i]);
}

/**
 * Generalized cross product of two homogenous 2d points, stored in dst.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function cross(a, ao, b, bo, dst, dof) {
  const x = cross2d(a, ao, b, bo, 1, 2);
  const y = cross2d(a, ao, b, bo, 2, 0);
  const w = cross2d(a, ao, b, bo, 0, 1);
  dst[dof] = x;
  dst[dof + 1] = y;
  dst[dof + 2] = w;
}

/**
 * Cross three homogenous vectors or points.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the c array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function cross4d(a, ao, b, bo, c, co, dst, dof) {
  const x =  det2d(a, ao, b, bo, 1, 2);
  const y = -det2d(a, ao, b, bo, 0, 2);
  const w = -det2d(a, ao, b, bo, 0, 1);
  dst[dof]     = x;
  dst[dof + 1] = y;
  dst[dof + 2] = w;
}

/**
 * Cross product of two vectors (result is perpendicular).
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function cross2dResult(a, ao, b, bo, dst, dof) {
  dst[dof]     = 0;
  dst[dof + 1] = 0;
  dst[dof + 2] = cross2d(a, ao, b, bo, 0, 1);
}

/**
 * Scalar triple of three vectors a, b, c is a • (b x c).
 * In 2d, this is the determinant of the 2x3 matrix.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the c array
 * @returns {number}
 */
export function scalarTriple3(a, ao, b, bo, c, co) {
  const ax = a[ao], ay = a[ao + 1], aw = a[ao + 2]; /* eslint-disable-line one-var */
  const bx = b[bo], by = b[bo + 1], bw = b[bo + 2]; /* eslint-disable-line one-var */
  const cx = c[co], cy = c[co + 1], cw = c[co + 2]; /* eslint-disable-line one-var */

  // Volume of parallelepiped in 3D (x, y, w)
  return (ax * ((by * cw) - (bw * cy)))
       - (ay * ((bx * cw) - (bw * cx)))
       + (aw * ((bx * cy) - (by * cx)));
}
