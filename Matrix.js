/* globals
*/
"use strict";

import { EPSILON } from "./const.js";

const range = n => Array.from({ length: n }, (_, i) => i);
const snapZero = v => (Math.abs(v) < 1e-08 ? 0 : v);

/**
 * Row-major matrix stored in an Array or TypedArray, starting at _offset.
 * Points are row vectors: p' = p • M. Translation is in the last row, and
 * A • B applies A first, then B.
 */
export class MatrixAbstract {

  /** @type {number} */
  _offset = 0;

  /** @type {TypedArray|[]} */
  _buffer;

  /** @type {number} */
  #nrow = 0;

  /** @type {number} */
  #ncol = 0;

  get nrow() { return this.#nrow; }

  get ncol() { return this.#ncol; }

  get DIMS() { return this.#nrow * this.#ncol; }

  constructor(nrow = 0, ncol = nrow, buff = new Array(nrow * ncol).fill(0), off = 0) {
    this.#nrow = nrow;
    this.#ncol = ncol;
    this._offset = off;
    this._buffer = buff;
  }

  /**
   * Create a zero matrix.
   * @param {number} nrow
   * @param {number} [ncol]
   * @returns {MatrixAbstract}
   */
  static create(nrow, ncol = nrow) { return new this(nrow, ncol); }

  // ----- NOTE: Buffer views ----- //

  /**
   * Cursor view: shift the view to the next matrix.
   * For matrices, this only works if you know the rows and columns of the next matrix.
   * @param {number} nextRows     Number of rows in the next matrix
   * @param {number} nextCols     Number of cols in the next matrix
   * @returns {this}
   */
  shiftBindingForward(nextRows, nextCols) {
    this._offset += (this.DIMS);
    this.#nrow = nextRows;
    this.#ncol = nextCols;
    return this;
  }

  /**
   * Cursor view: shift the view to the previous matrix.
   * For matrices, this only works if you know the rows and columns of the next matrix.
   * @param {number} prevRows     Number of rows in the previous matrix
   * @param {number} prevCols     Number of cols in the previous matrix
   * @returns {this}
   */
  shiftBindingBackward(prevRows, prevCols) {
    this._offset -= (prevRows * prevCols);
    this.#nrow = prevRows;
    this.#ncol = prevCols;
    return this;
  }

  /**
   * Cursor view: shift the view along the buffer.
   * For matrices, this only works if you know the rows and columns of the next matrix.
   * @param {number} n      The number of matrices along the buffer to move, assuming
   *                        all matrices have the same number of rows and columns
   * @returns {this}
   */
  bind(n = 0) {
    this._offset += (n * this.DIMS);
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

  // ----- NOTE: Copying and cloning ----- //

  /**
   * Create a new matrix that contains the same values as this one.
   * A new buffer will be constructed.
   * @param {MatrixAbstract} [out]            Object in which to store the cloned values
   * @returns {MatrixAbstract} The out object
   */
  clone(out) {
    out ||= new this.constructor(this.nrow, this.ncol);
    return out.copyFrom(this);
  }

  /**
   * Copy values from another matrix to this one.
   * If the other matrix is larger, only copies what will fit.
   * If this matrix is larger, will copy the entire matrix, leaving the rest unmodified.
   * @param {MatrixAbstract} other
   * @returns {this}
   */
  copyFrom(other) {
    const n = Math.min(this.DIMS, other.DIMS);
    for ( let i = 0; i < n; i += 1 ) this._buffer[this._offset + i] = other._buffer[other._offset + i];
    return this;
  }

  // ----- NOTE: Statice creation ----- //

  /**
   * Create multiple matrices that share a buffer.
   * @param {number} [n]
   * @param {class} [bufferClass = Array]
   * @returns {HPoint3d[]}
   */
  static createN(n, nrow, ncol, bufferClass=Array) {
    const ndims = nrow * ncol;
    const buffer = new bufferClass(n * ndims).fill(0);
    const out = Array(n);
    for ( let i = 0; i < n; i += 1 ) out[i] = new this(nrow, ncol, buffer, i * ndims);
    return out;
  }

  /**
   * Create a buffer that holds multiple matrices.
   * @param {number} n
   * @param {number} nrow
   * @param {number} ncol
   * @param {class} [bufferClass = Array]
   * @param {boolean} [createClass=true]    Also build the point class pointing to the first?
   * @returns {Matrix|Array|Float64Array|Float32Array}
   */
  static createNArray(n, nrow, ncol, bufferClass = Array, createClass = true) {
    const buffer = new bufferClass(n * nrow * ncol).fill(0);
    if ( createClass ) return new this(nrow, ncol, buffer);
    return buffer;
  }

  // ----- NOTE: Indexers ---- //

  /**
   * Get the value at a row,col index.
   * Row major, so row 0: col0, col1, ... row 1: col0, col1, ...
   * @param {number} r      Row index, from 0
   * @param {number} c      Column index, from 0
   * @returns {number}
   */
  get(r, c) { return this._buffer[this._offset + (r * this.ncol) + c]; }

  /**
   * Set the value at a row,col index.
   * @param {number} r      Row index, from 0
   * @param {number} c      Column index, from 0
   * @param {number} value  Value to set
   * @returns {this}
   */
  set(r, c, value) {
    this._buffer[this._offset + (r * this.ncol) + c] = value;
    return this;
  }

  /**
   * Return a new matrix with smaller or equal dimensions from this matrix.
   * Uses a new buffer.
   * @param {object} [opts]
   * @param {number} [opts.rowStart=0]      First row to keep, indexed from 0
   * @param {number} [opts.rowEnd]          Last row to keep, inclusive; defaults to last row
   * @param {number} [opts.colStart=0]      First column to keep, indexed from 0
   * @param {number} [opts.colEnd]          Last column to keep, inclusive; defaults to last column
   * @returns {Matrix} New matrix
   */
  subset({ rowStart = 0, rowEnd = this.nrow - 1, colStart = 0, colEnd = this.ncol - 1, out } = {}) {
    const nrow = (rowEnd - rowStart) + 1;
    const ncol = (colEnd - colStart) + 1;
    out ||= new MatrixAbstract(nrow, ncol);
    for ( let r = 0; r < nrow; r += 1 ) {
      for ( let c = 0; c < ncol; c += 1 ) out.set(r, c, this.get(rowStart + r, colStart + c));
    }
    return out;
  }

  /**
   * Return a new matrix that omits a specific row from this matrix.
   * @param {number} row            Row number to omit
   * @param {Matrix} out            Out matrix
   * @returns {Matrix} New matrix
   */
  dropRow(row = 0, out) { /* eslint-disable-line default-param-last */
    out ||= new MatrixAbstract(this.nrow - 1, this.ncol);
    for ( let r = 0; r < out.nrow; r += 1 ) {
      const src = r < row ? r : r + 1;
      for ( let c = 0; c < out.ncol; c += 1 ) out.set(r, c, this.get(src, c));
    }
    return out;
  }

  /**
   * Return a new matrix that omits a specific row from this matrix.
   * @param {number} col            Column number to omit
   * @param {Matrix} out            Out matrix
   * @returns {Matrix} New matrix
   */
  dropColumn(col = 0, out) { /* eslint-disable-line default-param-last */
    out ||= new MatrixAbstract(this.nrow, this.ncol - 1);
    for ( let r = 0; r < out.nrow; r += 1 ) {
      for ( let c = 0; c < out.ncol; c += 1 ) out.set(r, c, this.get(r, c < col ? c : c + 1));
    }
    return out;
  }

  /**
   * Return a new matrix that adds a specific row to this matrix.
   * @param {TypedArray|number[]}   Row data to add
   * @param {number} row            Row number to insert. 0 will insert first, 1 after row 0, ...
   * @param {Matrix} out            Out matrix
   * @returns {Matrix} New matrix
   */
  addRow(row, data = [], out) { /* eslint-disable-line default-param-last */
    out ||= new MatrixAbstract(this.nrow + 1, this.ncol);
    for ( let r = 0; r < out.nrow; r += 1 ) {
      const src = r < row ? r : r - 1;
      for ( let c = 0; c < out.ncol; c += 1 ) out.set(r, c, r === row ? data[c] : this.get(src, c));
    }
    return out;
  }

  /**
   * Return a new matrix that adds a specific column to this matrix.
   * @param {TypedArray|number[]}   Column data to add
   * @param {number} col            Column number to insert
   * @param {Matrix} out            Out matrix
   * @returns {Matrix} New matrix
   */
  addColumn(col, data = [], out) { /* eslint-disable-line default-param-last */
    out ||= new MatrixAbstract(this.nrow, this.ncol + 1);
    for ( let r = 0; r < out.nrow; r += 1 ) {
      for ( let c = 0; c < out.ncol; c += 1 ) out.set(r, c, c === col ? data[r] : this.get(r, c < col ? c : c - 1));
    }
    return out;
  }

  // ----- NOTE: Iterators ----- //

  /**
   * Iterate every element in row-major order.
   */
  *[Symbol.iterator]() {
    for ( let i = 0, n = this.DIMS; i < n; i += 1 ) yield this._buffer[this._offset + i];
  }

  /**
   * Iterate a single row.
   */
  *iterateRow(r) {
    for ( let c = 0, cMax = this.ncol; c < cMax; c += 1 ) yield this.get(r, c);
  }

  /**
   * Iterate a single column.
   */
  *iterateColumn(c) {
    for ( let r = 0, rMax = this.nrow; r < rMax; r += 1 ) yield this.get(r, c);
  }

  /**
   * For each element in the matrix, apply the callback.
   * To modify the element, call set in the callback.
   * @param {function} callback     Function that can take:
   *   - @param {number} element
   *   - @param {number} row
   *   - @param {number} col
   *   - @param {Matrix} this
   */
  forEach(callback) {
    const { nrow, ncol } = this;
    for ( let r = 0; r < nrow; r += 1 ) {
      for ( let c = 0; c < ncol; c += 1 ) callback(this.get(r, c), r, c, this);
    }
  }

  /**
   * Same as forEach but does not use get and does not determine row, col.
   * @param {function} callback     Function that can take:
   *   - @param {number} element
   *   - @param {number} i
   *   - @param {Matrix} this
   */
  _forEach(callback) {
    const o = this._offset;
    for ( let i = 0, n = this.DIMS; i < n; i += 1 ) callback(this._buffer[o + i], i, this);
  }

  /**
   * Set each element of the matrix in turn to the value returned by the callback.
   * For convenience; can accomplish the same thing using forEach directly.
   * @param {function} callback       See forEach.
   */
  setElements(callback) {
    const setter = (elem, r, c, mat) => mat.set(r, c, callback(elem, r, c, mat));
    this.forEach(setter);
    return this; // For convenience.
  }

  /**
   * Same as setElements but does not use get and does not determine row, col.
   * @param {function} callback     Function that can take:
   *   - @param {number} element
   *   - @param {number} i
   *   - @param {Matrix} this
   */
  _setElements(callback) {
    const setter = (elem, i, mat) => mat._buffer[mat._offset + i] = callback(elem, i, mat);
    this._forEach(setter);
    return this;
  }

  forEachDiagonal(callback) {
    const ln = Math.min(this.nrow, this.ncol);
    for ( let i = 0; i < ln; i += 1 ) callback(this.get(i, i), i, this);
    return this; // For convenience.
  }

  setDiagonal(callback) {
    const setter = (elem, i, mat) => mat.set(i, i, callback(elem, i, mat));
    this.forEachDiagonal(setter);
    return this; // For convenience.
  }

  setRow(row, values = []) {
    if ( this.ncol !== values.length ) throw Error(`Matrix#setRow|Need ${this.ncol} values.`);
    for ( let c = 0; c < this.ncol; c += 1 ) this.set(row, c, values[c]);
    return this; // For convenience.
  }

  setColumn(col, values = []) {
    const nr = this.nrow;
    if ( nr !== values.length ) throw Error(`Matrix#setColumn|Need ${nr} values.`);
    for ( let r = 0, i = 0; r < nr; r += 1, i += 1 ) this.set(r, col, values[i]);
    return this; // For convenience.
  }

  // ----- NOTE: Construction from arrays ----- //

  /**
   * Create a column from a 2D array, where the outer array stores the rows.
   * e.g.
   * Matrix.from2dArray([
   *   [r0c0, r1c0]
   *   [r1c0, r1c1]
   * @param {Array[Array[]]} arr
   * @returns {Matrix}
   */
  static from2dArray(arr, out) {
    const nrow = arr.length;
    const ncol = arr[0].length;
    out ||= this.empty(nrow, ncol);
    out.setElements((elem, r, c) => arr[r][c]);
    return out;
  }

  /**
   * Uses the array provided unless a typed array is required, and then copies it.
   * @param {Array|TypedArray} arr
   * @param {number} rows
   * @param {number} cols
   */
  static fromRowMajorArray(arr, rows, cols, out) {
    if ( rows * cols !== arr.length ) throw new Error("Matrix.fromRowMajorArray|Rows or columns incorrectly specified.");
    out ||= this.create(rows, cols);
    return out._setElements((elem, i) => arr[i]);
  }

  static fromColumnMajorArray(arr, rows, cols, out) {
    if ( rows * cols !== arr.length ) throw new Error("Matrix.fromColumnMajorArray|Rows or columns incorrectly specified.");
    out ||= this.create(rows, cols);
    return out.setElements((elem, r, c) => arr[(c * rows) + r]);
  }

  /**
   * Copy the values of this array to a new array, in column-major format.
   * @param {Array|TypedArray} arr
   * @returns {Array|TypedArray} arr or a new array.
   */
  toColumnMajorArray(arr) {
    arr ||= new this._buffer.constructor(this.DIMS);
    this.forEach((elem, r, c) => arr[(c * this.nrow) + r] = elem);
    return arr;
  }

  // ----- NOTE: Simple matrix construction ----- //

  /**
   * Create an empty matrix.
   * @param {number} rows
   * @param {number} [cols]
   * @returns {Matrix}
   */
  static empty(rows, cols = rows) { return this.create(rows, cols); }

  /**
   * Fill with identity matrix
   * @returns {Matrix}
   */
  identity() {
    this.zero();
    return this.setConstantDiagonal(1);
  }

  /**
   * Set every element to 0.
   * @returns {this}
   */
  zero() {
    this._setElements(() => 0);
    return this;
  }

  /**
   * View a point as a 1 x 3 or 1 x 4 row vector that shares the point's buffer.
   * @param {HPointAbstract} p
   * @returns {MatrixAbstract}
   */
  static fromHPoint(p) {
    const n = p._z === undefined ? 3 : 4;
    return new MatrixAbstract(1, n, p._buffer, p._offset);
  }

  /**
   * Set diagonal to a constant.
   * @param {number} [c=1]     Constant to use
   * @returns {this} For convenience
   */
  setConstantDiagonal(c = 1) {
    const ln = Math.min(this.nrow, this.ncol);
    for ( let i = 0; i < ln; i += 1 ) this.set(i, i, c);
    return this;
  }

  // ----- NOTE: Equality ----- //

  /**
   * Does this matrix equal another?
   * @param {Matrix} other
   * @returns {boolean}
   */
  equals(other) {
    if ( !(this.nrow === other.nrow && this.ncol === other.ncol) ) return false;
    for ( let r = 0; r < this.nrow; r += 1 ) {
      for ( let c = 0; c < this.ncol; c += 1 ) if ( this.get(r, c) !== other.get(r, c) ) return false;
    }
    return true;
  }

  /**
   * Does this matrix almost equal another?
   * @param {Matrix} other
   * @param {number} epsilon
   * @returns {boolean}
   */
  almostEquals(other, epsilon = EPSILON) {
    if ( !(this.nrow === other.nrow && this.ncol === other.ncol) ) return false;
    for ( let r = 0; r < this.nrow; r += 1 ) {
      for ( let c = 0; c < this.ncol; c += 1 ) {
        if ( Math.abs(this.get(r, c) - other.get(r, c)) > epsilon ) return false;
      }
    }
    return true;
  }

  // ----- NOTE: Basic math operations ----- //

  /**
   * See https://stackoverflow.com/questions/4492678/swap-rows-with-columns-transposition-of-a-matrix-in-javascript
   * @param {Matrix} out  Optional matrix to use for the returned data.
   * @returns {Matrix}
   */
  transpose(out) {
    out ||= new MatrixAbstract(this.ncol, this.nrow);
    // Copy first, so that out may be this.
    const values = [...this];
    for ( let r = 0; r < this.nrow; r += 1 ) {
      for ( let c = 0; c < this.ncol; c += 1 ) out.set(c, r, values[(r * this.ncol) + c]);
    }
    return out;
  }

  /**
   * Add another matrix to this one.
   * @param {Matrix} other
   * @returns {this}
   */
  add(other) {
    if ( this.nrow !== other.nrow || this.ncol !== other.ncol ) throw new Error("Matrices cannot be added.");
    return this._combine(other, (a, b) => a + b);
  }

  /**
   * Subtract another matrix from this one.
   * @param {Matrix} other
   * @returns {this}
   */
  subtract(other) {
    if ( this.nrow !== other.nrow || this.ncol !== other.ncol ) throw new Error("Matrices cannot be subtracted.");
    return this._combine(other, (a, b) => a - b);
  }

  // ----- NOTE: Element multiplication ----- //

  /**
   * Multiply this matrix, element by element, by another. You probably want `multiply`.
   * @param {HPointAbstract} other
   * @returns {this}
   */
  elemMultiply(other) {
    if ( this.nrow !== other.nrow || this.ncol !== other.ncol ) throw new Error("Matrices cannot be multiplied by element.");
    return this._combine(other, (a, b) => a * b);
  }

  _combine(other, fn) {
    return this._setElements((a, i) => fn(a, other._buffer[other._offset + i]));
  }

  /**
   * Invert each element of this matrix. You probably want `invert`.
   * @returns {this}
   */
  elemInvert() { return this._setElements(a => 1 / a); }

  // ----- NOTE: Multiplication ----- //

  /**
   * Multiply this and another matrix. this • other.
   * @param {Matrix} other
   * @returns {Matrix}
   */
  multiply(other, out = this) {
    const rowsA = this.nrow;
    const colsA = this.ncol;
    const colsB = other.ncol;
    if ( colsA !== other.nrow ) throw new Error("Matrices cannot be multiplied.");
    if ( out.nrow !== rowsA || out.ncol !== colsB ) throw new Error(`Matrix#multiply|out must be ${rowsA} x ${colsB}.`);

    // Compute into a temporary array, so that out may be this or other.
    const values = new Array(rowsA * colsB);
    for ( let r = 0; r < rowsA; r += 1 ) {
      for ( let c = 0; c < colsB; c += 1 ) {
        let sum = 0;
        for ( let k = 0; k < colsA; k += 1 ) sum += this.get(r, k) * other.get(k, c);
        values[(r * colsB) + c] = sum;
      }
    }
    return out._setElements((elem, i) => values[i]);
  }

  multiplyPoint(point, out = point) {
    const pt = MatrixAbstract.fromHPoint(point);
    pt.multiply(this, MatrixAbstract.fromHPoint(out));
    return out;
  }

  /**
   * Faster 2x2 multiplication.
   * If matrix is larger than 2x2, rest will be ignored.
   * Strassen's algorithm
   * JSBench.me: ~ 30% slower to multiply, versus this multiply2x2
   * https://jsbench.me/qql9d8m0eg/1
   * @param {Matrix} other
   * @returns {Matrix}
   */
  multiply2x2(other) {
    // Row-major: aRC is at (R * ncol) + C.
    const oA = this._offset;
    const a00 = this._buffer[oA + 0];
    const a01 = this._buffer[oA + 1];

    const a10 = this._buffer[oA + 2];
    const a11 = this._buffer[oA + 3];

    const oB = other._offset;
    const b00 = other._buffer[oB + 0];
    const b01 = other._buffer[oB + 1];

    const b10 = other._buffer[oB + 2];
    const b11 = other._buffer[oB + 3];

    const m1 = (a00 + a11) * (b00 + b11);
    const m2 = (a10 + a11) * b00;
    const m3 = a00 * (b01 - b11);
    const m4 = a11 * (b10 - b00);
    const m5 = (a00 + a01) * b11;
    const m6 = (a10 - a00) * (b00 + b01);
    const m7 = (a01 - a11) * (b10 + b11);

    // Row 0
    this._buffer[oA + 0] = m1 + m4 - m5 + m7;
    this._buffer[oA + 1] = m3 + m5;

    // Row 1
    this._buffer[oA + 2] = m2 + m4;
    this._buffer[oA + 3] = m1 - m2 + m3 + m6;

    return this;
  }

  // ----- NOTE: Inversion ----- //

  /**
   * Invert a matrix.
   * https://stackoverflow.com/questions/1148309/inverting-a-4x4-matrix
   * https://github.com/willnode/N-Matrix-Programmer
   * https://github.com/willnode/matrix-inversion/blob/main/javascript/index.js
   * @param {Matrix} out
   * @returns {Matrix}
   * Testing:
     m = new Matrix([[1, 2], [3, 4]])
     m = new Matrix([[1, 4, 5], [3, 2, 4], [3, 1, 3]])
     m = new Matrix([[1,4,5,6], [3,2,4,5], [3,1,3,4], [13,14,15,16]])
     i = m.multiply(m.invert())
     i.almostEqual(Matrix.identity(m.dim1,m.dim2))
   *
   */
  invert(out) {
    out ||= this.constructor.empty(this.nrow, this.ncol);
        if ( this.nrow < 2 || this.nrow !== this.ncol ) {
      console.error("Cannot use invert on a non-square matrix.");
      return undefined;
    }

    const n = this.nrow;
    const x = range(n);
    const y = range(n);
    const k = {};
    let det = this.constructor.optimizedNDet(n, this, x, y, k);
    if ( !det ) throw new Error("Matrix is not invertible");

    det = 1 / det;

    // Compute into a temporary array, so that out may be this.
    const values = new Array(n * n);
    if ( n === 2 ) {
      values[0] = det * this.get(1, 1);
      values[1] = det * -this.get(0, 1);
      values[2] = det * -this.get(1, 0);
      values[3] = det * this.get(0, 0);
    } else {
      for ( let iy = 0; iy < n; iy += 1 ) {
        for ( let ix = 0; ix < n; ix += 1 ) {
          const plus = (ix + iy) % 2 === 0 ? 1 : -1;
          const xf = x.filter(e => e !== ix);
          const yf = y.filter(e => e !== iy);
          const der = this.constructor.optimizedNDet(n - 1, this, yf, xf, k);
          values[(iy * n) + ix] = det * plus * der;
        }
      }
    }
    out._setElements((elem, i) => values[i]);
    return out;
  }

  /**
   * Return the determinant of this matrix;
   */
  determinant() {
    if ( this.nrow < 2 || this.nrow !== this.ncol ) {
      console.error("Cannot calculate determinant of non-square matrix.");
      return undefined;
    }
    const n = this.nrow;
    const x = range(n);
    const y = range(n);
    const k = {};
    return this.constructor.optimizedNDet(n, this, x, y, k);
  }

  /**
   * Calculate the determinant, recursively.
   * @param {number} n        Matrix rows or columns
   * @param {Matrix} m        Matrix
   * @param {number[]} x
   * @param {number[]} y
   * @param {{string: number}} k
   * @returns {number}
   */
  static optimizedNDet(n, m, x, y, k) {
    const mk = `${x.join()}|${y.join()}`;
    if ( !k[mk] ) {
      if ( n > 2 ) {
        let d = 0;
        let plus = 1;
        for ( let i = 0; i < n; i += 1 ) {
          const ix = x[i];
          const iy = y[0];
          const xf = x.filter(e => e !== ix);
          const yf = y.filter(e => e !== iy);
          const der = this.optimizedNDet(n - 1, m, xf, yf, k);
          d += m.get(iy, ix) * plus * der;
          plus *= -1;
        }
        k[mk] = d;

      } else {
        const a = m.get(y[0], x[0]);
        const b = m.get(y[0], x[1]);
        const c = m.get(y[1], x[0]);
        const d = m.get(y[1], x[1]);
        k[mk] = (a * d) - (b * c);
      }
    }
    return k[mk];
  }

  // ----- NOTE: Debugging ----- //

  print({ startR, startC, endR, endC } = {}) {
    startR ??= 0;
    startC ??= 0;
    endR ??= this.nrow;
    endC ??= this.ncol;

    // Console.table prints arrays of arrays nicely.
    const out = new Array(endR - startR);
    for ( let r = startR; r < endR; r += 1 ) out[r] = new Array(endC - startC);
    for ( let r = startR; r < endR; r += 1 ) {
      const arrR = out[r];
      for ( let c = startC; c < endC; c += 1 ) arrR[c] = this.get(r, c);
    }
    console.table(out);
  }

  toString() { return `Matrix<${this.nrow},${this.ncol}>`; }
}


/**
 * Specialized 3x3 matrix for performance.
 */
export class Matrix3x3 extends MatrixAbstract {

  constructor(_nrow, _ncol, buff = new Array(9).fill(0), off = 0) {
    super(3, 3, buff, off);
  }

  static create(nrow = 3, ncol = nrow) {
    if ( nrow !== 3 || ncol !== 3 ) throw new Error("Matrix3x3 must be 3 x 3.");
    return new this();
  }

  /**
   * Multiply a homogenous {x,y,w} point by this matrix.
   * Modifies the point data in place.
   * Same as HPoint2d.transform
   * @param {HPoint2d} point
   * @returns {HPoint2d}
   */
  multiplyPoint(point, out = point) {
    // Cache current values to prevent overwrite during calculation.
    const { _x, _y, _w } = point;

    const o = this._offset;
    const m = this._buffer;
    out._buffer[out._offset] = (m[o] * _x) + (m[o + 3] * _y) + (m[o + 6] * _w);
    out._buffer[out._offset + 1] = (m[o + 1] * _x) + (m[o + 4] * _y) + (m[o + 7] * _w);
    out._buffer[out._offset + 2] = (m[o + 2] * _x) + (m[o + 5] * _y) + (m[o + 8] * _w);
    return out;
  }

  /**
   * Faster 1x3 multiplication
   * @param {Matrix} other    A 1x3 matrix, like Matrix.prototype.fromPoint2d
   * @returns {Matrix} The same 1x3 matrix, modified in place.
   */
  multiply1x3(other) {
    // Row-major: aRC is at (R * ncol) + C.
    const oA = this._offset;
    const a00 = this._buffer[oA + 0];
    const a01 = this._buffer[oA + 1];
    const a02 = this._buffer[oA + 2];

    const a10 = this._buffer[oA + 3];
    const a11 = this._buffer[oA + 4];
    const a12 = this._buffer[oA + 5];

    const a20 = this._buffer[oA + 6];
    const a21 = this._buffer[oA + 7];
    const a22 = this._buffer[oA + 8];

    const oB = other._offset;
    const b00 = other._buffer[oB + 0];
    const b01 = other._buffer[oB + 1];
    const b02 = other._buffer[oB + 2];

    other._buffer[oB + 0] = (a00 * b00) + (a10 * b01) + (a20 * b02);
    other._buffer[oB + 1] = (a01 * b00) + (a11 * b01) + (a21 * b02);
    other._buffer[oB + 2] = (a02 * b00) + (a12 * b01) + (a22 * b02);

    return other;
  }

  /**
   * Faster 3x3 multiplication
   * Laderman's.
   * https://www.ams.org/journals/bull/1976-82-01/S0002-9904-1976-13988-2/S0002-9904-1976-13988-2.pdf
   * JSBench suggests 50% to use normal multiply
   * https://jsbench.me/c8l9d973rm/1
   * @param {Matrix3x3} other
   * @returns {Matrix3x3}
   */
  multiply(other, out = this) {
    // The fast path below handles only an in-place 3x3 multiply.
    if ( out !== this || other.nrow !== 3 || other.ncol !== 3 ) return super.multiply(other, out);

    // Row-major: aRC is at (R * ncol) + C.
    const oA = this._offset;
    const a00 = this._buffer[oA + 0];
    const a01 = this._buffer[oA + 1];
    const a02 = this._buffer[oA + 2];

    const a10 = this._buffer[oA + 3];
    const a11 = this._buffer[oA + 4];
    const a12 = this._buffer[oA + 5];

    const a20 = this._buffer[oA + 6];
    const a21 = this._buffer[oA + 7];
    const a22 = this._buffer[oA + 8];

    // Row-major: aRC is at (R * ncol) + C.
    const oB = other._offset;
    const b00 = other._buffer[oB + 0];
    const b01 = other._buffer[oB + 1];
    const b02 = other._buffer[oB + 2];

    const b10 = other._buffer[oB + 3];
    const b11 = other._buffer[oB + 4];
    const b12 = other._buffer[oB + 5];

    const b20 = other._buffer[oB + 6];
    const b21 = other._buffer[oB + 7];
    const b22 = other._buffer[oB + 8];

    const m1 = (a00 + a01 + a02 - a10 - a11 - a21 - a22) * b11;
    const m2 = (a00 - a10) * (b11 - b01);
    const m3 = a11 * (b01 - b00 + b10 - b11 - b12 - b20 + b22);
    const m4 = (a10 - a00 + a11) * (b00 - b01 + b11);
    const m5 = (a10 + a11) * (b01 - b00);
    const m6 = a00 * b00;
    const m7 = (a20 - a00 + a21) * (b00 - b02 + b12);
    const m8 = (a20 - a00) * (b02 - b12);
    const m9 = (a20 + a21) * (b02 - b00);
    const m10 = (a00 + a01 + a02 - a11 - a12 - a20 - a21) * b12;
    const m11 = a21 * (b02 - b00 + b10 - b11 - b12 - b20 + b21);
    const m12 = ( a21 - a02 + a22) * (b11 + b20 - b21);
    const m13 = (a02 - a22) * (b11 - b21);
    const m14 = a02 * b20;
    const m15 = (a21 + a22) * (b21 - b20);
    const m16 = (a11 - a02 + a12) * (b12 + b20 - b22);
    const m17 = (a02 - a12) * (b12 - b22);
    const m18 = (a11 + a12) * (b22 - b20);
    const m19 = a01 * b10;
    const m20 = a12 * b21;
    const m21 = a10 * b02;
    const m22 = a20 * b01;
    const m23 = a22 * b22;

    // Row 0
    this._buffer[oA + 0] = m6 + m14 + m19;
    this._buffer[oA + 1] = m1 + m4 + m5 + m6 + m12 + m14 + m15;
    this._buffer[oA + 2] = m6 + m7 + m9 + m10 + m14 + m16 + m18;

    // Row 1
    this._buffer[oA + 3] = m2 + m3 + m4 + m6 + m14 + m16 + m17;
    this._buffer[oA + 4] = m2 + m4 + m5 + m6 + m20;
    this._buffer[oA + 5] = m14 + m16 + m17 + m18 + m21;

    // Row 2
    this._buffer[oA + 6] = m6 + m7 + m8 + m11 + m12 + m13 + m14;
    this._buffer[oA + 7] = m12 + m13 + m14 + m15 + m22;
    this._buffer[oA + 8] = m6 + m7 + m8 + m9 + m23;

    return this;
  }

  // ----- NOTE: Transformation ----- //

  /**
   * Rotation matrix for a given angle, rotating around X axis.
   * @param {number} angle          Radians
   * @param {Matrix3x3} [out]
   * @returns {Matrix3x3}
   */
  static rotationX(angle, out) {
    out ||= this.empty();
    return rotationX(angle, out);
  }

  /**
   * Rotation matrix for a given angle, rotating around Y axis.
   * @param {number} angle          Radians
   * @param {Matrix3x3} [out]
   * @returns {Matrix3x3}
   */
  static rotationY(angle, out) {
    out ||= this.empty();
    return rotationY(angle, out);
  }

  /**
   * Rotation matrix for a given angle, rotating around Z axis.
   * @param {number} angle
   * @param {Matrix3x3} [out]
   * @returns {Matrix3x3}
   */
  static rotationZ(angle, out) {
    out ||= this.empty();
    return rotationZ(angle, out);
  }

  /**
   * Combine rotation matrixes for x, y, and z.
   * @param {object} angles   Object with x, y, or z radian angles
   * @param {Matrix3x3} [out]
   * @returns {Matrix3x3}
   */
  static rotationXYZ(angles, out) {
    out ||= this.empty();
    return rotationXYZ(angles, out);
  }

  /**
   * Translation matrices
   * @param {object} values   Object with x, y, or z distance values
   * @param {Matrix3x3} [out]
   * @returns {Matrix3x3}
   */
  static translation(values, out) {
    out ||= this.empty();
    out.identity();

    /*
    [1, 0, 0],
    [0, 1, 0],
    [x, y, 1]

    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [x, y, z, 1]
    */
    out.set(2, 0, values.x || 0);
    out.set(2, 1, values.y || 0);
    return out;
  }

  /**
   * Scalar matrix for x, y.
   * @param {object} dims   Object with x, y, or z scalar values
   * @param {Matrix3x3} [out]
   * @returns {Matrix3x3}
   */
  static scale(dims, out) {
    out ||= this.empty();
    out.identity();
    /*
    [x, 0, 0],
    [0, y, 0],
    [0, 0, 1]

    [x, 0, 0, 0],
    [0, y, 0, 0],
    [0, 0, z, 0],
    [0, 0, 0, 1]
    */
    out.set(0, 0, dims.x ?? 1);
    out.set(1, 1, dims.y ?? 1);
    return out;
  }

  /**
   * Multiple transforms.
   * @param {object} [opts]
   * @param {object} [opts.angles]
   * @param {object} [opts.dims]
   * @param {object} [opts.center]
   * @param {object} [out]
   * @returns {Matrix3x3}
   */
  static modelTransform({ angles, dims, center, out } = {}) {
    out ||= this.empty();
    out.identity();

    const txMat = this.empty();
    if ( dims ) {
      this.scale(dims, txMat);
      out.multiply(txMat);
    }
    if ( angles ) {
      this.rotationXYZ(angles, txMat);
      out.multiply(txMat);
    }
    if ( center ) {
      this.translation(center, txMat);
      out.multiply(txMat);
    }
    return out;
  }

}


/**
 * Specialized 4x4 matrix for performance.
 */
export class Matrix4x4 extends MatrixAbstract {

  constructor(_nrow, _ncol, buff = new Array(16).fill(0), off = 0) {
    super(4, 4, buff, off);
  }

  static create(nrow = 4, ncol = nrow) {
    if ( nrow !== 4 || ncol !== 4 ) throw new Error("Matrix4x4 must be 4 x 4.");
    return new this();
  }

  /**
   * Multiply a homogenous {x,y,z,w} point by this matrix.
   * Modifies the point data in place.
   * Same as HPoint3d.transform
   * @param {HPoint3d} point
   * @returns {HPoint3d}
   */
  multiplyPoint(point, out = point) {
    // Cache current values to prevent overwrite during calculation.
    const { _x, _y, _z, _w } = point;

    const o = this._offset;
    const m = this._buffer;
    out._buffer[out._offset] = (m[o] * _x) + (m[o + 4] * _y) + (m[o + 8] * _z) + (m[o + 12] * _w);
    out._buffer[out._offset + 1] = (m[o + 1] * _x) + (m[o + 5] * _y) + (m[o + 9] * _z) + (m[o + 13] * _w);
    out._buffer[out._offset + 2] = (m[o + 2] * _x) + (m[o + 6] * _y) + (m[o + 10] * _z) + (m[o + 14] * _w);
    out._buffer[out._offset + 3] = (m[o + 3] * _x) + (m[o + 7] * _y) + (m[o + 11] * _z) + (m[o + 15] * _w);
    return out;
  }


  /**
   * Faster 1x4 multiplication
   * Foundry bench puts this at ~ 75% of multiply.
   * @param {Matrix} other    A 1x4 matrix, like Matrix.prototype.fromPoint3d
   * @returns {Matrix} The 1x4 matrix, modified in place.
   */
  multiply1x4(other) {

    // Row-major: aRC is at (R * ncol) + C.
    const oA = this._offset;
    const a00 = this._buffer[oA + 0];
    const a01 = this._buffer[oA + 1];
    const a02 = this._buffer[oA + 2];
    const a03 = this._buffer[oA + 3];

    const a10 = this._buffer[oA + 4];
    const a11 = this._buffer[oA + 5];
    const a12 = this._buffer[oA + 6];
    const a13 = this._buffer[oA + 7];

    const a20 = this._buffer[oA + 8];
    const a21 = this._buffer[oA + 9];
    const a22 = this._buffer[oA + 10];
    const a23 = this._buffer[oA + 11];

    const a30 = this._buffer[oA + 12];
    const a31 = this._buffer[oA + 13];
    const a32 = this._buffer[oA + 14];
    const a33 = this._buffer[oA + 15];

    const oB = other._offset;
    const b00 = other._buffer[oB + 0];
    const b01 = other._buffer[oB + 1];
    const b02 = other._buffer[oB + 2];
    const b03 = other._buffer[oB + 3];

    other._buffer[oB + 0] = (a00 * b00) + (a10 * b01) + (a20 * b02) + (a30 * b03);
    other._buffer[oB + 1] = (a01 * b00) + (a11 * b01) + (a21 * b02) + (a31 * b03);
    other._buffer[oB + 2] = (a02 * b00) + (a12 * b01) + (a22 * b02) + (a32 * b03);
    other._buffer[oB + 3] = (a03 * b00) + (a13 * b01) + (a23 * b02) + (a33 * b03);

    return other;
  }

  /**
   * Faster 4x4 multiplication
   * https://jsbench.me/bpl9dgtem6/1
   * regular looped multiply is 60% slower.
   * FYI, this could be faster but appears to be modular arithmetic:
   * https://www.nature.com/articles/s41586-022-05172-4.pdf
   * @param {Matrix4x4} other
   * @returns {Matrix4x4}
   */
  multiply4x4(other) {
    // Row-major: aRC is at (R * ncol) + C.
    const oA = this._offset;
    const a00 = this._buffer[oA + 0];
    const a01 = this._buffer[oA + 1];
    const a02 = this._buffer[oA + 2];
    const a03 = this._buffer[oA + 3];

    const a10 = this._buffer[oA + 4];
    const a11 = this._buffer[oA + 5];
    const a12 = this._buffer[oA + 6];
    const a13 = this._buffer[oA + 7];

    const a20 = this._buffer[oA + 8];
    const a21 = this._buffer[oA + 9];
    const a22 = this._buffer[oA + 10];
    const a23 = this._buffer[oA + 11];

    const a30 = this._buffer[oA + 12];
    const a31 = this._buffer[oA + 13];
    const a32 = this._buffer[oA + 14];
    const a33 = this._buffer[oA + 15];

    // Row-major: aRC is at (R * ncol) + C.
    const oB = other._offset;
    const b00 = other._buffer[oB + 0];
    const b01 = other._buffer[oB + 1];
    const b02 = other._buffer[oB + 2];
    const b03 = other._buffer[oB + 3];

    const b10 = other._buffer[oB + 4];
    const b11 = other._buffer[oB + 5];
    const b12 = other._buffer[oB + 6];
    const b13 = other._buffer[oB + 7];

    const b20 = other._buffer[oB + 8];
    const b21 = other._buffer[oB + 9];
    const b22 = other._buffer[oB + 10];
    const b23 = other._buffer[oB + 11];

    const b30 = other._buffer[oB + 12];
    const b31 = other._buffer[oB + 13];
    const b32 = other._buffer[oB + 14];
    const b33 = other._buffer[oB + 15];

    // Row 0
    this._buffer[oA + 0] = (a00 * b00) + (a01 * b10) + (a02 * b20) + (a03 * b30);
    this._buffer[oA + 1] = (a00 * b01) + (a01 * b11) + (a02 * b21) + (a03 * b31);
    this._buffer[oA + 2] = (a00 * b02) + (a01 * b12) + (a02 * b22) + (a03 * b32);
    this._buffer[oA + 3] = (a00 * b03) + (a01 * b13) + (a02 * b23) + (a03 * b33);

    // Row 1
    this._buffer[oA + 4] = (a10 * b00) + (a11 * b10) + (a12 * b20) + (a13 * b30);
    this._buffer[oA + 5] = (a10 * b01) + (a11 * b11) + (a12 * b21) + (a13 * b31);
    this._buffer[oA + 6] = (a10 * b02) + (a11 * b12) + (a12 * b22) + (a13 * b32);
    this._buffer[oA + 7] = (a10 * b03) + (a11 * b13) + (a12 * b23) + (a13 * b33);

    // Row 2
    this._buffer[oA + 8] = (a20 * b00) + (a21 * b10) + (a22 * b20) + (a23 * b30);
    this._buffer[oA + 9] = (a20 * b01) + (a21 * b11) + (a22 * b21) + (a23 * b31);
    this._buffer[oA + 10] = (a20 * b02) + (a21 * b12) + (a22 * b22) + (a23 * b32);
    this._buffer[oA + 11] = (a20 * b03) + (a21 * b13) + (a22 * b23) + (a23 * b33);

    // Row 3
    this._buffer[oA + 12] = (a30 * b00) + (a31 * b10) + (a32 * b20) + (a33 * b30);
    this._buffer[oA + 13] = (a30 * b01) + (a31 * b11) + (a32 * b21) + (a33 * b31);
    this._buffer[oA + 14] = (a30 * b02) + (a31 * b12) + (a32 * b22) + (a33 * b32);
    this._buffer[oA + 15] = (a30 * b03) + (a31 * b13) + (a32 * b23) + (a33 * b33);

    return this;
  }

  // ----- NOTE: Perspective and Orthogonal transformations ----- //

  /**
   * Specifies an orthogonal viewing matrix.
   */
  static orthogonal(left, right, top, bottom, near, far, M) {
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);

    M ||= this.empty();
    M.zero();

    // Diagonals.
    M.set(0, 0, -2 * lr);
    M.set(1, 1, -2 * bt);
    M.set(2, 2, 2 * nf);
    M.set(3, 3, 1);

    // Bottom row.
    M.set(3, 0, (left + right) * lr);
    M.set(3, 1, (top + bottom) * bt);
    M.set(3, 2, (far + near) * nf);

    /*
    2/(r - l),    0,          0,    0,
    0,    2/(t - b),          0,    0,
    0,            0,  2/(n - f),    0,
    (l + r)/(l - r), (b + t)/(b - t), (n + f)/(n - f), 1,
    */
    return M;
  }

  /**
   * Specifies an orthogonal viewing matrix.
   * Used for WebGPU, where near/far clip planes correspond to a normalized device coordinate Z range of [0, 1].
   */
  static orthogonalZO(left, right, top, bottom, near, far, M) {
    M = this.orthogonal(left, right, top, bottom, near, far, M);

    // Modify for ZO matrix.
    const nf = 1 / (near - far);
    M.set(2, 2, nf);
    M.set(3, 2, near * nf);

    /*
    2/(r - l),    0,          0,    0,
    0,    2/(t - b),          0,    0,
    0,            0,  1/(n - f),    0,
    (l + r)/(l - r), (b + t)/(b - t), n/(n - f), 1,
    */
    return M;
  }

  /**
   * Specifies a viewing frustum (perspective projection matrix) in the world coordinate system.
   * See
   * https://registry.khronos.org/OpenGL-Refpages/gl2.1/xhtml/gluPerspective.xml
   * https://gamedev.stackexchange.com/questions/12726/understanding-the-perspective-projection-matrix-in-opengl
   * http://www.opengl-tutorial.org/beginners-tutorials/tutorial-3-matrices/
   * http://www.songho.ca/opengl/gl_projectionmatrix.html
   * https://webglfundamentals.org/webgl/lessons/webgl-3d-perspective.html
   *
   * @param {number} fovRadians     Field of view angle, in radians, in the y direction
   * @param {number} aspect   Aspect ratio that determines fov in the x direction. Ratio of x (width) to y (height).
   * @param {number} zNear    Distance from the viewer to the near clipping plane (always positive)
   * @param {number|Infinity} zFar     Distance from the viewer to the far clipping plane (always positive)
   * @returns {Matrix} 4x4 Matrix, in row-major format
   */
  static perspective(fovRadians, aspect, zNear, zFar, M) {
    const f = Math.tan((Math.PI * 0.5) - (0.5 * fovRadians));

    M ||= this.empty();
    M.zero();
    M.set(0, 0, f / aspect); // DIAG0
    M.set(1, 1, f);          // F
    M.set(2, 3, -1);         // -1

    if ( zFar !== Infinity ) {
      const rangeInv = 1.0 / (zNear - zFar);
      M.set(2, 2, (zNear + zFar) * rangeInv);    // DIAG2
      M.set(3, 2, 2 * zNear * zFar * rangeInv);  // A
    } else {
      M.set(2, 2, -1);         // DIAG2
      M.set(3, 2, -2 * zNear); // A
    }
    return M;

    /*
      DIAG0,   0,    0,      0,
      0,       f,    0,      0,
      0,       0,    DIAG2,  -1,
      0,       0,    A,      0
    */
  }

  /**
   * Specifies a viewing frustum (perspective projection matrix) in the world coordinate system.
   * Used for WebGPU, where near/far clip planes correspond to a normalized device coordinate Z range of [0, 1].
   * @param {number} fovRadians     Field of view angle, in radians, in the y direction
   * @param {number} aspect   Aspect ratio that determines fov in the x direction. Ratio of x (width) to y (height).
   * @param {number} zNear    Distance from the viewer to the near clipping plane (always positive)
   * @param {number|Infinity} zFar     Distance from the viewer to the far clipping plane (always positive);
   *                                   Pass Infinity for infinite projection matrix.
   * @returns {Matrix} 4x4 Matrix, in row-major format
   */
  static perspectiveZO(fovRadians, aspect, zNear, zFar, M) {
    const f = Math.tan((Math.PI * 0.5) - (0.5 * fovRadians));

    M ||= this.empty();
    M.zero();
    M.set(0, 0, f / aspect); // DIAG1
    M.set(1, 1, f);          // F
    M.set(2, 3, -1);         // -1

    if ( zFar !== Infinity ) {
      const rangeInv = 1.0 / (zNear - zFar);
      M.set(2, 2, zFar * rangeInv);              // DIAG2
      M.set(3, 2, zNear * zFar * rangeInv);      // A
    } else {
      M.set(2, 2, -1);         // DIAG2
      M.set(3, 2, -zNear);     // A
    }
    return M;

    /*
      DIAG0,   0,    0,      0,
      0,       f,    0,      0,
      0,       0,    DIAG2,  -1,
      0,       0,    A,      0
    */
  }

  static perspectiveDegrees(fovDegrees, aspect, zNear, zFar, M) {
    return this.perspective(fovDegrees * (Math.PI / 180), aspect, zNear, zFar, M);
  }

  /**
   * Specifies a perspective matrix.
   * See
   * https://registry.khronos.org/OpenGL-Refpages/gl2.1/xhtml/glFrustum.xml
   *
   * @param {number} left   Coordinate for left vertical clipping plane
   * @param {number} right  Coordinate for right vertical clipping plane
   * @param {number} bottom Coordinate for the bottom horizontal clipping plane
   * @param {number} top    Coordinate for the top horizontal clipping plane
   * @param {number} zNear    Distance from the viewer to the near clipping plane (always positive)
   * @param {number} zFar     Distance from the viewer to the far clipping plane (always positive)
   * @param {FlatMatrix} M      Out matrix to use
   * @returns {FlatMatrix} 4x4 Matrix, in row-major format
   */
  static frustum(left, right, bottom, top, zNear, zFar, M) {
    const A = (right + left) / (right - left);
    const B = (top + bottom) / (top - bottom);
    const C = -((zFar + zNear) / (zFar - zNear));
    const D = -((2 * zFar * zNear) / (zFar - zNear));

    M ||= this.empty();
    M.zero();

    M.set(0, 0, (2 * zNear) / (right - left));
    M.set(1, 1, (2 * zNear) / (top - bottom));
    M.set(2, 0, A);
    M.set(2, 1, B);
    M.set(2, 2, C);
    M.set(2, 3, -1);
    M.set(3, 2, D);
    return M;

    /*
      (2 * zNear) / (right - left),  0,                            0,  0,
      0,                             (2 * zNear) / (top - bottom), 0,  0,
      A,                             B,                            C,  -1,
      0,                             0,                            D,  0
    */
  }

  /**
   * Construct a camera matrix given the position of the camera, position of the
   * target the camera is observing, the a vector pointing directly up.
   *
   * See
   * https://webglfundamentals.org/webgl/lessons/webgl-3d-camera.html
   * https://www.scratchapixel.com/lessons/mathematics-physics-for-computer-graphics/lookat-function
   * https://www.geertarien.com/blog/2017/07/30/breakdown-of-the-lookAt-function-in-OpenGL/
   *
   * @param {HPoint3d} cameraPosition
   * @param {HPoint3d} target
   * @param {HPoint3d} up
   * @returns {Matrix} 4x4 matrix
   */
  static lookAt(cameraPosition, targetPosition, up, M, Minv) {
    // NOTE: Foundry uses a left-hand coordinate system, with y reversed.
    M ||= this.empty();
    Minv ||= this.empty();
    M.identity();
    Minv.identity();

    const p = xyz(cameraPosition);
    const target = xyz(targetPosition);
    let zAxis = [p[0] - target[0], p[1] - target[1], p[2] - target[2]]; // ZAxis = forward.
    if ( Math.hypot(...zAxis) < EPSILON ) return { M, Minv };
    zAxis = normalize3(zAxis);

    let xAxis = cross3(up ? xyz(up) : [0, -1, 1], zAxis); // XAxis = right
    const vertical = !(zAxis[0] || zAxis[1]); // Camera directly overhead or below.
    if ( vertical || Math.hypot(...xAxis) < EPSILON ) {
      // Use a helper axis, made perpendicular to zAxis.
      const helper = Math.abs(zAxis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      const d = dot3(helper, zAxis);
      xAxis = helper.map((v, i) => v - (d * zAxis[i]));
    }
    xAxis = normalize3(xAxis);
    const axes = [xAxis, cross3(zAxis, xAxis), zAxis]; // Rows: right, up, forward.

    for ( let i = 0; i < 3; i += 1 ) {
      for ( let j = 0; j < 3; j += 1 ) {
        M.set(i, j, axes[i][j]);
        Minv.set(j, i, axes[i][j]);
      }
      M.set(3, i, p[i]);
      Minv.set(3, i, -dot3(axes[i], p));
    }
    return { M, Minv };
  }

  // ----- NOTE: Transformation ----- //

  /**
   * Rotation matrix for a given angle, rotating around X axis.
   * @param {number} angle          Radians
   * @param {Matrix4x4} [out]
   * @returns {Matrix4x4}
   */
  static rotationX(angle, out) {
    out ||= this.empty();
    return rotationX(angle, out);
  }

  /**
   * Rotation matrix for a given angle, rotating around Y axis.
   * @param {number} angle          Radians
   * @param {Matrix4x4} [out]
   * @returns {Matrix4x4}
   */
  static rotationY(angle, out) {
    out ||= this.empty();
    return rotationY(angle, out);
  }

  /**
   * Rotation matrix for a given angle, rotating around Z axis.
   * @param {number} angle
   * @param {Matrix4x4} [out]
   * @returns {Matrix4x4}
   */
  static rotationZ(angle, out) {
    out ||= this.empty();
    return rotationZ(angle, out);
  }

  /**
   * Combine rotation matrixes for x, y, and z.
   * @param {object} angles   Object with x, y, or z radian angles
   * @param {Matrix4x4} [out]
   * @returns {Matrix4x4}
   */
  static rotationXYZ(angles, out) {
    out ||= this.empty();
    return rotationXYZ(angles, out);
  }

  static translation(values, out) {
    out ||= this.empty();
    out.identity();

    /*
    [1, 0, 0],
    [0, 1, 0],
    [x, y, 1]

    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [x, y, z, 1]
    */
    out.set(3, 0, values.x || 0);
    out.set(3, 1, values.y || 0);
    out.set(3, 2, values.z || 0);
    return out;
  }

  static scale(dims, out) {
    out ||= this.empty();
    out.identity();
    /*
    [x, 0, 0],
    [0, y, 0],
    [0, 0, 1]

    [x, 0, 0, 0],
    [0, y, 0, 0],
    [0, 0, z, 0],
    [0, 0, 0, 1]
    */
    out.set(0, 0, dims.x ?? 1);
    out.set(1, 1, dims.y ?? 1);
    out.set(2, 2, dims.z ?? 1);
    return out;
  }

  /**
   * Multiple transforms.
   * @param {object} [opts]
   * @param {object} [opts.angles]
   * @param {object} [opts.dims]
   * @param {object} [opts.center]
   * @param {object} [opts.d3=true]
   * @returns {Matrix}
   */
  static modelTransform({ angles, dims, center, out } = {}) {
    out ||= this.empty();
    out.identity();

    const txMat = this.empty();
    if ( dims ) {
      this.scale(dims, txMat);
      out.multiply(txMat);
    }
    if ( angles ) {
      this.rotationXYZ(angles, txMat);
      out.multiply(txMat);
    }
    if ( center ) {
      this.translation(center, txMat);
      out.multiply(txMat);
    }
    return out;
  }

  /**
   * Construct a 4x4 matrix to rotate by angle around an axis.
   * https://en.wikipedia.org/wiki/Rotation_matrix#Rotation_matrix_from_axis_and_angle
   * @param {number} angle  Angle, in radians
   * @param {Point3d} axis  Axis
   */
  static rotationAngleAxis(angle, axis, out) {
    const [x, y, z] = normalize3(xyz(axis));
    const c = snapZero(Math.cos(angle));
    const s = snapZero(Math.sin(angle));
    const cNeg = 1 - c;
    const xy = x * y * cNeg;
    const yz = y * z * cNeg;
    const xz = x * z * cNeg;
    const xs = x * s;
    const ys = y * s;
    const zs = z * s;

    return this.fromRowMajorArray([
      c + (x * x * cNeg), xy + zs, xz - ys, 0,
      xy - zs, c + (y * y * cNeg), yz + xs, 0,
      xz + ys, yz - xs, c + (z * z * cNeg), 0,
      0, 0, 0, 1
    ], 4, 4, out);
  }

}

// ----- NOTE: Helper functions ----- //

/**
 * Rotation matrix for a given angle, rotating around X axis.
 * @param {number} angle          Radians
 * @param {Matrix3x3|Matrix4x4} out
 * @returns {Matrix3x3|Matrix4x4}
 */
function rotationX(angle, out) {
  out.identity();
  if ( !angle ) return out;

  // Math.cos(Math.PI / 2) ~ 0 but not quite. Same for Math.sin(Math.PI).
  const c = snapZero(Math.cos(angle));
  const s = snapZero(Math.sin(angle));

  /*
  [1, 0, 0, 0],
  [0, c, s, 0],
  [0, -s, c, 0],
  [0, 0, 0, 1]

  [1, 0, 0],
  [0, c, s],
  [0, -s, c]
  */

  out.set(1, 1, c);
  out.set(2, 2, c);
  out.set(1, 2, s);
  out.set(2, 1, -s);
  return out;
}

/**
 * Rotation matrix for a given angle, rotating around Y axis.
 * @param {number} angle          Radians
 * @param {Matrix3x3|Matrix4x4} out
 * @returns {Matrix3x3|Matrix4x4}
 */
function rotationY(angle, out) {
  out.identity();
  if ( !angle ) return out;

  // Math.cos(Math.PI / 2) ~ 0 but not quite. Same for Math.sin(Math.PI).
  const c = snapZero(Math.cos(angle));
  const s = snapZero(Math.sin(angle));

  /*
  [c, 0, -s, 0],
  [0, 1, 0, 0],
  [s, 0, c, 0],
  [0, 0, 0, 1]

  [c, 0, -s],
  [0, 1, 0],
  [s, 0, c]
  */
  out.set(0, 0, c);
  out.set(2, 2, c);
  out.set(2, 0, s);
  out.set(0, 2, -s);
  return out;
}

/**
 * Rotation matrix for a given angle, rotating around Z axis.
 * @param {number} angle
 * @param {Matrix3x3|Matrix4x4} out
 * @returns {Matrix3x3|Matrix4x4}
 */
function rotationZ(angle, out) {
  out.identity();
  if ( !angle ) return out;

  // Math.cos(Math.PI / 2) ~ 0 but not quite. Same for Math.sin(Math.PI).
  const c = snapZero(Math.cos(angle));
  const s = snapZero(Math.sin(angle));

  /*
    [c, s, 0, 0],
    [-s, c, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1]

    [c, s, 0],
    [-s, c, 0],
    [0, 0, 1]
  */
  out.set(0, 0, c);
  out.set(1, 1, c);
  out.set(1, 0, -s);
  out.set(0, 1, s);
  return out;
}


/**
 * Combine rotation matrixes for x, y, and z.
 * @param {object} angles   Object with x, y, or z radian angles
 * @param {Matrix3x3|Matrix4x4} [out]
 * @returns {Matrix3x3|Matrix4x4}
 */
function rotationXYZ(angles, out) {
  const angleX = angles.x;
  const angleY = angles.y;
  const angleZ = angles.z;

  out = angleX ? out.constructor.rotationX(angleX, out)
      : angleY ? out.constructor.rotationY(angleY, out)  /* eslint-disable-line indent */
      : angleZ ? out.constructor.rotationZ(angleZ, out)
      : out.identity();                                  /* eslint-disable-line indent */

  if ( angleX && angleY ) {
    const rotY = out.constructor.rotationY(angleY);
    out = out.multiply(rotY); // Cannot pass out matrix as tmp if it is rot.
  }
  if ( (angleX || angleY) && angleZ ) {
    const rotZ = out.constructor.rotationZ(angleZ);
    out = out.multiply(rotZ);
  }
  return out;
}

// ----- NOTE: 3d vector helpers ----- //

// Cartesian [x, y, z] of a homogeneous point or any {x, y, z} object.
function xyz(p) { return [p.x, p.y, p.z ?? 0]; }

function dot3(a, b) { return (a[0] * b[0]) + (a[1] * b[1]) + (a[2] * b[2]); }

function cross3(a, b) {
  return [
    (a[1] * b[2]) - (a[2] * b[1]),
    (a[2] * b[0]) - (a[0] * b[2]),
    (a[0] * b[1]) - (a[1] * b[0])
  ];
}

function normalize3(a) {
  const mag = Math.hypot(...a);
  return mag ? a.map(v => v / mag) : a;
}
