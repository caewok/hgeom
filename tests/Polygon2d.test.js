import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Polygon2d } from "../2d/Polygon2d.js";
import { HPoint2d } from "../2d/HPoint2d.js";

const square = () => Polygon2d.fromPoints([
  { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }
]);

describe("Polygon2d", () => {
  it("allocates space for n points", () => {
    const poly = new Polygon2d(3);
    assert.equal(poly.n, 3);
    assert.equal(poly._buffer.length, 9);
  });

  it("builds from HPoint2d points", () => {
    const poly = Polygon2d.fromPoints([HPoint2d.build(10, 20, 2), HPoint2d.build(3, 4)]);
    assert.deepEqual([...poly._buffer], [10, 20, 2, 3, 4, 1]);
  });

  it("calculates the centroid", () => {
    const c = square().centroid();
    assert.deepEqual([c.x, c.y], [50, 50]);
  });

  it("calculates area and perimeter", () => {
    assert.equal(square().area(), 10000);
    assert.equal(square().perimeter(), 400);
  });

  it("calculates bounds", () => {
    const { min, max } = square().getBounds();
    assert.deepEqual([min.x, min.y, max.x, max.y], [0, 0, 100, 100]);
  });

  // Not implemented yet.
  it.todo("areaCentroid: area-weighted (shoelace) centroid");
  it.todo("fromPIXI: convert PIXI.Polygon, Rectangle and Circle");
  it.todo("toPIXI: export to PIXI.Polygon, applying the perspective divide");
});
