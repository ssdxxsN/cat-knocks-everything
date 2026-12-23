import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { dressBookcase } from './bookcase-decor';
import { dressComputerDesk } from './computer-desk-decor';
import { createBear } from './plush-bears';
import { addTeaSet } from './tea-set';
import { addTableDecor, addVaseFlowers } from './table-decor';
import ownerModelUrl from './Owner-Light.glb?url';
import { breakablePrice, testDamageGoal, type BreakablePriceId } from './item-pricing';
import catModelUrl from '../public/models/Orange-Cat-Swipe-Wide.glb?url';
import cupSoundUrl from '../public/audio/cup.wav?url';
import bookSoundUrl from '../public/audio/book.wav?url';
import vaseSoundUrl from '../public/audio/vase.wav?url';
import './style.css';

const room = document.querySelector<HTMLElement>('#room')!;
const mainMenu = document.querySelector<HTMLElement>('#main-menu')!;
const startGame = document.querySelector<HTMLButtonElement>('#start-game')!;
const menuLoading = document.querySelector<HTMLElement>('#menu-loading')!;
startGame.addEventListener('click', () => {
  if (!gameReady || mainMenu.hidden) return;
  mainMenu.hidden = true;
  instructions.hidden = false;
  keys.clear();
  dismissInstructions.focus();
});
for (const name of ['help', 'about']) {
  document.querySelector('#menu-' + name)!.addEventListener('click', () => {
    mainMenu.dispatchEvent(new CustomEvent('menu-' + name));
  });
}
const helpDialog = document.querySelector<HTMLElement>('#menu-help-dialog')!;
const helpButton = document.querySelector<HTMLButtonElement>('#menu-help')!;
let helpGesture: { id: number; x: number; y: number; dragged: boolean } | null = null;
const menuDialogTitle = document.querySelector<HTMLElement>('#help-title')!;
const helpTitleMarkup = menuDialogTitle.innerHTML;
let menuDialogTrigger = helpButton;
for (const name of ['help', 'about']) {
  mainMenu.addEventListener('menu-' + name, () => {
    const about = name === 'about';
    helpGesture = null;
    menuDialogTrigger = document.querySelector<HTMLButtonElement>('#menu-' + name)!;
    helpDialog.classList.toggle('is-about', about);
    menuDialogTitle.innerHTML = about ? 'meow推翻地球' : helpTitleMarkup;
    helpDialog.querySelector<HTMLElement>('.help-content')!.hidden = about;
    helpDialog.querySelector<HTMLElement>('#about-content')!.hidden = !about;
    helpDialog.hidden = false;
    for (const content of helpDialog.querySelectorAll('.help-content, #about-content')) content.scrollTop = 0;
    helpDialog.focus();
  });
}
helpDialog.addEventListener('pointerdown', event => {
  if (event.isPrimary && event.button === 0) {
    helpGesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
  }
});
helpDialog.addEventListener('pointermove', event => {
  if (helpGesture?.id === event.pointerId &&
    Math.hypot(event.clientX - helpGesture.x, event.clientY - helpGesture.y) > 7) {
    helpGesture.dragged = true;
  }
});
helpDialog.addEventListener('pointercancel', () => { helpGesture = null; });
for (const content of helpDialog.querySelectorAll('.help-content, #about-content')) {
  content.addEventListener('scroll', () => {
    if (helpGesture) helpGesture.dragged = true;
  });
}
helpDialog.addEventListener('click', event => {
  event.preventDefault();
  event.stopPropagation();
  const close = event instanceof PointerEvent && event.pointerId === helpGesture?.id && !helpGesture.dragged;
  helpGesture = null;
  if (close) {
    helpDialog.hidden = true;
    menuDialogTrigger.focus();
  }
});
const loadError = document.querySelector<HTMLElement>('#load-error')!;
const feedback = document.querySelector<HTMLElement>('#feedback')!;
const instructions = document.querySelector<HTMLElement>('#instructions')!;
const pauseOverlay = document.querySelector<HTMLElement>('#pause')!;
const resumeGame = document.querySelector<HTMLButtonElement>('#resume-game')!;
const lockError = document.querySelector<HTMLElement>('#lock-error')!;
const dismissInstructions = document.querySelector<HTMLButtonElement>('#dismiss-instructions')!;
const damageAmountDisplay = document.querySelector<HTMLElement>('#damage-amount')!;
const damageTargetDisplay = document.querySelector<HTMLElement>('#damage-target')!;
const damageProgress = document.querySelector<HTMLProgressElement>('#damage-progress')!;
const lossOverlay = document.querySelector<HTMLElement>('#loss-floats')!;
const noiseDisplay = document.querySelector<HTMLElement>('#noise')!;
const patrolStatus = document.querySelector<HTMLElement>('#patrol-status')!;
const patrolResult = document.querySelector<HTMLElement>('#patrol-result')!;
const achievementNotice = document.querySelector<HTMLElement>('#achievement-notice')!;
const achievementModal = document.querySelector<HTMLElement>('#achievement-modal')!;
const continueAchievement = document.querySelector<HTMLButtonElement>('#continue-achievement')!;
let achievementPointer: number | null = null;
const hideDebug = document.querySelector<HTMLElement>('#hide-debug')!;
const ending = document.querySelector<HTMLElement>('#ending')!;
const endingTitle = document.querySelector<HTMLElement>('#ending-title')!;
const endingSummary = document.querySelector<HTMLElement>('#ending-summary')!;
const playAgain = document.querySelector<HTMLButtonElement>('#play-again')!;
const soundToggle = document.querySelector<HTMLButtonElement>('#sound-toggle')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#eadfce');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.domElement.setAttribute('aria-label', '3D 测试房间');
room.append(renderer.domElement);

const camera = new THREE.PerspectiveCamera(60, 1, 0.06, 35);

function resize() {
  const { clientWidth: width, clientHeight: height } = renderer.domElement;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(width, height, false);
}

new ResizeObserver(resize).observe(renderer.domElement);
resize();

scene.add(new THREE.HemisphereLight('#fff7e8', '#a99b8b', 1.8));
const light = new THREE.DirectionalLight('#fff2df', 2.0);
light.position.set(-3, 7, 4);
light.castShadow = true;
light.shadow.mapSize.set(1024, 1024);
light.shadow.normalBias = 0.025;
light.shadow.radius = 3;
scene.add(light);

function mesh(
  parent: THREE.Object3D, geometry: THREE.BufferGeometry,
  color: string, x: number, y: number, z: number,
) {
  const object = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }));
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

const roomX = 4.8;
const roomZ = 3.9;
const floorCanvas = document.createElement('canvas');
floorCanvas.width = floorCanvas.height = 512;
const floorContext = floorCanvas.getContext('2d')!;
floorContext.fillStyle = '#e8d9be';
floorContext.fillRect(0, 0, 512, 512);
for (let row = 0; row < 8; row++) {
  const y = row * 64;
  floorContext.fillStyle = row % 2 ? '#ebdec7' : '#e5d4b7';
  floorContext.fillRect(0, y + 2, 512, 60);
  floorContext.fillStyle = '#d7c4a6';
  floorContext.fillRect(0, y, 512, 2);
  floorContext.fillStyle = 'rgba(155, 124, 87, 0.12)';
  floorContext.fillRect((row % 2) * 256, y + 2, 2, 60);
  floorContext.fillRect(58, y + 23, 165, 1);
  floorContext.fillRect(300, y + 47, 135, 1);
}
const floorTexture = new THREE.CanvasTexture(floorCanvas);
floorTexture.colorSpace = THREE.SRGBColorSpace;
floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
floorTexture.repeat.set(roomX / 1.725, roomZ / 1.325);
floorTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
const floor = mesh(scene, new THREE.BoxGeometry(roomX * 2, 0.12, roomZ * 2), '#ffffff', 0, -0.06, 0);
floor.material = new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.96 });

const wallHeight = 2.7;
const roomTrim = '#c49a77';
const entranceZ = 1.45;
const doorHalf = 0.72;
const doorHeight = 2.18;
function wallSection(parent: THREE.Group, start: number, end: number, bottom = 0) {
  const center = (start + end) / 2;
  const color = parent.rotation.y === 0 ? '#f5e8d6' : '#f0dfcb';
  mesh(parent, new THREE.BoxGeometry(end - start, wallHeight - bottom, 0.1),
    color, center, (wallHeight + bottom) / 2, -0.05).castShadow = false;
  if (!bottom) mesh(parent, new THREE.BoxGeometry(end - start, 0.13, 0.07),
    roomTrim, center, 0.11, 0);
}
const rearWall = furnishing('Rear wall', 0, -roomZ);
const frontWall = furnishing('Front wall', 0, roomZ);
const leftWall = furnishing('Left wall', -roomX, 0);
const rightWall = furnishing('Right wall', roomX, 0);
frontWall.rotation.y = Math.PI;
leftWall.rotation.y = Math.PI / 2;
rightWall.rotation.y = -Math.PI / 2;
for (const wall of [rearWall, frontWall]) wallSection(wall, -roomX - 0.1, roomX + 0.1);
wallSection(leftWall, -roomZ, roomZ);
wallSection(rightWall, -roomZ, entranceZ - doorHalf);
wallSection(rightWall, entranceZ + doorHalf, roomZ);
wallSection(rightWall, entranceZ - doorHalf, entranceZ + doorHalf, doorHeight);

// A small picture sits on the back wall, away from the table and owner's entrance.
const picture = new THREE.Group();
picture.position.set(-2.85, 1.62, -roomZ + 0.02);
scene.add(picture);
mesh(picture, new THREE.BoxGeometry(0.91, 0.68, 0.035), '#b98263', 0, 0, 0);
mesh(picture, new THREE.BoxGeometry(0.78, 0.55, 0.006), '#f8f0dc', 0, 0, 0.022);
mesh(picture, new THREE.CircleGeometry(0.105, 16), '#f5cf86', 0.22, 0.10, 0.027);
mesh(picture, new THREE.CircleGeometry(0.26, 20, 0, Math.PI),
  '#9eb9a4', -0.10, -0.26, 0.028);

const solids: THREE.Box3[] = [];
function furnishing(name: string, x: number, z: number) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

// Static parts share their world bounds with collision. Trim is decorative.
function panel(parent: THREE.Group, color: string, w: number, h: number, d: number,
  x: number, y: number, z: number, solid = true) {
  const part = mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
  if (solid) {
    part.updateWorldMatrix(true, false);
    solids.push(new THREE.Box3().setFromObject(part));
  }
}

