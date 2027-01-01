import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MatrixAbstract, Matrix3x3, Matrix4x4 } from "../Matrix.js";
import { HPoint2d } from "../2d/HPoint2d.js";
import { HPoint3d } from "../3d/HPoint3d.js";

const close = (actual, expected) => {
  const a = [...actual];
  assert.equal(a.length, expected.length);
  expected.forEach((v, i) => assert.ok(Math.abs(a[i] - v) < 1e-9, `[${a}] is not [${expected}]`));
};
const xyz = p => [p.x, p.y, p.z];
const apply = (m, x, y, z) => xyz(m.multiplyPoint(HPoint3d.build(x, y, z)));
const generic = m => MatrixAbstract.fromRowMajorArray([...m], m.nrow, m.ncol);
const sample = (n, k) => Array.from({ length: n * n }, (_, i) => ((i * k) + 3) % 11 - 4);

describe("Matrix row-vector conventions", () => {
  it("applies A then B for A • B", () => {
    const m = Matrix4x4.scale({ x: 2 }).multiply(Matrix4x4.translation({ x: 10 }));
    close(apply(m, 1, 0, 0), [12, 0, 0]);
  });

  it("matches multiplyPoint and point.transform", () => {
    const m = Matrix4x4.fromRowMajorArray(sample(4, 7), 4, 4);
    const a = m.multiplyPoint(HPoint3d.build(1, 2, 3));
    const b = HPoint3d.build(1, 2, 3).transform(m._buffer);
    close(a._buffer, b._buffer);
  });

  it("transforms a 2d point", () => {
    const p = Matrix3x3.translation({ x: 3, y: 4 }).multiplyPoint(HPoint2d.build(1, 1));
    close([p.x, p.y], [4, 5]);
  });

  it("rotates counterclockwise about each axis", () => {
    const q = Math.PI / 2;
    close(apply(Matrix4x4.rotationX(q), 0, 1, 0), [0, 0, 1]);
    close(apply(Matrix4x4.rotationY(q), 0, 0, 1), [1, 0, 0]);
    close(apply(Matrix4x4.rotationZ(q), 1, 0, 0), [0, 1, 0]);
  });

  it("matches axis-angle rotation to the single-axis ones", () => {
    const axes = [["rotationX", { x: 1, y: 0, z: 0 }], ["rotationY", { x: 0, y: 1, z: 0 }], ["rotationZ", { x: 0, y: 0, z: 2 }]];
    for ( const [fn, axis] of axes ) close(Matrix4x4.rotationAngleAxis(0.7, axis), [...Matrix4x4[fn](0.7)]);
  });

  it("composes scale, rotation, then translation", () => {
    const m = Matrix4x4.modelTransform({ dims: { x: 2 }, angles: { z: Math.PI / 2 }, center: { x: 5 } });
    close(apply(m, 1, 0, 0), [5, 2, 0]);
  });

  it("projects the frustum corners to normalized device coordinates", () => {
    const m = Matrix4x4.frustum(-1, 3, -2, 2, 1, 10);
    close(apply(m, -1, -2, -1), [-1, -1, -1]);
    close(apply(m, 30, 20, -10), [1, 1, 1]);
  });

  it("inverts lookAt", () => {
    for ( const camera of [{ x: 3, y: 4, z: 5 }, { x: 0, y: 0, z: -5 }] ) {
      const { M, Minv } = Matrix4x4.lookAt(camera, { x: 0, y: 0, z: 0 });
      close(M.multiply(Minv), [...Matrix4x4.empty().identity()]);
    }
  });

  it("matches the optimized multiplies to the generic one, at an offset", () => {
    for ( const [n, method] of [[2, "multiply2x2"], [3, "multiply"], [4, "multiply4x4"]] ) {
      const C = n === 3 ? Matrix3x3 : n === 4 ? Matrix4x4 : MatrixAbstract;
      const buffer = [...Array(n * n).fill(99), ...sample(n, 7)];
      const a = new C(n, n, buffer, n * n);
      const b = MatrixAbstract.fromRowMajorArray(sample(n, 5), n, n);
      const expected = generic(a).multiply(b);
      a[method](b);
      close(a, [...expected]);
      assert.deepEqual(buffer.slice(0, n * n), Array(n * n).fill(99));
    }
  });

  it("inverts 3x3 and 4x4 matrices", () => {
    for ( const C of [Matrix3x3, Matrix4x4] ) {
      const m = C.empty().identity();
      m.set(0, 1, 2);
      m.set(1, 0, 3);
      m.set(m.nrow - 1, 0, 7);
      close(generic(m).multiply(m.invert()), [...C.empty().identity()]);
    }
  });
});
