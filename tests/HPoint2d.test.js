import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HPoint2d } from "../2d/HPoint2d.js";

// Foundry's orient2dFast sign convention.
const orient2dFast = (a, b, c) => ((a.y - c.y) * (b.x - c.x)) - ((a.x - c.x) * (b.y - c.y));

describe("HPoint2d shared buffers", () => {
  it("createN allocates points in one contiguous buffer", () => {
    const pts = HPoint2d.createN(5);
    assert.equal(pts.length, 5);
    assert.equal(pts[0]._buffer.length, 15);
    for ( const pt of pts ) assert.equal(pt._buffer, pts[0]._buffer);
    assert.deepEqual(pts.map(pt => pt._offset), [0, 3, 6, 9, 12]);
  });
});

describe("HPoint2d homogeneous coordinates", () => {
  it("calculates Cartesian x and y from w", () => {
    const pt = HPoint2d.build(10, 20, 2);
    assert.equal(pt.x, 5);
    assert.equal(pt.y, 10);
    assert.equal(pt._x, 10);
  });

  it("updates the buffer when Cartesian values are set", () => {
    const pt = HPoint2d.build(0, 0, 2);
    pt.x = 50;
    assert.equal(pt._buffer[pt._offset], 100);
  });

  it("identifies a vector by w = 0", () => {
    assert.equal(HPoint2d.buildVector(1, 0).isVector, true);
    assert.equal(HPoint2d.buildPoint(1, 0).isVector, false);
  });

  it("defaults w to 1", () => {
    assert.equal(HPoint2d.build(1, 2).w, 1);
  });
});

describe("HPoint2d math", () => {
  it("adds element-wise", () => {
    const a = HPoint2d.build(1, 2, 1).add(HPoint2d.build(3, 4, 1));
    assert.deepEqual([a._x, a._y, a._w], [4, 6, 2]);
  });

  it("performs Cartesian addition", () => {
    const a = HPoint2d.build(10, 10, 2).cAdd(HPoint2d.build(2, 2, 1));
    assert.deepEqual([a.x, a.y], [7, 7]);
  });

  it("multiplies by a scalar without changing w", () => {
    const a = HPoint2d.build(2, 3, 1).cMultiplyScalar(5);
    assert.deepEqual([a._x, a._y, a._w], [10, 15, 1]);
  });

  it("calculates the homogeneous cross product", () => {
    const res = HPoint2d.cross(HPoint2d.build(1, 0, 1), HPoint2d.build(0, 1, 1));
    assert.deepEqual([res._x, res._y, res._w], [-1, -1, 1]);
  });

  it("calculates the 2d cross product", () => {
    assert.equal(HPoint2d.cross2d(HPoint2d.build(2, 0, 1), HPoint2d.build(0, 2, 1)), 4);
  });

  it("calculates orientation like Foundry", () => {
    const a = HPoint2d.build(0, 0);
    const b = HPoint2d.build(1, 0);
    const c = HPoint2d.build(0, 1);
    assert.equal(HPoint2d.orientPoints(a, b, c), orient2dFast(a, b, c));
  });

  it("finds the midpoint of two points", () => {
    const mid = HPoint2d.midPoint(HPoint2d.build(0, 0), HPoint2d.build(10, 10));
    assert.deepEqual([mid.x, mid.y], [5, 5]);
  });

  // Not implemented yet.
  it.todo("cMultiply: element-wise Cartesian multiplication");
  it.todo("cMagnitude: (6, 8, 2) has Cartesian magnitude 5");
});

describe("HPoint2d transform", () => {
  it("translates with a row-major 3x3 matrix (kernel convention)", () => {
    const m = [1, 0, 10, 0, 1, 20, 0, 0, 1];
    const pt = HPoint2d.build(0, 0).transform(m);
    assert.deepEqual([pt.x, pt.y, pt.w], [10, 20, 1]);
  });

  it("translates with Matrix3x3.translation", async () => {
    const { Matrix3x3 } = await import("../Matrix.js");
    const pt = HPoint2d.build(0, 0).transform(Matrix3x3.translation({ x: 10, y: 20 })._buffer);
    assert.deepEqual([pt.x, pt.y, pt.w], [10, 20, 1]);
  });
});
