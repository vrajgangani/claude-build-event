import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CABIN_STYLES, DESK_RIGS } from '../data/mockHackers';

/**
 * Helper that builds a procedural 3D Indie Hacker Cabin & Startup Desk Setup
 * Used both in the interactive Cabin Interior Cut-Away Studio and Onboarding Live Preview.
 */
export function buildDetailedCabinGroup(hacker) {
  const group = new THREE.Group();

  const stylePreset =
    CABIN_STYLES.find((s) => s.id === hacker?.cabinStyle) || CABIN_STYLES[1];
  const rigPreset =
    DESK_RIGS.find((r) => r.id === hacker?.deskRig) || DESK_RIGS[1];

  const wallMat = new THREE.MeshStandardMaterial({
    color: stylePreset.wallColor || '#ffffff',
    roughness: 0.85,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: stylePreset.floorColor || '#e5e5e5',
    roughness: 0.7,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: stylePreset.roofColor || '#141414',
    roughness: 0.6,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.35,
    metalness: 0.6,
  });
  const silverAluminumMat = new THREE.MeshStandardMaterial({
    color: '#d4d4d8',
    roughness: 0.25,
    metalness: 0.75,
  });
  const woodDeskMat = new THREE.MeshStandardMaterial({
    color: '#c89d66',
    roughness: 0.55,
  });

  // 1. Base Platform & Floor Slab
  const baseGeo = new THREE.BoxGeometry(4.4, 0.28, 4.4);
  const baseMesh = new THREE.Mesh(baseGeo, roofMat);
  baseMesh.position.y = -0.14;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  const floorGeo = new THREE.BoxGeometry(4.0, 0.12, 4.0);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0.06;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Cozy Rug under Chair
  const rugGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.02, 32);
  const rugMat = new THREE.MeshStandardMaterial({
    color: '#f3f3f3',
    roughness: 0.95,
  });
  const rugMesh = new THREE.Mesh(rugGeo, rugMat);
  rugMesh.position.set(0, 0.13, 0.35);
  group.add(rugMesh);

  // 2. Cut-away Back & Left Architectural Walls
  const backWallGeo = new THREE.BoxGeometry(4.0, 2.7, 0.18);
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.position.set(0, 1.41, -1.91);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWallGeo = new THREE.BoxGeometry(0.18, 2.7, 4.0);
  const leftWall = new THREE.Mesh(leftWallGeo, wallMat);
  leftWall.position.set(-1.91, 1.41, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Architectural Window Frame on Left Wall
  const windowFrameGeo = new THREE.BoxGeometry(0.24, 1.3, 1.6);
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: hacker?.codingNow ? '#dbeafe' : '#f0f4f8',
    emissive: hacker?.codingNow ? '#60a5fa' : '#000000',
    emissiveIntensity: hacker?.codingNow ? 0.25 : 0,
    roughness: 0.15,
    metalness: 0.1,
  });
  const windowMesh = new THREE.Mesh(windowFrameGeo, windowGlassMat);
  windowMesh.position.set(-1.9, 1.6, 0.1);
  group.add(windowMesh);

  // 3. Partial Roof Overhang + Rooftop SaaS Billboard Pillar
  const roofBeamGeo = new THREE.BoxGeometry(4.15, 0.18, 1.45);
  const roofBeam = new THREE.Mesh(roofBeamGeo, roofMat);
  roofBeam.position.set(0, 2.84, -1.35);
  roofBeam.castShadow = true;
  group.add(roofBeam);

  if (stylePreset.id === 'nordic-aframe') {
    // A-Frame accent rafters
    const rafterGeo = new THREE.BoxGeometry(0.14, 1.2, 0.14);
    const rafterL = new THREE.Mesh(rafterGeo, woodDeskMat);
    rafterL.position.set(-1.85, 3.25, -1.75);
    rafterL.rotation.z = -0.35;
    group.add(rafterL);
  }

  // Rooftop Billboard Support Post & 3D Signboard Frame
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.75, 16);
  const postL = new THREE.Mesh(postGeo, darkMetalMat);
  postL.position.set(-0.9, 3.25, -1.55);
  const postR = new THREE.Mesh(postGeo, darkMetalMat);
  postR.position.set(0.9, 3.25, -1.55);
  group.add(postL, postR);

  const boardFrameGeo = new THREE.BoxGeometry(2.5, 0.82, 0.14);
  const boardFrame = new THREE.Mesh(boardFrameGeo, roofMat);
  boardFrame.position.set(0, 3.7, -1.55);
  group.add(boardFrame);

  // Brand Accent Squircle Tile on the 3D Billboard
  const logoTileGeo = new THREE.BoxGeometry(0.54, 0.54, 0.18);
  const logoTileMat = new THREE.MeshStandardMaterial({
    color: hacker?.logoBg || '#0066ff',
    roughness: 0.3,
  });
  const logoTile = new THREE.Mesh(logoTileGeo, logoTileMat);
  logoTile.position.set(-0.82, 3.7, -1.54);
  group.add(logoTile);

  // 4. Indie Hacker Standing Desk Setup
  const deskTopGeo = new THREE.BoxGeometry(2.55, 0.09, 1.15);
  const deskTop = new THREE.Mesh(deskTopGeo, woodDeskMat);
  deskTop.position.set(0.15, 0.96, -1.15);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  group.add(deskTop);

  // Desk Motorized Legs
  const legGeo = new THREE.BoxGeometry(0.09, 0.84, 0.85);
  const legL = new THREE.Mesh(legGeo, darkMetalMat);
  legL.position.set(-0.95, 0.52, -1.15);
  const legR = new THREE.Mesh(legGeo, darkMetalMat);
  legR.position.set(1.25, 0.52, -1.15);
  group.add(legL, legR);

  // Felt Desk Mat (#262626)
  const matGeo = new THREE.BoxGeometry(1.5, 0.015, 0.62);
  const feltMat = new THREE.MeshStandardMaterial({ color: '#262626', roughness: 0.9 });
  const deskMat = new THREE.Mesh(matGeo, feltMat);
  deskMat.position.set(0.15, 1.01, -1.02);
  group.add(deskMat);

  // 5. MacBook Pro on Angled Stand
  const laptopGroup = new THREE.Group();
  const baseLaptopGeo = new THREE.BoxGeometry(0.46, 0.02, 0.32);
  const baseLaptop = new THREE.Mesh(baseLaptopGeo, silverAluminumMat);
  laptopGroup.add(baseLaptop);

  const screenLaptopGeo = new THREE.BoxGeometry(0.46, 0.3, 0.018);
  const screenLaptop = new THREE.Mesh(screenLaptopGeo, silverAluminumMat);
  screenLaptop.position.set(0, 0.15, -0.15);
  screenLaptop.rotation.x = -0.22;
  laptopGroup.add(screenLaptop);

  const displayGlowGeo = new THREE.PlaneGeometry(0.42, 0.26);
  const displayGlowMat = new THREE.MeshBasicMaterial({
    color: hacker?.logoBg || '#0066ff',
  });
  const displayGlow = new THREE.Mesh(displayGlowGeo, displayGlowMat);
  displayGlow.position.set(0, 0.15, -0.139);
  displayGlow.rotation.x = -0.22;
  laptopGroup.add(displayGlow);

  laptopGroup.position.set(
    rigPreset.monitors === 1 ? 0.15 : -0.62,
    1.06,
    -1.15
  );
  laptopGroup.rotation.y = rigPreset.monitors === 1 ? 0 : 0.32;
  group.add(laptopGroup);

  // 6. External Monitors (Dual Studio or 49" Ultrawide Command Center)
  const codeScreenMat = new THREE.MeshBasicMaterial({
    color: '#141414',
  });
  const accentStripMat = new THREE.MeshBasicMaterial({
    color: hacker?.logoBg || '#0066ff',
  });

  if (rigPreset.monitors >= 2) {
    const width = rigPreset.monitors === 3 ? 1.38 : 0.88;
    const monFrameGeo = new THREE.BoxGeometry(width, 0.52, 0.04);
    const monFrame = new THREE.Mesh(monFrameGeo, darkMetalMat);
    monFrame.position.set(0.22, 1.42, -1.42);
    group.add(monFrame);

    const monScreenGeo = new THREE.PlaneGeometry(width - 0.06, 0.46);
    const monScreen = new THREE.Mesh(monScreenGeo, codeScreenMat);
    monScreen.position.set(0.22, 1.42, -1.398);
    group.add(monScreen);

    // Glowing SaaS UI metric bar inside the monitor
    const uiBarGeo = new THREE.PlaneGeometry(width * 0.45, 0.08);
    const uiBar = new THREE.Mesh(uiBarGeo, accentStripMat);
    uiBar.position.set(0.1, 1.5, -1.395);
    group.add(uiBar);

    const standNeckGeo = new THREE.BoxGeometry(0.1, 0.34, 0.04);
    const standNeck = new THREE.Mesh(standNeckGeo, silverAluminumMat);
    standNeck.position.set(0.22, 1.16, -1.46);
    group.add(standNeck);
  }

  if (rigPreset.monitors === 3) {
    // Vertical secondary code monitor on right
    const vertGeo = new THREE.BoxGeometry(0.38, 0.64, 0.035);
    const vertMon = new THREE.Mesh(vertGeo, darkMetalMat);
    vertMon.position.set(1.08, 1.44, -1.26);
    vertMon.rotation.y = -0.38;
    group.add(vertMon);
  }

  // 7. Mechanical Keyboard & Wireless Mouse
  const kbGeo = new THREE.BoxGeometry(0.42, 0.028, 0.16);
  const kbMesh = new THREE.Mesh(kbGeo, silverAluminumMat);
  kbMesh.position.set(0.18, 1.03, -0.96);
  group.add(kbMesh);

  // Orange Escape Keycap Accent (classic indie hacker mechanical keyboard detail)
  const escGeo = new THREE.BoxGeometry(0.035, 0.035, 0.035);
  const escMat = new THREE.MeshBasicMaterial({ color: '#ff4757' });
  const escMesh = new THREE.Mesh(escGeo, escMat);
  escMesh.position.set(0.0, 1.04, -1.01);
  group.add(escMesh);

  const mouseGeo = new THREE.BoxGeometry(0.08, 0.025, 0.12);
  const mouseMesh = new THREE.Mesh(mouseGeo, darkMetalMat);
  mouseMesh.position.set(0.52, 1.03, -0.96);
  group.add(mouseMesh);

  // 8. Espresso / Coffee Mug on Desk
  const mugGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.11, 16);
  const mugMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const mugMesh = new THREE.Mesh(mugGeo, mugMat);
  mugMesh.position.set(0.82, 1.06, -0.92);
  group.add(mugMesh);

  // 9. Warm Architect Desk Lamp + PointLight
  const lampBaseGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16);
  const lampBase = new THREE.Mesh(lampBaseGeo, darkMetalMat);
  lampBase.position.set(1.12, 1.02, -1.32);
  group.add(lampBase);

  const lampStemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.55, 12);
  const lampStem = new THREE.Mesh(lampStemGeo, darkMetalMat);
  lampStem.position.set(1.12, 1.29, -1.32);
  group.add(lampStem);

  const lampConeGeo = new THREE.ConeGeometry(0.14, 0.18, 16);
  const lampConeMat = new THREE.MeshStandardMaterial({
    color: '#141414',
    emissive: hacker?.codingNow ? '#fbbf24' : '#000000',
    emissiveIntensity: hacker?.codingNow ? 0.5 : 0,
  });
  const lampCone = new THREE.Mesh(lampConeGeo, lampConeMat);
  lampCone.position.set(1.02, 1.55, -1.24);
  lampCone.rotation.z = 0.45;
  group.add(lampCone);

  if (hacker?.codingNow !== false) {
    const deskLight = new THREE.PointLight('#fde68a', 2.2, 4.5);
    deskLight.position.set(0.9, 1.48, -1.15);
    group.add(deskLight);
  }

  // 10. Ergonomic Task Chair
  const chairGroup = new THREE.Group();
  const seatGeo = new THREE.BoxGeometry(0.58, 0.08, 0.56);
  const seatMesh = new THREE.Mesh(seatGeo, darkMetalMat);
  seatMesh.position.y = 0.58;
  chairGroup.add(seatMesh);

  const backChairGeo = new THREE.BoxGeometry(0.54, 0.68, 0.07);
  const backChair = new THREE.Mesh(backChairGeo, darkMetalMat);
  backChair.position.set(0, 0.94, 0.26);
  backChair.rotation.x = 0.1;
  chairGroup.add(backChair);

  const chairPoleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.46, 12);
  const chairPole = new THREE.Mesh(chairPoleGeo, silverAluminumMat);
  chairPole.position.y = 0.35;
  chairGroup.add(chairPole);

  const chairBaseGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 5);
  const chairBase = new THREE.Mesh(chairBaseGeo, darkMetalMat);
  chairBase.position.y = 0.14;
  chairGroup.add(chairBase);

  chairGroup.position.set(0.18, 0, -0.25);
  chairGroup.rotation.y = -0.28;
  group.add(chairGroup);

  // 11. Potted Monstera Plant in Corner
  const potGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.42, 18);
  const potMat = new THREE.MeshStandardMaterial({ color: '#e5e5e5', roughness: 0.7 });
  const potMesh = new THREE.Mesh(potGeo, potMat);
  potMesh.position.set(-1.38, 0.32, 1.25);
  group.add(potMesh);

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65 });
  const leafPositions = [
    [-1.38, 0.72, 1.25, 0.28],
    [-1.52, 0.64, 1.12, 0.22],
    [-1.24, 0.66, 1.38, 0.22],
    [-1.38, 0.88, 1.32, 0.2],
  ];
  leafPositions.forEach(([x, y, z, r]) => {
    const leafGeo = new THREE.SphereGeometry(r, 12, 12);
    const leaf = new THREE.Mesh(leafGeo, foliageMat);
    leaf.position.set(x, y, z);
    group.add(leaf);
  });

  // 12. Indie Hacker Bookshelf / Server Rack on Left Wall
  const shelfGeo = new THREE.BoxGeometry(0.36, 1.35, 0.85);
  const shelfMesh = new THREE.Mesh(shelfGeo, woodDeskMat);
  shelfMesh.position.set(-1.6, 0.78, -1.25);
  group.add(shelfMesh);

  return group;
}

export default function CabinPreview3D({ hacker, height = 220 }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 340;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f3f3f3');

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(5.4, 4.4, 5.8);
    camera.lookAt(0, 1.3, -0.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight('#ffffff', 1.35);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight('#ffffff', 1.5);
    dirLight.position.set(6, 10, 7);
    scene.add(dirLight);

    const cabinGroup = buildDetailedCabinGroup(hacker);
    scene.add(cabinGroup);

    let frameId;
    let angle = -0.35;
    let isDragging = false;
    let prevX = 0;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      prevX = e.clientX;
      angle += dx * 0.01;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isDragging) {
        angle += 0.0035;
      }
      cabinGroup.rotation.y = Math.sin(angle) * 0.42;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, [
    hacker?.cabinStyle,
    hacker?.deskRig,
    hacker?.logoBg,
    hacker?.codingNow,
    height,
  ]);

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: `${height}px`,
        borderRadius: '16px',
        overflow: 'hidden',
        cursor: 'grab',
        position: 'relative',
        background: '#f3f3f3',
        border: '1px solid #e0e0e0',
      }}
      title="Drag to rotate 3D cabin setup"
    />
  );
}
