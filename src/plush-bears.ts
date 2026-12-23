import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 18, 12);
const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 1 });
const cream = matte('#fff3da');
const dark = matte('#231b1c');
const yellow = matte('#ffcc35');

export function createBear(name: '豆子' | '蛋挞') {
  const tart = name === '蛋挞';
  const fur = matte(tart ? '#d89b59' : '#996440');
  const bear = new THREE.Group();
  bear.name = name;
  function oval(material: THREE.Material, x: number, y: number, z: number,
    width: number, height: number, depth: number) {
    const mesh = new THREE.Mesh(sphere, material);
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    bear.add(mesh);
    return mesh;
  }

  oval(fur, 0, 0.147, 0, 0.139, 0.147, 0.113);
  if (tart) oval(cream, 0, 0.138, 0.079, 0.087, 0.101, 0.046);
  oval(fur, 0, 0.377, 0, 0.203, tart ? 0.159 : 0.18, 0.157);
  for (const side of [-1, 1]) {
    const earX = side * (tart ? 0.168 : 0.126);
    oval(fur, earX, 0.51, -0.012, 0.068, 0.069, 0.046);
    if (tart) oval(yellow, earX, 0.51, 0.018, 0.05, 0.051, 0.021);
    const eye = tart ? 0.021 : 0.015;
    oval(dark, side * (tart ? 0.087 : 0.066), tart ? 0.385 : 0.414,
      tart ? 0.142 : 0.146, eye, eye, 0.012);
    oval(fur, side * 0.143, 0.179, 0.006, 0.048, 0.089, 0.05).rotation.z = side * 0.63;
    oval(fur, side * 0.094, 0.054, 0.072, 0.063, 0.054, 0.084);
  }
  oval(cream, 0, 0.346, 0.145, tart ? 0.074 : 0.098, tart ? 0.063 : 0.083, 0.042);
  oval(dark, 0, tart ? 0.36 : 0.385, 0.184, 0.018, 0.018, 0.012);
  if (tart) {
    for (const side of [-1, 1]) {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.353, 0.189),
        new THREE.Vector3(0, 0.33, 0.189), new THREE.Vector3(side * 0.028, 0.327, 0.181));
      bear.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.005, 6, false), dark));
    }
  }
  return bear;
}
