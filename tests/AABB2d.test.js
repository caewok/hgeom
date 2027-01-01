import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { AABB2d } from "../2d/AABB2d.js";
import { HPoint2d } from "../2d/HPoint2d.js";

describe("AABB (2d)", () => {
  let aabb;
  beforeEach(() => aabb = AABB2d.create());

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
    const b = AABB2d.createBox(0, 0, 100, 100);
    assert.equal(b.containsPoint(HPoint2d.build(50, 50)), true);
    assert.equal(b.containsPoint(HPoint2d.build(150, 50)), false);
  });

  it("detects overlap with another AABB", () => {
    assert.equal(AABB2d.createBox(0, 0, 50, 50).overlapsAABB(AABB2d.createBox(40, 40, 90, 90)), true);
    assert.equal(AABB2d.createBox(0, 0, 50, 50).overlapsAABB(AABB2d.createBox(60, 60, 100, 100)), false);
  });

  it("detects overlap with a segment", () => {
    const b = box(10, 10, 20, 20);
    assert.equal(b.overlapsSegment({ a: HPoint2d.build(0, 0), b: HPoint2d.build(30, 30) }), true);
    assert.equal(b.overlapsSegment({ a: HPoint2d.build(0, 0), b: HPoint2d.build(5, 5) }), false);
  });

});
