/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import { HPoint2d } from "./HPoint2d.js";

/**
 * Axis-aligned bounding box.
 * Represented by two Points.
 * Min and max points are assumed to be w = 1, and steps are taken to ensure that
 * when creating new bounding boxes from other objects.
 */

export class AABB2d {

  static POINT_STRIDE = 3; // For x, y, w.

  static STRIDE = this.POINT_STRIDE * 2; // Min and max.

  static pointClass = Array;

  static POINT_COORDS = ["x", "y"];

  /** @type {number} */
  _offset = 0;

  /** @type {TypedArray|[]} */
  _buffer;

  /** @type {HPoint2d} */
  #min;

  /** @type {HPoint2d} */
  #max;

  /** View of minimum corner. Cursor view; rebinds on box movement. */
  get min() {
    // TODO: Should this instead be handled in buffer and offset setters?
    this._min._buffer = this._buffer;
    this._min._offset = this._offset;
    return this._min;
  }

  /** View of maximum corner. Cursor view; rebinds on box movement. */
  get max() {
    this._max._buffer = this._buffer;
    this._max._offset = this._offset;
    return this._max;
  }

  set min(value) {
    this._min.copyFrom(value);
  }

  set max(value) {
    this._max.copyFrom(value);
  }

  constructor(buff = new Array(this.constructor.STRIDE, off = 0) {
    this._offset = off;
    this._buffer = buff;

    this._min = new HPoint2d(buff, off);
    this._max = new HPoint2d(buff, off + this.constructor.POINT_STRIDE);
  }

  /**
   * Copy this AABB to another.
   * @param {AABB} [other]
   * @returns {AABB} other
   */
  clone(out) {
    if ( out === this ) return out;
    out ||= new this();
    out.min = this.min;
    out.max = this.max;
    return out;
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


  // ----- NOTE: Resetting ----- //

  /**
   * Set min/max to positive and negative infinity, respectively.
   * Creates a null bounding box that can easily be modified by comparing to actual values.
   * @returns {AABB}
   */
  _clear() {
    this.min.set(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, 1);
    this.max.set(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, 1);
    return this;
  }

  /**
   * Normalize min and max as necessary.
   * Done in place.
   */
  _normalize() {
    this.min.euclideanNormalization();
    this.max.euclideanNormalization();
  }

  // ----- NOTE: Factory methods ----- //

  /**
   * Create a new AABB with infinite bounds.
   * @returns {AABB2d}
   */
  static create() {
    const out = new this();
    out._clear();
    return out;
  }

  /**
   * Create a new AABB from min and max values.
   * @param {number} minX
   * @param {number} minY
   * @param {number} maxX
   * @param {number} maxY
   * @returns {AABB2d}
   */
  static createBox(
    minX = Number.POSITIVE_INFINITY,
    minY = Number.POSITIVE_INFINITY,
    maxX = Number.NEGATIVE_INFINITY,
    maxY = Number.NEGATIVE_INFINITY ) {

    const out = new this();
    out.min.set(minX, minY);
    out.max.set(maxX, maxY);
    return out;
  }

  /**
   * Create a new bounding box from minimum and maximum points.
   * If the two points share a buffer contiguously, you can just use the constructor.
   * @param {HPoint2d} min
   * @param {HPoint2d} max
   * @param {AABB2d} [out]
   * @returns {AABB2d}
   */
  static fromMinMax(min, max, out) {
    out ??= new this();
    out.min.copyFrom(min);
    out.max.copyFrom(max);
    return out;
  }

  /**
   * Create a new bounding box from an array of points.
   * @param {HPoint2d[]} pts
   * @param {AABB2d} [out]
   * @returns {AABB2d}
   */
  static fromPoints(pts, out) {
    out ??= new this();
    out._clear();
    const { min, max } = out;
    for ( const pt of pts ) {
      min.cMin(pt);
      max.cMax(pt);
    }
    return out;
  }

  /**
   * Create a new bounding box from a 2d point buffer
   * @param {Array|Float32Array|Float64Array} buffer
   * @param {AABB2d} [out]
   * @returns {AABB2d}
   */
  static fromPointBuffer(buffer, out) {
    out ??= new this();
    out._clear();
    const tmpPt = new HPoint2d(buffer, 0);
    for ( const pt of tmpPt.iterateOverBufferPoints() ) {
      min.cMin(pt);
      max.cMax(pt);
    }
    return out;
  }

  /**
   * Union multiple bounds.
   * @param {AABB[]} bounds
   * @param {AABB} [out]
   * @returns {AABB}
   */
  static union(bounds, out) {
    out ||= new this();
    out._clear();
    const { min, max } = out;
    for ( const bound of bounds ) {
      min.cMin(bounds.min);
      max.cMax(bounds.max);
    }
    return out;
  }

  // ----- NOTE: Methods ----- //

  /**
   * Make the bounds finite.
   * @returns {this}
   */
  makeFinite() {
    this.min.makeFinite();
    this.max.makeFinite();
    return this;
  }

  // ----- NOTE: Overlap and contains methods ---- //

  /**
   * Does this bounding box contain the point?
   * @param {PointArray} p
   * @param {number} [epsilon]        How close to min/max for the point to count as contained
   * @returns {AABB}
   */
  containsPoint(p, axes, epsilon) {
    axes ??= this.constructor.axes;
    const { min, max } = this;

    // Need w = 1 for the axes tests to work.
    p.perspectiveDivide();
    min.perspectiveDivide();
    max.perspectiveDivide();

    for ( const coord of this.constructor.POINT_COORDS ) {
      if ( !p[coord].almostBetween(min[coord], max[coord], epsilon) ) return false;
    }
    return true;
  }

  /**
   * Does this AABB overlap another?
   * @param {AABB} other
   * @returns {boolean}
   */
  overlapsAABB(other) {
    // Separating Axis Theorem: Must overlap on every axis.
    // A.minX <= B.maxX && A.maxX >= B.minX && ...same for y, z
    const { min: minA, max: maxA } = this;
    const { min: minB, max: maxB } = other;

    minA.perspectiveDivide();
    maxA.perspectiveDivide();
    minB.perspectiveDivide();
    maxB.perspectiveDivide();

    for ( const coord of this.constructor.POINT_COORDS ) {
      // If not overlapping on an axis, return false.
      if ( minA[coord].almostEqual(minB[coord]) ) continue;
      if ( maxA[coord] < minB[coord] || maxB[coord] < minA[coord] ) return false;
    }
    return true;
  }

  /**
   * Does the segment cross this aabb or is contained within?
   * Will perspective divide the segment.
   * @param {object} segment
   * - @prop {PointArray} a
   * - @prop {PointArray} b
   * @returns {boolean}
   */
  overlapsSegment(segment) {
    // Slab method (Liang-Barsky)
    // Initialize t-interval for the infinite line's intersection with the AABB.
    let tmin = -Infinity;
    let tmax = Infinity;
    const { a, b } = segment;
    a.euclideanNormalization(); // Set to p0 below, so must be normalized.
    using rayDirection = b.subtract(a); // Vector, so not normalized (handled in subtract).

    for ( let i = 0, n = this.constructor.DIMS; i < n; i += 1 ) {
      const min = this.min.arr[i];
      const max = this.max.arr[i]
      const p0 = a.arr[i];
      const rd = rayDirection.arr[i];
      if ( rd.almostEqual(0) ) {
        // Segment is parallel to the slab for this axis.
        // If segment origin is outside the slab, it can never intersect.
        if ( p0 < min || p0 > max ) return false;
        // Otherwise, the infinite line is always within this slab. Proceed to next axis.
      }

      // Segment is not parallel.
      const invD = 1.0 / rd;
      let t1 = (min - p0) * invD;
      let t2 = (max - p0) * invD;

      // Ensure t1 is the intersection with the "near" plane and t2 with the "far" plane.
      if ( t1 > t2 ) [t1, t2] = [t2, t1]; // Swap.

      // Update the overall intersection interval [tmin, tmax].
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);

      // If the intersection interval becomes invalid, the line misses the box.
      if ( tmin > tmax ) return false;
    }

    // After checking all axes, [tmin, tmax] is the interval where the infinite
    // line intersects the AABB. The final step is to check if this interval
    // overlaps with the segment's own interval, which is [0, 1].
    // Two intervals [a, b] and [c, d] overlap if a <= d and b >= c.
    // return tmin <= 1.0 && tmax >= 0.0;
    return (1.0).almostGreaterThan(tmin) && (0.0).almostLessThan(tmax);
  }

}