const oak = '#bd8052';
const maple = '#dfad76';
const doorFrame = new THREE.Group();
doorFrame.name = 'Patrol doorway';
doorFrame.position.x = entranceZ;
rightWall.add(doorFrame);
const jambWidth = 0.09;
const clearHeight = doorHeight - jambWidth / 2;
for (const side of [-1, 1]) {
  panel(doorFrame, '#88573c', jambWidth, clearHeight, 0.14, side * doorHalf, clearHeight / 2, 0, false);
}
panel(doorFrame, '#88573c', doorHalf * 2 + jambWidth, jambWidth, 0.14, 0, doorHeight, 0, false);
// A shaded recess behind the doorway. The room's existing movement bounds still apply.
const recessColor = '#725440';
const landingFront = -doorHalf;
const landingBack = doorHalf;
const landingWidth = landingBack - landingFront;
const landingCenter = (landingFront + landingBack) / 2;
panel(doorFrame, recessColor, landingWidth, doorHeight, 0.06, landingCenter, doorHeight / 2, -0.96, false);
for (const side of [landingFront, landingBack]) {
  panel(doorFrame, recessColor, 0.06, doorHeight, 0.83, side, doorHeight / 2, -0.515, false);
}
panel(doorFrame, '#aa8264', landingWidth, 0.06, 0.96, landingCenter, -0.03, -0.48, false);
panel(doorFrame, recessColor, landingWidth, 0.06, 0.96, landingCenter, doorHeight + 0.03, -0.48, false);
const doorHinge = new THREE.Group();
doorHinge.name = 'Door hinge';
const doorGap = 0.009;
const doorWidth = 2 * (doorHalf - jambWidth / 2 - doorGap);
const doorThickness = 0.075;
// Pivot on the room-facing vertical edge, with the slab behind it.
doorHinge.position.set(doorWidth / 2, 0, 0.01);
doorFrame.add(doorHinge);
panel(doorHinge, oak, doorWidth, clearHeight - 2 * doorGap, doorThickness,
  -doorWidth / 2, clearHeight / 2, -doorThickness / 2, false);
panel(doorHinge, '#af7249', doorWidth - 0.24, 1.64, 0.024, -doorWidth / 2, 1.11, 0.012, false);
mesh(doorHinge, new THREE.SphereGeometry(0.053, 12, 8), '#e1b465', -doorWidth + 0.14, 1.06, 0.066);

const shelf = furnishing('Bookcase', 0.26, -roomZ + 0.34);
panel(shelf, '#a8724f', 4.32, 2.39, 0.05, 0, 1.195, -0.27);
for (const x of [-2.12, -1.06, 0, 1.06, 2.12]) {
  panel(shelf, oak, 0.08, 2.39, 0.54, x, 1.195, 0);
}
const shelfLevels = [0.61, 1.06, 1.51, 1.96, 2.41];
const shelfThickness = 0.07;
const shelfDepth = 0.60;
for (const y of shelfLevels) {
  panel(shelf, maple, 4.38, shelfThickness, shelfDepth, 0, y, 0);
}
for (const x of [-1.59, -0.53, 0.53, 1.59]) {
  panel(shelf, '#cf9567', 0.98, 0.575, 0.54, x, 0.2875, 0);
  panel(shelf, '#845437', 0.21, 0.035, 0.04, x, 0.43, 0.28, false);
}
const shelfProps = dressBookcase(shelf, shelfLevels.map(y => y + shelfThickness / 2));
shelf.updateWorldMatrix(true, true);

const cream = '#f6e5c9';
const ink = '#35434a';
const deskZ = -0.42;
const desk = furnishing('Computer desk', -roomX + 0.58, deskZ);
const deskTopCenter = 0.99;
const deskTopThickness = 0.09;
const deskSurfaceY = deskTopCenter + deskTopThickness / 2;
const deskHalfDepth = 0.54;
const cabinetOffset = 1.54;
const cabinetWidth = 0.60;
panel(desk, maple, deskHalfDepth * 2, deskTopThickness, 3.84, 0, deskTopCenter, 0);
for (const z of [-cabinetOffset, cabinetOffset]) {
  panel(desk, cream, 0.96, 0.945, cabinetWidth, 0, 0.4725, z);
  for (const y of [0.23, 0.53, 0.83]) panel(desk, oak, 0.04, 0.04, 0.25, 0.49, y, z, false);
}
const windowFrame = furnishing('Window', -roomX + 0.02, deskZ);
panel(windowFrame, '#add9e3', 0.025, 1.28, 3.44, 0, 1.80, 0, false);
for (const z of [-1.72, -0.58, 0.58, 1.72]) panel(windowFrame, cream, 0.09, 1.28, 0.06, 0.03, 1.80, z, false);
for (const y of [1.16, 2.44]) panel(windowFrame, cream, 0.13, 0.07, 3.56, 0.03, y, 0, false);

const monitorSolidStart = solids.length;
const monitor = furnishing('Monitor', desk.position.x - 0.17, deskZ);
panel(monitor, ink, 0.34, 0.04, 0.49, 0, 1.055, 0);
panel(monitor, ink, 0.09, 0.22, 0.13, 0, 1.18, 0);
panel(monitor, ink, 0.08, 0.70, 1.22, 0, 1.62, 0);
panel(monitor, '#526c78', 0.01, 0.61, 1.14, 0.042, 1.63, 0, false);
const monitorSolids = solids.slice(monitorSolidStart);
const keyboardSolidStart = solids.length;
const keyboard = furnishing('Keyboard', desk.position.x + 0.30, deskZ);
panel(keyboard, '#827365', 0.29, 0.035, 0.87, 0, 1.0525, 0);
for (const x of [-0.09, -0.03, 0.03, 0.09]) {
  panel(keyboard, cream, 0.048, 0.015, 0.81, x, 1.0775, 0, false);
}
const keyboardSolids = solids.slice(keyboardSolidStart);
const deskProps = dressComputerDesk(desk, deskSurfaceY);

// Seats, backs and supports have individual bounds, leaving open space below each seat.
function chairPart(parent: THREE.Group, color: string, w: number, h: number, d: number,
  x: number, y: number, z: number) {
  const part = mesh(parent, new RoundedBoxGeometry(w, h, d, 2, 0.055), color, x, y, z);
  part.updateWorldMatrix(true, false);
  solids.push(new THREE.Box3().setFromObject(part));
}

const office = furnishing('Office chair', -3.30, deskZ);
chairPart(office, ink, 0.74, 0.13, 0.82, 0, 0.61, 0);
chairPart(office, '#45595c', 0.12, 0.79, 0.78, 0.33, 1.03, 0);
chairPart(office, ink, 0.14, 0.50, 0.14, 0, 0.32, 0);
for (const sign of [-1, 1]) {
  chairPart(office, cream, 0.10, 0.24, 0.055, 0.09, 0.76, sign * 0.40);
  chairPart(office, ink, 0.46, 0.06, 0.08, 0.05, 0.89, sign * 0.40);
  for (const side of [-1, 1]) {
    const spoke = mesh(office, new THREE.CylinderGeometry(0.033, 0.033, 0.44, 8),
      ink, sign * 0.15, 0.105, side * 0.15);
    spoke.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(sign, 0, side).normalize());
    chairPart(office, ink, 0.12, 0.12, 0.09, sign * 0.30, 0.06, side * 0.30);
  }
}

const chair = furnishing('Armchair', -2.85, -roomZ + 0.57);
panel(chair, '#62867b', 1.24, 0.32, 1, 0, 0.16, 0);
panel(chair, '#a0c5ae', 0.88, 0.17, 0.82, 0, 0.405, 0.09);
panel(chair, '#82aa98', 1.24, 0.68, 0.18, 0, 0.66, -0.41);
for (const x of [-0.53, 0.53]) panel(chair, '#739b8c', 0.18, 0.34, 0.82, x, 0.49, 0.09);

// The front faces +X. Build the frame and its collision from the same arch profile.
const carton = furnishing('Cat box', -roomX + 0.78, roomZ - 0.91);
const cardboard = '#cb9057';
const cartonHalfDepth = 0.73;
const cartonHalfWidth = 0.68;
const cartonBoard = 0.045;
const cartonFloor = 0.028;
const cartonCeiling = 1.01;
const cartonWalls = new Map<THREE.Box3, number>();
const firstCartonSolid = solids.length;

panel(carton, '#bd854e', cartonHalfDepth * 2, cartonFloor, cartonHalfWidth * 2, 0, cartonFloor / 2, 0, false);
const wallHeightInside = cartonCeiling - cartonFloor;
const wallCenter = (cartonFloor + cartonCeiling) / 2;
const wallOffset = cartonHalfWidth - cartonBoard / 2;
panel(carton, cardboard, cartonBoard, wallHeightInside, cartonHalfWidth * 2, -cartonHalfDepth + cartonBoard / 2, wallCenter, 0);
for (const z of [-wallOffset, wallOffset]) {
  panel(carton, cardboard, 2 * (cartonHalfDepth - cartonBoard), wallHeightInside, cartonBoard,
    0, wallCenter, z);
}
panel(carton, '#e0aa68', cartonHalfDepth * 2, cartonBoard, cartonHalfWidth * 2, 0, cartonCeiling + cartonBoard / 2, 0);
panel(carton, '#f1cc91', cartonHalfDepth * 2, 0.008, 0.12, 0, cartonCeiling + cartonBoard + 0.004, 0, false);

// The standing collider is 0.50 wide and 0.85 high. Keep the arch
// above the ears through the portion occupied by that collider.
const openingHalf = 0.36;
const springHeight = 0.86;
const archProfile = Array.from({ length: 17 }, (_, i) => {
  const angle = (16 - i) * Math.PI / 16;
  return new THREE.Vector2(openingHalf * Math.cos(angle), springHeight + 0.11 * Math.sin(angle));
});
const frame = new THREE.Shape();
frame.moveTo(-cartonHalfWidth, cartonFloor);
frame.lineTo(-openingHalf, cartonFloor);
for (const point of archProfile) frame.lineTo(point.x, point.y);
frame.lineTo(openingHalf, cartonFloor);
frame.lineTo(cartonHalfWidth, cartonFloor);
frame.lineTo(cartonHalfWidth, cartonCeiling);
frame.lineTo(-cartonHalfWidth, cartonCeiling);
frame.closePath();
// Local shape X is world -Z after rotation. Extrusion depth is world +X.
const front = mesh(carton, new THREE.ExtrudeGeometry(frame, {
  depth: cartonBoard, bevelEnabled: false,
}), '#dfaa70', cartonHalfDepth - cartonBoard, 0, 0);
front.rotation.y = Math.PI / 2;
// Give the cut edge its own shade so the opening reads against the back panel.
const frontFace = front.material;
const frontEdgeMaterial = new THREE.MeshStandardMaterial({ color: '#ad7241' });
const archMaterials: THREE.Material[] = [frontFace, frontEdgeMaterial];
const frontMesh: THREE.Mesh = front;
frontMesh.material = archMaterials;

function frameCollision(left: number, right: number, bottom: number) {
  const part = new THREE.Box3(
    new THREE.Vector3(carton.position.x + cartonHalfDepth - cartonBoard, bottom, carton.position.z + left),
    new THREE.Vector3(carton.position.x + cartonHalfDepth, cartonCeiling, carton.position.z + right),
  );
  solids.push(part);
}

