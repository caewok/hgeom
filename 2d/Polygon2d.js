/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import * as Point2dUtils from "./kernelPoint2d.js";
import { HPoint2d } from "./HPoint2d.js";

export class Polygon2d {
  /** @type {number} */
  n = 0;

  /** @type {TypedArray} */
  _buffer;

  /** @type {number} */
  _offset = 0;

  constructor(n = 0, buf = null, off = 0) {
    this.n = n;
    this._buffer = buf || new Float64Array(this.n * 3);
    this._offset = off;
  }

  /**
   * Iterate over the points of this polygon.
   * Each point is a view that if modified, modifies the polygon.
   * @yields {HPoint2d}
   */
  *iteratePoints() {
    const n = this.n;
    const pt = new HPoint2d(this._buffer, this._offset);
    for ( let i = 0; i < n; i += 1 ) yield pt.bind(i);
  }

  /**
   * Transform this polygon by a 3x3 matrix.
   * @param {TypedArray} m      Matrix
   * @param {number} [mo=0]     Offset for start of matrix in array
   * @returns {this}
   */
  transform(m, mo = 0) {
    Point2dUtils.transformPoints(m, mo, this._buffer, this._offset, this.n);
    return this;
  }

  /**
   * Get a specific point by index.
   * @param {number} index
   * @param {HPoint2d} [out]
   * @returns {HPoint2d}
   */
  getPoint(index, out) {
    out ||= new HPoint2d();
    const off = this._offset + (index * 3);
    out._buffer = this._buffer;
    out._offset = off;
    return out.clone(out);
  }

  /**
   * Set a specific point by index from another point object.
   * @param {number} index
   * @param {HPoint2d|object} pt
   * @returns {this}
   */
  setPoint(index, pt) {
    const off = this._offset + (index * 3);
    this._buffer[off] = pt._x ?? pt.x ?? 0;
    this._buffer[off + 1] = pt._y ?? pt.y ?? 0;
    this._buffer[off + 2] = pt._w ?? pt.w ?? 1;
    return this;
  }

  /**
   * Create a deep clone of this polygon.
   * @param {Polygon2d} [out]
   * @returns {Polygon2d}
   */
  clone(out) {
    const buf = new Float64Array(this._buffer.slice(this._offset, this._offset + (this.n * 3)));
    out ||= new this.constructor(this.n, buf, 0);
    return out;
  }

  /**
   * Calculate the axis-aligned bounding box (AABB) of the polygon.
   * @param {HPoint2d} [outMin]
   * @param {HPoint2d} [outMax]
   * @returns {{min: HPoint2d, max: HPoint2d}}
   */
  getBounds(outMin, outMax) {
    outMin ||= new HPoint2d();
    outMax ||= new HPoint2d();
    if (this.n === 0) {
      outMin.set(0, 0, 1);
      outMax.set(0, 0, 1);
      return { min: outMin, max: outMax };
    }

    const buf = this._buffer;
    let off = this._offset;

    outMin.set(buf[off], buf[off + 1], buf[off + 2]);
    outMax.set(buf[off], buf[off + 1], buf[off + 2]);
    off += 3;

    for (let i = 1; i < this.n; i++, off += 3) {
      const w = buf[off + 2] || 1;
      const x = buf[off] / w;
      const y = buf[off + 1] / w;
      if (x < outMin.x) outMin.x = x;
      if (x > outMax.x) outMax.x = x;
      if (y < outMin.y) outMin.y = y;
      if (y > outMax.y) outMax.y = y;
    }
    return { min: outMin, max: outMax };
  }

  /**
   * Calculate the signed area of the 2D polygon (Shoelace formula).
   * @returns {number}
   */
  signedArea() {
    if (this.n < 3) return 0;
    let area = 0;
    const buf = this._buffer;
    const off = this._offset;

    for (let i = 0; i < this.n; i++) {
      const j = (i + 1) % this.n;
      const offI = off + (i * 3);
      const offJ = off + (j * 3);

      const xi = buf[offI] / (buf[offI + 2] || 1);
      const yi = buf[offI + 1] / (buf[offI + 2] || 1);
      const xj = buf[offJ] / (buf[offJ + 2] || 1);
      const yj = buf[offJ + 1] / (buf[offJ + 2] || 1);

      area += (xi * yj) - (xj * yi);
    }
    return area * 0.5;
  }

  /**
   * Calculate the absolute area of the polygon.
   * @returns {number}
   */
  area() {
    return Math.abs(this.signedArea());
  }

  /**
   * Calculate the perimeter length of the polygon.
   * @returns {number}
   */
  perimeter() {
    if (this.n < 2) return 0;
    let p = 0;
    const buf = this._buffer;
    const off = this._offset;

    for (let i = 0; i < this.n; i++) {
      const j = (i + 1) % this.n;
      const offI = off + (i * 3);
      const offJ = off + (j * 3);

      const xi = buf[offI] / (buf[offI + 2] || 1);
      const yi = buf[offI + 1] / (buf[offI + 2] || 1);
      const xj = buf[offJ] / (buf[offJ + 2] || 1);
      const yj = buf[offJ + 1] / (buf[offJ + 2] || 1);

      const dx = xj - xi;
      const dy = yj - yi;
      p += Math.sqrt((dx * dx) + (dy * dy));
    }
    return p;
  }

  /**
   * Calculate the centroid of the polygon.
   * @param {HPoint2d} [out]
   * @returns {HPoint2d}
   */
  centroid(out) {
    out ||= new HPoint2d();
    if (this.n === 0) return out.set(0, 0, 1);

    let cx = 0;
    let cy = 0;
    const buf = this._buffer;
    const off = this._offset;

    for (let i = 0; i < this.n; i++) {
      const offI = off + (i * 3);
      cx += buf[offI] / (buf[offI + 2] || 1);
      cy += buf[offI + 1] / (buf[offI + 2] || 1);
    }
    return out.set(cx / this.n, cy / this.n, 1);
  }

  /**
   * Translate the polygon by (dx, dy).
   * @param {number} dx
   * @param {number} dy
   * @returns {this}
   */
  translate(dx, dy) {
    const buf = this._buffer;
    let off = this._offset;
    for (let i = 0; i < this.n; i++, off += 3) {
      const w = buf[off + 2] || 1;
      buf[off] += dx * w;
      buf[off + 1] += dy * w;
    }
    return this;
  }

  /**
   * Factory method to create a Polygon2d from an array of point objects or HPoint2d.
   * @param {Array<object|HPoint2d>} points
   * @returns {Polygon2d}
   */
  static fromPoints(points) {
    const n = points.length;
    const buf = new Float64Array(n * 3);
    const poly = new this(n, buf, 0);
    for (let i = 0; i < n; i++) {
      poly.setPoint(i, points[i]);
    }
    return poly;
  }
}
