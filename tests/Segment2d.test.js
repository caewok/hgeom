import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HPoint2d } from "../2d/HPoint2d.js";
import { Segment2d } from "../2d/Segment2d.js";

const segment = (ax, ay, bx, by) => Segment2d.fromEndpoints(HPoint2d.build(ax, ay), HPoint2d.build(bx, by));

describe("Segment2d", () => {
  it("detects intersecting segments", () => {
    assert.equal(segment(0, 0, 10, 10).intersects(segment(0, 10, 10, 0)), true);
  });

  it("returns null for parallel segments", () => {
    assert.equal(segment(0, 0, 0, 10).intersection(segment(5, 0, 5, 10)), null);
  });

  // Not implemented yet.
  it.todo("isPointOnSegment: (5, 0) is on (0, 0)-(10, 0); (15, 0) is not");
});
