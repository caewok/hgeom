/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import { HPoint2d } from "./HPoint2d.js";
import { Line2d } from "./Line2d.js";

const scratch = HPoint2d.createN(5);

/**
 * 2d segment represented parametrically as a point, direction, and t distance from a.
 * The infinite line is lazily computed.
 */
export class Segment2d {

  /** @type {number} */
  t = 1;

  /** @type {HPoint2d<Point>} */
  origin;

  /** @type {HPoint2d<Vector>} */
  direction;

  constructor(origin, direction) {
    this.origin = origin;
    this.direction = direction;
  }

  /** @type {Line2d} */
  get line() {
    // For the line, the exact endpoint is irrelevant so long as it is on the line and not equal to a.
    return Line2d.fromPoints(this.origin, this.origin.clone(scratch[0]).add(dir));
  }

  /** @type {HPoint2d<Point>} */
  get a() { return this.prototype.origin; }

  set a(value) { this.prototype.origin.copyFrom(value); }

  /** @type {HPoint2d<Point>} */
  get b() { return this._tmpB().clone(); }

  set b(value) {
    this.direction.copyFrom(value).subtract(this.a);
    this.t = 1;
  }

  /**
   * Calculate b to temporary scratch 0.
   */
  _tmpB() {
    const dir = this.direction.clone(scratch[1]).multiplyScalar(this.t);
    return this.origin.clone(scratch[0]).add(dir);
  }

  /**
   * Normalize the direction and set t to the distance between a and b.
   * @returns {this}
   */
  normalize() {
    if ( t === 1 ) return;
    const tmpB = this._tmpB();
    this.t = HPoint.distanceBetween(this.a, tmpB);
    this.direction.normalize();
    return this;
  }

  /**
   * Unnormalize the direction, setting it to multiple of t and setting t to 1.
   * @returns {this}
   */
  unnormalize() {
    if ( t !== 1 ) return;
    this.direction.multiplyScalar(this.t);
    this.t = 1;
    return this;
  }

  // ----- NOTE: Static factory methods ----- //

  /**
   * Construct a segment from two endpoints. Reuses a.
   * @param {HPoint2d} a
   * @param {HPoint2d} b
   * @returns {Segment2d}
   */
  static fromEndpoints(a, b) {
    const dir = b.clone().subtract(a);
    return new this(a, dir);
  }

  /**
   * Construct a segment from an origin, direction, and optional t value.
   * Reuse origin and direction.
   * @param {HPoint2d} origin
   * @param {HPoint2d} direction
   * @param {number} [t=1]
   * @param {boolean} [keepBuffer=true]   If true, use the existing origin and direction buffer.
   * @returns {Segment2d}
   */
  static fromRay(origin, direction, t = 1) {
    const out = new this(origin, direction);
    out.t = t;
    return out;
  }

  // ----- NOTE: Intersection tests ----- //

  /**
   * Does this segment intersect a line?
   * @param {Line2d} line
   * @returns {boolean}
   */
  lineIntersects(line) {
    // Same as Edge2d
    const a = this.a;
    const b = this.b;
    const dotA = line.dot(a);
    const dotB = line.dot(b);

    // Adjust signs using the sign of w, to avoid division.
    const sideA = dotA * Math.sign(a.w);
    const sideB = dotB * Math.sign(b.w);

    // Check if a and b are on opposite sides or touching the line.
    return (sideA * sideB) <= 0;
  }

  /**
   * Does this segment intersect another?
   * @param {Segment2d} other
   * @returns {boolean}
   */
  intersects(other) {
    // Same as Edge2d.
    // Test if points straddle the other line. Both must be true for finite segments.
    return other.lineIntersects(this.line) && this.lineIntersects(other.line);
  }

  /**
   * What is the intersection point between this segment and another?
   * @param {Segment2d} other
   * @returns {HPoint2d}
   */
  intersection(other) {
    if ( !this.intersects(other) ) return null;
    const ix = this.line.intersection(other.line);

    // If collinear, return null if disjoint.
    if ( ix._x.almostEqual(0) && ix._y.almostEqual(0) && ix._w.almostEqual(0) ) {
      const a = this.a;
      const b = this.b;
      const c = other.a;
      const d = other.b;
      if ( !(intervalsOverlap(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(c.x, d.x), Math.max(c.x, d.x))
          && intervalsOverlap(Math.min(a.y, b.y), Math.max(a.y, b.y), Math.min(c.y, d.y), Math.max(c.y, d.y))) ) return null;
    }
    return ix;
  }

  /**
   * What is the t value along this segment where another segment intersects this one?
   * @param {Segment2d} other
   * @returns {number|null} 0 at a, 1 at b.
   */
  intersectionT(other) {
    const l1 = this.line;
    const l2 = other.line;

    // Test a and b against other line. See lineIntersects.
    const l2 = other.line;
    const dotA = l2.dot(this.a);
    const dotB = l2.dot(this.b);
    const sideA = dotA * Math.sign(a.w);
    const sideB = dotB * Math.sign(b.w);
    if ( (sideA * sideB) > 0 ) return null;

    // Test c and d against this line. See lineIntersects.
    const l1 = this.line;
    const dotC = l1.dot(other.a);
    const dotD = l1.dot(other.b);
    const sideC = dotC * Math.sign(a.w);
    const sideD = dotD * Math.sign(b.w);
    if ( (sideC * sideD) > 0 ) return null;

    // Calculate parametric t (along a -> b).
    // (If s was wanted, could sub in sideC and sideD).
    return (sideA === sideB) ? 0 : sideA / (sideA - sideB);
  }
}

/**
 * Helper to get the side value for testing intersection of a line against a segment.
 * @param {Line2d} line
 * @param {HPoint2d} a
 * @returns {number}
 */
function sideSign(line, a) { return line.dot(a) * Math.sign(a.w); }

/**
 * Helper to check if two 1d scalar intervals [min1, max1] and [min2, max2] overlap.
 * @param {number} min1
 * @param {number} max1
 * @param {number} min2
 * @param {number} max2
 * @returns {boolean}
 */
function intervalsOverlap(min1, max1, min2, max2) { return Math.max(min1, min2) <= Math.min(max1, max2); }
