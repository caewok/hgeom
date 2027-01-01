/* globals

*/
"use strict";
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
/* eslint-disable no-multi-spaces */

/* Scalar kernels

No classes. Only numbers and (array, offset)

*/

/**
 * Multiply a row vector by a row-major 4x4 matrix: p • M.
 * @param {TypedArray} m      Matrix
 * @param {number} mo         Offset for start of matrix in array
 * @param {number} x          X coordinate
 * @param {number} y          Y coordinate
 * @param {number} z          Z coordinate
 * @param {number} w          W coordinate
 * @returns {number}
 */
export const mulX = (m, mo, x, y, z, w) => (x * m[mo]) + (y * m[mo + 4]) + (z * m[mo + 8]) + (w * m[mo + 12]);
export const mulY = (m, mo, x, y, z, w) => (x * m[mo + 1]) + (y * m[mo + 5]) + (z * m[mo + 9]) + (w * m[mo + 13]);
export const mulZ = (m, mo, x, y, z, w) => (x * m[mo + 2]) + (y * m[mo + 6]) + (z * m[mo + 10]) + (w * m[mo + 14]);
export const mulW = (m, mo, x, y, z, w) => (x * m[mo + 3]) + (y * m[mo + 7]) + (z * m[mo + 11]) + (w * m[mo + 15]);

/**
 * Transform a 3d homogenous point by a 4x4 matrix.
 * Transforms data in source array and stores in the destination array.
 * @param {TypedArray} m      Matrix
 * @param {number} mo         Offset for start of matrix in array
 * @param {TypedArray} src    Source array
 * @param {number} so         Start of the data (offset) in the source array
 */
export function transform(m, mo, src, so) {
  const x = src[so];
  const y = src[so + 1];
  const z = src[so + 2];
  const w = src[so + 3];
  src[so]     = mulX(m, mo, x, y, z, w);
  src[so + 1] = mulY(m, mo, x, y, z, w);
  src[so + 2] = mulZ(m, mo, x, y, z, w);
  src[so + 3] = mulW(m, mo, x, y, z, w);
}

/**
 * Transform an array of bulk 3d homogenous points, stored with stride 4.
 * @param {TypedArray} m      Matrix
 * @param {number} mo         Offset for start of matrix in array
 * @param {TypedArray} src    Source array
 * @param {number} so         Start of the data (offset) in the source array
 */
export function transformPoints(m, mo, src, so, n) {
  for (let i = 0; i < n; i++, so += 4) transform(m, mo, src, so);
}

// ----- NOTE: Add, subtract, multiply, divide ----- //

/**
 * Apply a function to multiple points.
 * @param {function} fn       Function to apply
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} n          Number of points
 */
export function applyMathOp(fn, n, a, ao, b, bo) {
  for ( let i = 0; i < n; i++, ao += 4, bo += 4) fn(a, ao, b, bo);
}

export function applySelfOp(fn, n, a, ao) {
  for ( let i = 0; i < n; i++, ao += 4) fn(a, ao);
}

export function applyScalarOp(fn, n, a, ao, c) {
  for ( let i = 0; i < n; i++, ao += 4) fn(a, ao, c);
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
  a[ao + 3] += b[bo + 3];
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
  a[ao + 3] -= b[bo + 3];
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
  a[ao + 3] *= b[bo + 3];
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
  a[ao + 3] /= b[bo + 3];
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
  a[ao + 3] *= c;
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
  a[ao + 3] = Math.min(a[ao + 3], b[bo + 3]);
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
  a[ao + 3] = Math.max(a[ao + 3], b[bo + 3]);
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
  a[ao + 3] = 1 / a[ao + 3];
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
  a[ao + 3] = Math.abs(a[ao + 3]);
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
  a[ao + 3] = Math.floor(a[ao + 3]);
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
  a[ao + 3] = Math.ceil(a[ao + 3]);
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
  a[ao + 3] = Math.round(a[ao + 3]);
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
  a[ao + 3] = Number(a[ao + 3].toFixed(places));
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
  a[ao + 3] = Math.sqrt(a[ao + 3]);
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
  return (a[ao] * b[bo]) + (a[ao + 1] * b[bo + 1]) + (a[ao + 2] * b[bo + 2]) + (a[ao + 3] * b[bo + 3]);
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
      && a[ao + 2] === b[bo + 2]
      && a[ao + 3] === b[bo + 3];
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
      && a[ao + 2].almostEqual(b[bo + 2], epsilon)
      && a[ao + 3].almostEqual(b[bo + 3], epsilon);
}

// ----- NOTE: Cartesian math ----- //

/**
 * Perspective divide this point to convert it to standard 3D Cartesian point p.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 */
