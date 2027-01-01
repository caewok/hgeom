import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { AABB } from "../2d/AABB.js";
import { HPoint2d } from "../2d/HPoint2d.js";

const box = (minX, minY, maxX, maxY) => {
  const out = AABB.create();
  out.min = HPoint2d.build(minX, minY);
  out.max = HPoint2d.build(maxX, maxY);
  return out;
};

describe("AABB (2d)", () => {
  let aabb;
  beforeEach(() => aabb = AABB.create());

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
    const b = box(0, 0, 100, 100);
    assert.equal(b.containsPoint(HPoint2d.build(50, 50)), true);
    assert.equal(b.containsPoint(HPoint2d.build(150, 50)), false);
  });

  it("detects overlap with another AABB", () => {
    assert.equal(box(0, 0, 50, 50).overlapsAABB(box(40, 40, 90, 90)), true);
    assert.equal(box(0, 0, 50, 50).overlapsAABB(box(60, 60, 100, 100)), false);
  });

  it("detects overlap with a segment", () => {
    const b = box(10, 10, 20, 20);
    assert.equal(b.overlapsSegment({ a: HPoint2d.build(0, 0), b: HPoint2d.build(30, 30) }), true);
    assert.equal(b.overlapsSegment({ a: HPoint2d.build(0, 0), b: HPoint2d.build(5, 5) }), false);
  });

  // Not implemented yet.
  it.todo("fromPIXIRectangle, fromPIXICircle, fromPIXIPolygon");
  it.todo("fromCircle2d");
  it.todo("fromShape: throws on an unrecognized shape");
});

describe("AABB (3d)", () => {
  it.todo("starts with reversed infinite bounds in x, y, z");
  it.todo("calculates bounds from a Polygon3d, applying the perspective divide");
  it.todo("contains points, and detects overlap with AABBs and segments");
});
