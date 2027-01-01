/** @module HGeom */

export * as bench from "./utils/_bench_module.mjs";
export * as benchPoints from "./utils/bench_points.js";

export * as CONST from "./const.js"
export * as util from "./util.js";

export * from "./Matrix.js";


// 2d
export * from "./2d/HPoint2d.js";
export * from "./2d/HPoint2dObj.js";
export * from "./2d/Edge2d.js";
export * from "./2d/Line2d.js";
export * from "./2d/Polygon2d.js";
export * from "./2d/Segment2d.js";
export * from "./2d/AABB.js";

// 3d
export * from "./3d/HPoint3d.js";
export * from "./3d/HPoint3dObj.js";
export * from "./3d/Polygon3d.js";



/*
export { Matrix } from "./Matrix.js";
export { Point2d, Line2d } from "./2d/Point2d.js";
export { Point3d, Plane } from "./3d/Point3d.js";
export { Line3d } from "./3d/Line3d.js";
export { AABB2d } from "./2d/AABB2d.js";
export { AABB3d } from "./3d/AABB3d.js";
export { Polygon2d, Circle2d, Ellipse2d, Segment2d, Triangle2d, Quad2d } from "./2d/Polygon2d.js";
export { Polygon3d, Circle3d, Ellipse3d, Segment3d, Triangle3d, Quad3d } from "./3d/Polygon3d.js";
*/