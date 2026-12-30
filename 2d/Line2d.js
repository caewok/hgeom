/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import { HPoint2d } from "./HPoint2d.js";

/**
 * Dual of two 2d lines is a 2d point. Dual of two 2d points is a line.
 */
export class HLine2d extends HPoint2d {

  // ----- NOTE: Synonym getters ----- //

  // Homogenous lines may use a, b, c.
  // See Photogrammetric Computer Vision section 5.1.2.1, page 197.
  //  xcos φ+ ysin φ−d= 0 ,
  get a() { return this._x; }

  set a(value) { this._x = value; }

  get b() { return this._y; }

  set b(value) { return this._y = value; }

  get c() { return this._w; }

  set c(value) { return this._w = value; }


  // ----- NOTE: Normalization ----- //

  get isNormalizedEuclidean() { return (this.a ** 2 + this.b ** 2) === 1; }

  /**
   * Euclidean normalization.
   * See Photogrammetric Computer Vision section 5.1.2.2, page 199.
   * Once normalized, [a, b, 0] is the normal and [c] is -d (distance to origin)
   * @returns {HLine2d} this
   */
  euclideanNormalization() {
    // For lines, divide by magnitude of the a, b.
    if ( !this.isNormalizedEuclidean ) {
      const mag = Math.sqrt(this.a ** 2 + this.b ** 2);
      this.scale(mag);
    }
    return this;
  }

  /**
   * Normal of the line. This point will be normalized first.
   * @param {HPoint2d} [out]
   * @returns {HPoint2d} New point or out.
   */
  normal(out) {
    this.euclideanNormalization();
    out ??= new this();
    return out.set(this.a, this.b, 0);
  }

  /**
   * Distance from the origin. This point will be normalized first.
   * @returns {number}
   */
  distanceFromOrigin() {
    this.euclideanNormalization();
    return -this.c;
  }

  // ----- NOTE: Static factory methods ----- //

  /**
   * Create a line from two points.
   * @param {HPoint2d} a
   * @param {HPoint2d} b
   * @param {HLine2d} [out]
   * @returns {HLine2d} New line or out.
   */
  static fromPoints(a, b, out) {
    out ??= new this();
    return this.cross(a, b, out);
  }

  /**
   * Intersect two lines.
   * @param {HLine2d} a
   * @param {HLine2d} b
   * @param {HPoint2d} [out]
   * @returns {HPoint2d} New point or out.
   *
   */
  static intersection(a, b, out) {
    out ??= new HPoint2d();
    return this.cross(a, b, out);
  }
}
