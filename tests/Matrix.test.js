import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { MatrixAbstract as Matrix, Matrix4x4 } from "../Matrix.js";

const values = m => Array.from({ length: m.nrow * m.ncol }, (_, i) => m._buffer[m._offset + i]);
const closeTo = (actual, expected, delta = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= delta, `${actual} is not within ${delta} of ${expected}`);
const assertMatrix = (actual, rows) => {
  assert.equal(actual.nrow, rows.length);
  assert.equal(actual.ncol, rows[0].length);
  assert.deepEqual(values(actual), rows.flat());
};

describe("Matrix construction and indexing", () => {
  it("creates an empty matrix with the given dimensions", () => {
    const mat = Matrix.empty(3, 2);
    assert.deepEqual([mat.nrow, mat.ncol, mat.DIMS], [3, 2, 6]);
  });

  it("creates an identity matrix", () => {
    const mat = Matrix.empty(3).identity();
    assert.deepEqual(values(mat), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  });

  it("sets and gets values in row-major order", () => {
    const mat = Matrix.empty(2, 2);
    mat.set(0, 1, 5);
    assert.equal(mat.get(0, 1), 5);
    assert.equal(mat._buffer[mat._offset + 1], 5);
  });
});

describe("Matrix math", () => {
  let a;
  let b;
  beforeEach(() => {
    a = Matrix.from2dArray([[1, 2], [3, 4]]);
    b = Matrix.from2dArray([[5, 6], [7, 8]]);
  });

  it("adds", () => assertMatrix(a.add(b), [[6, 8], [10, 12]]));
  it("subtracts", () => assertMatrix(b.subtract(a), [[4, 4], [4, 4]]));
  it("transposes", () => assertMatrix(a.transpose(), [[1, 3], [2, 4]]));
  it("multiplies", () => assertMatrix(a.multiply(b), [[19, 22], [43, 50]]));
});

describe("Matrix row and column manipulation", () => {
  const start = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];
  const row = [12, 13, 14, 15];
  const column = [12, 13, 14];
  const make = () => Matrix.from2dArray(start);

  for ( const idx of [0, 1, 2] ) {
    it(`drops row ${idx}`, () => assertMatrix(make().dropRow(idx), start.toSpliced(idx, 1)));
  }
  for ( const idx of [0, 2, 3] ) {
    it(`drops column ${idx}`, () => assertMatrix(make().dropColumn(idx), start.map(r => r.toSpliced(idx, 1))));
  }
  for ( const idx of [0, 2, 3] ) {
    it(`adds a row at ${idx}`, () => assertMatrix(make().addRow(idx, row), start.toSpliced(idx, 0, row)));
  }
  for ( const idx of [0, 2, 4] ) {
    it(`adds a column at ${idx}`, () => assertMatrix(
      make().addColumn(idx, column),
      start.map((r, i) => r.toSpliced(idx, 0, column[i]))
    ));
  }
});

describe("Matrix transformations", () => {
  // Matrix.js puts translation in the last row (row vectors). The point kernels use column
  // vectors. See the Matrix.translation tests in the HPoint test files.
  it("creates a translation matrix", () => {
    const mat = Matrix4x4.translation({ x: 5, y: 10, z: 15 });
    assert.deepEqual([mat.get(3, 0), mat.get(3, 1), mat.get(3, 2)], [5, 10, 15]);
  });

  it("creates a rotation matrix around x", () => {
    const mat = Matrix4x4.rotationX(Math.PI / 2);
    closeTo(mat.get(1, 1), 0);
    closeTo(mat.get(1, 2), 1);
  });
});

describe("Matrix linear algebra", () => {
  it("calculates a 2x2 determinant", () => {
    assert.equal(Matrix.from2dArray([[3, 8], [4, 6]]).determinant(), -14);
  });

  it("inverts a 2x2 matrix", () => {
    const mat = Matrix.from2dArray([[4, 7], [2, 6]]);
    const inv = mat.invert();
    const product = Matrix.from2dArray([[4, 7], [2, 6]]).multiply(inv);
    [1, 0, 0, 1].forEach((v, i) => closeTo(values(product)[i], v));
  });

  it("throws for a non-invertible matrix", () => {
    assert.throws(() => Matrix.from2dArray([[1, 1], [1, 1]]).invert(), /Matrix is not invertible/);
  });
});
