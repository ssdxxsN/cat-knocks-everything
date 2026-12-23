import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function dressComputerDesk(desk: THREE.Group, surfaceY: number) {
  const decor = new THREE.Group();
  decor.name = 'Computer desk decor';
  decor.position.y = surfaceY;
  desk.add(decor);

  const cream = '#ebd7b6';
  const ink = '#394448';
  const sage = '#7d9272';
  const brass = '#b78a61';
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.09);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16);
  const cone = new THREE.CylinderGeometry(0.58, 1, 1, 20, 1, true);
  const pot = new THREE.CylinderGeometry(1, 0.77, 1, 16);
  const leaf = new THREE.SphereGeometry(1, 10, 6);

  function item(name: string, x: number, z: number) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, 0, z);
    decor.add(group);
    return group;
  }

  function part(parent: THREE.Group, geometry: THREE.BufferGeometry, color: string,
    x: number, y: number, z: number, w: number, h: number, d: number) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide });
      materials.set(color, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const speakers: THREE.Group[] = [];
  for (const z of [-0.83, 0.83]) {
    const speaker = item(z < 0 ? 'Right speaker' : 'Left speaker', -0.21, z);
    speakers.push(speaker);
    part(speaker, rounded, ink, 0, 0.1675, 0, 0.19, 0.335, 0.23);
    for (const [height, radius] of [[0.107, 0.071], [0.247, 0.040]]) {
      part(speaker, cylinder, '#657376', 0.097, height, 0, radius, 0.012, radius).rotation.z = -Math.PI / 2;
      part(speaker, cylinder, ink, 0.105, height, 0, radius * 0.78, 0.009, radius * 0.78).rotation.z = -Math.PI / 2;
    }
  }

  // The monitor faces +X, so -Z is the user's right when facing the screen.
  const mousepad = item('Mousepad', 0.275, -0.70);
  part(mousepad, rounded, sage, 0, 0.008, 0, 0.31, 0.016, 0.36);
  const mouse = item('Mouse', 0.275, -0.70);
  const mouseBody = new RoundedBoxGeometry(1, 1, 1, 3, 0.36);
  part(mouse, mouseBody, cream, 0, 0.044, 0, 0.176, 0.056, 0.102);
  part(mouse, rounded, ink, -0.046, 0.073, 0, 0.032, 0.014, 0.018);

  const lamp = item('Desk lamp', -0.20, -1.59);
  part(lamp, cylinder, brass, 0, 0.022, 0, 0.136, 0.044, 0.136);
  part(lamp, cylinder, brass, 0, 0.243, 0, 0.017, 0.41, 0.017);
  part(lamp, cone, cream, 0.047, 0.515, 0, 0.164, 0.18, 0.164);
  part(lamp, cylinder, '#f5e7cc', 0.047, 0.430, 0, 0.147, 0.011, 0.147);
  part(lamp, cylinder, brass, 0.047, 0.609, 0, 0.026, 0.017, 0.026);

  const plant = item('Small desk plant', -0.24, 1.58);
  part(plant, pot, cream, 0, 0.09, 0, 0.127, 0.18, 0.127);
  part(plant, cylinder, '#9a7857', 0, 0.177, 0, 0.111, 0.012, 0.111);
  for (const [x, y, z, tilt, color] of [
    [0.03, 0.255, 0.068, -0.7, '#688553'],
    [-0.062, 0.291, 0.032, 0.62, sage],
    [0.068, 0.281, -0.047, -0.65, '#658254'],
    [-0.03, 0.327, -0.059, 0.26, '#78985d'],
    [0.018, 0.354, 0.02, -0.12, sage],
  ] as const) {
    const tip = new THREE.Vector3(x, y - 0.034, z);
    const stem = tip.clone().sub(new THREE.Vector3(0, 0.18, 0));
    const stalk = part(plant, cylinder, '#658254',
      x / 2, (tip.y + 0.18) / 2, z / 2, 0.007, stem.length(), 0.007);
    stalk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stem.normalize());
    const blade = part(plant, leaf, color, x, y, z, 0.035, 0.076, 0.049);
    blade.rotation.set(z * 9, 0, tilt);
  }

  const notebooks = item('Notebook stack', -0.17, 1.14);
  function notebook(color: string, y: number, w: number, d: number, angle: number) {
    const volume = new THREE.Group();
    volume.position.y = y;
    volume.rotation.y = angle;
    notebooks.add(volume);
    part(volume, rounded, color, 0, 0.023, 0, w, 0.046, d);
    part(volume, rounded, '#f0dfc0', 0.010, 0.022, 0, w - 0.008, 0.027, d - 0.014);
  }
  notebook('#b9785f', 0, 0.30, 0.33, -0.08);
  notebook(sage, 0.046, 0.27, 0.29, 0.12);
  return { speakers, mouse, lamp, plant, notebooks };
}
