import * as THREE from 'three';

export function dressBookcase(shelf: THREE.Group, levels: number[]) {
  const clay = '#b57057';
  const ivory = '#e8d5ae';
  const sage = '#75846a';
  const cocoa = '#88624c';
  const page = '#efe3c4';
  const box = new THREE.BoxGeometry(1, 1, 1);
  const stem = new THREE.CylinderGeometry(1, 1, 1, 5);
  const leaf = new THREE.SphereGeometry(1, 8, 4);
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const decor = new THREE.Group();
  decor.name = 'Bookcase decor';
  shelf.add(decor);

  function group(name: string, x: number, level: number, z = 0.025) {
    const item = new THREE.Group();
    item.name = name;
    item.position.set(x, levels[level], z);
    decor.add(item);
    return item;
  }

  function piece(parent: THREE.Group, geometry: THREE.BufferGeometry, color: string,
    x: number, y: number, z: number, w = 1, h = 1, d = 1) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      materials.set(color, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function book(parent: THREE.Group, color: string, width: number, height: number, depth: number) {
    const volume = new THREE.Group();
    parent.add(volume);
    // One solid cover/spine and a single recessed page block.
    piece(volume, box, color, -width / 2 + 0.009, 0, 0, 0.018, height, depth);
    piece(volume, box, color, width / 2 - 0.009, 0, 0, 0.018, height, depth);
    piece(volume, box, color, 0, 0, depth / 2 - 0.010, width - 0.036, height, 0.020);
    piece(volume, box, page, 0, 0, -0.006, width - 0.036, height - 0.026, depth - 0.040);
    return volume;
  }

  function upright(x: number, level: number, specs: [string, number, number, number?][]) {
    const row = group('Upright book group', x, level);
    let offset = 0;
    for (const [color, width, height, tilt = 0] of specs) {
      const volume = book(row, color, width, height, 0.29);
      volume.rotation.z = tilt;
      const halfSpan = (width * Math.cos(tilt) + height * Math.abs(Math.sin(tilt))) / 2;
      volume.position.set(offset + halfSpan,
        (height * Math.cos(tilt) + width * Math.abs(Math.sin(tilt))) / 2, 0);
      offset += 2 * halfSpan + 0.008;
    }
    return row;
  }

  function stack(x: number, level: number, specs: [string, number, number][]) {
    const pile = group('Horizontal book stack', x, level);
    let top = 0;
    specs.forEach(([color, thickness, length], i) => {
      const volume = book(pile, color, thickness, length, 0.32 - i * 0.014);
      volume.rotation.z = Math.PI / 2;
      volume.position.set(i % 2 ? 0.026 : 0, top + thickness / 2, -0.018 * i);
      top += thickness;
    });
    return pile;
  }

  const lowerRow = upright(-1.99, 0, [[cocoa, 0.09, 0.29], [ivory, 0.075, 0.33], [sage, 0.11, 0.265], [clay, 0.08, 0.31, 0.12]]);
  const middleRow = upright(0.16, 1, [[sage, 0.081, 0.35], [cocoa, 0.114, 0.27], [ivory, 0.07, 0.32]]);
  upright(-0.86, 3, [[ivory, 0.086, 0.27, -0.14], [clay, 0.10, 0.32], [sage, 0.068, 0.29]]);
  const lowerPile = stack(-0.53, 0, [[clay, 0.074, 0.37], [ivory, 0.057, 0.31], [sage, 0.061, 0.27]]);
  const upperPile = stack(1.58, 2, [[cocoa, 0.081, 0.40], [ivory, 0.065, 0.33]]);

  function bin(x: number, level: number, w: number, h: number, color: string) {
    const storage = group('Lidded storage box', x, level, 0.04);
    piece(storage, box, color, 0, h / 2, 0, w, h, 0.34);
    piece(storage, box, color, 0, h + 0.014, 0, w + 0.028, 0.028, 0.37);
    piece(storage, box, cocoa, 0, h * 0.66, 0.176, 0.103, 0.025, 0.012);
    return storage;
  }
  const largeBox = bin(1.35, 0, 0.39, 0.20, sage);
  const smallBox = bin(1.80, 0, 0.28, 0.15, ivory);

  const pottery = new THREE.LatheGeometry([
    [0, 0], [0.074, 0], [0.105, 0.045], [0.12, 0.107], [0.11, 0.165],
    [0.064, 0.209], [0.057, 0.25], [0.062, 0.263], [0.047, 0.263],
    [0.045, 0.23], [0.033, 0.185], [0, 0.175],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const jar = group('Cream ceramic vase', -1.57, 2);
  piece(jar, pottery, '#efdaba', 0, 0, 0);
  piece(group('Small terracotta vase', 0.55, 3, 0.05), pottery, clay, 0, 0, 0, 1.13, 0.63, 1.13);

  const plant = group('Trailing plant', 1.66, 3, 0.105);
  const pot = new THREE.CylinderGeometry(0.127, 0.09, 0.16, 12);
  const soil = new THREE.CylinderGeometry(0.113, 0.113, 0.016, 12);
  piece(plant, pot, '#c9896b', 0, 0.08, 0);
  piece(plant, soil, cocoa, 0, 0.159, 0);
  const trails = [
    [[0, 0.167, 0], [-0.08, 0.21, 0.10], [-0.16, 0.14, 0.22], [-0.18, 0.02, 0.25], [-0.21, -0.11, 0.23]],
    [[0, 0.167, 0], [0.07, 0.215, 0.07], [0.13, 0.15, 0.184], [0.16, 0.05, 0.232]],
    [[0, 0.167, 0], [-0.04, 0.265, -0.06], [0.04, 0.30, -0.10], [0.13, 0.24, -0.08]],
  ];
  const up = new THREE.Vector3(0, 1, 0);
  for (const points of trails) {
    for (let i = 1; i < points.length; i++) {
      const a = new THREE.Vector3(...points[i - 1]);
      const b = new THREE.Vector3(...points[i]);
      const middle = a.clone().lerp(b, 0.5);
      const axis = b.clone().sub(a);
      const stalk = piece(plant, stem, '#60764d', middle.x, middle.y, middle.z, 0.008, axis.length(), 0.008);
      stalk.quaternion.setFromUnitVectors(up, axis.normalize());
      const sign = i % 2 ? -1 : 1;
      const blade = piece(plant, leaf, i % 2 ? '#708b55' : '#547348',
        b.x + sign * 0.036, b.y - 0.014, b.z, 0.068, 0.018, 0.043);
      blade.rotation.set(0.34, sign * 0.45, -sign * 0.36);
    }
  }
  // The top occupied tier stays attached to the bookcase.
  return { lowerRow, lowerPile, middleRow, upperPile, jar, largeBox, smallBox };
}