export function euclideanNormalization(a, ao) {
  multiplyScalar(a, ao, a[ao + 3]);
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
  const w1 = a[ao + 3];
  const w2 = b[bo + 3];
  if ( w1 === w2 ) {
    add(a, ao, b, bo);
    a[ao + 3] = 1;
  } else {
    // GCD
    a[ao]     = (a[ao]     * w2) + (b[bo]     * w1);
    a[ao + 1] = (a[ao + 1] * w2) + (b[bo + 1] * w1);
    a[ao + 2] = (a[ao + 2] * w2) + (b[bo + 2] * w1);
    a[ao + 3] = w1 * w2;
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
  const w1 = a[ao + 3];
  const w2 = b[bo + 3];
  if ( w1 === w2 ) subtract(a, ao, b, bo);
  else {
    // GCD
    a[ao]     = (a[ao]     * w2) - (b[bo]     * w1);
    a[ao + 1] = (a[ao + 1] * w2) - (b[bo + 1] * w1);
    a[ao + 2] = (a[ao + 2] * w2) - (b[bo + 2] * w1);
    a[ao + 3] = 0;
  }
}

/**
 * Multiply a by a scalar, not multiplying w.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {number} c          Scalar
 */
export function cMultiplyScalar(a, ao, c) {
  const w = a[ao + 3];
  multiplyScalar(a, ao, c);
  a[ao + 3] = w;
}

/**
 * Divide a by a scalar, not multiplying w.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {number} c          Scalar
 */
export function cDivideScalar(a, ao, c) {
  const w = a[ao + 3];
  a[ao + 3] = w * c;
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
  // (x*x' + y*y' + z*z') / (w * w')
  const w1 = a[ao + 3];
  const w2 = b[bo + 3];
  let out = (a[ao] * b[bo]) + (a[ao + 1] * b[bo + 1]) + (a[ao + 2] * b[bo + 2]);
  out /= w1 * w2;
  return out;
}

/**
 * Is this point exactly equal to another, accounting for greatest common denominator.
 * Alternatively, call perspectiveDivide and equals.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array * @returns {number}
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @returns {boolean}
 */
export function cEquals(a, ao, b, bo) {
  const w1 = a[ao + 3];
  const w2 = b[bo + 3];
  if ( w1 === w2 ) return equals(a, ao, b, bo);
  if ( !(w1 && w2) ) return false; // A vector will never equal a point.
  return a[ao]     * w2 === b[bo]     * w1
      && a[ao + 1] * w2 === b[bo + 1] * w1
      && a[ao + 2] * w2 === b[bo + 2] * w1;
}

/**
 * Is this point almost equal to another, accounting for greatest common denominator.
 * Alternatively, call perspectiveDivide and equals.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array * @returns {number}
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {number} [epsilon=1e-06]
 * @returns {boolean}
 */
export function cAlmostEqual(a, ao, b, bo, epsilon = 1e-06) {
  const w1 = a[ao + 3];
  const w2 = b[bo + 3];
  if ( w1 === w2 ) return almostEqual(a, ao, b, bo);
  if ( !(w1 && w2) ) return false; // A vector will never equal a point.
  return (a[ao]     * w2).almostEqual(b[bo]     * w1, epsilon)
      && (a[ao + 1] * w2).almostEqual(b[bo + 1] * w1, epsilon)
      && (a[ao + 2] * w2).almostEqual(b[bo + 2] * w1, epsilon)
      && (a[ao + 3] * w2).almostEqual(b[bo + 3] * w1, epsilon);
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
  a[ao + 2] = Math.min(a[ao + 2] * w2 , b[bo + 2] * w1);
  a[ao + 3] = w1 * w2;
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
  a[ao + 2] = Math.max(a[ao + 2] * w2 , b[bo + 2] * w1);
  a[ao + 3] = w1 * w2;
}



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
  const w1 = a[ao + 3];
  const w2 = b[bo + 3];
  const invT = 1 - t;

  // Linearly interpolate the weights.
  const wT = (w1 * invT) + (w2 * t);

  // Rational interpolation for the coordinates.
  dst[dof]     = ((a[ao]     * w1 * invT) + (b[bo]     * w2 * t)) / wT;
  dst[dof + 1] = ((a[ao + 1] * w1 * invT) + (b[bo + 1] * w2 * t)) / wT;
  dst[dof + 2] = ((a[ao + 2] * w1 * invT) + (b[bo + 2] * w2 * t)) / wT;
  dst[dof + 3] = 1; // The result is normalized.
}