frameCollision(-cartonHalfWidth, -openingHalf, cartonFloor);
frameCollision(openingHalf, cartonHalfWidth, cartonFloor);
for (let i = 1; i < archProfile.length; i++) {
  const a = archProfile[i - 1];
  const b = archProfile[i];
  frameCollision(a.x, b.x, Math.min(a.y, b.y));
}
// Allow the gameplay cylinder through the front. Leave extra clearance
// at the back and sides for the longer visible model and its turning pose.
const [backPanel, leftPanel, rightPanel] = solids.slice(firstCartonSolid, firstCartonSolid + 3);
cartonWalls.set(backPanel, 0.62);
cartonWalls.set(leftPanel, 0.55);
cartonWalls.set(rightPanel, 0.55);
const cartonCameraParts = new Set(solids.slice(firstCartonSolid));

mesh(carton, new THREE.CircleGeometry(0.135, 16), '#825232', 0, 0.47, cartonHalfWidth + 0.002);
for (const x of [-0.19, -0.065, 0.065, 0.19]) {
  mesh(carton, new THREE.CircleGeometry(0.054, 12), '#825232',
    x, 0.74 - Math.abs(x) * 0.6, cartonHalfWidth + 0.002);
}

function cartonGroundAt(x: number, z: number) {
  const inside = Math.abs(x - carton.position.x) <= cartonHalfDepth &&
    Math.abs(z - carton.position.z) <= cartonHalfWidth;
  return inside ? cartonFloor : 0;
}

// The pot fits between the desk end and box, close to the wall.
const plant = furnishing('Potted monstera', -roomX + 0.35, 1.90);
const pot = mesh(plant, new THREE.CylinderGeometry(0.22, 0.17, 0.42, 16),
  '#d4b18c', 0, 0.21, 0);
pot.updateWorldMatrix(true, false);
solids.push(new THREE.Box3().setFromObject(pot));
mesh(plant, new THREE.CylinderGeometry(0.205, 0.205, 0.018, 16), '#785136', 0, 0.422, 0);

const leafOutline = new THREE.Shape();
leafOutline.moveTo(0, 0);
const leafEdge = [
  [0.32, 0.08], [0.49, 0.24], [0.13, 0.31], [0.54, 0.37],
  [0.50, 0.52], [0.16, 0.55], [0.44, 0.64], [0.36, 0.78],
  [0.10, 0.74], [0.24, 0.89], [0, 1],
];
for (const [x, y] of leafEdge) leafOutline.lineTo(x, y);
for (const [x, y] of leafEdge.slice(0, -1).reverse()) leafOutline.lineTo(-x, y);
leafOutline.closePath();
const leafGeometry = new THREE.ShapeGeometry(leafOutline);
for (const [x, height, z, angle, length, tilt, color] of [
  [0.03, 1.52, -0.10, -2.2, 0.49, 0.34, '#5c873f'],
  [-0.11, 1.27, 0.09, 1.15, 0.55, 0.37, '#719b49'],
  [0.10, 1.11, -0.16, -0.75, 0.53, 0.28, '#4c7840'],
  [0.13, 0.86, 0.12, 0.62, 0.47, 0.22, '#658e43'],
  [-0.07, 1.05, 0.01, 2.8, 0.26, 0.39, '#779b46'],
] as const) {
  const tip = new THREE.Vector3(x, height, z);
  const stem = tip.clone().sub(new THREE.Vector3(0, 0.42, 0));
  const stalk = mesh(plant, new THREE.CylinderGeometry(0.012, 0.018, stem.length(), 6),
    '#547641', x / 2, (height + 0.42) / 2, z / 2);
  stalk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stem.normalize());
  const leaf = mesh(plant, leafGeometry, color, x, height, z);
  leaf.material.side = THREE.DoubleSide;
  const forward = new THREE.Vector3(Math.cos(angle), tilt, Math.sin(angle)).normalize();
  const side = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
  leaf.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    side, forward, side.clone().cross(forward),
  ));
  leaf.scale.set(length * 0.84, length, 1);
}

const bed = furnishing('Apple cat bed', roomX - 1.05, -roomZ + 0.89);
const appleFloor = 0.055;
const appleFront = 0.73;
const appleBack = -0.70;
const appleOpening = 0.39;
const appleShell = new THREE.Group();
bed.add(appleShell);

// Loft the outside, the lip and the inside separately around a continuous opening.
const ringSteps = 48;
function appleRing(z: number, width: number, bottom: number, top: number, exponent: number) {
  return Array.from({ length: ringSteps }, (_, i) => {
    const angle = i * 2 * Math.PI / ringSteps;
    const sy = Math.sin(angle);
    const sx = Math.cos(angle);
    return new THREE.Vector3(width * Math.sign(sx) * Math.abs(sx) ** exponent,
      (top + bottom) / 2 + (top - bottom) / 2 * Math.sign(sy) * Math.abs(sy) ** exponent, z);
  });
}

function appleSurface(color: string, rings: THREE.Vector3[][]) {
  const geometry = new THREE.BufferGeometry();
  const indices: number[] = [];
  for (let row = 1; row < rings.length; row++) {
    for (let i = 0; i < ringSteps; i++) {
      const a = (row - 1) * ringSteps + i;
      const b = (row - 1) * ringSteps + (i + 1) % ringSteps;
      indices.push(a, b, a + ringSteps, b, b + ringSteps, a + ringSteps);
    }
  }
  geometry.setFromPoints(rings.flat());
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const surface = mesh(appleShell, geometry, color, 0, 0, 0);
  surface.material.side = THREE.DoubleSide;
  surface.material.roughness = 1;
}

const appleFace = appleRing(appleFront, 0.76, 0.02, 1.26, 0.70);
const lipOuter = appleRing(appleFront + 0.035, 0.44, 0.035, 1.12, 0.52);
const lipInner = appleRing(appleFront + 0.015, appleOpening, 0.045, 1.06, 0.50);
const innerMouth = appleRing(0.58, 0.56, 0.027, 1.14, 0.46);
appleSurface('#ca5448', [
  appleRing(-0.79, 0.02, 0.63, 0.67, 0.7),
  appleRing(-0.76, 0.56, 0.08, 1.24, 0.70),
  appleRing(-0.54, 0.82, 0, 1.42, 0.70),
  appleRing(-0.19, 0.86, 0, 1.43, 0.68),
  appleRing(0.24, 0.87, 0, 1.45, 0.68),
  appleRing(0.54, 0.83, 0.01, 1.37, 0.70),
  appleFace,
  appleRing(appleFront + 0.055, 0.51, 0.025, 1.17, 0.53),
  lipOuter,
]);
appleSurface('#ffe2b1', [lipOuter, appleRing(appleFront + 0.052, 0.414, 0.042, 1.10, 0.51), lipInner]);
appleSurface('#b28260', [
  lipInner, innerMouth,
  appleRing(0.30, 0.68, 0.02, 1.22, 0.45),
  appleRing(-0.48, 0.68, 0.02, 1.22, 0.43),
  appleRing(appleBack, 0.57, 0.02, 1.17, 0.46),
  appleRing(appleBack, 0.001, 0.59, 0.591, 0.55),
]);
const pad = mesh(bed, new RoundedBoxGeometry(1.32, appleFloor, 1.48, 3, 0.025),
  '#eed1a4', 0, appleFloor / 2, 0.01);
pad.material.roughness = 1;
mesh(appleShell, new RoundedBoxGeometry(0.14, 0.30, 0.14, 2, 0.047),
  '#795139', -0.055, 1.49, -0.05).rotation.z = 0.22;
const appleLeaf = mesh(appleShell, new THREE.SphereGeometry(1, 16, 8), '#71934a', 0.18, 1.52, -0.05);
appleLeaf.scale.set(0.23, 0.045, 0.10);
appleLeaf.rotation.z = 0.42;

const appleWalls = new Map<THREE.Box3, number>();
function appleSolid(x: number, y: number, z: number, w: number, h: number, d: number, clearance = 0.25) {
  const center = bed.position.clone().add(new THREE.Vector3(x, y, z));
  const part = new THREE.Box3().setFromCenterAndSize(center, new THREE.Vector3(w, h, d));
  solids.push(part);
  appleWalls.set(part, clearance);
}
for (const x of [-0.75, 0.75]) appleSolid(x, 0.67, -0.09, 0.17, 1.25, 1.10, 0.51);
appleSolid(0, 0.66, -0.735, 1.25, 1.28, 0.09, 0.58);
appleSolid(0, 1.31, -0.05, 1.31, 0.24, 1.34);
for (const x of [-0.565, 0.565]) appleSolid(x, 0.62, 0.63, 0.35, 1.16, 0.24);
appleSolid(0, 1.13, 0.68, 0.78, 0.19, 0.18);

function localFloorAt(x: number, z: number) {
  if (Math.abs(x - bed.position.x) <= 0.65 &&
    z >= bed.position.z + appleBack && z <= bed.position.z + appleFront) return appleFloor;
  return cartonGroundAt(x, z);
}

function insideAppleBed(x: number, z: number, footY: number) {
  if (footY !== appleFloor || verticalSpeed !== 0) return false;
  // The torso must be fully inside. Test the narrower head separately so
  // turning beside the curved shell does not create fictitious body corners.
  const yaw = cat.rotation.y;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const torsoInside = [-0.17, 0.17].every(side => [-0.24, 0.32].every(along => {
    const localX = x - bed.position.x + side * cos + along * sin;
    const localZ = z - bed.position.z - side * sin + along * cos;
    return Math.abs(localX) <= 0.60 && localZ >= appleBack + 0.05 && localZ <= innerMouth[0].z;
  }));
  const headX = x - bed.position.x + 0.48 * sin;
  const headZ = z - bed.position.z + 0.48 * cos;
  return torsoInside && Math.abs(headX) <= 0.68 &&
    headZ >= appleBack && headZ <= appleFront - 0.03;
}

const appleOcclusion = new THREE.Box3().setFromCenterAndSize(
  bed.position.clone().add(new THREE.Vector3(0, 0.72, 0)), new THREE.Vector3(1.76, 1.46, 1.57),
);
const viewRay = new THREE.Ray();
const appleLookTarget = new THREE.Vector3();
const appleRayHit = new THREE.Vector3();
function updateAppleVisibility(view: THREE.Camera) {
  const { x, y, z } = cat.position;
  appleLookTarget.set(x, y + 0.45, z);
  let fade = false;
  if (appleOcclusion.containsPoint(appleLookTarget)) {
    if (view instanceof THREE.OrthographicCamera) {
      view.getWorldDirection(viewRay.direction);
      viewRay.origin.copy(appleLookTarget).addScaledVector(viewRay.direction, -20);
    } else {
      viewRay.origin.copy(view.position);
      viewRay.direction.copy(appleLookTarget).sub(viewRay.origin).normalize();
    }
    fade = appleOcclusion.containsPoint(viewRay.origin) ||
      (viewRay.intersectBox(appleOcclusion, appleRayHit) !== null &&
        viewRay.origin.distanceToSquared(appleRayHit) < viewRay.origin.distanceToSquared(appleLookTarget));
  }
  appleShell.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object.material.transparent === fade) return;
    object.material.transparent = fade;
    object.material.opacity = fade ? 0.19 : 1;
    object.material.depthWrite = !fade;
    object.material.needsUpdate = true;
    object.castShadow = !fade;
  });
}

