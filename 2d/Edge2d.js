/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import { HPoint2d } from "./HPoint2d.js";
import { Line2d } from "./Line2d.js";

const scratch = HPoint2d.createN(5);

/**
 * 2d segment represented as two endpoints.
 * Points are treated as pass-through objects.
 * Used primarily by Polygon2d.
 */
export class Edge2d {

  /** @type {HPoint2d} */
  a;

  /** typeof {HPoint2d} */
  b;

  constructor(a, b) {
    this.a = a;
    this.b = b;
  }

  /** @type {HPoint2d<Point>} */
  get origin() { return a; }

  /** @type {HPoint2d<Vector>} Not normalized. */
  get direction() { return b.clone().subtract(a); }

  /** @type {Line2d} */
  get line() {
    return Line2d.fromPoints(this.a, this.b);
  }

  // ----- NOTE: Static factory methods ----- //

  // ----- NOTE: Intersection tests ----- //

  /**
   * Does this edge intersect a line?
   * @param {Line2d} line
   * @returns {boolean}
   */
  lineIntersects(line) {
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
   * Does this edge intersect another?
   * @param {Edge2d} other
   * @returns {boolean}
   */
  intersects(other) {
    // Test if points straddle the other line. Both must be true for finite segments.
    return other.lineIntersects(this.line) && this.lineIntersects(other.line);
  }

  /**
   * What is the intersection point between this edge and another?
   * @param {Edge2d} other
   * @returns {HPoint2d|null}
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
   * What is the t value along this edge where another edge intersects this one?
   * @param {Edge2d} other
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
    const sideC = dotA * Math.sign(a.w);
    const sideD = dotB * Math.sign(b.w);
    if ( (sideC * sideD) > 0 ) return null;

    // Calculate parametric t (along a -> b).
    // (If s was wanted, could sub in sideC and sideD).
    return (sideA === sideB) ? 0 : sideA / (sideA - sideB);
  }
}

/**
 * Helper to check if two 1d scalar intervals [min1, max1] and [min2, max2] overlap.
 * @param {number} min1
 * @param {number} max1
 * @param {number} min2
 * @param {number} max2
 * @returns {boolean}
 */
function intervalsOverlap(min1, max1, min2, max2) { return Math.max(min1, min2) <= Math.min(max1, max2); }