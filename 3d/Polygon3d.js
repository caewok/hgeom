/* globals
*/
/* eslint no-unused-vars: ["error", { "argsIgnorePattern": "^_" }] */
"use strict";

import * as Point3dUtils from "./kernelPoint3d.js";
import { HPoint3d } from "./HPoint3d.js";

export class Polygon3d {
  /** @type {number} */
  n = 0;

  /** @type {TypedArray} */
  _buffer;

  /** @type {number} */
  _offset = 0;

  constructor(n = 0, buf = null, off = 0) {
    this.n = n;
    this._buffer = buf || new Float64Array(this.n * 4);
    this._offset = off;
  }

  /**
   * Iterate over the points of this polygon.
   * Each point is a view that if modified, modifies the polygon.
   * @yields {HPoint3d}
   */
  *iteratePoints() {
    const n = this.n;
    const pt = new HPoint3d(this._buffer, this._offset);
    for ( let i = 0; i < n; i += 1 ) yield pt.bind(i);
  }

  /**
   * Transform this polygon by a 4x4 matrix.
   * @param {TypedArray} m      Matrix
   * @param {number} [mo=0]     Offset for start of matrix in array
   * @returns {this}
   */
  transform(m, mo = 0) {
    Point3dUtils.transformPoints(m, mo, this._buffer, this._offset, this.n);
    return this;
  }

  /**
   * Get a specific point by index.
   * @param {number} index
   * @param {HPoint3d} [out]
   * @returns {HPoint3d}
   */
  getPoint(index, out) {
    out ||= new HPoint3d();
    const off = this._offset + (index * 4);
    out._buffer = this._buffer;
    out._offset = off;
    return out.clone(out);
  }

  /**
   * Set a specific point by index from another point object.
   * @param {number} index
   * @param {HPoint3d|object} pt
   * @returns {this}
   */
  setPoint(index, pt) {
    const off = this._offset + (index * 4);
    this._buffer[off] = pt._x ?? pt.x ?? 0;
    this._buffer[off + 1] = pt._y ?? pt.y ?? 0;
    this._buffer[off + 2] = pt._z ?? pt.z ?? pt.elevationZ ?? 0;
    this._buffer[off + 3] = pt._w ?? pt.w ?? 1;
    return this;
  }

  /**
   * Create a deep clone of this polygon.
   * @param {Polygon3d} [out]
   * @returns {Polygon3d}
   */
  clone(out) {
    const buf = new Float64Array(this._buffer.slice(this._offset, this._offset + (this.n * 4)));
    out ||= new this.constructor(this.n, buf, 0);
    return out;
  }

  /**
   * Calculate the 3D axis-aligned bounding box (AABB) of the polygon.
   * @param {HPoint3d} [outMin]
   * @param {HPoint3d} [outMax]
   * @returns {{min: HPoint3d, max: HPoint3d}}
   */
  getBounds(outMin, outMax) {
    outMin ||= new HPoint3d();
    outMax ||= new HPoint3d();
    if (this.n === 0) {
      outMin.set(0, 0, 0, 1);
      outMax.set(0, 0, 0, 1);
      return { min: outMin, max: outMax };
    }

    const buf = this._buffer;
    let off = this._offset;

    outMin.set(buf[off], buf[off + 1], buf[off + 2], buf[off + 3]);
    outMax.set(buf[off], buf[off + 1], buf[off + 2], buf[off + 3]);
    off += 4;

    for (let i = 1; i < this.n; i++, off += 4) {
      const w = buf[off + 3] || 1;
      const x = buf[off] / w;
      const y = buf[off + 1] / w;
      const z = buf[off + 2] / w;
      if (x < outMin.x) outMin.x = x;
      if (x > outMax.x) outMax.x = x;
      if (y < outMin.y) outMin.y = y;
      if (y > outMax.y) outMax.y = y;
      if (z < outMin.z) outMin.z = z;
      if (z > outMax.z) outMax.z = z;
    }
    return { min: outMin, max: outMax };
  }

  /**
   * Calculate the perimeter length of the 3D polygon.
   * @returns {number}
   */
  perimeter() {
    if (this.n < 2) return 0;
    let p = 0;
    const buf = this._buffer;
    const off = this._offset;

    for (let i = 0; i < this.n; i++) {
      const j = (i + 1) % this.n;
      const offI = off + (i * 4);
      const offJ = off + (j * 4);

      const wi = buf[offI + 3] || 1;
      const wj = buf[offJ + 3] || 1;

      const xi = buf[offI] / wi;
      const yi = buf[offI + 1] / wi;
      const zi = buf[offI + 2] / wi;

      const xj = buf[offJ] / wj;
      const yj = buf[offJ + 1] / wj;
      const zj = buf[offJ + 2] / wj;

      const dx = xj - xi;
      const dy = yj - yi;
      const dz = zj - zi;
      p += Math.sqrt((dx * dx) + (dy * dy) + (dz * dz));
    }
    return p;
  }

  /**
   * Calculate the centroid of the 3D polygon.
   * @param {HPoint3d} [out]
   * @returns {HPoint3d}
   */
  centroid(out) {
    out ||= new HPoint3d();
    if (this.n === 0) return out.set(0, 0, 0, 1);

    let cx = 0;
    let cy = 0;
    let cz = 0;
    const buf = this._buffer;
    const off = this._offset;

    for (let i = 0; i < this.n; i++) {
      const offI = off + (i * 4);
      const w = buf[offI + 3] || 1;
      cx += buf[offI] / w;
      cy += buf[offI + 1] / w;
      cz += buf[offI + 2] / w;
    }
    return out.set(cx / this.n, cy / this.n, cz / this.n, 1);
  }

  /**
   * Translate the polygon by (dx, dy, dz).
   * @param {number} dx
   * @param {number} dy
   * @param {number} dz
   * @returns {this}
   */
  translate(dx, dy, dz) {
    const buf = this._buffer;
    let off = this._offset;
    for (let i = 0; i < this.n; i++, off += 4) {
      const w = buf[off + 3] || 1;
      buf[off] += dx * w;
      buf[off + 1] += dy * w;
      buf[off + 2] += dz * w;
    }
    return this;
  }

  /**
   * Factory method to create a Polygon3d from an array of point objects or HPoint3d.
   * @param {Array<object|HPoint3d>} points
   * @returns {Polygon3d}
   */
  static fromPoints(points) {
    const n = points.length;
    const buf = new Float64Array(n * 4);
    const poly = new this(n, buf, 0);
    for (let i = 0; i < n; i++) {
      poly.setPoint(i, points[i]);
    }
    return poly;
  }
}