// The tabletop underside must clear the cat's standing collision height.
const tableTop = 1.08;
const tableHalfWidth = 1.72;
const tableHalfDepth = 0.78;
const tableZ = -0.23;
const frontEdge = tableZ + tableHalfDepth;
const backEdge = tableZ - tableHalfDepth;
const legXOffset = tableHalfWidth - 0.16;
const legZOffset = tableHalfDepth - 0.14;
const legXs = [-legXOffset, legXOffset];
const legZs = [tableZ - legZOffset, tableZ + legZOffset];
const centralTable = furnishing('Central table', 0, tableZ);
const tabletopMesh = mesh(centralTable, new RoundedBoxGeometry(tableHalfWidth * 2, 0.12, tableHalfDepth * 2, 2, 0.045),
  '#b67a50', 0, tableTop - 0.06, 0);
const teaSet = addTeaSet(centralTable, tableTop);
const { tissues, fruit } = addTableDecor(centralTable, tableTop);
for (const x of legXs) {
  for (const z of legZs) {
    mesh(centralTable, new THREE.BoxGeometry(0.13, tableTop - 0.12, 0.13),
      '#734934', x, (tableTop - 0.12) / 2, z - tableZ);
  }
}

// Leave the middle clear for the vase to fall between the two chairs.
for (const x of [-0.88, 0.88]) {
  const seat = furnishing(x < 0 ? 'Left table chair' : 'Right table chair', x, backEdge - 0.44);
  chairPart(seat, maple, 0.84, 0.11, 0.76, 0, 0.57, 0);
  for (const side of [-0.35, 0.35]) {
    chairPart(seat, cream, 0.065, 0.55, 0.065, side, 0.275, 0.30);
    chairPart(seat, cream, 0.065, 1.22, 0.065, side, 0.61, -0.32);
    chairPart(seat, cream, 0.06, 0.24, 0.06, side, 0.73, 0.21);
    chairPart(seat, oak, 0.10, 0.065, 0.63, side, 0.86, -0.03);
  }
  for (const y of [0.99, 1.12, 1.25]) chairPart(seat, maple, 0.84, 0.106, 0.08, 0, y, -0.33);
}

const cat = new THREE.Group();
scene.add(cat);
let gameReady = false;
let waitingForInstructions = true;
const catClips = ['Trot', 'JumpStart', 'JumpAir', 'JumpLand', 'Swipe'] as const;
type CatClip = typeof catClips[number];
type JumpPhase = 'JumpStart' | 'JumpAir' | 'JumpLand';
let catAnimation: {
  mixer: THREE.AnimationMixer;
  actions: Map<CatClip, THREE.AnimationAction>;
  model: THREE.Object3D;
} | undefined;
let jumpPhase: JumpPhase | undefined;
// Effective distance per cycle measured in the Trot ground-travel preview.
const trotStride = 0.8167;
const trotBlendTime = 0.12;
const trotWorldScale = new THREE.Vector3();

let initializationRunning = false;
async function loadRequiredModel(url: string, label: string) {
  let data: ArrayBuffer;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + response.statusText);
    data = await response.arrayBuffer();
  } catch (error) {
    throw new Error(label + '下载失败 [' + url + ']：' + String(error));
  }
  try {
    return await new GLTFLoader().parseAsync(data, new URL('.', new URL(url, location.href)).href);
  } catch (error) {
    throw new Error(label + '解析失败：' + String(error));
  }
}

async function initializeGame() {
  if (initializationRunning || gameReady) return;
  initializationRunning = true;
  loadError.hidden = true;
  retryLoading.hidden = true;
  menuLoading.textContent = '资源准备中…';
  let stage = '必需模型';
  try {
  const results = await Promise.allSettled([
    loadRequiredModel(catModelUrl, '橘猫 GLB'),
    loadRequiredModel(ownerModelUrl, '主人 GLB'),
  ]);
  const failures = results.filter(result => result.status === 'rejected');
  if (failures.length) throw new Error(failures.map(result => String(result.reason)).join('\n'));
  const [catResult, ownerResult] = results;
  if (catResult.status !== 'fulfilled' || ownerResult.status !== 'fulfilled') return;
  stage = '场景初始化';
  const gltf = catResult.value;
  const model = gltf.scene;
  // The source is 0.695 high with its feet at y=0. Scale only the display,
  // leaving the gameplay collision body (0.85 high) unchanged.
  model.scale.setScalar(1.2);
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true;
  });
  cat.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map<CatClip, THREE.AnimationAction>();
  for (const name of catClips) {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip) {
      console.warn('橘猫模型缺少动画', name);
      continue;
    }
    const action = mixer.clipAction(clip);
    if (name === 'JumpStart' || name === 'JumpLand' || name === 'Swipe') {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    actions.set(name, action);
  }
  catAnimation = { mixer, actions, model };
    const ownerGltf = ownerResult.value;
    const figure = ownerGltf.scene;
    figure.rotation.y = Math.PI;
    const bounds = new THREE.Box3().setFromObject(figure, true);
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1.78 / (bounds.max.y - bounds.min.y);
    figure.scale.setScalar(scale);
    figure.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    figure.traverse(object => {
      if (object instanceof THREE.Mesh) object.castShadow = object.receiveShadow = true;
    });
    owner.add(figure);
  gameReady = true;
  room.classList.remove('is-loading');
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  startGame.disabled = false;
  menuLoading.hidden = true;
  } catch (error) {
    console.error(stage, error);
    catAnimation?.mixer.stopAllAction();
    catAnimation = undefined;
    cat.clear();
    owner.clear();
    loadError.textContent = stage + '：' + String(error);
    loadError.hidden = false;
    menuLoading.textContent = '资源准备失败';
    retryLoading.hidden = false;
  } finally {
    initializationRunning = false;
  }
}
const retryLoading = document.createElement('button');
retryLoading.textContent = '重试加载';
retryLoading.hidden = true;
retryLoading.style.cssText = 'position:absolute;z-index:15;left:50%;bottom:12%;transform:translateX(-50%)';
room.append(retryLoading);
retryLoading.addEventListener('click', () => { void initializeGame(); });
queueMicrotask(() => { void initializeGame(); });

function setJumpPhase(phase: JumpPhase) {
  jumpPhase = phase;
  catAnimation?.actions.get(phase)?.reset().setEffectiveWeight(0).play();
}

function resetCatAnimation() {
  jumpPhase = undefined;
  catAnimation?.mixer.stopAllAction();
}

function updateCatAnimation(dt: number, speed: number, grounded: boolean, landed: boolean) {
  if (!catAnimation) return;
  const { actions, mixer, model } = catAnimation;
  if (landed) {
    setJumpPhase('JumpLand');
  } else if (!grounded) {
    const start = actions.get('JumpStart');
    if (jumpPhase !== 'JumpAir' && (jumpPhase !== 'JumpStart' || !start || start.paused)) {
      setJumpPhase('JumpAir');
    }
  } else if (jumpPhase === 'JumpLand') {
    const land = actions.get('JumpLand');
    if (!land || land.paused) jumpPhase = undefined;
  }

  const swipeAction = actions.get('Swipe');
  const swipePlaying = swipeAction?.isScheduled() && !swipeAction.paused;
  const target = jumpPhase ?? (grounded && swipePlaying ? 'Swipe' :
    grounded && speed > 1e-5 ? 'Trot' : undefined);
  const blendStep = dt / trotBlendTime;
  for (const [name, action] of actions) {
    const active = name === target;
    if (!action.isScheduled()) {
      if (!active) continue;
      action.reset().setEffectiveWeight(0).play();
    }
    const weight = action.getEffectiveWeight();
    const nextWeight = THREE.MathUtils.clamp(weight + (active ? blendStep : -blendStep), 0, 1);
    // A jump can cover Swipe while its one-shot timeline continues at normal speed.
    if (!active && nextWeight === 0 && !(name === 'Swipe' && swipePlaying)) {
      action.stop();
      continue;
    }
    action.setEffectiveWeight(nextWeight);
    if (name === 'Trot') {
      const stride = trotStride * model.getWorldScale(trotWorldScale).y;
      action.setEffectiveTimeScale(grounded ? speed * action.getClip().duration / stride : 0);
    }
  }
  mixer.update(dt);
}

const cup = new THREE.Group();
scene.add(cup);
const cupRadius = 0.115;
const cupHeight = 0.25;
const cupColor = '#318c79';
mesh(cup, new THREE.CylinderGeometry(cupRadius, 0.083, cupHeight, 28),
  cupColor, 0, 0, 0);
mesh(cup, new THREE.CylinderGeometry(0.094, 0.094, 0.008, 28),
  '#214f49', 0, cupHeight / 2 + 0.001, 0);
mesh(cup, new THREE.TorusGeometry(0.105, 0.012, 8, 28),
  cupColor, 0, cupHeight / 2, 0).rotation.x = Math.PI / 2;
mesh(cup, new THREE.TorusGeometry(0.065, 0.018, 8, 20), cupColor, 0.121, 0, 0);

const book = new THREE.Group();
scene.add(book);
mesh(book, new THREE.BoxGeometry(0.34, 0.055, 0.23), '#e7d8b2', 0, 0, 0);
mesh(book, new THREE.BoxGeometry(0.36, 0.012, 0.25), '#8b4e66', 0, 0.034, 0);

const vase = new THREE.Group();
scene.add(vase);
mesh(vase, new THREE.LatheGeometry([
  [0, -0.15], [0.11, -0.15], [0.09, 0.15],
  [0.074, 0.15], [0.079, 0.035], [0, 0.035],
].map(([r, y]) => new THREE.Vector2(r, y)), 24), '#8f85ae', 0, 0, 0);
mesh(vase, new THREE.TorusGeometry(0.09, 0.013, 8, 24),
  '#c0b5d4', 0, 0.15, 0).rotation.x = Math.PI / 2;
addVaseFlowers(vase);

