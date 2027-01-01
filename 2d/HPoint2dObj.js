/* globals

*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import * as Point2dUtils from "./kernelPoint2d.js";
import { EPSILON } from "../const.js";
import { snapToInteger } from "../util.js";

export class HPoint2dObj {

  /** @type {number} */
  _x = 0;

  /** @type {number} */
  _y = 0;

  /** @type {number} */
  _w = 1;

  /** @type {number} */
  get x() { return this._x / (this._w || 1); }

  /** @type {number} */
  get y() { return this._y / (this._w || 1); }

  /** @type {number} */
  get w() { return this._w; }

  /** @type {number} */
  set x(value) { this._x = value * (this._w || 1); }

  /** @type {number} */
  set y(value) { this._y = value * (this._w || 1); }

  /** @type {number} */
  set w(value) { this._w = value; }

  // ----- NOTE: Iterator ----- //

  /**
   * Iterator: x then y.
   */
  [Symbol.iterator]() {
    const keys = ["x", "y"];
    const data = this;
    let index = 0;
    return {
      next() {
        if ( index < 2 ) return {
          value: data[keys[index++]],
          done: false };
        else return { done: true };
      }
    };
  }

  // ----- NOTE: Boolean tests ----- //

  /** @type {boolean} */
  get isNormalizedEuclidean() { return this._w === 1 || this._w === 0; }

  /** @type {boolean} */
  get isNormalizedSpherical() { return this.magnitudeSquared() === 1; }

  /** @type {boolean} */
  get isVector() { return this._w === 0; }

  // ----- NOTE: Copying and cloning ----- //

  /**
   * Set all values for this point.
   * @param {number} x
   * @param {number} y
   * @param {number} [w=1]
   * @returns {this}
   */
  set(x, y, w = 1) {
    this._x = x;
    this._y = y;
    this._w = w;
    return this;
  }

  /**
   * Create a new point with the same values as this.
   * @param {HPoint2dObj} [out]     Object in which to store the cloned values
   * @returns {HPoint2dObj} The out object
   */
  clone(out) {
    out ||= new this.constructor();
    out._x = this._x;
    out._y = this._y;
    out._w = this._w;
    return out;
  }

  /**
   * Copy values from another point to this one.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  copyFrom(other) {
    this._x = other._x;
    this._y = other._y;
    this._w = other._w;
    return this;
  }

  /**
   * String key, rounding to given number of decimals.
   * Useful for sets.
   * Does not perspective divide, which you may want to do first.
   * @param {number} [places=6]   Number of decimals
   * @returns {number}
   */
  stringKey(places = 6) {
    return `${this._x.toFixed(places)},${this._y.toFixed(places)},${this._w.toFixed(places)}`;
  }

  /**
   * Invert a string key.
   * @param {string}
   * @param {HPoint2dObj} [out]    The new point to copy to.
   * @returns {HPoint2dObj}
   */
  static invertStringKey(str, out) {
    out ??= new this();
    const [xStr, yStr, wStr] = str.split(",");
    return out.set(Number(xStr) || 0, Number(yStr) || 0, Number(wStr) || 0);
  }

  // ----- NOTE: Static factory methods ----- //

  /**
   * Create a new point object.
   * @param {number} x
   * @param {number} y
   * @param {number} [w=1]
   * @returns {HPoint2dObj}
   */
  static build(x, y, w = 1) {
    const out = new this();
    out._x = x;
    out._y = y;
    out._w = w;
    return out;
  }

  /**
   * Create multiple point objects.
   * @number {opts}
   * @returns {HPoint2dObj[]}
   */
  static createN(n) {
    const out = new Array(n);
    for ( let i = 0; i < n; i += 1 ) out[i] = new this();
    return out;
  }

  /**
   * Create a new point.
   * @param {number} x
   * @param {number} y
   * @returns {HPoint2dObj}
   */
  static buildPoint(x, y) {
    const out = new this();
    out._x = x;
    out._y = y;
    out._w = 1;
    return out;
  }

  /**
   * Create a new vector.
   * @param {number} x
   * @param {number} y
   * @returns {HPoint2dObj}
   */
  static buildVector(x, y) {
    const out = new this();
    out._x = x;
    out._y = y;
    out._w = 0;
    return out;
  }

  /**
   * Construct a HPoint2dObj from any object that has x, y, z properties.
   * @param {object} obj
   * @returns {HPoint2dObj}
   */
  static fromObject(obj) {
    const out = new this();
    out._x = obj._x ?? obj.x ?? 0;
    out._y = obj._y ?? obj.y ?? 0;
    out._w = obj._w ?? obj.w ?? 1;
    return out;
  }

  /**
   * Construct the point at a given distance and angle from the origin point.
   * In FoundryVTT, same as Ray.fromAngle.
   * @param {HPoint2dObj} origin      Starting point; perspective divide will be applied.
   * @param {number} radians          Angle to move from the starting point in XY plane
   * @param {number} distance         Distance to travel along XY direction
   * @param {HPoint2dObj} [out]
   * @returns {HPoint2dObj} Coordinates of point that lies XY distance away from origin along angle.
   */
  static fromAngle(origin, radians, distance, out) {
    const dx = Math.cos(radians);
    const dy = Math.sin(radians);
    out ??= new this();
    out.set(dx * distance, dy * distance, 1);
    origin.perspectiveDivide();
    return out.add(origin);
  }

  /**
   * Midpoint of two homogenous points.
   * This is the exact midpoint. To get the centroid of 2+ points (weighted by w), add them.
   * Will perspective divide a and b.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @param {HPoint2dObj} [out]
   * @returns {HPoint2dObj} Out or a new point
   */
  static midPoint(a, b, out) {
    out ??= new this();
    if ( a.w !== b.w ) {
      a.perspectiveDivide();
      b.perspectiveDivide();
    }
    return a.clone(out).add(b); // Adding two points with equal w gives midpoint.
  }

  /**
   * Vector triple for homogenous points: a x (b x c) = (a•c)b - (a•b)c
   * @param {HPoint2dObj} a              Point
   * @param {HPoint2dObj} b              Point
   * @param {HPoint2dObj} c              Point
   * @param {HPoint2dObj} [out]
   * @returns {HPoint2dObj} The out point
   */
  static vectorTriple(a, b, c, out) {
    out ??= new this();
    const ac = (a._x * c._x) + (a._y * c._y) + (a._z * c._z);
    const ab = (a._x * b._x) + (a._y * b._y) + (a._z * b._z);
    out.set(
      (b._x * ac) - (c._x * ab),
      (b._y * ac) - (c._y * ab),
      (b._z * ac) - (c._z * ab),
    );
    return out;
  }

  // ----- NOTE: Basic fills ----- //

  /**
   * Zero the values
   * @returns {this}
   */
  zero() {
    this._x = 0;
    this._y = 0;
    this._w = 0;
    return this;
  }

  /**
   * Set every value to 1
   * @returns {this}
   */
  ones() {
    this._x = 1;
    this._y = 1;
    this._w = 1;
    return this;
  }

  /**
   * Set to random values between [min, max)
   * @param {number} min
   * @param {number} max
   * @returns {this}
   */
  random(min = 0, max = 1) {
    const scale = (max - min) + min;
    this._x = Math.random() * scale;
    this._y = Math.random() * scale;
    this._w = 1;
    return this;
  }

  /**
   * Transform point by matrix.
   * @param {TypedArray} m      3x3 Matrix
   * @param {number} mo         Offset designating start of matrix data
   * @returns {this}
   */
  transform(m, mo = 0) {
    const { _x, _y, _w } = this;
    const nx = Point2dUtils.mulX(m, mo, _x, _y, _w);
    const ny = Point2dUtils.mulY(m, mo, _x, _y, _w);
    const nw = Point2dUtils.mulW(m, mo, _x, _y, _w);
    this._x = nx;
    this._y = ny;
    this._w = nw;
    return this;
  }

  // ----- NOTE: Equality ----- //

  /**
   * Is this point exactly equal to another?
   * @param {HPoint2dObj} other
   * @returns {boolean}
   */
  equals(other) {
    if ( this._x !== other._x ) return false;
    if ( this._y !== other._y ) return false;
    if ( this._w !== other._w ) return false;
    return true;
  }

  /**
   * Is this point almost equal to another?
   * @param {HPoint2dObj} other
   * @param {number} [epsilon]
   * @returns {boolean}
   */
  almostEquals(other, epsilon = EPSILON) {
    if ( !this._x.almostEquals(other._x, epsilon) ) return false;
    if ( !this._y.almostEquals(other._y, epsilon) ) return false;
    if ( !this._w.almostEquals(other._w, epsilon) ) return false;
    return true;
  }

  // ----- NOTE: Basic math operations ----- //

  /**
   * Add other point to this.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  add(other) {
    this._x += other._x;
    this._y += other._y;
    this._w += other._w;
    return this;
  }

  /**
   * Subtract other point from this.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  subtract(other) {
    this._x -= other._x;
    this._y -= other._y;
    this._w -= other._w;
    return this;
  }

  /**
   * Multiply other point with this.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  multiply(other) {
    this._x *= other._x;
    this._y *= other._y;
    this._w *= other._w;
    return this;
  }

  /**
   * Divide other point with this.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  divide(other) {
    this._x /= other._x;
    this._y /= other._y;
    this._w /= other._w;
    return this;
  }

  /**
   * Multiply this by scalar.
   * @param {number} c
   * @returns {this}
   */
  multiplyScalar(c) {
    this._x *= c;
    this._y *= c;
    this._w *= c;
    return this;
  }

  /**
   * Take the min of this and another, element-wise, and store in a.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  min(other) {
    this._x = Math.min(this._x, other._x);
    this._y = Math.min(this._y, other._y);
    this._w = Math.min(this._w, other._w);
    return this;
  }

  /**
   * Take the max of this and another, element-wise, and store in a.
   * @param {HPoint2dObj} other
   * @returns {this}
   */
  max(other) {
    this._x = Math.max(this._x, other._x);
    this._y = Math.max(this._y, other._y);
    this._w = Math.max(this._w, other._w);
    return this;
  }


  // ------ NOTE: Self math ops ----- //

  /**
   * Invert this point coordinates
   * @returns {this}
   */
  invert() {
    this._x = 1 / this._x;
    this._y = 1 / this._y;
    this._w = 1 / this._w;
    return this;
  }

  /**
   * Absolute value of this point.
   * @returns {this}
   */
  abs() {
    this._x = Math.abs(this._x);
    this._y = Math.abs(this._y);
    this._w = Math.abs(this._w);
    return this;
  }

  /**
   * Floor of this point.
   * @returns {this}
   */
  floor() {
    this._x = Math.floor(this._x);
    this._y = Math.floor(this._y);
    this._w = Math.floor(this._w);
    return this;
  }

  /**
   * Ceil of this point.
   * @returns {this}
   */
  ceil() {
    this._x = Math.ceil(this._x);
    this._y = Math.ceil(this._y);
    this._w = Math.ceil(this._w);
    return this;
  }

  /**
   * Round this point.
   * Note that it rounds w, which could significantly change the point value.
   * @returns {this}
   */
  round() {
    this._x = Math.round(this._x);
    this._y = Math.round(this._y);
    this._w = Math.round(this._w);
    return this;
  }

  /**
   * Round to specific decimal place.
   * Note that it rounds w, which could significantly change the point value.
   * @param {number} [places = 0]
   * @returns {this}
   */
  roundDecimals(places = 0) {
    this._x = Number(this._x.toFixed(places));
    this._y = Number(this._y.toFixed(places));
    this._w = Number(this._w.toFixed(places));
    return this;
  }

  /**
   * Test if values are finite.
   * @returns {boolean}
   */
  isFinite() {
    if ( !Number.isFinite(this._x) ) return false;
    if ( !Number.isFinite(this._y) ) return false;
    if ( !Number.isFinite(this._w) ) return false;
    return true;
  }

  /**
   * Force values to be finite. Any values above/below max/min will be ceiling/floored.
   * @param {number} min = -1e06      Value for negative ∞
   * @param {number} max = 1e06       Value for positive ∞
   * @returns {this}
   */
  makeFinite(min = -1e06, max = 1e06) {
    this._x = Math.min(this._x, max);
    this._x = Math.max(this._x, min);

    this._y = Math.min(this._y, max);
    this._y = Math.max(this._y, min);

    this._w = Math.min(this._w, max);
    this._w = Math.max(this._w, min);
    return this;
  }

  /**
   * Force values very close to an integer to that integer. Otherwise number is not touched.
   * @param {number} [epsilon]
   * @returns {this}
   */
  snapToInteger(epsilon = EPSILON) {
    this._x = snapToInteger(this._x, epsilon);
    this._y = snapToInteger(this._y, epsilon);
    this._w = snapToInteger(this._w, epsilon);
    return this;
  }

  /**
   * Square root of this point.
   * @returns {this}
   */
  squareRoot() {
    this._x = Math.sqrt(this._x);
    this._y = Math.sqrt(this._y);
    this._w = Math.sqrt(this._w);
    return this;
  }

  // ----- NOTE: Dot, magnitude, normalize ----- //

  /**
   * Dot product of this with another.
   * @param {HPoint2dObj} other
   * @returns {number}
   */
  dot(other) { return (this._x * other._x) + (this._y * other._y) + (this._w * other._w); }

  /**
   * Magnitude squared (length squared) of this point.
   * @returns {number}
   */
  magnitudeSquared() { return this.dot(this); }

  /**
   * Magnitude (length) of this point.
   * @returns {number}
   */
  magnitude() { return Math.sqrt(this.magnitudeSquared()); }

  /**
   * Normalize this point.
   * @returns {this}
   */
  normalize() { return this.multiplyScalar(1 / this.magnitude()); }

  /**
   * Perspective divide this point to convert it to standard 2D Cartesian point p.
   * @returns {this} This point with w set to 1.
   */
  perspectiveDivide() {
    if ( this.isNormalizedEuclidean ) return this;
    return this.multiplyScalar(1 / this._w);
  }

  euclideanNormalization() {
    if ( this.isNormalizedEuclidean ) return this;
    return this.multiplyScalar(1 / this._w);
  }

  /**
   * Spherical normalization.
   * @returns {this}
   */
  sphericalNormalization() {
    if ( this.isNormalizedSpherical ) return this;
    return this.normalize();
  }

  // ----- NOTE: Static math ----- //

  /**
   * Cross two axes of two points.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @param {string} [idx1="x"]        First axis
   * @param {string} [idx2="y"]        Second axis
   * @returns {number}
   */
  static cross2d(a, b, idx1 = "_x", idx2 = "_y") {
    return (a[idx1] * b[idx2]) - (a[idx2] * b[idx1]);
  }

  /**
   * Scalar triple of three points.
   * Scalar triple of three vectors a, b, c is a • (b x c).
   * In 3d, it is the volume of the parallelepiped defined by the three vectors.
   * In 3d, equals the determinant of the 3x3 matrix formed by the components of the three vectors.
   * Cyclic permutations remain unchanged: a • (b x c) = b • (c x a) = c • (a x b).
   * Switching any two vectors changes the sign: a • (b x c) = -a • (c x b).
   * In 3d, the product equals 0 if the three vectors are coplanar or two vectors are parallel.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @param {HPoint2dObj} c
   * @returns {number}
   */
  static scalarTriple(a, b, c) {
    return (a._x * ((b._y * c._z) - (b._z * c._y)))
         - (a._y * ((b._x * c._z) - (b._z * c._x)))
         + (a._z * ((b._x * c._y) - (b._y * c._x)));
  }

  /**
   * Orientation of a vector with regard to another vector.
   * 2d cross product indicates orientation of a vector: ax*by - ay*bx
   * • C > 0: b is "left", CCW
   * • C < 0: b is "right", CW
   * • C = 0: vectors are parallel, antiparallel, or orthogonal
   * If C = 0, dot product distinguishes parallel from anti-parallel: D = ax*bx + ay*by
   * • D > 0: vectors are parallel; point in the same general direction
   * • D < 0: vectors are anti-parallel; point in opposite directions
   * • D = 0: vectors are perpendicular
   * angle between is cos-1(a•b / |a|•|b|) where || is magnitude
   *
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @returns {number}
   */
  static orientVectors(a, b) {
    return -this.cross2d(a, b);
  }

  /**
   * Same as orientVectors but for three points.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @param {HPoint2dObj} c
   * @returns {number}
   */
  static orientPoints(a, b, c) {
    return -this.scalarTriple(a, b, c);
  }

  /**
   * Interpolate between this geometry and another by a parameter t.
   * @param {HPoint2dObj} a       A point along the line
   * @param {HPoint2dObj} b       The other point along the line
   * @param {number} t        Value, typically between 0 and 1
   * @param {HPoint2dObj} [out]   Where to store the result
   * @returns {HPoint2dObj}
   */
  static lerpProject(a, b, t, out) {
    out ||= new this();
    const w1 = a.w;
    const w2 = b.w;
    const invT = 1 - t;

    const wT = (w1 * invT) + (w2 * t);

    out._x = ((a._x * w1 * invT) + (b._x * w2 * t)) / wT;
    out._y = ((a._y * w1 * invT) + (b._y * w2 * t)) / wT;
    out._w = 1;
    return out;
  }

  /**
   * Distance squared between two points.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @returns {number}
   */
  static distanceSquaredBetween(a, b) { return a.dot(b); }

  /**
   * Distance between two points.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @returns {number}
   */
  static distanceBetween(a, b) { return Math.sqrt(a.dot(b)); }

  /**
   * Calculate the angle (in radians) formed by three points, a|b|c, where b is the vertex.
   * Presumes a|b and b|c have lengths > 0.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @param {HPoint2dObj} c
   * @param {object} [opts]
   * @param {boolean} [opts.clockwiseAngle]  If true, return the clockwise angle.
   * @returns {number}
   */
  static angleBetween(a, b, c, { clockwiseAngle = false } = {}) {
    // See https://mathsathome.com/angle-between-two-vectors/
    const ba = a.clone(scratch[0]).cSubtract(b);
    const bc = c.clone(scratch[1]).cSubtract(b);

    // Use atan2 instead of acos for numerical stability.
    // We know ba and bc are vectors, so use ._ accessors.
    const angle1 = Math.atan2(ba._y, ba._x);
    const angle2 = Math.atan2(bc._y, bc._x);
    let angle = Math.abs(angle1 - angle2);
    if ( angle > Math.PI ) angle = (2 * Math.PI) - angle;
    if ( clockwiseAngle && this.orientVectors(ba, bc) > 0 ) angle = (Math.PI * 2) - angle;
    return angle;
  }

}

/* Scratch points
1. No await or yield between filling a scratch object and finishing with it.
2. Never return a scratch object or store it in a field, a closure or a promise.
   Return numbers, or write into a caller-provided out.
   If an async function needs a point across an await, copy it into an object it owns first.
3. Beware re-entrancy. Synchronous code can still interleave if your function calls something
   that calls back into code using the same scratch while you hold it.
   Examples: a sort comparator, an event or Hooks.call handler (synchronous in Foundry),
   a getter or Proxy, or recursion. Keep calls to unknown code outside the span where you hold the scratch.
   Also give each function its own scratch rather than sharing one across functions.
4. Arena marks need the same discipline. The mark/release pattern is safe inside a synchronous scope,
   such as try/finally. Don’t let a scope contain an await,
   or another task can allocate and release in between and corrupt your offsets.
*/
const scratch = HPoint2dObj.createN(5);

// Add special constants.
HPoint2dObj.ZERO_POINT = HPoint2dObj.buildPoint(0, 0);
HPoint2dObj.ZERO_VECTOR = HPoint2dObj.buildVector(0, 0);
Object.freeze(HPoint2dObj.ZERO_POINT);
Object.freeze(HPoint2dObj.ZERO_VECTOR);

