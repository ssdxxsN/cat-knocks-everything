import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createPatrolOwner() {
  const owner = new THREE.Group();
  owner.name = 'Doorway owner';
  const skin = '#e1ad88';
  const hair = '#634438';
  const shirt = '#a76255';
  const trousers = '#596771';
  const shoes = '#665249';
  const oval = new THREE.SphereGeometry(1, 20, 12);
  const up = new THREE.Vector3(0, 1, 0);
  const materials = new Map<string, THREE.MeshStandardMaterial>();

  function part(parent: THREE.Group, geometry: THREE.BufferGeometry, color: string,
    x = 0, y = 0, z = 0) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      materials.set(color, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const pelvis = part(owner, new RoundedBoxGeometry(0.237, 0.22, 0.33, 3, 0.085), trousers);
  const top = part(owner, new RoundedBoxGeometry(0.231, 1, 0.35, 3, 0.095), shirt);
  const neck = part(owner, oval, skin);
  const head = new THREE.Group();
  head.name = 'Owner head';
  owner.add(head);
  part(head, oval, skin, -0.028, 0.128, 0).scale.set(0.113, 0.143, 0.101);
  part(head, new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.53),
    hair, -0.024, 0.164, 0).scale.set(0.119, 0.12, 0.107);
  part(head, oval, hair, 0.051, 0.116, 0).scale.set(0.070, 0.103, 0.095);
  part(head, oval, hair, 0.118, 0.070, 0.008).scale.set(0.052, 0.053, 0.045);
  const tail = part(head, oval, hair, 0.14, -0.010, 0.021);
  tail.scale.set(0.049, 0.105, 0.043);
  tail.rotation.z = 0.25;
  part(head, oval, '#ba805c', 0.118, 0.041, 0.011).scale.set(0.053, 0.018, 0.046);
  for (const side of [-1, 1]) {
    part(head, oval, skin, -0.009, 0.119, side * 0.094).scale.set(0.026, 0.032, 0.017);
    part(head, oval, '#4a3732', -0.132, 0.143, side * 0.038).scale.set(0.008, 0.013, 0.010);
    part(head, oval, '#d49179', -0.119, 0.107, side * 0.055).scale.set(0.006, 0.009, 0.015);
    const brow = part(head, oval, hair, -0.131, 0.166, side * 0.038);
    brow.scale.set(0.006, 0.004, 0.016);
    brow.rotation.x = side * -0.12;
  }
  part(head, oval, '#d8a07f', -0.136, 0.122, 0).scale.set(0.019, 0.020, 0.017);
  const smile = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.129, 0.094, -0.022),
    new THREE.Vector3(-0.137, 0.077, 0),
    new THREE.Vector3(-0.129, 0.094, 0.022),
  );
  part(head, new THREE.TubeGeometry(smile, 8, 0.004, 6, false), '#a46a58');

  const shoeGeometry = new RoundedBoxGeometry(0.251, 0.087, 0.124, 3, 0.039);
  const limbs = [-1, 1].map(side => ({
    side,
    shoe: part(owner, shoeGeometry, shoes, 0.415 + side * 0.035, 0.0435, 0.405 + side * 0.093),
    shin: part(owner, oval, trousers),
    thigh: part(owner, oval, trousers),
    kneeJoint: part(owner, oval, trousers),
    sleeve: part(owner, oval, shirt),
    upperArm: part(owner, oval, skin),
    elbowJoint: part(owner, oval, skin),
    forearm: part(owner, oval, skin),
    hand: part(owner, oval, skin),
  }));

  function segment(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3,
    width: number, depth: number, overlap = 0.035) {
    const axis = b.clone().sub(a);
    mesh.position.copy(a).addScaledVector(axis, 0.5);
    mesh.scale.set(width, axis.length() / 2 + overlap, depth);
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
  }

  // Keep the entire stance fixed on the landing. Only the head pivots during a patrol.
  const hips = new THREE.Vector3(0.435, 0.875, 0.405);
  const shoulders = new THREE.Vector3(hips.x, 1.352, hips.z);
  pelvis.position.copy(hips);
  top.position.copy(hips).lerp(shoulders, 0.52);
  top.scale.y = shoulders.y - hips.y + 0.12;
  const collar = part(owner, oval, shirt, hips.x - 0.008, 1.414, hips.z);
  collar.scale.set(0.083, 0.026, 0.085);
  neck.position.set(hips.x - 0.012, 1.448, hips.z);
  neck.scale.set(0.043, 0.050, 0.044);
  head.position.set(hips.x - 0.02, 1.462, hips.z);

  for (const limb of limbs) {
    const { side } = limb;
    const hip = hips.clone().add(new THREE.Vector3(0, 0, side * 0.092));
    const ankle = limb.shoe.position.clone().add(new THREE.Vector3(0.046, 0.058, 0));
    const knee = ankle.clone().lerp(hip, 0.48);
    segment(limb.shin, ankle, knee, 0.062, 0.065, 0.061);
    segment(limb.thigh, knee, hip, 0.077, 0.081, 0.07);
    limb.kneeJoint.position.copy(knee);
    limb.kneeJoint.scale.set(0.068, 0.083, 0.072);

    const shoulder = shoulders.clone().add(new THREE.Vector3(0, 0.012, side * 0.158));
    const elbow = shoulder.clone().lerp(hips, 0.49).add(new THREE.Vector3(0.035, -0.015, side * 0.126));
    const wrist = elbow.clone().lerp(hips, 0.55).add(new THREE.Vector3(-0.092, -0.091, side * 0.102));
    const sleeveEnd = shoulder.clone().lerp(elbow, 0.55);
    segment(limb.sleeve, shoulder, sleeveEnd, 0.072, 0.073, 0.052);
    segment(limb.upperArm, sleeveEnd, elbow, 0.039, 0.044);
    limb.elbowJoint.position.copy(elbow);
    limb.elbowJoint.scale.set(0.041, 0.045, 0.044);
    segment(limb.forearm, elbow, wrist, 0.036, 0.039);
    limb.hand.position.copy(wrist).add(new THREE.Vector3(-0.005, -0.019, 0));
    limb.hand.scale.set(0.037, 0.057, 0.033);
  }

  return { owner, head };
}