type ItemState = 'ready' | 'sliding' | 'falling' | 'settled';
// Table slides have no drag. Vary the airborne speed and spin by object.
const deskThrows: Partial<Record<BreakablePriceId, { carry: number; yawRate: number }>> = {
  'plant-desk-01': { carry: 2.12, yawRate: -0.36 },
  'notebook-stack-01': { carry: 2.45, yawRate: 0.63 },
  'monitor-01': { carry: 1.7, yawRate: -0.07 },
  'desk-lamp-01': { carry: 2.28, yawRate: 0.48 },
  'speaker-01': { carry: 2.35, yawRate: -0.54 },
  'speaker-02': { carry: 2.35, yawRate: 0.54 },
};
type Knockable = {
  id: BreakablePriceId;
  name: string;
  group: THREE.Group;
  start: THREE.Vector3;
  velocity: THREE.Vector3;
  state: ItemState;
  damage: number;
  noise: number;
  groundY: number;
  landingTilt: number;
  pushDirection: number;
  soundPath: string;
  volume?: number;
  halfDepth?: number;
  onTray?: boolean;
  pushAxis?: 'x' | 'z';
  supportEdge?: number;
  surfaceY?: number;
  shelfSupported?: boolean;
  initialSolids?: THREE.Box3[];
  clearChair?: boolean;
  impactColor: string;
  impactPieces: number;
  hitTime: number;
};
// Keep the original local rotations and every child inside a resettable world-space pivot.
function tableItem(model: THREE.Group, config: Pick<Knockable,
  'id' | 'name' | 'noise' | 'soundPath' | 'impactColor' | 'volume'>,
  halfDepth: number, pushDirection: number, onTray = false,
  start = model.getWorldPosition(new THREE.Vector3())): Knockable {
  const group = new THREE.Group();
  group.position.copy(start);
  scene.add(group);
  group.attach(model);
  return {
    ...config, group, start, surfaceY: onTray ? tableTop : start.y, halfDepth, onTray, pushDirection,
    velocity: new THREE.Vector3(), state: 'ready', hitTime: 0, damage: 0,
    groundY: onTray ? halfDepth : 0, landingTilt: onTray ? -Math.PI / 2 : 0,
    impactPieces: onTray ? 6 : 4,
  };
}

function deskItem(model: THREE.Group, id: BreakablePriceId, name: string, halfWidth: number,
  noise: number, soundPath: string, initialSolids?: THREE.Box3[]): Knockable {
  // Screen and keyboard meshes were built with absolute heights. Pivot at the desk surface.
  const offset = initialSolids ? deskSurfaceY : model === deskProps.mouse ? 0.016 : 0;
  if (offset) {
    model.position.y += offset;
    for (const child of model.children) child.position.y -= offset;
  }
  const item = tableItem(model, { id, name, noise, soundPath, impactColor: '#dfd6c5' }, halfWidth, 1);
  item.pushAxis = 'x';
  item.supportEdge = desk.position.x + deskHalfDepth;
  item.surfaceY = deskSurfaceY;
  item.initialSolids = initialSolids;
  item.clearChair = model === monitor || model === keyboard;
  return item;
}

const douzi = createBear('豆子');
douzi.position.set(chair.position.x + 0.09, 0.49, chair.position.z + 0.15);
douzi.rotation.y = 0.18;
const danta = createBear('蛋挞');
danta.position.set(carton.position.x + 0.21, cartonCeiling + cartonBoard, carton.position.z + 0.34);
danta.rotation.y = Math.PI / 2 + 0.22;

function shelfItem(model: THREE.Group, id: BreakablePriceId, name: string, noise: number,
  soundPath = bookSoundUrl): Knockable {
  // Rows are authored from the first spine. Aim at the whole group's center,
  // keeping its base on the original tier and its rear clear of each aligned lip.
  const bounds = new THREE.Box3().setFromObject(model, true);
  const start = bounds.getCenter(new THREE.Vector3());
  start.y = bounds.min.y;
  const item = tableItem(model, {
    id, name, noise, soundPath, impactColor: '#ead6b6',
  }, (bounds.max.z - bounds.min.z) / 2, 1, false, start);
  item.supportEdge = shelf.position.z + shelfDepth / 2;
  item.shelfSupported = true;
  return item;
}

const items: Knockable[] = [
  shelfItem(shelfProps.lowerRow, 'shelf-books-01', '书组', 3),
  shelfItem(shelfProps.lowerPile, 'shelf-books-02', '书组', 3),
  shelfItem(shelfProps.middleRow, 'shelf-books-03', '书组', 3),
  shelfItem(shelfProps.upperPile, 'shelf-books-04', '书组', 3),
  shelfItem(shelfProps.jar, 'ceramic-01', '陶罐', 5, vaseSoundUrl),
  shelfItem(shelfProps.largeBox, 'shelf-box-01', '大收纳箱', 3),
  shelfItem(shelfProps.smallBox, 'shelf-box-02', '小收纳箱', 2),
  {
    ...tableItem(douzi, { id: 'bear-douzi', name: douzi.name, noise: 1,
      soundPath: bookSoundUrl, volume: 0.18, impactColor: '#f5d8b1' }, 0.16, 1),
    supportEdge: chair.position.z + 0.5,
  },
  {
    ...tableItem(danta, { id: 'bear-danta', name: danta.name, noise: 1,
      soundPath: bookSoundUrl, volume: 0.18, impactColor: '#ffe7b2' }, 0.16, 1),
    pushAxis: 'x', supportEdge: carton.position.x + cartonHalfDepth,
  },
  deskItem(deskProps.speakers[0], 'speaker-01', '音响', 0.095, 4, bookSoundUrl),
  deskItem(deskProps.speakers[1], 'speaker-02', '音响', 0.095, 4, bookSoundUrl),
  deskItem(deskProps.lamp, 'desk-lamp-01', '台灯', 0.136, 5, cupSoundUrl),
  deskItem(monitor, 'monitor-01', '显示器', 0.17, 8, vaseSoundUrl, monitorSolids),
  deskItem(keyboard, 'keyboard-01', '键盘', 0.145, 4, bookSoundUrl, keyboardSolids),
  deskItem(deskProps.mouse, 'mouse-01', '鼠标', 0.088, 2, bookSoundUrl),
  deskItem(deskProps.plant, 'plant-desk-01', '绿植', 0.127, 5, vaseSoundUrl),
  deskItem(deskProps.notebooks, 'notebook-stack-01', '书本', 0.17, 3, bookSoundUrl),
  {
    id: 'mug-01', name: '杯子', group: cup, start: new THREE.Vector3(0.93, tableTop + cupHeight / 2, frontEdge - 0.16),
    velocity: new THREE.Vector3(), state: 'ready', damage: 10, noise: 5,
    groundY: cupRadius, landingTilt: Math.PI / 2, pushDirection: 1,
    soundPath: cupSoundUrl, impactColor: '#b9f0e4', impactPieces: 6, hitTime: 0,
  },
  {
    id: 'book-01', name: '书', group: book, start: new THREE.Vector3(-1.01, tableTop + 0.028, frontEdge - 0.20),
    velocity: new THREE.Vector3(), state: 'ready', damage: 6, noise: 5,
    groundY: 0.028, landingTilt: 0, pushDirection: 1,
    soundPath: bookSoundUrl, impactColor: '#e8d6ae', impactPieces: 5, hitTime: 0,
  },
  {
    id: 'vase-01', name: '花瓶', group: vase, start: new THREE.Vector3(0, tableTop + 0.15, backEdge + 0.18),
    velocity: new THREE.Vector3(), state: 'ready', damage: 15, noise: 7,
    groundY: 0.15, landingTilt: -Math.PI / 2, pushDirection: -1,
    soundPath: vaseSoundUrl, impactColor: '#c4b0df', impactPieces: 10, hitTime: 0,
  },
  tableItem(tissues, {
    id: 'tissue-01', name: '纸抽盒', noise: 1, soundPath: bookSoundUrl, volume: 0.22, impactColor: '#ced6b6',
  }, 0.12, 1),
  tableItem(fruit, {
    id: 'fruit-plate-01', name: '果盘', noise: 3, soundPath: bookSoundUrl, volume: 0.32, impactColor: '#f0d8af',
  }, 0.26, -1),
  tableItem(teaSet.kettle, {
    id: 'teapot-01', name: '茶壶', noise: 6, soundPath: cupSoundUrl, impactColor: '#f6e5c9',
  }, 0.143, -1, true),
  tableItem(teaSet.cups[0], {
    id: 'tea-cup-01', name: '茶杯', noise: 5, soundPath: cupSoundUrl, impactColor: '#f6e5c9',
  }, 0.064, -1, true),
  tableItem(teaSet.cups[1], {
    id: 'tea-cup-02', name: '茶杯', noise: 5, soundPath: cupSoundUrl, impactColor: '#f6e5c9',
  }, 0.064, -1, true),
];
const obtainableDamageAmount = items.reduce((sum, item) => sum + breakablePrice(item.id), 0);
const damageGoal = Math.min(testDamageGoal, obtainableDamageAmount);
let damageAmount = 0;
damageTargetDisplay.textContent = '¥' + damageGoal;
damageProgress.max = damageGoal;
const lossFloats: { element: HTMLSpanElement; point: THREE.Vector3; startedAt: number }[] = [];
const lossViewPoint = new THREE.Vector3();
const lossProjectedPoint = new THREE.Vector3();
const lossDurationMs = 1200;

function updateDamageHud() {
  damageAmountDisplay.textContent = '¥' + damageAmount;
  damageProgress.value = Math.min(damageAmount, damageGoal);
}

function recordDamageAmount(item: Knockable) {
  const price = breakablePrice(item.id);
  damageAmount += price;
  updateDamageHud();
  const element = document.createElement('span');
  element.className = 'loss-float';
  element.textContent = '-¥' + price;
  element.style.visibility = 'hidden';
  lossOverlay.append(element);
  lossFloats.push({
    element, point: item.group.position.clone().add(new THREE.Vector3(0, 0.26, 0)),
    startedAt: performance.now(),
  });
}

function clearLossFloats() {
  lossFloats.length = 0;
  lossOverlay.replaceChildren();
}

function updateLossFloats(time: number) {
  if (!lossFloats.length) return;
  const width = lossOverlay.clientWidth;
  const height = lossOverlay.clientHeight;
  for (let i = lossFloats.length - 1; i >= 0; i--) {
    const { element, point, startedAt } = lossFloats[i];
    const progress = Math.max(0, (time - startedAt) / lossDurationMs);
    if (progress >= 1) {
      element.remove();
      lossFloats.splice(i, 1);
      continue;
    }
    lossViewPoint.copy(point).applyMatrix4(camera.matrixWorldInverse);
    const projected = lossProjectedPoint.copy(point).project(camera);
    const visible = lossViewPoint.z < 0 && Math.abs(projected.z) <= 1 &&
      width >= element.offsetWidth + 8 && height >= element.offsetHeight + 28;
    element.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) continue;
    const x = THREE.MathUtils.clamp((projected.x + 1) * width / 2 - element.offsetWidth / 2,
      4, width - element.offsetWidth - 4);
    const y = THREE.MathUtils.clamp((1 - projected.y) * height / 2 - element.offsetHeight - 28 * progress,
      8, height - element.offsetHeight - 20);
    element.style.transform = `translate(${x}px, ${y}px)`;
    element.style.opacity = String(1 - Math.max(0, (progress - 0.25) / 0.75));
  }
}

