/* globals

*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import * as Point3dUtils from "./kernelPoint3d.js";
import { snapToInteger } from "../util.js";
import { EPSILON } from "../const.js";

export class HPoint3dObj {

  /** @type {number} */
  _x = 0;

  /** @type {number} */
  _y = 0;

  /** @type {number} */
  _z = 0;

  /** @type {number} */
  _w = 0;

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
   * @param {HPoint3dObj} [out]     Object in which to store the cloned values
   * @returns {HPoint3dObj} The out object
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
   * @param {HPoint3dObj} other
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
   * @param {HPoint3dObj} [out]    The new point to copy to.
   * @returns {HPoint3dObj}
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
   * @returns {HPoint3dObj}
   */
  static build(x, y, z, w = 1) {
    const out = new this();
    out._x = x;
    out._y = y;
    out._z = z;
    out._w = w;
    return out;
  }

  /**
   * Create multiple point objects that share a buffer.
   * @number {opts}
   * @returns {HPoint3d[]}
   */
  static createN(n) {
    const out = Array(n);
    for ( let i = 0; i < n; i += 1 ) out[i] = new this();
    return out;
  }

  /**
   * Create a new point.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} [w=1]
   * @returns {HPoint3dObj}
   */
  static buildPoint(x, y, z) {
    const out = new this();
    out._x = x;
    out._y = y;
    out._z = z;
    out._w = 1;
    return out;
  }

  /**
   * Create a new vector.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} [w=0]
   * @returns {HPoint3dObj}
   */
  static buildVector(x, y, z) {
    const out = new this();
    out._x = x;
    out._y = y;
    out._z = z;
    out._w = 0;
    return out;
  }

  /**
   * Construct a Point3d from any object that has x, y, z properties.
   * @param {object} obj
   * @param {HPoint3dObj} [out]
   * @returns {HPoint3dObj}
   */
  static fromObject(obj, out) {
    out ??= new this();
    out._x = obj._x ?? obj.x ?? 0;
    out._y = obj._y ?? obj.y ?? 0;
    out._z = obj._z ?? obj.z ?? obj.elevationZ ?? obj.elevation ?? 0;
    out._w = obj._w ?? obj.w ?? 1;
    return out;
  }

  /**
   * Construct the point at a given distance and angle from the origin point.
   * In FoundryVTT, same as Ray.fromAngle.
   * @param {HPoint3dObj} origin      Starting point
   * @param {number} radians          Angle to move from the starting point in XY plane
   * @param {number} distance         Distance to travel along XY direction
   * @param {number} dz               Change in z direction from the origin
   * @param {HPoint3dObj} [out]
   * @returns {HPoint3dObj} Coordinates of point that lies XY distance away from origin along angle.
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
   * @param {HPoint3dObj} a
   * @param {HPoint3dObj} b
   * @param {HPoint3dObj} [out]
   * @returns {HPoint3dObj} Out or a new point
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
   * Vector triple: a x (b x c) = (a•c)b - (a•b)c
   * @param {HPoint3dObj} a              Vector
   * @param {HPoint3dObj} b              Vector
   * @param {HPoint3dObj} c              Vector
   * @param {HPoint3dObj} [out]
   * @returns {HPoint3dObj} The out vector
   */
  static vectorTriple(a, b, c, out) {
    out ??= new this();
    const ac = (a._x * c._x) + (a._y * c._y) + (a._z * c._z);
    const ab = (a._x * b._x) + (a._y * b._y) + (a._z * b._z);
    out.set(
      (b._x * ac) - (c._x * ab),
      (b._y * ac) - (c._y * ab),
      (b._z * ac) - (c._z * ab),
      0
    );
    return out;
  }

  // ----- NOTE: Basic fills ----- //

  /**
   * Zero the values
   * @returns {HPointAbstract}
   */
  zero() {
    this._x = 0;
    this._y = 0;
    this._z = 0;
    this._w = 0;
    return this;
  }

  /**
   * Set every value to 1
   * @returns {HPointAbstract}
   */
  ones() {
    this._x = 1;
    this._y = 1;
    this._z = 1;
    this._w = 1;
    return this;
  }

  /**
   * Set to random values between [min, max)
   * @param {number} min
   * @param {number} max
   * @returns {HPointAbstract}
   */
  random(min = 0, max = 1) {
    const scale = (max - min) + min;
    this._x = Math.random() * scale;
    this._y = Math.random() * scale;
    this._z = Math.random() * scale;
    this._w = 1;
    return this;
  }

  /**
   * Test if values are finite.
   * @returns {boolean}
   */
  isFinite() {
    if ( !Number.isFinite(this._x) ) return false;
    if ( !Number.isFinite(this._y) ) return false;
    if ( !Number.isFinite(this._z) ) return false;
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

    this._z = Math.min(this._z, max);
    this._z = Math.max(this._z, min);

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
    this._z = snapToInteger(this._z, epsilon);
    this._w = snapToInteger(this._w, epsilon);
    return this;
  }

  /**
   * Transform point by matrix.
   * @param {TypedArray} m      4x4 Matrix
   * @param {number} mo         Offset designating start of matrix data
   * @returns {this}
   */
  transform(m, mo = 0) {
    const { _x, _y, _z, _w } = this;
    const nx = Point3dUtils.mulX(m, mo, _x, _y, _z, _w);
    const ny = Point3dUtils.mulY(m, mo, _x, _y, _z, _w);
    const nz = Point3dUtils.mulZ(m, mo, _x, _y, _z, _w);
    const nw = Point3dUtils.mulW(m, mo, _x, _y, _z, _w);
    this._x = nx;
    this._y = ny;
    this._z = nz;
    this._w = nw;
    return this;
  }

  // ----- NOTE: Equality ----- //

  /**
   * Is this point exactly equal to another?
   * Points with different w values are different even if they could be the same.
   * Use perspectiveDivide to ensure equality for differing w values.
   * @param {HPoint3dObj} other
   * @returns {boolean}
   */
  equals(other) {
    if ( this._x !== other._x ) return false;
    if ( this._y !== other._y ) return false;
    if ( this._z !== other._z ) return false;
    if ( this._w !== other._w ) return false;
    return true;
  }

  /**
   * Is this point almost equal to another?
   * Points with different w values are different even if they could be the same.
   * Use perspectiveDivide to ensure equality for differing w values.
   * @param {HPoint3dObj} other
   * @param {number} [epsilon]
   * @returns {boolean}
   */
  almostEquals(other, epsilon = EPSILON) {
    if ( !this._x.almostEquals(other._x, epsilon) ) return false;
    if ( !this._y.almostEquals(other._y, epsilon) ) return false;
    if ( !this._z.almostEquals(other._z, epsilon) ) return false;
    if ( !this._w.almostEquals(other._w, epsilon) ) return false;
    return true;
  }

  // ----- NOTE: Basic math operations ----- //

  /**
   * Add other point to this.
   * @param {HPoint3dObj} other
   * @returns {this}
   */
  add(other) {
    this._x += other._x;
    this._y += other._y;
    this._z += other._z;
    this._w += other._w;
    return this;
  }

  /**
   * Subtract other point from this.
   * @param {HPoint3dObj} other
   * @returns {this}
   */
  subtract(other) {
    this._x -= other._x;
    this._y -= other._y;
    this._z -= other._z;
    this._w -= other._w;
    return this;
  }

  /**
   * Multiply other point with this.
   * @param {HPoint3dObj} other
   * @returns {this}
   */
  multiply(other) {
    this._x *= other._x;
    this._y *= other._y;
    this._z *= other._z;
    this._w *= other._w;
    return this;
  }

  /**
   * Divide other point with this.
   * @param {HPoint3dObj} other
   * @returns {this}
   */
  divide(other) {
    this._x /= other._x;
    this._y /= other._y;
    this._z /= other._z;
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
    this._z *= c;
    this._w *= c;
    return this;
  }

  /**
   * Take the min of this and another, element-wise, and store in a.
   * @param {HPoint3dObj} other
   * @returns {this}
   */
  min(other) {
    this._x = Math.min(this._x, other._x);
    this._y = Math.min(this._y, other._y);
    this._z = Math.min(this._z, other._z);
    this._w = Math.min(this._w, other._w);
    return this;
  }

  /**
   * Take the max of this and another, element-wise, and store in a.
   * @param {HPoint3dObj} other
   * @returns {this}
   */
  max(other) {
    this._x = Math.max(this._x, other._x);
    this._y = Math.max(this._y, other._y);
    this._z = Math.min(this._z, other._z);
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
    this._z = 1 / this._z;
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
    this._z = Math.abs(this._z);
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
    this._z = Math.floor(this._z);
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
    this._z = Math.ceil(this._z);
    this._w = Math.ceil(this._w);
    return this;
  }

  /**
   * Round this point.
   * @returns {this}
   */
  round() {
    this._x = Math.round(this._x);
    this._y = Math.round(this._y);
    this._z = Math.round(this._z);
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
    this._z = Number(this._z.toFixed(places));
    this._w = Number(this._w.toFixed(places));
    return this;
  }

  /**
   * Square root of this point.
   * @returns {this}
   */
  squareRoot() {
    this._x = Math.sqrt(this._x);
    this._y = Math.sqrt(this._y);
    this._z = Math.sqrt(this._z);
    this._w = Math.sqrt(this._w);
    return this;
  }

  // ----- NOTE: Dot, magnitude, normalize ----- //

  /**
   * Dot product of this with another.
   * @param {HPoint3dObjView} other
   * @returns {number}
   */
  dot(other) { return (this._x * other._x) + (this._y * other._y) + (this._z * other._z) + (this._w * other._w); }

  /**
   * Magnitude squared (length squared) of this point.
   * @param {HPoint3dObjView} other
   * @returns {number}
   */
  magnitudeSquared() { return this.dot(this); }

  /**
   * Magnitude (length) of this point.
   * @param {HPoint3dObjView} other
   * @returns {number}
   */
  magnitude() { return Math.sqrt(this.magnitudeSquared()); }

  /**
   * Normalize this point.
   */
  normalize() { return this.multiplyScalar(1 / this.magnitude()); }

  /**
   * Perspective divide this point to convert it to standard 3D Cartesian point p.
   * Also know as euclidean normalization.
   * @returns {this} This point with w set to 1.
   */
  perspectiveDivide() {
    if ( this.isNormalizedEuclidean ) return this;
    return this.multiplyScalar(1 / this._w);
  }

  euclideanNormalization () {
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
   * @param {HPoint3dObj} a     Vector
   * @param {HPoint3dObj} b     Vector
   * @param {HPoint3dObj} c     Vector
   * @returns {number}
   */
  static scalarTriple(a, b, c) {
    return (a._x * ((b._y * c._z) - (b._z * c._y)))
         - (a._y * ((b._x * c._z) - (b._z * c._x)))
         + (a._z * ((b._x * c._y) - (b._y * c._x)));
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
  static orientVectors(a, b, c) { return -this.scalarTriple(a, b, c); }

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
    const db = a.clone(scratch[1]).subtract(d);
    const dc = a.clone(scratch[2]).subtract(d);
    return this.orientVectors(da, db, dc);
  }

  /**
   * Interpolate between this geometry and another by a parameter t.
   * @param {HPoint3dObj} a       A point along the line
   * @param {HPoint3dObj} b       The other point along the line
   * @param {number} t        Value, typically between 0 and 1
   * @param {HPoint3dObj} [out]   Where to store the result
   * @returns {HPoint3dObj}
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
const scratch = HPoint3dObj.createN(5);

// Add special constants.
HPoint3dObj.ZERO_POINT = HPoint3dObj.buildPoint(0, 0, 0);
HPoint3dObj.ZERO_VECTOR = HPoint3dObj.buildVector(0, 0, 0);
Object.freeze(HPoint3dObj.ZERO_POINT);
Object.freeze(HPoint3dObj.ZERO_VECTOR);
