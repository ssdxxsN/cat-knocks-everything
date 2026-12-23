import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function addTeaSet(table: THREE.Group, tabletopY: number) {
  const tea = new THREE.Group();
  tea.name = 'Tea set';
  tea.position.set(1.10, tabletopY, -0.48);
  table.add(tea);

  const wood = new THREE.MeshStandardMaterial({ color: '#ad764b', roughness: 0.92 });
  const ceramic = new THREE.MeshStandardMaterial({ color: '#f6e5c9', roughness: 0.68 });
  const interior = new THREE.MeshStandardMaterial({ color: '#d3bd9d', roughness: 0.81 });

  function piece(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
    x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function profile(points: [number, number][]) {
    return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  }

  const trayWidth = 0.82;
  const trayDepth = 0.48;
  const trayTop = 0.025;
  const tray = new THREE.Group();
  tray.name = 'Shallow wooden tray';
  tea.add(tray);
  piece(tray, new RoundedBoxGeometry(trayWidth, trayTop, trayDepth, 2, 0.012), wood, 0, trayTop / 2, 0);
  const longRim = new RoundedBoxGeometry(trayWidth, 0.024, 0.033, 2, 0.01);
  const shortRim = new RoundedBoxGeometry(0.033, 0.024, trayDepth - 0.066, 2, 0.01);
  for (const sign of [-1, 1]) {
    piece(tray, longRim, wood, 0, trayTop + 0.012, sign * (trayDepth - 0.033) / 2);
    piece(tray, shortRim, wood, sign * (trayWidth - 0.033) / 2, trayTop + 0.012, 0);
  }

  const kettle = new THREE.Group();
  kettle.name = 'Small teapot';
  kettle.position.set(-0.15, trayTop, -0.046);
  kettle.rotation.y = -0.16;
  tea.add(kettle);
  piece(kettle, profile([
    [0, 0], [0.085, 0], [0.117, 0.027], [0.138, 0.065], [0.143, 0.105],
    [0.135, 0.147], [0.108, 0.181], [0.079, 0.19], [0, 0.19],
  ]), ceramic, 0, 0, 0);
  piece(kettle, profile([
    [0, 0], [0.086, 0], [0.089, 0.009], [0.074, 0.028],
    [0.036, 0.039], [0.022, 0.04], [0, 0.04],
  ]), ceramic, 0, 0.19, 0);
  const knob = piece(kettle, new THREE.SphereGeometry(1, 12, 8), ceramic, 0, 0.239, 0);
  knob.scale.set(0.024, 0.014, 0.024);
  const handle = piece(kettle, new THREE.TorusGeometry(0.061, 0.014, 8, 18), ceramic, -0.133, 0.115, 0);
  handle.scale.y = 0.94;

  const spoutCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.103, 0.073, 0),
    new THREE.Vector3(0.180, 0.081, 0),
    new THREE.Vector3(0.194, 0.141, 0),
    new THREE.Vector3(0.226, 0.186, 0),
  );
  const spout = new THREE.TubeGeometry(spoutCurve, 12, 0.021, 10, false);
  // Taper the tube at the tip while preserving its curved centerline.
  const vertices = spout.getAttribute('position');
  const vertex = new THREE.Vector3();
  for (let i = 0; i <= 12; i++) {
    const center = spoutCurve.getPointAt(i / 12);
    for (let j = 0; j <= 10; j++) {
      const index = i * 11 + j;
      vertex.fromBufferAttribute(vertices, index).sub(center)
        .multiplyScalar(1.37 - i * 0.05).add(center);
      vertices.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  spout.computeVertexNormals();
  piece(kettle, spout, ceramic, 0, 0, 0);
  const tip = spoutCurve.getPoint(1);
  const spoutLip = piece(kettle, new THREE.TorusGeometry(0.015, 0.004, 6, 12), ceramic,
    tip.x, tip.y, tip.z);
  spoutLip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spoutCurve.getTangent(1).normalize());
  const spoutInset = piece(kettle, new THREE.CircleGeometry(0.014, 12), interior,
    tip.x - 0.006, tip.y - 0.009, tip.z);
  spoutInset.quaternion.copy(spoutLip.quaternion);

  const cupBowl = profile([
    [0, 0], [0.042, 0], [0.053, 0.017], [0.064, 0.075], [0.064, 0.085],
    [0.055, 0.085], [0.055, 0.075], [0.045, 0.025], [0, 0.023],
  ]);
  const cupHandle = new THREE.TorusGeometry(0.023, 0.007, 6, 14);
  const cups: THREE.Group[] = [];
  for (const [index, x, z] of [[1, 0.135, 0.102], [2, 0.278, -0.074]]) {
    const cup = new THREE.Group();
    cup.name = 'Tea cup ' + index;
    cup.position.set(x, trayTop, z);
    cup.rotation.y = index === 1 ? -0.7 : -0.28;
    tea.add(cup);
    cups.push(cup);
    piece(cup, cupBowl, ceramic, 0, 0, 0);
    piece(cup, cupHandle, ceramic, 0.069, 0.049, 0).scale.y = 0.83;
  }
  return { kettle, cups, trayTop, rimHeight: 0.024, trayBack: tea.position.z - trayDepth / 2 };
}