const sounds = new Map(items.map((item) => {
  const sound = new Audio(item.soundPath);
  sound.preload = 'auto';
  sound.volume = item.volume ?? 0.45;
  return [item.id, sound];
}));
let soundMuted = false;
soundToggle.addEventListener('click', () => {
  soundMuted = !soundMuted;
  soundToggle.textContent = soundMuted ? '恢复声音' : '静音';
  soundToggle.setAttribute('aria-pressed', String(soundMuted));
  for (const sound of sounds.values()) sound.muted = soundMuted;
});

type ImpactEffect = {
  group: THREE.Group;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
  pieces: { mesh: THREE.Mesh; velocity: THREE.Vector3 }[];
  age: number;
};
const impactEffects: ImpactEffect[] = [];

function clearEffects() {
  for (const effect of impactEffects) {
    scene.remove(effect.group);
    effect.geometry.dispose();
    effect.material.dispose();
  }
  impactEffects.length = 0;
}

function showImpact(item: Knockable) {
  const group = new THREE.Group();
  group.position.set(item.group.position.x, 0.07, item.group.position.z);
  const geometry = item.name === '书'
    ? new THREE.SphereGeometry(0.035, 6, 4)
    : new THREE.TetrahedronGeometry(item.name === '花瓶' ? 0.05 : 0.032);
  const material = new THREE.MeshBasicMaterial({
    color: item.impactColor, transparent: true, opacity: 0.75,
    depthWrite: false,
  });
  const pieces = [];
  for (let index = 0; index < item.impactPieces; index++) {
    const angle = index * Math.PI * 2 / item.impactPieces;
    const piece = new THREE.Mesh(geometry, material);
    group.add(piece);
    pieces.push({
      mesh: piece,
      velocity: new THREE.Vector3(Math.cos(angle) * 0.75,
        0.65 + (index % 3) * 0.13, Math.sin(angle) * 0.75),
    });
  }
  scene.add(group);
  impactEffects.push({ group, geometry, material, pieces, age: 0 });
}

function updateEffects(dt: number) {
  for (let index = impactEffects.length - 1; index >= 0; index--) {
    const effect = impactEffects[index];
    effect.age += dt;
    for (const piece of effect.pieces) {
      piece.mesh.position.addScaledVector(piece.velocity, dt);
      piece.velocity.y -= 2.8 * dt;
    }
    effect.material.opacity = 0.75 * Math.max(0, 1 - effect.age / 0.55);
    if (effect.age >= 0.55) {
      scene.remove(effect.group);
      effect.geometry.dispose();
      effect.material.dispose();
      impactEffects.splice(index, 1);
    }
  }
}

function playImpact(item: Knockable) {
  const sound = sounds.get(item.id)!;
  sound.currentTime = 0;
  void sound.play().catch(() => {});
}
let damage = 0;
let noise = 0;
let swipeTime: number;
let hitPending: Knockable | null;
let messageTime: number;
let verticalSpeed = 0;
const swipeDuration = 0.32;
const reach = 0.78;
const catClearance = 0.36;
const catRadius = 0.25;
const catHeight = 0.85;
const tableUnderside = tableTop - 0.12;
const legRadius = 0.065;
const keys = new Set<string>();
const patrolDelay = 5;
const doorMoveDuration = 0.5;
const observeDuration = 2;
const doorOpenAngle = Math.PI / 4;
const noiseThreshold = 5;
type PatrolState = 'idle' | 'countdown' | 'opening' | 'observing' | 'closing';
let patrolState: PatrolState = 'idle';
let patrolTime = 0;
const patrolNoticeHold = 2;
const patrolNoticeFade = 0.35;
let patrolNoticeTime = 0;
let hideSnapshot = '';
let completedPatrols = 0;
let designatedSuccesses = 0;
let heldDesignatedSpot = false;
const achievementThreshold = 3;
const hidingSpots = ['中央桌下', '苹果猫窝', '方形猫窝', '电脑桌下'] as const;
let designatedSpot: typeof hidingSpots[number] | null = null;

function showPatrolCountdown() {
  patrolStatus.textContent = '主人要来了 · ' + Math.ceil(patrolTime) + ' 秒 · 指定位置：' + designatedSpot;
}
let outcome: 'playing' | 'won' | 'lost' = 'playing';

const owner = new THREE.Group();
owner.name = 'Static owner';
owner.position.set(roomX + 0.36, 0, entranceZ - 0.17);
owner.rotation.y = -Math.atan2(owner.position.z, owner.position.x);
scene.add(owner);

function setDoorPatrolPose(open: number, _headYaw = 0) {
  doorHinge.rotation.y = doorOpenAngle * open;
  owner.visible = open > 0;
}

function resetPatrolAction() {
  designatedSpot = null;
  heldDesignatedSpot = false;
  patrolState = 'idle';
  patrolTime = 0;
  setDoorPatrolPose(0, 0);
}

function clearPatrolNotice() {
  achievementNotice.textContent = '';
  patrolNoticeTime = 0;
  patrolStatus.textContent = '';
  patrolResult.textContent = '';
  patrolStatus.style.opacity = '';
  patrolResult.style.opacity = '';
}

function updatePatrolNotice(dt: number) {
  if (patrolNoticeTime <= 0) return;
  patrolNoticeTime -= dt;
  if (patrolNoticeTime <= patrolNoticeFade && achievementNotice.textContent) {
    achievementNotice.textContent = '';
  }
  if (patrolNoticeTime <= 0) {
    clearPatrolNotice();
  } else if (patrolNoticeTime < patrolNoticeFade) {
    const opacity = String(patrolNoticeTime / patrolNoticeFade);
    patrolStatus.style.opacity = opacity;
    patrolResult.style.opacity = opacity;
  }
}

function reset() {
  clearEffects();
  clearLossFloats();
  damageAmount = 0;
  updateDamageHud();
  for (const sound of sounds.values()) {
    sound.pause();
    sound.currentTime = 0;
  }
  keys.clear();
  cat.position.set(0.52, 0, 1.62);
  verticalSpeed = 0;
  cat.rotation.y = Math.PI;
  for (const item of items) {
    for (const solid of item.initialSolids ?? []) {
      if (!solids.includes(solid)) solids.push(solid);
    }
    item.group.position.copy(item.start);
    item.group.rotation.set(0, 0, 0);
    item.velocity.set(0, 0, 0);
    item.state = 'ready';
    item.hitTime = 0;
    item.group.scale.setScalar(1);
  }
  damage = 0;
  noise = 0;
        noiseDisplay.textContent = String(noise);
  resetPatrolAction();
  completedPatrols = 0;
  designatedSuccesses = 0;
  achievementModal.hidden = true;
  achievementPointer = null;
  outcome = 'playing';
  ending.hidden = true;
  clearPatrolNotice();
  hideSnapshot = '';
  hideDebug.textContent = '';
  swipeTime = swipeDuration;
  hitPending = null;
  messageTime = 0;
  resetCatAnimation();
  orbitYaw = 0;
  orbitPitch = defaultOrbitPitch;
  cameraDistance = orbitRadius;
  syncPauseOverlay();
  feedback.textContent = '';
}

function finish(result: 'won' | 'lost') {
  if (outcome !== 'playing') return;
  outcome = result;
  resetPatrolAction();
  clearPatrolNotice();
  feedback.textContent = '';
  clearLossFloats();
  swipeTime = swipeDuration;
  hitPending = null;
  resetCatAnimation();
  endingTitle.textContent = result === 'won' ? '胜利！' : '被主人发现了';
  endingSummary.textContent = '破坏金额 ¥' + damageAmount + ' · 成功躲藏 ' + completedPatrols + ' 次';
  keys.clear();
  syncPauseOverlay();
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (designatedSuccesses >= achievementThreshold) {
    achievementModal.hidden = false;
    continueAchievement.focus();
  } else {
    showEnding();
  }
}

function showEnding() {
  achievementModal.hidden = true;
  ending.hidden = false;
  playAgain.focus();
}

continueAchievement.addEventListener('pointerdown', (event) => {
  if (!achievementModal.hidden && event.isPrimary && event.button === 0) {
    achievementPointer = event.pointerId;
  }
});
continueAchievement.addEventListener('pointercancel', () => {
  achievementPointer = null;
});
continueAchievement.addEventListener('click', (event) => {
  event.preventDefault();
  event.stopPropagation();
  // A mouse click must start here after the overlay appears. Native keyboard activation still works.
  const freshClick = event instanceof PointerEvent && event.pointerId === achievementPointer;
  achievementPointer = null;
  if (!achievementModal.hidden && (freshClick || event.detail === 0)) showEnding();
});
playAgain.addEventListener('click', reset);

function canReach(item: Knockable) {
  return Math.hypot(cat.position.x - item.start.x, cat.position.z - item.start.z) <= reach &&
    Math.abs(cat.position.y - (item.surfaceY ?? tableTop)) < 0.3;
}

function showMessage(message: string) {
  feedback.textContent = message;
  messageTime = 1.4;
}

function swipe() {
  if (!canPlay()) return;
  if (swipeTime < swipeDuration) return;
  swipeTime = 0;
  const action = catAnimation?.actions.get('Swipe');
  if (action) {
    const weight = action.isScheduled() ? action.getEffectiveWeight() : 0;
    action.reset().setEffectiveWeight(weight).play();
  }
  hitPending = items
    .filter((item) => item.state === 'ready' && canReach(item))
    .sort((a, b) => cat.position.distanceTo(a.start) - cat.position.distanceTo(b.start))[0] ?? null;
  if (hitPending) {
    cat.rotation.y = Math.atan2(hitPending.start.x - cat.position.x,
      hitPending.start.z - cat.position.z);
  } else if (items.some((item) => item.state === 'ready')) {
    showMessage('再靠近物品一点。');
  }
}

const controls = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'Space', 'KeyR', 'F3',
]);
function canPlay() {
  return gameReady && !waitingForInstructions && outcome === 'playing' &&
    document.pointerLockElement === renderer.domElement;
}

function syncPauseOverlay() {
  const paused = gameReady && !waitingForInstructions && outcome === 'playing' && !canPlay();
  pauseOverlay.hidden = !paused;
  room.classList.toggle('is-paused', paused);
}

function showLockError() {
  if (!gameReady || waitingForInstructions || outcome !== 'playing' || canPlay()) return;
  lockError.textContent = '暂时无法锁定鼠标。请点「点击继续」重试。';
  lockError.hidden = false;
  syncPauseOverlay();
  resumeGame.focus();
}

