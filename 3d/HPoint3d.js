/* globals

*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import * as Point3dUtils from "./kernelPoint3d.js";
import { snapToInteger } from "../util.js";
import { EPSILON } from "../const.js";

export class HPoint3d {

  static STRIDE = 4; // For x, y, z, w.

  /** @type {number} */
  _offset = 0;

  /** @type {TypedArray|[]} */
  _buffer;

  /** @type {number} */
  get _x() { return this._buffer[this._offset]; }

  /** @type {number} */
  get _y() { return this._buffer[this._offset + 1]; }

  /** @type {number} */
  get _z() { return this._buffer[this._offset + 2]; }

  /** @type {number} */
  get _w() { return this._buffer[this._offset + 3]; }

  /** @type {number} */
  set _x(value) { this._buffer[this._offset] = value; }

  /** @type {number} */
  set _y(value) { this._buffer[this._offset + 1] = value; }

  /** @type {number} */
  set _z(value) { this._buffer[this._offset + 2] = value; }

  /** @type {number} */
  set _w(value) { this._buffer[this._offset + 3] = value; }

  /** @type {number} */
  get x() { return this._x / (this._w || 1); }

  /** @type {number} */
  get y() { return this._y / (this._w || 1); }

  /** @type {number} */
  get z() { return this._z / (this._w || 1); }

  /** @type {number} */
  get w() { return this._w; }

  /** @type {number} */
  set x(value) { this._x = value * (this._w || 1); }

  /** @type {number} */
  set y(value) { this._y = value * (this._w || 1); }

  /** @type {number} */
  set z(value) { this._z = value * (this._w || 1); }

  /** @type {number} */
  set w(value) { this._w = value; }

  constructor(buff = new Array(4), off = 0) {
    this._offset = off;
    this._buffer = buff; // Array(4) is much faster than a small Float64Array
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
    const keys = ["x", "y", "z"];
    const data = this;
    let index = 0;
    return {
      next() {
        if ( index < 3 ) return {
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
  get isVector() { return this._w === 1; }

  // ----- NOTE: Copying and cloning ----- //

  /**
   * Set all values for this point.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} [w=1]
   * @returns {this}
   */
  set(x, y, z, w = 1) {
    this._x = x;
    this._y = y;
    this._z = z;
    this._w = w;
    return this;
  }

  /**
   * Create a new point with the same values as this.
   * @param {Point3d} [out]     Object in which to store the cloned values
   * @returns {Point3d} The out object
   */
  clone(out) {
    out ||= new this();
    out._x = this._x;
    out._y = this._y;
    out._z = this._z;
    out._w = this._w;
    return out;
  }

  /**
   * Copy values from another point to this one.
   * @param {Point3d} other
   * @returns {this}
   */
  copyFrom(other) {
    this._x = other._x;
    this._y = other._y;
    this._z = other._z;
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
    return `${this._x.toFixed(places)},${this._y.toFixed(places)},${this._z.toFixed(places)},${this._w.toFixed(places)}`;
  }

  /**
   * Invert a string key.
   * @param {string}
   * @param {HPoint3d} [out]    The new point to copy to.
   * @returns {HPoint3d}
   */
  static invertStringKey(str, out) {
    out ??= new this();
    const [xStr, yStr, zStr, wStr] = str.split(",");
    return out.set(Number(xStr) || 0, Number(yStr) || 0, Number(zStr) || 0, Number(wStr) || 0);
  }

  // ----- NOTE: Static factory methods ----- //

  /**
   * Create a new point object.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} [w=1]
   * @param {TypedArray|[]} [buffer]
   * @param {number} [offset=0]
   * @returns {Point3dView}
   */
  static build(x, y, z, w = 1, buffer, offset = 0) { /* eslint-disable-line default-param-last */
    const out = new this(buffer, offset);
    out._buffer[offset] = x;
    out._buffer[offset + 1] = y;
    out._buffer[offset + 2] = z;
    out._buffer[offset + 3] = w;
    return out;
  }

  /**
   * Create a buffer that holds multiple points.
   * @param {number} n
   * @param {class} [bufferClass = Array]
   * @param {boolean} [createClass=true]    Also build the point class pointing to the first?
   * @returns {HPoint3d|Array|Float64Array|Float32Array}
   */
  static createNArray(n, bufferClass = Array, createClass = true) {
    const buffer = new bufferClass(n * 4);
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
   * @param {number} z
   * @param {number} [w=1]
   * @returns {Point3dView}
   */
  static buildPoint(x, y, z, buffer, offset = 0) {
    const out = new this(buffer, offset);
    out._buffer[offset] = x;
    out._buffer[offset + 1] = y;
    out._buffer[offset + 2] = z;
    out._buffer[offset + 3] = 1;
    return out;
  }

  /**
   * Create a new vector.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {TypedArray|[]} [buffer]
   * @param {number} [offset=0]
   * @returns {Point3dView}
   */
  static buildVector(x, y, z, buffer, offset = 0) {
    const out = new this(buffer, offset);
    out._buffer[offset] = x;
    out._buffer[offset + 1] = y;
    out._buffer[offset + 2] = z;
    out._buffer[offset + 3] = 0;
    return out;
  }

  /**
   * Construct a Point3d from any object that has x, y, z properties.
   * @param {object} obj
   * @returns {Point3d}
   */
  static fromObject(obj) {
    const out = new this();
    out._x = obj._x ?? obj.x ?? 0;
    out._y = obj._y ?? obj.y ?? 0;
    out._z = obj._z ?? obj.z ?? obj.elevationZ ?? obj.elevation ?? 0;
    out._w = obj._w ?? obj.w ?? 1;
    return out;
  }

  /**
   * Construct the point at a given distance and angle from the origin point.
   * In FoundryVTT, same as Ray.fromAngle.
   * @param {HPoint3d} origin      Starting point
   * @param {number} radians          Angle to move from the starting point in XY plane
   * @param {number} distance         Distance to travel along XY direction
   * @param {number} dz               Change in z direction from the origin
   * @param {HPoint3d} [out]
   * @returns {HPoint3d} Coordinates of point that lies XY distance away from origin along angle.
   */
  static fromAngle(origin, radians, distance, dz = 0, out) { /* eslint-disable-line default-param-last */
    const dx = Math.cos(radians);
    const dy = Math.sin(radians);
    out ??= new this();
    out.set(dx * distance, dy * distance, dz, 1);
    origin.perspectiveDivide();
    return out.add(origin);
  }

  /**
   * Midpoint of two homogenous points.
   * This is the exact midpoint. To get the centroid of 2+ points (weighted by w), add them.
   * Will perspective divide a and b.
   * @param {HPoint3d} a
   * @param {HPoint3d} b
   * @param {HPoint3d} [out]
   * @returns {HPoint3d} Out or a new point
   */
  static midPoint(a, b, out) {
    out ??= new this();
    if ( a.w !== b.w ) {
      a.perspectiveDivide();
      b.perspectiveDivide();
    }
    return a.clone(out).add(b); // Adding two points with equal w gives midpoint.
  }

  // ----- NOTE: Basic fills ----- //

  /**
   * Zero the values
   * @returns {HPointAbstract}
   */
  zero() {
    this._buffer.fill(0, this._offset, this.DIMS);
    return this;
  }

  /**
   * Set every value to 1
   * @returns {HPointAbstract}
   */
  ones() {
    this._buffer.fill(1, this._offset, this.DIMS);
    return this;
  }

  /**
   * Set to random values between [min, max)
   * @param {number} min
   * @param {number} max
   * @returns {HPointAbstract}
   */
  random(min = 0, max = 1) {
    const a = this._buffer;
    const scale = (max - min) + min;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) a[i] = Math.random() * scale;
    return this;
  }

  /**
   * Test if values are finite.
   * @returns {boolean}
   */
  isFinite() {
    const a = this._buffer;
    for ( let i = 0; i < 4; i += 1 ) {
      if ( !Number.isFinite(a[i]) ) return false;
    }
    return true;
  }

  /**
   * Force values to be finite. Any values above/below max/min will be ceiling/floored.
   * @param {number} min = -1e06      Value for negative ∞
   * @param {number} max = 1e06       Value for positive ∞
   * @returns {this}
   */
  makeFinite(min = -1e06, max = 1e06) {
    const a = this._buffer;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) {
      a[i] = Math.min(a[i], max);
      a[i] = Math.max(a[i], min);
    }
    return this;
  }

  /**
   * Force values very close to an integer to that integer. Otherwise number is not touched.
   * @param {number} [epsilon=1e-08]
   * @returns {this}
   */
  snapToInteger(epsilon = 1e-08) {
    const a = this._buffer;
    for ( let i = 0; i < this.constructor.STRIDE; i += 1 ) a[i] = snapToInteger(a[i], epsilon);
    return this;
  }

  // ----- NOTE: Equality ----- //

  /**
   * Is this point exactly equal to another?
   * Points with different w values are different even if they could be the same.
   * Use perspectiveDivide to ensure equality for differing w values.
   * @param {HPoint3d} other
   * @returns {boolean}
   */
  equals(other) {
    return Point3dUtils.equals(this._buffer, this._offset, other._buffer, other._offset);
  }

  /**
   * Is this point almost equal to another?
   * Points with different w values are different even if they could be the same.
   * Use perspectiveDivide to ensure equality for differing w values.
   * @param {HPoint3d} other
   * @param {number} [epsilon]
   * @returns {boolean}
   */
  almostEquals(other, epsilon) {
    return Point3dUtils.almostEquals(this._buffer, this._offset, other._buffer, other._offset, epsilon);
  }

  // ----- NOTE: Transforms ----- //

  /**
   * Transform this point by a matrix.
   * @param {TypedArray} m      Matrix
   * @param {number} [mo=0]         Offset for start of matrix in array
   * @returns {this}
   */
  transform(m, mo = 0) {
    Point3dUtils.transform(m, mo, this._buffer, this._offset);
    return this;
  }

  // ----- NOTE: Basic math operations ----- //

  /**
   * Add other point to this.
   * @param {Point3dView} other
   */
  add(other) { Point3dUtils.add(this._buffer, this._offset, other._buffer, other._offset); }

  /**
   * Subtract other point from this.
   * @param {Point3dView} other
   */
  subtract(other) { Point3dUtils.subtract(this._buffer, this._offset, other._buffer, other._offset); }

  /**
   * Multiply this by other point.
   * @param {Point3dView} other
   */
  multiply(other) { Point3dUtils.multiply(this._buffer, this._offset, other._buffer, other._offset); }

  /**
   * Divide this with other point.
   * @param {Point3dView} other
   */
  divide(other) { Point3dUtils.divide(this._buffer, this._offset, other._buffer, other._offset); }

  /**
   * Multiply this point by a scalar.
   * @param {number} c      The scalar constant
   */
  multiplyScalar(c) { Point3dUtils.multiplyScalar(this._buffer, this._offset, c); }


  /**
   * Take the min of this and another, element-wise, and store in a.
   * @param {HPoint3d} other
   * @returns {this}
   */
  min(other) {
    Point3dUtils.min(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Take the max of this and another, element-wise, and store in a.
   * @param {HPoint3d} other
   * @returns {this}
   */
  max(other) {
    Point3dUtils.max(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  // ----- NOTE: Cartesian/Euclidean math ----- //

  /**
   * Add other point to this.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint3d} other
   * @returns {this}
   */
  cAdd(other) {
    Point3dUtils.cAdd(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Subtract other point from this.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint3d} other
   * @returns {this}
   */
  cSubtract(other) {
    Point3dUtils.cSubtract(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Multiply this by a scalar, not multiplying w.
   * @param {number} c
   * @returns {this}
   */
  cMultiplyScalar(c) {
    Point3dUtils.cMultiplyScalar(this._buffer, this._offset, c);
    return this;
  }

  /**
   * Divide this by a scalar, not multiplying w.
   * @param {number} c
   * @returns {this}
   */
  cDivideScalar(c) {
    Point3dUtils.cDivideScalar(this._buffer, this._offset, c);
    return this;
  }

  /**
   * Cartesian dot product
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint3d} other
   * @returns {this}
   */
  cDot(other) {
    Point3dUtils.cDot(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Cartesian equality.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint3d} other
   * @returns {this}
   */
  cEquals(other) {
    Point3dUtils.cEquals(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Cartesian equality.
   * If w > 1, adjusts points to greatest common denominator.
   * @param {HPoint3d} other
   * @param {number} [epsilon]
   * @returns {this}
   */
  cAlmostEqual(other, epsilon = EPSILON) {
    Point3dUtils.cAdd(this._buffer, this._offset, other._buffer, other._offset, epsilon);
    return this;
  }

  /**
   * Cartesian minimum.
   * If w > 1, adjusts points to greatest common denominator. Handles negative w.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cMin(other) {
    Point3dUtils.cMin(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  /**
   * Cartesian minimum.
   * If w > 1, adjusts points to greatest common denominator. Handles negative w.
   * @param {HPoint2d} other
   * @returns {this}
   */
  cMax(other) {
    Point3dUtils.cMax(this._buffer, this._offset, other._buffer, other._offset);
    return this;
  }

  // ----- NOTE: Self math ops ----- //

  /**
   * Invert this point.
   * @returns {this}
   */
  invert() {
    Point3dUtils.invert(this._buffer, this._offset);
    return this;
  }

  /**
   * Absolute value of this point.
   * @returns {this}
   */
  abs() {
    Point3dUtils.abs(this._buffer, this._offset);
    return this;
  }

  /**
   * Floor of this point.
   * @returns {this}
   */
  floor() {
    Point3dUtils.floor(this._buffer, this._offset);
    return this;
  }

  /**
   * Ceil of this point.
   * @returns {this}
   */
  ceil() {
    Point3dUtils.ceil(this._buffer, this._offset);
    return this;
  }

  /**
   * Round this point.
   * @returns {this}
   */
  round() {
    Point3dUtils.round(this._buffer, this._offset);
    return this;
  }

  /**
   * Round to specific decimal place.
   * Note that it rounds w, which could significantly change the point value.
   * @param {number} [places = 0]
   * @returns {this}
   */
  roundDecimals(places = 0) {
    Point3dUtils.roundDecimals(this._buffer, this._offset, places);
    return this;
  }

  /**
   * Square root of this point.
   * @returns {this}
   */
  squareRoot() {
    Point3dUtils.squareRoot(this._buffer, this._offset);
    return this;
  }

  // ----- NOTE: Dot, magnitude, normalize ----- //

  /**
   * Dot product of this with another.
   * @param {Point3dView} other
   * @returns {number}
   */
  dot(other) { return Point3dUtils.dot(this._buffer, this._offset, other._buffer, other._offset); }

  /**
   * Magnitude squared (length squared) of this point.
   * @param {Point3dView} other
   * @returns {number}
   */
  magnitudeSquared() { return Point3dUtils.dot(this._buffer, this._offset, this._buffer, this._offset); }

  /**
   * Magnitude (length) of this point.
   * @param {Point3dView} other
   * @returns {number}
   */
  magnitude() { return Math.sqrt(this.magnitudeSquared()); }

  /**
   * Normalize this point.
   */
  normalize() { Point3dUtils.normalize(this._buffer, this._offset); }

  /**
   * Perspective divide this point to convert it to standard 3D Cartesian point p.
   * Also know as euclidean normalization.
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
   * Spherical normalization. Point or vector normalized to 1.
   * See Photogrammetric Computer Vision section 5.1.2.2, page 199.
   * Resulting vectors lie on a sphere.
   * Points xs and -xs represent the same 2d point. Can be used in oriented projective geometry
   * to distinguish between lines with different orientation.
   * @returns {this}
   */
  sphericalNormalization() {
    if ( this.isNormalizedSpherical ) return this;
    return this.normalize();
  }

  // ----- NOTE: Static math ----- //

  /**
   * Scalar triple of three vectors. a • (b x c).
   * In 3d, it is the volume of the parallelepiped defined by the three vectors.
   * In 3d, equals the determinant of the 3x3 matrix formed by the components of the three vectors.
   * Cyclic permutations remain unchanged: a • (b x c) = b • (c x a) = c • (a x b).
   * Switching any two vectors changes the sign: a • (b x c) = -a • (c x b).
   * In 3d, the product equals 0 if the three vectors are coplanar or two vectors are parallel.
   * @param {HPoint3d} a     Vector
   * @param {HPoint3d} b     Vector
   * @param {HPoint3d} c     Vector
   * @returns {number}
   */
  static scalarTriple(a, b, c) {
    return Point3dUtils.scalarTriple(
      a._buffer, a._offset,
      b._buffer, b._offset,
      c._buffer, c._offset,
    );
  }

  /**
   * Orientation of a vector in relation to two vectors that form a plane.
   * • C > 0: Vector c is above the plane (right-hand rule for a -> b -> c)
   * • C < 0: Vector c is below the palne
   * • C = 0: Coplanar
   *
   * @param {HPoint3dObj} a         Vector
   * @param {HPoint3dObj} b         Vector
   * @param {HPoint3dObj} c         Vector
   * @returns {number}
   */
  static orientVectors(a, b, c) {
    return -this.scalarTriple(a, b, c);
  }

  /**
   * Orientation of a point in relation to three points that form a plane.
   * Same as orientVectors but for four points.
   * @param {HPoint3dObj} a         Point
   * @param {HPoint3dObj} b         Point
   * @param {HPoint3dObj} c         Point
   * @param {HPoint3dObj} d         Point
   * @returns {number}
   */
  static orientPoints(a, b, c, d) {
    const da = a.clone(scratch[0]).subtract(d);
    const db = b.clone(scratch[1]).subtract(d);
    const dc = c.clone(scratch[2]).subtract(d);
    return this.orientVectors(da, db, dc);
  }

  /**
   * Interpolate between this geometry and another by a parameter t.
   * @param {HPoint3d} a       A point along the line
   * @param {HPoint3d} b       The other point along the line
   * @param {number} t        Value, typically between 0 and 1
   * @param {HPoint3d} [out]   Where to store the result
   * @returns {HPoint3d}
   */
  static lerpProject(a, b, t, out) {
    out ||= new this();
    const w1 = a.w;
    const w2 = b.w;
    const invT = 1 - t;

    // Linearly interpolate the weights.
    const wT = (w1 * invT) + (w2 * t);

    // Rational interpolation for the coordinates.
    out._x = ((a._x * w1 * invT) + (b._x * w2 * t)) / wT;
    out._y = ((a._y * w1 * invT) + (b._y * w2 * t)) / wT;
    out._z = ((a._z * w1 * invT) + (b._z * w2 * t)) / wT;
    out._w = 1; // The result is normalized.
    return out;
  }

  /**
   * Distance squared between two points.
   * @param {HPoint3d} a
   * @param {HPoint3d} b
   * @returns {number}
   */
  static distanceSquaredBetween(a, b) { return a.dot(b); }

  /**
   * Distance between two points.
   * @param {HPoint3d} a
   * @param {HPoint3d} b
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
const scratch = HPoint3d.createN(5);

// Add special constants.
HPoint3d.ZERO_POINT = HPoint3d.buildPoint(0, 0, 0);
HPoint3d.ZERO_VECTOR = HPoint3d.buildVector(0, 0, 0);
Object.freeze(HPoint3d.ZERO_POINT._buffer);
Object.freeze(HPoint3d.ZERO_POINT);
Object.freeze(HPoint3d.ZERO_VECTOR._buffer);
Object.freeze(HPoint3d.ZERO_VECTOR);
