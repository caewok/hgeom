/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import * as Point2dUtils from "./kernelPoint2d.js";
import { EPSILON } from "../const.js";
import { snapToInteger } from "../util.js";

export class HPoint2d {

  static STRIDE = 3; // For x, y, w.

  /** @type {number} */
  _offset = 0;

  /** @type {TypedArray|[]} */
  _buffer;

  /** @type {number} */
  get _x() { return this._buffer[this._offset]; }

  /** @type {number} */
  get _y() { return this._buffer[this._offset + 1]; }

  /** @type {number} */
  get _w() { return this._buffer[this._offset + 2]; }

  /** @type {number} */
  set _x(value) { this._buffer[this._offset] = value; }

  /** @type {number} */
  set _y(value) { this._buffer[this._offset + 1] = value; }

  /** @type {number} */
  set _w(value) { this._buffer[this._offset + 2] = value; }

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

  constructor(buff = new Array(this.constructor.STRIDE), off = 0) {
    this._offset = off;
    this._buffer = buff;
  }

  // ----- NOTE: Buffer views ----- //

  /**
   * Cursor view: shift the view along the buffer.
   * @param {number} n      The number of points along the buffer to move
   * @returns {this}
   */
  bind(n = 0) {
    this._offset += (n * this.constructor.STRIDE);
    return this;
  }

  /**
   * Set a new buffer view, reusing this object.
   * @param {TypedArray|[]} buffer
   * @param {number} offset
   */
  setView(buffer = this._buffer, offset = this._offset) {
    this._buffer = buffer;
    this._offset = offset;
    return this;
  }

  // ----- NOTE: Iterator ----- //

  /**
   * Iterator: x then y then z.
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

  /**
   * Iterate over this point's buffer.
   * @param {number} [start=0]                  Typically should be multiple of STRIDE
   * @param {number} [end=this.buffer.length]
   * @yields {this}
   */
  *iterateOverBufferIndices(start = 0, end = this.buffer.length) {
    for ( let i = start; i < end; i += this.constructor.STRIDE ) {
      this._offset = i;
      yield this;
    }
  }

  /**
   * Iterate over this point's buffer.
   * @param {number} [start=0]                  Typically should be multiple of STRIDE
   * @param {number} [end=this.buffer.length]
   * @yields {this}
   */
  *iterateOverBufferPoints(startN = 0, endN = this.buffer.length / this.constructor.STRIDE) {
    for ( let n = startN; n < endN; n += 1 ) {
      this.bind(n);
      yield this;
    }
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
   * @param {HPoint2d} [out]     Object in which to store the cloned values
   * @returns {HPoint2d} The out object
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
   * @param {HPoint2d} other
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
   * @param {HPoint2d} [out]    The new point to copy to.
   * @returns {HPoint2d}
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
   * @param {TypedArray|[]} [buffer]
   * @param {number} [offset=0]
   * @returns {HPoint2d}
   */
  static build(x, y, w = 1, buffer, offset = 0) { /* eslint-disable-line default-param-last */
    const out = new this(buffer, offset);
    out._buffer[out._offset] = x;
    out._buffer[out._offset + 1] = y;
    out._buffer[out._offset + 2] = w;
    return out;
  }

  /**
   * Create a buffer that holds multiple points.
   * @param {number} n
   * @param {class} [bufferClass = Array]
   * @param {boolean} [createClass=true]    Also build the point class pointing to the first?
   * @returns {HPoint2d|Array|Float64Array|Float32Array}
   */
  static createNBuffer(n, bufferClass = Array, createClass = true) {
    const buffer = new bufferClass(n * this.constructor.STRIDE);
    if ( createClass ) return new this(buffer);
    return buffer;
  }

  /**
   * Create multiple point objects that share a buffer.
   * @param {number} [n]
   * @param {class} [bufferClass = Array]
   * @returns {HPoint3d[]}
   */
  static createN(n, bufferClass=Array) {
    const stride = this.constructor.STRIDE;
    const buffer = new bufferClass(n * stride);
    const out = Array(n);
    for ( let i = 0; i < n; i += 1 ) out[i] = new this(buffer, i * stride);
    return out;
  }

  /**
   * Create a new point.
   * @param {number} x
   * @param {number} y
   * @param {TypedArray|[]} [buffer]
   * @param {number} [offset=0]
   * @returns {HPoint2d}
   */
  static buildPoint(x, y, buffer, offset = 0) {
    const out = new this(buffer, offset);
    out._buffer[out._offset] = x;
    out._buffer[out._offset + 1] = y;
    out._buffer[out._offset + 2] = 1;
    return out;
  }

  /**
   * Create a new vector.
   * @param {number} x
   * @param {number} y
   * @param {TypedArray|[]} [buffer]
   * @param {number} [offset=0]
   * @returns {HPoint2d}
   */
  static buildVector(x, y, buffer, offset = 0) {
    const out = new this(buffer, offset);
    out._buffer[out._offset] = x;
    out._buffer[out._offset + 1] = y;
    out._buffer[out._offset + 2] = 0;
    return out;
  }

  /**
   * Construct a HPoint2d from any object that has x, y, z properties.
   * @param {object} obj
   * @returns {HPoint2d}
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
   * @param {HPoint2d} origin      Starting point
   * @param {number} radians          Angle to move from the starting point in XY plane
   * @param {number} distance         Distance to travel along XY direction
   * @param {HPoint2d} [out]
   * @returns {HPoint2d} Coordinates of point that lies XY distance away from origin along angle.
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
   * @param {HPoint2d} a
   * @param {HPoint2d} b
   * @param {HPoint2d} [out]
   * @returns {HPoint2d} Out or a new point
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
   * Generalized cross of two 2d homogenous points.
   * @param {HPoint2d} a
   * @param {HPoint2d} b
   * @param {HPoint2d} [out]
   * @returns {HPoint2d} Out or a new point.
   */
  static cross(a, b, out) {
    out ??= new this();
    Point2dUtils.cross(a._buffer, a._offset, b._buffer, b._offset, out._buffer, out._offset);
    return out;
  }


  // ----- NOTE: Basic fills ----- //

  /**
   * Zero the values
   * @returns {this}
   */
  zero() {
    this._buffer.fill(0, this._offset, this._offset + this.constructor.STRIDE);
    return this;
  }

  /**
   * Set every value to 1
   * @returns {this}
   */
  ones() {
    this._buffer.fill(1, this._offset, this._offset + this.constructor.STRIDE);
    return this;
  }

  /**
   * Set to random values between [min, max)
   * @param {number} min
   * @param {number} max
   * @returns {this}
   */
  random(min = 0, max = 1) {
    const a = this._buffer;
    const scale = (max - min) + min;
    const off = this._offset;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) a[off + i] = Math.random() * scale;
    return this;
  }