function requestMouseLock() {
  if (!gameReady || waitingForInstructions || outcome !== 'playing' || canPlay()) return;
  keys.clear();
  lockError.hidden = true;
  try {
    if (!renderer.domElement.requestPointerLock) {
      showLockError();
      return;
    }
    const request = renderer.domElement.requestPointerLock();
    request?.catch(showLockError);
  } catch {
    showLockError();
  }
}

dismissInstructions.addEventListener('click', () => {
  waitingForInstructions = false;
  instructions.hidden = true;
  syncPauseOverlay();
  requestMouseLock();
});
resumeGame.addEventListener('click', requestMouseLock);
document.addEventListener('pointerlockchange', () => {
  keys.clear();
  syncPauseOverlay();
  if (canPlay()) renderer.domElement.focus();
  else if (!pauseOverlay.hidden) resumeGame.focus();
});
document.addEventListener('pointerlockerror', showLockError);
document.addEventListener('mousemove', (event) => {
  if (!canPlay()) return;
  orbitYaw = THREE.MathUtils.euclideanModulo(orbitYaw - event.movementX * 0.003 + Math.PI, 2 * Math.PI) - Math.PI;
  orbitPitch = THREE.MathUtils.clamp(orbitPitch + event.movementY * 0.0026, minOrbitPitch, maxOrbitPitch);
});
renderer.domElement.tabIndex = -1;

window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && canPlay()) {
    keys.clear();
    document.exitPointerLock();
    return;
  }
  if (!controls.has(event.code) || !gameReady || waitingForInstructions) return;
  if (!canPlay() && event.code !== 'KeyR' && event.code !== 'F3') return;
  if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (outcome !== 'playing' && event.code !== 'KeyR' && event.code !== 'F3') return;
  if (event.repeat) return;
  keys.add(event.code);
  if (event.code === 'F3') hideDebug.hidden = !hideDebug.hidden;
  if (event.code === 'Space' && verticalSpeed === 0 && supported(cat.position.y)) {
    verticalSpeed = 5.4;
    setJumpPhase('JumpStart');
  }
  if (event.code === 'KeyR') reset();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  if (canPlay()) document.exitPointerLock();
});
renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button === 0) swipe();
});

function overlapsRect(x: number, z: number, centerX: number, centerZ: number,
  halfWidth: number, halfDepth: number, radius: number) {
  const closestX = THREE.MathUtils.clamp(x, centerX - halfWidth, centerX + halfWidth);
  const closestZ = THREE.MathUtils.clamp(z, centerZ - halfDepth, centerZ + halfDepth);
  return Math.hypot(x - closestX, z - closestZ) < radius;
}

function touchesPart(part: THREE.Box3, x: number, z: number) {
  const { min, max } = part;
  const insideCartonWidth = Math.abs(z - carton.position.z) < cartonHalfWidth;
  const radius = appleWalls.get(part) ?? (insideCartonWidth ? cartonWalls.get(part) ?? catRadius : catRadius);
  return overlapsRect(x, z, (min.x + max.x) / 2, (min.z + max.z) / 2,
    (max.x - min.x) / 2, (max.z - min.z) / 2, radius);
}

function blocked(x: number, z: number) {
  for (const part of solids) {
    if (cat.position.y < part.max.y && cat.position.y + catHeight > part.min.y &&
      touchesPart(part, x, z)) return true;
  }
  // Allow walking under the tabletop at floor level, but keep an ascending cat
  // outside its side until the feet have cleared the top.
  if (cat.position.y < tableTop &&
    (verticalSpeed > 0 || cat.position.y + catHeight > tableUnderside) &&
    overlapsRect(x, z, 0, tableZ, tableHalfWidth, tableHalfDepth, catRadius)) return true;
  if (cat.position.y >= tableUnderside) return false;
  for (const legX of legXs) {
    for (const legZ of legZs) {
      if (overlapsRect(x, z, legX, legZ, legRadius, legRadius, catRadius)) return true;
    }
  }
  return false;
}

function onTable(x: number, z: number) {
  return overlapsRect(x, z, 0, tableZ, tableHalfWidth, tableHalfDepth, catRadius);
}

function judgeHiding(capture: boolean) {
  const x = cat.position.x;
  const z = cat.position.z;
  const footY = cat.position.y;
  const onGround = footY >= -0.001 && footY <= 0.02 && verticalSpeed === 0;
  const belowTop = footY + catHeight <= tableUnderside;
  const insideX = Math.abs(x) <= tableHalfWidth;
  const insideZ = Math.abs(z - tableZ) <= tableHalfDepth;
  const underTable = onGround && belowTop && insideX && insideZ;
  const inAppleBed = insideAppleBed(x, z, footY);
  const inCarton = footY === cartonFloor && verticalSpeed === 0 && footY + catHeight <= cartonCeiling &&
    Math.abs(x - carton.position.x) + catRadius <= cartonHalfDepth - cartonBoard &&
    Math.abs(z - carton.position.z) + catRadius <= cartonHalfWidth - cartonBoard;
  const underDesk = onGround && footY + catHeight <= deskTopCenter - deskTopThickness / 2 &&
    Math.abs(x - desk.position.x) + catRadius <= deskHalfDepth &&
    Math.abs(z - desk.position.z) + catRadius <= cabinetOffset - cabinetWidth / 2;
  const hidden = underTable || inAppleBed || inCarton || underDesk;
  const atTarget = designatedSpot !== null && {
    中央桌下: underTable, 苹果猫窝: inAppleBed, 方形猫窝: inCarton, 电脑桌下: underDesk,
  }[designatedSpot];
  // Once missed, a later return cannot qualify this patrol.
  heldDesignatedSpot = capture ? atTarget : heldDesignatedSpot && atTarget;
  if (!capture && hidden) return true;
  hideSnapshot = [
    '主人观察时的判定',
    '猫 x=' + x.toFixed(3) + ' z=' + z.toFixed(3) +
      ' 脚高=' + footY.toFixed(3) + ' 竖直速度=' + verticalSpeed.toFixed(3),
    '桌下 x=[' + (-tableHalfWidth).toFixed(2) + ', ' + tableHalfWidth.toFixed(2) +
      '] z=[' + (tableZ - tableHalfDepth).toFixed(2) + ', ' +
      (tableZ + tableHalfDepth).toFixed(2) + '] 桌板下表面=' + tableUnderside.toFixed(2),
    '脚在地面=' + onGround + ' 身体低于桌板=' + belowTop +
      ' x在桌下=' + insideX + ' z在桌下=' + insideZ,
    '苹果猫窝=' + inAppleBed,
    '方形猫窝=' + inCarton + ' 电脑桌下=' + underDesk,
    '躲藏成功=' + hidden,
  ].join('\n');
  hideDebug.textContent = hideSnapshot;
  return hidden;
}

function updatePatrol(dt: number) {
  if (patrolState === 'idle') return;
  patrolTime = Math.max(0, patrolTime - dt);
  if (patrolState === 'countdown') {
    if (patrolTime > 0) {
      showPatrolCountdown();
      return;
    }
    patrolState = 'opening';
    patrolTime = doorMoveDuration;
    patrolStatus.textContent = '';
    return;
  }
  if (patrolState === 'opening') {
    const progress = 1 - patrolTime / doorMoveDuration;
    const open = THREE.MathUtils.smoothstep(progress, 0, 1);
    setDoorPatrolPose(open, -0.36 * open);
    if (patrolTime > 0) return;
    patrolState = 'observing';
    patrolTime = observeDuration;
    if (!judgeHiding(true)) finish('lost');
    return;
  }
  if (patrolState === 'observing') {
    const progress = 1 - patrolTime / observeDuration;
    const headYaw = progress < 0.74
      ? THREE.MathUtils.lerp(-0.36, 0.42, THREE.MathUtils.smoothstep(progress, 0, 0.74))
      : THREE.MathUtils.lerp(0.42, 0.11, THREE.MathUtils.smoothstep(progress, 0.74, 1));
    setDoorPatrolPose(1, headYaw);
    if (!judgeHiding(false)) {
      finish('lost');
      return;
    }
    if (patrolTime > 0) return;
    patrolState = 'closing';
    patrolTime = doorMoveDuration;
    return;
  }
  const progress = patrolTime / doorMoveDuration;
  const open = THREE.MathUtils.smoothstep(progress, 0, 1);
  setDoorPatrolPose(open, 0.11 * open);
  if (patrolTime > 0) return;
  if (heldDesignatedSpot) {
    designatedSuccesses += 1;
    if (designatedSuccesses === achievementThreshold) achievementNotice.textContent = '达成成就';
  }
  resetPatrolAction();
  completedPatrols += 1;
  patrolStatus.textContent = '主人已离开';
  patrolResult.textContent = '躲藏成功！';
  patrolNoticeTime = patrolNoticeHold + patrolNoticeFade;
  noise = 0;
  noiseDisplay.textContent = '0';
}

function supported(y: number) {
  const { x, z } = cat.position;
  return y === localFloorAt(x, z) || (y === tableTop && onTable(x, z)) ||
    solids.some(part => y === part.max.y && touchesPart(part, x, z));
}

