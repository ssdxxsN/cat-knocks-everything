import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const palette = new Map<string, THREE.MeshStandardMaterial>();
const sphere = new THREE.SphereGeometry(1, 14, 10);
const stalkGeometry = new THREE.CylinderGeometry(1, 1, 1, 7);
const up = new THREE.Vector3(0, 1, 0);

function part(parent: THREE.Group, geometry: THREE.BufferGeometry, color: string,
  x = 0, y = 0, z = 0, scaleX = 1, scaleY = 1, scaleZ = 1) {
  let material = palette.get(color);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.86, side: THREE.DoubleSide });
    palette.set(color, material);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(scaleX, scaleY, scaleZ);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function group(parent: THREE.Group, name: string, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  object.name = name;
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function stalk(parent: THREE.Group, from: THREE.Vector3, to: THREE.Vector3, radius: number, color: string) {
  const direction = to.clone().sub(from);
  const middle = from.clone().lerp(to, 0.5);
  const mesh = part(parent, stalkGeometry, color,
    middle.x, middle.y, middle.z, radius, direction.length(), radius);
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

export function addTableDecor(table: THREE.Group, tabletopY: number) {
  const tissues = group(table, 'Tissue box', -1.45, tabletopY, 0.095);
  const lidHeight = 0.133;
  part(tissues, new RoundedBoxGeometry(0.40, lidHeight, 0.24, 2, 0.035),
    '#a7ae8f', 0, lidHeight / 2);
  // The dark slot sits just under the folded sheet where it leaves the lid.
  part(tissues, sphere, '#68725e', 0, lidHeight, 0, 0.116, 0.003, 0.030);
  const sheet = new THREE.PlaneGeometry(1, 1, 12, 12);
  const points = sheet.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) * 2;
    const v = points.getY(i) + 0.5;
    points.setXYZ(i,
      u * (0.089 + 0.065 * v) + 0.025 * v,
      lidHeight + v * (0.174 - 0.04 * u * u) - 0.034 * v ** 3 * u,
      0.018 * u + 0.076 * v * v + Math.sin(u * Math.PI * 1.5) * (0.009 + 0.022 * v),
    );
  }
  sheet.computeVertexNormals();
  part(tissues, sheet, '#fffaf0');

  const fruit = group(table, 'Fruit plate', -0.88, tabletopY, -0.47);
  const plate = new THREE.LatheGeometry([
    [0, 0], [0.178, 0], [0.222, 0.021], [0.259, 0.058], [0.26, 0.072],
    [0.246, 0.073], [0.218, 0.047], [0.171, 0.034], [0, 0.034],
  ].map(([r, h]) => new THREE.Vector2(r, h)), 24);
  part(fruit, plate, '#f0d8af');
  const apple = group(fruit, 'Apple', -0.094, 0.034, 0.044);
  part(apple, sphere, '#c87761', 0, 0.079, 0, 0.084, 0.079, 0.08);
  stalk(apple, new THREE.Vector3(0, 0.148, 0), new THREE.Vector3(0.01, 0.177, -0.003), 0.006, '#805938');
  part(apple, sphere, '#849456', 0.027, 0.164, -0.004, 0.025, 0.006, 0.013).rotation.z = 0.23;
  part(fruit, sphere, '#e6a767', 0.082, 0.101, 0.063, 0.073, 0.068, 0.072);

  const bananas = group(fruit, 'Small banana bunch', -0.017, 0.076, -0.124);
  bananas.rotation.y = -0.20;
  const bananaSpine = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.111, 0.067, 0), new THREE.Vector3(-0.071, -0.039, 0),
    new THREE.Vector3(0.053, -0.042, 0), new THREE.Vector3(0.112, 0.043, 0),
  );
  const bananaShape = new THREE.TubeGeometry(bananaSpine, 12, 0.024, 8, false);
  const bananaVertices = bananaShape.getAttribute('position');
  const point = new THREE.Vector3();
  for (let ring = 0; ring <= 12; ring++) {
    const t = ring / 12;
    const center = bananaSpine.getPointAt(t);
    for (let side = 0; side <= 8; side++) {
      const i = ring * 9 + side;
      point.fromBufferAttribute(bananaVertices, i).sub(center)
        .multiplyScalar(0.38 + 0.68 * Math.sin(Math.PI * t)).add(center);
      bananaVertices.setXYZ(i, point.x, point.y, point.z);
    }
  }
  bananaShape.computeVertexNormals();
  for (const [z, y, yaw, color] of [
    [-0.038, 0.012, 0.15, '#e6bd6b'], [0, 0, 0, '#f0cc7c'], [0.037, 0.026, -0.17, '#ecd189'],
  ] as const) {
    const banana = group(bananas, 'Banana', 0, y, z);
    banana.rotation.y = yaw;
    part(banana, bananaShape, color);
    part(banana, sphere, '#ad8852', -0.111, 0.067, 0, 0.012, 0.012, 0.010);
    part(banana, sphere, color, 0.112, 0.043, 0, 0.011, 0.011, 0.011);
  }
  return { tissues, fruit };
}

export function addVaseFlowers(vase: THREE.Group) {
  const bouquet = group(vase, 'Vase flowers');
  const green = '#738958';
  for (const [x, y, z, petal] of [
    [-0.098, 0.378, 0.023, '#f3cf88'],
    [0.069, 0.435, -0.016, '#eda978'],
    [0.122, 0.337, 0.024, '#f1c590'],
  ] as const) {
    const base = new THREE.Vector3(x * 0.20, 0.09, z * 0.35);
    const bend = new THREE.Vector3(x * 0.45, 0.225, z * 0.62);
    const tip = new THREE.Vector3(x, y, z);
    stalk(bouquet, base, bend, 0.008, green);
    stalk(bouquet, bend, tip, 0.007, green);
    const blade = part(bouquet, sphere, green, bend.x + Math.sign(x) * 0.034, 0.272,
      bend.z, 0.019, 0.059, 0.012);
    blade.rotation.z = -Math.sign(x) * 0.61;
    const bloom = group(bouquet, 'Tulip bloom', x, y, z);
    bloom.quaternion.setFromUnitVectors(up, tip.clone().sub(bend).normalize());
    part(bloom, sphere, petal, 0, 0.013, 0, 0.034, 0.028, 0.035);
    for (let i = 0; i < 5; i++) {
      const angle = i * 2 * Math.PI / 5;
      const lobe = part(bloom, sphere, petal, Math.sin(angle) * 0.020, 0.032,
        Math.cos(angle) * 0.020, 0.023, 0.036, 0.027);
      lobe.rotation.set(0.21, angle, 0, 'YXZ');
    }
  }
}
