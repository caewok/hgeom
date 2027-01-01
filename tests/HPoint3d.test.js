import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HPoint3d } from "../3d/HPoint3d.js";
import { cross4d } from "../3d/kernelPoint3d.js";

const coords = pt => [pt._x, pt._y, pt._z, pt._w];

function cross(a, b, c) {
  const out = new HPoint3d();
  cross4d(a._buffer, a._offset, b._buffer, b._offset, c._buffer, c._offset, out._buffer, out._offset);
  return out;
}

describe("HPoint3d shared buffers", () => {
  it("createN allocates points in one contiguous buffer", () => {
    const pts = HPoint3d.createN(5);
    assert.equal(pts.length, 5);
    assert.equal(pts[0]._buffer.length, 20);
    for ( const pt of pts ) assert.equal(pt._buffer, pts[0]._buffer);
    assert.deepEqual(pts.map(pt => pt._offset), [0, 4, 8, 12, 16]);
  });
});

describe("HPoint3d homogeneous coordinates", () => {
  it("calculates Cartesian x, y, z from w", () => {
    const pt = HPoint3d.build(10, 20, 30, 2);
    assert.deepEqual([pt.x, pt.y, pt.z], [5, 10, 15]);
    assert.equal(pt._x, 10);
  });

  it("updates the buffer when Cartesian values are set", () => {
    const pt = HPoint3d.build(0, 0, 0, 2);
    pt.x = 10;
    pt.z = 50;
    assert.equal(pt._buffer[pt._offset], 20);
    assert.equal(pt._buffer[pt._offset + 2], 100);
  });

  it("identifies a vector by w = 0", () => {
    assert.equal(HPoint3d.buildVector(1, 0, 0).isVector, true);
    assert.equal(HPoint3d.buildPoint(1, 0, 0).isVector, false);
  });
});

describe("HPoint3d 4d cross product", () => {
  const cases = [
    [[0, 0, 0, 2], [1, 0, 0, 1], [0, 1, 0, 3], [0, 0, 2, 0]],
    [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [0, 0, 0, 0]], // Linearly dependent.
    [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1], [1, -1, 1, -1]]
  ];
  for ( const [a, b, c, expected] of cases ) {
    it(`crosses (${a}), (${b}), (${c})`, () => {
      const res = cross(HPoint3d.build(...a), HPoint3d.build(...b), HPoint3d.build(...c));
      // Adding 0 turns -0 into 0.
      assert.deepEqual(coords(res).map(v => v + 0), expected);
    });
  }
});

describe("HPoint3d orientation", () => {
  // Documented convention: positive if d is above the plane a -> b -> c (right-hand rule).
  const a = HPoint3d.build(0, 0, 0);
  const b = HPoint3d.build(1, 0, 0);
  const c = HPoint3d.build(0, 1, 0);

  it("is positive above the plane", () => {
    assert.ok(HPoint3d.orientPoints(a, b, c, HPoint3d.build(0, 0, 1)) > 0);
  });

  it("is negative below the plane", () => {
    assert.ok(HPoint3d.orientPoints(a, b, c, HPoint3d.build(0, 0, -1)) < 0);
  });

  it("is zero on the plane", () => {
    assert.equal(HPoint3d.orientPoints(a, b, c, HPoint3d.build(1, 1, 0)) + 0, 0);
  });
});

describe("HPoint3d math", () => {
  it("performs Cartesian addition", () => {
    const a = HPoint3d.build(10, 10, 10, 2).cAdd(HPoint3d.build(2, 2, 2, 1));
    assert.deepEqual([a.x, a.y, a.z], [7, 7, 7]);
  });

  // Not implemented yet.
  it.todo("cMultiply: element-wise Cartesian multiplication");
  it.todo("cMagnitude: (6, 8, 24, 2) has Cartesian magnitude 13");
});

describe("HPoint3d transform", () => {
  it("translates with a row-major 4x4 matrix (kernel convention)", () => {
    const m = [1, 0, 0, 10, 0, 1, 0, 20, 0, 0, 1, 30, 0, 0, 0, 1];
    const pt = HPoint3d.build(0, 0, 0).transform(m);
    assert.deepEqual([pt.x, pt.y, pt.z, pt.w], [10, 20, 30, 1]);
  });

  it("translates with Matrix4x4.translation", async () => {
    const { Matrix4x4 } = await import("../Matrix.js");
    const pt = HPoint3d.build(0, 0, 0).transform(Matrix4x4.translation({ x: 10, y: 20, z: 30 })._buffer);
    assert.deepEqual([pt.x, pt.y, pt.z, pt.w], [10, 20, 30, 1]);
  });
});