/**
 * Vector triple: a x (b x c) = (a•c)b - (a•b)c
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the c array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function vectorTriple(a, ao, b, bo, c, co, dst, dof) {
  const ax = a[ao], ay = a[ao + 1], az = a[ao + 2]; /* eslint-disable one-var */
  const bx = b[bo], by = b[bo + 1], bz = b[bo + 2]; /* eslint-disable one-var */
  const cx = c[co], cy = c[co + 1], cz = c[co + 2]; /* eslint-disable one-var */

  const ac = (ax * cx) + (ay * cy) + (az * cz);
  const ab = (ax * bx) + (ay * by) + (az * bz);

  dst[dof]     = (bx * ac) - (cx * ab);
  dst[dof + 1] = (by * ac) - (cy * ab);
  dst[dof + 2] = (bz * ac) - (cz * ab);
  dst[dof + 3] = 0;
}

/**
 * Scalar triple of three vectors a, b, c is a • (b x c).
 * In 3d, it is the volume of the parallelepiped defined by the three vectors.
 * In 3d, equals the determinant of the 3x3 matrix formed by the components of the three vectors.
 * Cyclic permutations remain unchanged: a • (b x c) = b • (c x a) = c • (a x b).
 * Switching any two vectors changes the sign: a • (b x c) = -a • (c x b).
 * In 3d, the product equals 0 if the three vectors are coplanar or two vectors are parallel.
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
  const ax = a[ao], ay = a[ao + 1], az = a[ao + 2]; /* eslint-disable one-var */
  const bx = b[bo], by = b[bo + 1], bz = b[bo + 2]; /* eslint-disable one-var */
  const cx = c[co], cy = c[co + 1], cz = c[co + 2];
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
 * Cross two vectors
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function cross3d(a, ao, b, bo, dst, dof) {
  const x = cross2d(a, ao, b, bo, 1, 2);
  const y = cross2d(a, ao, b, bo, 2, 0);
  const z = cross2d(a, ao, b, bo, 0, 1);
  dst[dof]     = x;
  dst[dof + 1] = y;
  dst[dof + 2] = z;
  dst[dof + 3] = 0;
}

/**
 * Determinant of a 3x3 submatrix formed by three points/vectors and three column indices.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the c array
 * @param {number} i          First axis index
 * @param {number} j          Second axis index
 * @param {number} k          Third axis index
 * @returns {number}
 */
export function det3d(a, ao, b, bo, c, co, i = 0, j = 1, k = 2) {
  return (a[ao + i] * cross2d(b, bo, c, co, j, k))
       - (a[ao + j] * cross2d(b, bo, c, co, i, k))
       + (a[ao + k] * cross2d(b, bo, c, co, i, j));
}

/**
 * Faster version of cross4d.
 * The six 2x2 minors of b,c are computed once and shared.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the b array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function cross4dShared(a, ao, b, bo, c, co, dst, dof) {
  const m01 = cross2d(b, bo, c, co, 0, 1);
  const m02 = cross2d(b, bo, c, co, 0, 2);
  const m03 = cross2d(b, bo, c, co, 0, 3);
  const m12 = cross2d(b, bo, c, co, 1, 2);
  const m13 = cross2d(b, bo, c, co, 1, 3);
  const m23 = cross2d(b, bo, c, co, 2, 3);
  const a0 = a[ao];
  const a1 = a[ao + 1];
  const a2 = a[ao + 2];
  const a3 = a[ao + 3];
  dst[dof]     =  (a1 * m23) - (a2 * m13) + (a3 * m12);
  dst[dof + 1] = -(a0 * m23) + (a2 * m03) - (a3 * m02);
  dst[dof + 2] =  (a0 * m13) - (a1 * m03) + (a3 * m01);
  dst[dof + 3] = -(a0 * m12) + (a1 * m02) - (a2 * m01);
}

/**
 * 4d cross of three points: the 4-vector orthogonal to a, b, and c.
 * For homogenous points, this is the plane through them: dst • p = 0.
 * @param {TypedArray} a      Point array
 * @param {number} ao         Offset for start of a in array
 * @param {TypedArray} b      Point array
 * @param {number} bo         Start of the data (offset) in the b array
 * @param {TypedArray} c      Point array
 * @param {number} co         Start of the data (offset) in the b array
 * @param {TypedArray} dst    Point array to store the result
 * @param {number} dof        Start of the data (offset) in the destination array
 */
export function cross4d(a, ao, b, bo, c, co, dst, dof) {
  const x =  det3d(a, ao, b, bo, c, co, 1, 2, 3);
  const y = -det3d(a, ao, b, bo, c, co, 0, 2, 3);
  const z =  det3d(a, ao, b, bo, c, co, 0, 1, 3);
  const w = -det3d(a, ao, b, bo, c, co, 0, 1, 2);
  dst[dof]     = x;
  dst[dof + 1] = y;
  dst[dof + 2] = z;
  dst[dof + 3] = w;
}

