import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HPoint2d } from "../2d/HPoint2d.js";
import { HLine2d } from "../2d/Line2d.js";

describe("HLine2d", () => {
  it("passes through both points it was built from", () => {
    const p1 = HPoint2d.build(0, 0);
    const p2 = HPoint2d.build(1, 0);
    const line = HLine2d.fromPoints(p1, p2);
    assert.equal(line.dot(HPoint2d.build(0.5, 0)) + 0, 0);
  });

  it("finds the intersection of two lines", () => {
    const x5 = HLine2d.build(1, 0, -5);
    const y5 = HLine2d.build(0, 1, -5);
    const ix = HLine2d.intersection(x5, y5);
    assert.deepEqual([ix.x, ix.y], [5, 5]);
  });

  it("distinguishes left, right and on the line", () => {
    const line = HLine2d.fromPoints(HPoint2d.build(10, 0), HPoint2d.build(10, 10)); // Points up.
    assert.ok(line.dot(HPoint2d.build(5, 5)) > 0, "(5, 5) is to the left");
    assert.ok(line.dot(HPoint2d.build(15, 5)) < 0, "(15, 5) is to the right");
    assert.equal(line.dot(HPoint2d.build(10, 5)) + 0, 0, "(10, 5) is on the line");
  });

  it("normalizes so that (a, b) has unit length", () => {
    const line = HLine2d.build(3, 4, 10).euclideanNormalization();
    assert.deepEqual([line.a, line.b, line.c], [0.6, 0.8, 2]);
  });
});
