import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import * as THREE from 'three';
import { buildDetailedCabinGroup } from './CabinPreview3D';

/**
 * World3DCanvas — Combines:
 * 1. TrustMRR / DataFast-style 3D Rotating Vector Globe:
 *    - Uses MapLibre GL v5 with Carto Dark Matter / Positron vector tiles and a globe projection,
 *      so it works without an API token.
 * 2. Full 3D Isometric Cabin Cut-Away Studio (`Three.js`):
 *    - Smoothly transitions inside the selected indie hacker's 3D cabin to inspect their MacBook, monitors,
 *      mechanical keyboard, chair, desk lamp, coffee mug, and rooftop SaaS billboard.
 */
export default function World3DCanvas({
  hackers,
  selectedHacker,
  onSelectHacker,
  cameraMode, // 'globe' | 'cabin-interior'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const interiorMountRef = useRef(null);
  const isDark = true;

  // Generate Deterministic Starfield Coordinates for Space Backdrop
  const stars = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 165; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 45.164) * 43758.5453;
      arr.push({
        left: `${(s1 - Math.floor(s1)) * 100}%`,
        top: `${(s2 - Math.floor(s2)) * 100}%`,
        size: (s3 - Math.floor(s3)) * 2.2 + 0.8,
        opacity: (s1 - Math.floor(s1)) * 0.65 + 0.25,
      });
    }
    return arr;
  }, []);

  // ==========================================================================
  // 1. INITIALIZE MAPLIBRE GL 3D ROTATING VECTOR GLOBE
  // ==========================================================================
  useEffect(() => {
    if (cameraMode !== 'globe') return;
    const container = mapContainerRef.current;
    if (!container) return;

    const darkVectorStyle =
      'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
    const map = new maplibregl.Map({
      container,
      style: darkVectorStyle,
      center: selectedHacker
        ? [selectedHacker.lng, selectedHacker.lat]
        : [78.9629, 20.5937],
      zoom: 1.75,
      pitch: 0,
    });

    map.on('style.load', () => {
      map.setProjection({ type: 'globe' });
    });

    mapInstanceRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [cameraMode]);

  // Rotate the globe until the user selects a cabin.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || cameraMode !== 'globe') return;

    let animId;
    const tick = () => {
      if (!selectedHacker && !map.isMoving()) {
        const c = map.getCenter();
        c.lng -= 0.09;
        map.jumpTo({ center: c });
      }
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [selectedHacker, cameraMode]);

  // Smoothly flyTo selected indie hacker cabin on the 3D Globe
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || cameraMode !== 'globe' || !selectedHacker) return;

    map.flyTo({
      center: [selectedHacker.lng, selectedHacker.lat],
      zoom: Math.max(map.getZoom(), 3.2),
      duration: 1400,
      essential: true,
    });
  }, [selectedHacker, cameraMode]);

  // ==========================================================================
  // 2. RENDER FLOATING AVATAR + 3D CABIN BILLBOARD MARKERS ON THE GLOBE
  // ==========================================================================
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || cameraMode !== 'globe') return;

    // Clear previous markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    hackers.forEach((hacker) => {
      const isSelected = selectedHacker?.id === hacker.id;

      // Build Custom DOM Marker matching TrustMRR / DataFast circular avatar + Argon Cabin Rooftop Board
      const el = document.createElement('div');
      el.className = 'argon-globe-marker';
      el.style.cssText = `
        display: flex;
         flex-direction: column;
        align-items: center;
        cursor: pointer;
        user-select: none;
        z-index: ${isSelected ? 40 : 15};
      `;

      // Status dot color (Green = Coding Now, Blue = Verified MRR, Orange = Building)
      const dotColor = hacker.codingNow
        ? '#10b981'
        : hacker.verifiedMrr
        ? '#0066ff'
        : '#f59e0b';

      el.innerHTML = `
        <!-- Rooftop SaaS Billboard Pill above the Cabin/Avatar -->
        <div style="
          background: ${isSelected ? '#0066ff' : '#141414'};
          color: #ffffff;
          border: 1.5px solid ${isSelected ? '#ffffff' : 'rgba(255,255,255,0.22)'};
          border-radius: 9999px;
          padding: 3px 9px 3px 5px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          margin-bottom: 5px;
          box-shadow: 0 4px 14px rgba(0,0,0,0.45);
          transform: scale(${isSelected ? 1.12 : 1});
          transition: transform 0.15s ease;
          white-space: nowrap;
        ">
          <span style="
            width: 18px;
            height: 18px;
            border-radius: 28%;
            background: ${hacker.logoBg || '#0066ff'};
            color: #ffffff;
            font-size: 9px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          ">${hacker.logoText || hacker.saasName.slice(0, 2).toUpperCase()}</span>
          <span style="font-size: 11px; font-weight: 650; letter-spacing: 0;">${hacker.saasName}</span>
          <span style="font-size: 10px; opacity: 0.78;">${hacker.mrrBracket}</span>
        </div>

        <!-- Circular Avatar Pod with Status Dot (TrustMRR / DataFast Signature Style) -->
        <div style="
          position: relative;
          width: ${isSelected ? '52px' : '44px'};
          height: ${isSelected ? '52px' : '44px'};
          border-radius: 9999px;
          background: #181a20;
          border: ${isSelected ? '3px solid #0066ff' : '2px solid rgba(255,255,255,0.85)'};
          box-shadow: 0 6px 18px rgba(0,0,0,0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.18s ease;
        ">
          <img
            src="${hacker.avatar}"
            alt="${hacker.name}"
            style="
              width: 100%;
              height: 100%;
              border-radius: 9999px;
              object-fit: cover;
              filter: grayscale(100%) contrast(1.08);
            "
          />
          <!-- Status Badge Dot on Top-Right of Avatar Circle -->
          <span style="
            position: absolute;
            top: -1px;
            right: -1px;
            width: 12px;
            height: 12px;
            border-radius: 9999px;
            background: ${dotColor};
            border: 2px solid #141414;
          " title="${hacker.codingNow ? 'Coding inside cabin now' : 'Active cabin'}"></span>

          <!-- Tiny 3D Cabin Badge on Bottom-Right -->
          <span style="
            position: absolute;
            bottom: -3px;
            right: -3px;
            background: #141414;
            color: #ffffff;
            font-size: 10px;
            width: 18px;
            height: 18px;
            border-radius: 9999px;
            border: 1.5px solid rgba(255,255,255,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
          " title="Click to inspect 3D cabin & desk setup">🏠</span>
        </div>
      `;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectHacker(hacker);
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
      })
        .setLngLat([hacker.lng, hacker.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [hackers, selectedHacker, cameraMode]);

  // ==========================================================================
  // 3. MODE B: FULL 3D CABIN INTERIOR CUT-AWAY STUDIO (THREE.JS)
  // ==========================================================================
  useEffect(() => {
    if (cameraMode !== 'cabin-interior') return;
    const container = interiorMountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? '#090d16' : '#ffffff');

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight('#ffffff', 1.45);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.65);
    keyLight.position.set(12, 18, 14);
    scene.add(keyLight);

    const targetHacker = selectedHacker || hackers[0];
    const detailedCabin = buildDetailedCabinGroup(targetHacker);
    detailedCabin.position.set(0, -1.2, 0);
    scene.add(detailedCabin);

    let frameId;
    let isDragging = false;
    let prevPos = { x: 0, y: 0 };
    let rot = { y: -0.45, x: 0.25 };
    let zoom = 6.8;

    const onDown = (e) => {
      isDragging = true;
      prevPos = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      if (!isDragging) return;
      rot.y += (e.clientX - prevPos.x) * 0.006;
      rot.x = Math.max(-0.6, Math.min(0.7, rot.x + (e.clientY - prevPos.y) * 0.006));
      prevPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      isDragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      zoom = Math.max(4.0, Math.min(11.0, zoom + e.deltaY * 0.004));
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    domElem.addEventListener('wheel', onWheel, { passive: false });

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isDragging) {
        rot.y += 0.0018;
      }
      const xOffset = selectedHacker ? 1.15 : 0;
      camera.position.set(
        Math.sin(rot.y) * zoom + xOffset,
        3.2 + rot.x * 1.8,
        Math.cos(rot.y) * zoom
      );
      camera.lookAt(xOffset * 0.45, 0.3, -0.3);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      domElem.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      domElem.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [cameraMode, selectedHacker, hackers, isDark]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        backgroundColor: isDark ? '#070b14' : '#ffffff',
        backgroundImage: isDark
          ? 'radial-gradient(circle at 50% 52%, rgba(37, 99, 235, 0.24) 0%, rgba(15, 23, 42, 0.72) 44%, #070b14 78%)'
          : 'none',
      }}
    >
      {/* Starry Space Backdrop & Blue Atmospheric Halo (TrustMRR / DataFast signature look) */}
      {isDark && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          {stars.map((s, idx) => (
            <span
              key={idx}
              style={{
                position: 'absolute',
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                borderRadius: '9999px',
                backgroundColor: '#ffffff',
                opacity: s.opacity,
              }}
            />
          ))}
        </div>
      )}

      {/* MapLibre GL 3D Rotating Globe Container */}
      {cameraMode === 'globe' ? (
        <div
          ref={mapContainerRef}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            zIndex: 5,
          }}
        />
      ) : (
        <div
          ref={interiorMountRef}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            zIndex: 5,
            cursor: 'grab',
          }}
        />
      )}

    </div>
  );
}
