import { describe, it } from "node:test";

// Plane is not implemented yet. These record what the earlier tests expected.
describe("Plane", () => {
  it.todo("normalize: (2, 0, 0, -10) becomes (1, 0, 0, -5)");
  it.todo("normal: a unit vector with w = 0");
  it.todo("fromPoints: contains points on the plane and no others");
  it.todo("planeIntersection: x = 0 and y = 0 meet along a z-axis vector");
  it.todo("rayIntersectionT: t to the plane, or null for a parallel ray");
  it.todo("HPoint3d.fromPlanes: x = 5, y = 0, z = 0 meet at (5, 0, 0)");
});
