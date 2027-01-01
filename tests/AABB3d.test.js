import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { AABB3d } from "../3d/AABB3d.js";
import { HPoint3d } from "../3d/HPoint3d.js";

describe("AABB (3d)", () => {
  let aabb;
  beforeEach(() => aabb = AABB3d.create());

  it("starts with reversed infinite bounds", () => {
    assert.equal(aabb.min.x, Number.POSITIVE_INFINITY);
    assert.equal(aabb.max.x, Number.NEGATIVE_INFINITY);
  });

  it("makeFinite replaces infinities", () => {
    const finite = aabb.makeFinite();
    assert.ok(Number.isFinite(finite.min.x));
    assert.ok(Number.isFinite(finite.max.x));
  });

  it("contains points within its bounds", () => {
    const b = AABB3d.createBox(0, 0, -10, 100, 100, 10);
    assert.equal(b.containsPoint(HPoint3d.build(50, 50, 5)), true);
    assert.equal(b.containsPoint(HPoint3d.build(150, 50, 5)), false);
  });

  it("detects overlap with another AABB", () => {
    assert.equal(AABB3d.createBox(0, 0, -10, 50, 50, 10).overlapsAABB(AABB3d.createBox(40, 40, -10, 90, 90, 10)), true);
    assert.equal(AABB3d.createBox(0, 0, -10, 50, 50, 10).overlapsAABB(AABB3d.createBox(60, 60, -10, 100, 100, 10)), false);
  });

  it("detects overlap with a segment", () => {
    const b = AABB3d.createBox(10, 10, -10, 20, 20, 10);
    assert.equal(b.overlapsSegment({ a: HPoint3d.build(0, 0, 0), b: HPoint3d.build(30, 30, 5) }), true);
    assert.equal(b.overlapsSegment({ a: HPoint3d.build(0, 0, 0), b: HPoint3d.build(5, 5, 5) }), false);
  });
});