function updateCat(dt: number) {
  const right = keys.has('KeyD') || keys.has('ArrowRight');
  const left = keys.has('KeyA') || keys.has('ArrowLeft');
  const down = keys.has('KeyS') || keys.has('ArrowDown');
  const up = keys.has('KeyW') || keys.has('ArrowUp');
  const x = Number(right) - Number(left);
  const z = Number(down) - Number(up);
  const previousX = cat.position.x;
  const previousZ = cat.position.z;
  const moving = Boolean(x || z);
  if (moving) {
    const step = 2.45 * dt / Math.hypot(x, z);
    const sin = Math.sin(orbitYaw);
    const cos = Math.cos(orbitYaw);
    const worldX = x * cos + z * sin;
    const worldZ = -x * sin + z * cos;
    const nextX = THREE.MathUtils.clamp(cat.position.x + worldX * step, -roomX + catClearance, roomX - catClearance);
    const nextZ = THREE.MathUtils.clamp(cat.position.z + worldZ * step, -roomZ + catClearance, roomZ - catClearance);
    if (!blocked(nextX, cat.position.z)) cat.position.x = nextX;
    if (!blocked(cat.position.x, nextZ)) cat.position.z = nextZ;
    const movedX = cat.position.x - previousX;
    const movedZ = cat.position.z - previousZ;
    if (Math.hypot(movedX, movedZ) > 0.00001) cat.rotation.y = Math.atan2(movedX, movedZ);
  }

  const floorY = localFloorAt(cat.position.x, cat.position.z);
  // Walk across the thin cardboard threshold without a jump or fall.
  if (verticalSpeed === 0 && (cat.position.y === 0 || cat.position.y === cartonFloor || cat.position.y === appleFloor)) {
    cat.position.y = floorY;
  }
  const previousY = cat.position.y;
  let landed = false;
  if (verticalSpeed !== 0 || !supported(previousY)) {
    verticalSpeed -= 9.8 * dt;
    let nextY = previousY + verticalSpeed * dt;
    // Stop at the closest crossed surface, including the underside of a lid.
    for (const part of solids) {
      if (!touchesPart(part, cat.position.x, cat.position.z)) continue;
      if (previousY >= part.max.y && nextY <= part.max.y) {
        nextY = part.max.y;
        verticalSpeed = 0;
        landed = true;
      } else if (previousY + catHeight <= part.min.y && nextY + catHeight >= part.min.y) {
        nextY = part.min.y - catHeight;
        verticalSpeed = 0;
      }
    }
    const underTable = overlapsRect(cat.position.x, cat.position.z, 0, tableZ,
      tableHalfWidth, tableHalfDepth, catRadius);
    if (verticalSpeed > 0 && underTable &&
      previousY + catHeight <= tableUnderside &&
      nextY + catHeight >= tableUnderside) {
      cat.position.y = tableUnderside - catHeight;
      verticalSpeed = 0;
    } else {
      cat.position.y = nextY;
    }
    if (verticalSpeed <= 0 && previousY >= tableTop &&
      cat.position.y <= tableTop && onTable(cat.position.x, cat.position.z)) {
      cat.position.y = tableTop;
      verticalSpeed = 0;
      landed = true;
    } else if (cat.position.y <= floorY) {
      cat.position.y = floorY;
      verticalSpeed = 0;
      landed = true;
    }
  }
  const grounded = verticalSpeed === 0 && supported(cat.position.y);
  if (dt > 0) {
    const speed = Math.hypot(cat.position.x - previousX, cat.position.z - previousZ) / dt;
    updateCatAnimation(dt, speed, grounded, landed);
  }
  swipeTime = Math.min(swipeTime + dt, swipeDuration);
  if (hitPending && swipeTime >= swipeDuration / 2) {
    hitPending.state = 'sliding';
    hitPending.hitTime = 0.28;
    for (const solid of hitPending.initialSolids ?? []) {
      const index = solids.indexOf(solid);
      if (index >= 0) solids.splice(index, 1);
    }
    const speed = hitPending.pushDirection * 1.7 * (deskThrows[hitPending.id] ? 1.5 : 1);
    if (hitPending.pushAxis === 'x') hitPending.velocity.set(speed, 0, 0);
    else hitPending.velocity.set(0, 0, speed);
    hitPending = null;
    showMessage('命中！');
  }
}

function updateItems(dt: number) {
  for (const item of items) {
    const motion = deskThrows[item.id];
    if (motion && (item.state === 'sliding' || item.state === 'falling')) {
      item.group.rotation.y += motion.yawRate * dt;
    }
    if (item.hitTime > 0) {
      item.hitTime = Math.max(0, item.hitTime - dt);
      const pulse = Math.sin(Math.PI * (1 - item.hitTime / 0.28));
      item.group.scale.setScalar(1 + pulse * 0.12);
      // Keep the pulse inside the opening and preserve the measured rear edge.
      if (item.shelfSupported) item.group.scale.y = item.group.scale.z = 1;
    } else {
      item.group.scale.setScalar(1);
    }
    if (item.state === 'sliding') {
      item.group.position.addScaledVector(item.velocity, dt);
      const edge = item.supportEdge ?? (item.pushDirection > 0 ? frontEdge : backEdge);
      const coordinate = item.group.position[item.pushAxis ?? 'z'];
      if (item.id === 'mouse-01') {
        // Drop from the mousepad to the desktop before reaching the edge.
        item.group.position.y = item.start.y - 0.016 * THREE.MathUtils.smoothstep(coordinate - item.start.x, 0.155, 0.245);
      }
      // Only the main body supports the item along its push axis, never a spout or paper.
      const depth = item.halfDepth ?? 0;
      if (item.onTray) {
        const rimDistance = item.group.position.z - (tableZ + teaSet.trayBack);
        const lift = 1 - THREE.MathUtils.smoothstep(rimDistance, depth, depth + 0.05);
        const offTray = THREE.MathUtils.smoothstep(-rimDistance, 0, depth);
        item.group.position.y = tableTop + (teaSet.trayTop + teaSet.rimHeight * lift) * (1 - offTray);
      }
      if (item.pushDirection * (coordinate - edge) >= depth) {
        item.state = 'falling';
        if (motion) {
          // Only the fraction of this frame beyond the edge uses airborne speed.
          const overshoot = coordinate - edge - depth;
          item.group.position.x -= overshoot * (1 - motion.carry / item.velocity.x);
          item.velocity.x = motion.carry;
        }
        // Carry the two central devices over the chair back instead of through it.
        item.velocity.y = item.clearChair ? 3.5 : 0;
      }
    } else if (item.state === 'falling') {
      item.velocity.y -= 9.8 * dt;
      item.group.position.addScaledVector(item.velocity, dt);
      item.group.rotation.x = THREE.MathUtils.clamp(
        item.group.rotation.x + item.pushDirection * 4.8 * dt,
        Math.min(0, item.landingTilt), Math.max(0, item.landingTilt),
      );
      if (item.group.position.y <= item.groundY) {
        item.group.position.y = item.groundY;
        item.group.rotation.x = item.landingTilt;
        item.state = 'settled';
        recordDamageAmount(item);
        showImpact(item);
        playImpact(item);
        damage += item.damage;
        noise += item.noise;
              noiseDisplay.textContent = String(noise);
        if (damageAmount >= damageGoal) {
          finish('won');
          return;
        }
        if (noise >= noiseThreshold && patrolState === 'idle') {
          clearPatrolNotice();
          patrolState = 'countdown';
          designatedSpot = hidingSpots[Math.floor(Math.random() * hidingSpots.length)];
          patrolTime = patrolDelay;
          showPatrolCountdown();
          hideSnapshot = '';
          hideDebug.textContent = '';
        }
      }
    }
  }
}

const orbitRadius = 3.85;
const minOrbitPitch = 0.09;
const maxOrbitPitch = 1.17;
const defaultOrbitPitch = 0.49;
let orbitYaw = 0;
let orbitPitch = defaultOrbitPitch;
const cameraFocus = new THREE.Vector3();
const cameraRay = new THREE.Ray();
const cameraHit = new THREE.Vector3();
const cameraObstacle = new THREE.Box3();
const tableCameraBox = new THREE.Box3(
  new THREE.Vector3(-tableHalfWidth, tableUnderside, backEdge),
  new THREE.Vector3(tableHalfWidth, tableTop, frontEdge),
);
const tableLegCameraBoxes = legXs.flatMap(x => legZs.map(z => new THREE.Box3(
  new THREE.Vector3(x - legRadius, 0, z - legRadius),
  new THREE.Vector3(x + legRadius, tableUnderside, z + legRadius),
)));
const cameraPadding = 0.15;
let cameraDistance = orbitRadius;

function fadeCameraMesh(object: THREE.Object3D, fade: boolean) {
  if (!(object instanceof THREE.Mesh)) return;
  const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
  for (const material of materials) {
    if (material.transparent === fade) continue;
    material.transparent = fade;
    material.opacity = fade ? 0.26 : 1;
    material.depthWrite = !fade;
    material.needsUpdate = true;
  }
  object.castShadow = !fade;
}

function updateFollowCamera(dt: number) {
  cameraFocus.copy(cat.position);
  cameraFocus.y += 0.66;
  cameraRay.origin.copy(cameraFocus);
  const horizontal = Math.cos(orbitPitch);
  cameraRay.direction.set(Math.sin(orbitYaw) * horizontal, Math.sin(orbitPitch), Math.cos(orbitYaw) * horizontal);
  let distance = orbitRadius;
  const { x, z } = cameraRay.direction;
  if (Math.abs(x) > 0.0001) {
    distance = Math.min(distance, (Math.sign(x) * (roomX - cameraPadding) - cameraFocus.x) / x);
  }
  if (Math.abs(z) > 0.0001) {
    distance = Math.min(distance, (Math.sign(z) * (roomZ - cameraPadding) - cameraFocus.z) / z);
  }

  const cartonInterior = cat.position.y < cartonCeiling &&
    Math.abs(cat.position.x - carton.position.x) < cartonHalfDepth &&
    Math.abs(cat.position.z - carton.position.z) < cartonHalfWidth;
  const underTable = cat.position.y < tableUnderside &&
    Math.abs(cat.position.x) <= tableHalfWidth && Math.abs(cat.position.z - tableZ) <= tableHalfDepth;
  const appleInterior = appleOcclusion.containsPoint(cameraFocus);
  // Only the occupied hiding place becomes translucent. Player collision is unchanged.
  for (const panel of carton.children.slice(1)) fadeCameraMesh(panel, cartonInterior);
  fadeCameraMesh(tabletopMesh, underTable);
  for (const obstacle of solids) {
    if (cartonInterior && cartonCameraParts.has(obstacle)) continue;
    if (appleInterior && appleWalls.has(obstacle)) continue;
    shortenFor(obstacle);
  }
  if (!underTable) shortenFor(tableCameraBox);
  for (const leg of tableLegCameraBoxes) shortenFor(leg);

  function shortenFor(obstacle: THREE.Box3) {
    cameraObstacle.copy(obstacle).expandByScalar(cameraPadding);
    if (cameraObstacle.containsPoint(cameraFocus)) {
      cameraObstacle.copy(obstacle);
      if (cameraObstacle.containsPoint(cameraFocus)) return;
    }
    if (!cameraRay.intersectBox(cameraObstacle, cameraHit)) return;
    distance = Math.min(distance, Math.max(0.12, cameraHit.distanceTo(cameraFocus) - 0.035));
  }

  cameraDistance = Math.min(distance, THREE.MathUtils.damp(cameraDistance, distance, 12, dt));
  camera.position.copy(cameraFocus).addScaledVector(cameraRay.direction, cameraDistance);
  const lookAt = cameraHit.copy(cameraFocus);
  lookAt.x -= Math.sin(orbitYaw) * Math.min(0.48, cameraDistance * 0.25);
  lookAt.z -= Math.cos(orbitYaw) * Math.min(0.48, cameraDistance * 0.25);
  lookAt.y -= Math.min(0.32, cat.position.y * 0.26);
  camera.lookAt(lookAt);
}

reset();
let previousTime = performance.now();
renderer.setAnimationLoop((time) => {
  const dt = Math.min((time - previousTime) / 1000, 0.04);
  previousTime = time;
  if (canPlay()) {
    updatePatrolNotice(dt);
    updateCat(dt);
    updateItems(dt);
    updateEffects(dt);
    if (outcome === 'playing') updatePatrol(dt);
    if (messageTime > 0) {
      messageTime -= dt;
      if (messageTime <= 0) feedback.textContent = '';
    }
  }
  updateFollowCamera(dt);
  updateAppleVisibility(camera);
  renderer.render(scene, camera);
  updateLossFloats(time);
});