  /**
   * Test if values are finite.
   * @returns {boolean}
   */
  isFinite() {
    const a = this._buffer;
    const off = this._offset;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) {
      if ( !Number.isFinite(a[off + i]) ) return false;
    }
    return true;
  }

  /**
   * Force values to be finite. Any values above/below max/min will be ceiling/floored.
   * @param {number} min = -1e06
   * @param {number} max = 1e06
   * @returns {this}
   */
  makeFinite(min = -1e06, max = 1e06) {
    const a = this._buffer;
    const off = this._offset;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) {
      a[off + i] = Math.min(a[off + i], max);
      a[off + i] = Math.max(a[off + i], min);
    }
    return this;
  }

  /**
   * Force values very close to an integer to that integer.
   * @param {number} [epsilon]
   * @returns {this}
   */
  snapToInteger(epsilon = EPSILON) {
    const a = this._buffer;
    const off = this._offset;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) a[off + i] = snapToInteger(a[off + i], epsilon);
    return this;
  }

  // ----- NOTE: Equality ----- //

  /**
   * Is this point exactly equal to another?
   * @param {HPoint2d} other
   * @returns {boolean}
   */
  equals(other) {
    return Point2dUtils.equals(this._buffer, this._offset, other._buffer, other._offset);
  }

  /**
   * Is this point almost equal to another?
   * @param {HPoint2d} other
   * @param {number} [epsilon]
   * @returns {boolean}
   */
  almostEquals(other, epsilon = EPSILON) {
    return Point2dUtils.almostEqual(this._buffer, this._offset, other._buffer, other._offset, epsilon);
  }

  // ----- NOTE: Transforms ----- //

  /**
   * Transform this point by a matrix.
   * @param {TypedArray} m      Matrix
   * @param {number} [mo=0]     Offset for start of matrix in array
   * @returns {this}
   */
  transform(m, mo = 0) {
    Point2dUtils.transform(m, mo, this._buffer, this._offset);
    return this;
  }

  // ----- NOTE: Basic math operations ----- //

  /**
   * Add other point to this.
   * @param {HPoint2d} other
   * @returns {this}
   */
  add(other) {
    Point2dUtils.add(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Subtract other point from this.
   * @param {HPoint2d} other
   * @returns {this}
   */
  subtract(other) {
    Point2dUtils.subtract(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Multiply this by other point.
   * @param {HPoint2d} other
   * @returns {this}
   */
  multiply(other) {
    Point2dUtils.multiply(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Divide this with other point.
   * @param {HPoint2d} other
   * @returns {this}
   */
  divide(other) {
    Point2dUtils.divide(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Multiply this point by a scalar.
   * @param {number} c      The scalar constant
   * @returns {this}
   */
  multiplyScalar(c) {
    Point2dUtils.multiplyScalar(this._buffer, this._offset, c);
    return this;
  }

  /**
   * Take the min of this and another, element-wise, and store in a.
   * @param {HPoint2d} other
   * @returns {this}
   */
  min(other) {
    Point2dUtils.min(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Take the max of this and another, element-wise, and store in a.
   * @param {HPoint2d} other
   * @returns {this}
   */
  max(other) {
    Point2dUtils.max(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  // ----- NOTE: Cartesian/Euclidean math ----- //

  /**
   * Add other point to this.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cAdd(other) {
    Point2dUtils.cAdd(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Subtract other point from this.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cSubtract(other) {
    Point2dUtils.cSubtract(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Multiply this by a scalar, not multiplying w.
   * @param {number} c
   * @returns {this}
   */
  cMultiplyScalar(c) {
    Point2dUtils.cMultiplyScalar(this._buffer, this._offset, c);
    return this;
  }

  /**
   * Divide this by a scalar, not multiplying w.
   * @param {number} c
   * @returns {this}
   */
  cDivideScalar(c) {
    Point2dUtils.cDivideScalar(this._buffer, this._offset, c);
    return this;
  }

  /**
   * Cartesian dot product
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cDot(other) {
    Point2dUtils.cDot(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Cartesian equality.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cEquals(other) {
    Point2dUtils.cEquals(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Cartesian equality.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint2d} other
   * @param {number} [epsilon]
   * @returns {this}
   */
  cAlmostEqual(other, epsilon = EPSILON) {
    Point2dUtils.cAdd(this._buffer, this._offset, other._buffer, other._offset, epsilon);
    return this;
  }

  /**
   * Cartesian minimum.
   * If w > 1, adjusts points to greatest common denominator. Handles negative w.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cMin(other) {
    Point2dUtils.cMin(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Cartesian minimum.
   * If w > 1, adjusts points to greatest common denominator. Handles negative w.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cMax(other) {
    Point2dUtils.cMax(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  // ----- NOTE: Self math ops ----- //

  /**
   * Invert this point.
   * @returns {this}
   */
  invert() {
    Point2dUtils.invert(this._buffer, this._offset);
    return this;
  }

  /**
   * Absolute value of this point.
   * @returns {this}
   */
  abs() {
    Point2dUtils.abs(this._buffer, this._offset);
    return this;
  }

  /**
   * Floor of this point.
   * @returns {this}
   */
  floor() {
    Point2dUtils.floor(this._buffer, this._offset);
    return this;
  }

  /**
   * Ceil of this point.
   * @returns {this}
   */
  ceil() {
    Point2dUtils.ceil(this._buffer, this._offset);
    return this;
  }

  /**
   * Round this point.
   * @returns {this}
   */
  round() {
    Point2dUtils.round(this._buffer, this._offset);
    return this;
  }

  /**
   * Round to specific decimal place.
   * Note that it rounds w, which could significantly change the point value.
   * @param {number} [places = 0]
   * @returns {this}
   */
  roundDecimals(places = 0) {
    Point2dUtils.roundDecimals(this._buffer, this._offset, places);
    return this;
  }

  /**
   * Square root of this point.
   * @returns {this}
   */
  squareRoot() {
    Point2dUtils.squareRoot(this._buffer, this._offset);
    return this;
  }

  // ----- NOTE: Dot, magnitude, normalize ----- //

  /**
   * Dot product of this with another.
   * @param {HPoint2d} other
   * @returns {number}
   */
  dot(other) { return Point2dUtils.dot(this._buffer, this._offset, other._buffer, other._offset); }

  /**
   * Magnitude squared (length squared) of this point.
   * @returns {number}
   */
  magnitudeSquared() { return Point2dUtils.dot(this._buffer, this._offset, this._buffer, this._offset); }

  /**
   * Magnitude (length) of this point.
   * @returns {number}
   */
  magnitude() { return Math.sqrt(this.magnitudeSquared()); }

  /**
   * Normalize this point.
   * @returns {this}
   */
  normalize() {
    Point2dUtils.normalize(this._buffer, this._offset);
    return this;
  }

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
    return Point2dUtils.scalarTriple(a._buffer, a._offset, b._buffer, b._offset, c._buffer, c._offset);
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
    return -Point2dUtils.cross2d(a._buffer, a._offset, b._buffer, b._offset);
  }

  /**
   * Same as orientVectors but for three points.
   * @param {HPoint2dObj} a
   * @param {HPoint2dObj} b
   * @param {HPoint2dObj} c
   * @returns {number}
   */
  static orientPoints(a, b, c) {
    return -Point2dUtils.scalarTriple(a._buffer, a._offset, b._buffer, b._offset, c._buffer, c._offset);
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
   * @param {HPoint3dObj} a
   * @param {HPoint3dObj} b
   * @returns {number}
   */
  static distanceSquaredBetween(a, b) { return a.dot(b); }

  /**
   * Distance between two points.
   * @param {HPoint3dObj} a
   * @param {HPoint3dObj} b
   * @returns {number}
   */
  static distanceBetween(a, b) { return Math.sqrt(a.dot(b)); }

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

// Currently unused: const scratch = HPoint2d.createN(5);

// Add special constants.
HPoint2d.ZERO_POINT = HPoint2d.buildPoint(0, 0);
HPoint2d.ZERO_VECTOR = HPoint2d.buildVector(0, 0);
Object.freeze(HPoint2d.ZERO_POINT._buffer);
Object.freeze(HPoint2d.ZERO_POINT);
Object.freeze(HPoint2d.ZERO_VECTOR._buffer);
Object.freeze(HPoint2d.ZERO_VECTOR);
