import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { buildDensityCells, greatCircleArc, haversineKm, pointOnLine, sliceLine } from '../services/geo';

const WORLD_VIEW = { center: [60, 22], zoom: 1.7, pitch: 0, bearing: 0 };
const AVATAR_ZOOM = 10.5;
const MAX_AVATARS = 70;

// Kindred lines: warm arcs from you to your closest minds. Warm is reserved for "yours";
// everyone else on the map stays in the cool cyan/blue family.
const INTRO_START_ZOOM = 0.75;
const INTRO_MS = 2400;
const ARC_DRAW_MS = 1500;
const ARC_STAGGER_MS = 240;
const PULSE_PERIOD_MS = 3600;
const SELECTED_ARC_MS = 900;
const SPIN_DEG_PER_SEC = 3;
const SPIN_RESUME_MS = 500;
const WAVE_PULSES = 3;
const WAVE_PULSE_MS = 1100;
const WAVE_PULSE_GAP_MS = 190;

const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const emptyCollection = () => ({ type: 'FeatureCollection', features: [] });
const lineFeature = (coordinates, properties = {}) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'LineString', coordinates },
});

// Public Mapbox key, supplied at build time through the VITE_MAPBOX_ACCESS_TOKEN env variable.
function mapboxKeyFromEnv() {
  return import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function initials(name) {
  return String(name || '?')
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function toGeoJson(people) {
  return {
    type: 'FeatureCollection',
    features: people.map((p) => ({
      type: 'Feature',
      properties: { id: p.id, match: p.match ?? 0 },
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    })),
  };
}

// Lays a person's photo over their initials; the initials remain if the photo fails to load.
function addPhoto(dot, person) {
  if (!person.avatarUrl) return;
  const img = document.createElement('img');
  img.src = person.avatarUrl;
  img.alt = '';
  img.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:9999px;';
  img.addEventListener('error', () => img.remove());
  dot.appendChild(img);
}

// Small pin at the far end of a kindred line: who it is and how strongly you match.
function buildKindredEl(person, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'iw-kindred-pin';
  el.setAttribute('aria-label', `${person.name}, ${person.city}, ${person.match}% match`);
  el.title = `${person.name} · ${person.city}`;

  const dot = document.createElement('span');
  dot.className = 'iw-kindred-dot';
  dot.textContent = initials(person.name);
  dot.style.background = person.avatarColor;
  addPhoto(dot, person);

  const chip = document.createElement('span');
  chip.className = 'iw-kindred-chip';
  chip.textContent = `${person.match}%`;

  el.append(dot, chip);
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick(person);
  });
  return el;
}

function buildAvatarEl(person, { selected, onClick }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', `${person.name}, ${person.city}`);
  el.style.cssText =
    'background:none;border:none;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;';
  if (person.isMe) el.className = 'iw-me-pin';

  if (selected || person.isMe) {
    const label = document.createElement('span');
    label.textContent = person.isMe ? 'You' : person.name;
    label.style.cssText = `background:${person.isMe ? '#ffffff' : '#0066ff'};color:${person.isMe ? '#141414' : '#ffffff'};font:600 11px Inter,sans-serif;padding:3px 9px;border-radius:9999px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,0.45);`;
    el.appendChild(label);
  }

  const size = selected ? 48 : 36;
  const dot = document.createElement('span');
  dot.textContent = initials(person.name);
  dot.style.cssText = `width:${size}px;height:${size}px;border-radius:9999px;background:${person.avatarColor};color:#fff;font:700 ${selected ? 15 : 12}px Inter,sans-serif;display:flex;align-items:center;justify-content:center;border:${selected ? '3px solid #0066ff' : '2px solid rgba(255,255,255,0.9)'};box-shadow:0 6px 18px rgba(0,0,0,0.55);position:relative;`;

  addPhoto(dot, person);

  if (person.isMe) {
    // Home beacon: a slow warm ripple so you can always find yourself on the planet.
    const beacon = document.createElement('span');
    beacon.className = 'iw-beacon';
    beacon.setAttribute('aria-hidden', 'true');
    dot.appendChild(beacon);
  }

  if (!person.isMe && person.match != null) {
    const badge = document.createElement('span');
    badge.textContent = `${person.match}%`;
    badge.style.cssText =
      'position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);background:#141414;color:#67e8f9;font:700 9px Inter,sans-serif;padding:1px 5px;border-radius:9999px;border:1px solid rgba(255,255,255,0.35);';
    dot.appendChild(badge);
  }
  el.appendChild(dot);
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick(person);
  });
  return el;
}

/**
 * Mapbox 3D world.
 * - people: members to draw (already filtered), each with lat/lng and optional match
 * - me: the visitor's own profile (always pinned)
 * - focus: { type: 'world' } | { type: 'bbox', bbox } | { type: 'point', center, zoom }
 *   A new object flies the camera there.
 * - kindred: the visitor's closest minds; each gets a warm line drawn to it from "me"
 * - wave: { tick, targets } — when tick changes, a greeting travels from me to each target
 * - apiRef: receives { panBy, zoomBy, holdSpin } so hand control can steer the camera
 */
export default function WorldMap({ people, me, selectedId, onSelect, focus, leftPad, kindred, wave, apiRef }) {
  const token = mapboxKeyFromEnv();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const spinRef = useRef(true);
  const userTouchedRef = useRef(false);
  const flightRef = useRef(0);
  const latestRef = useRef({});
  const kindredPinsRef = useRef([]);
  const introPlayedRef = useRef(false);
  const openedRef = useRef(false);
  const handHoldRef = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  latestRef.current = { people, me, selectedId, onSelect };

  // Avatar pins exist only for what is on screen at street/city zoom, plus "me" and the selection.
  const syncMarkers = () => {
    const map = mapRef.current;
    if (!map) return;
    const { people: list, me: self, selectedId: selId, onSelect: select } = latestRef.current;
    const wanted = new Map();
    if (self) wanted.set(self.id, self);

    if (map.getZoom() >= AVATAR_ZOOM) {
      const bounds = map.getBounds();
      let shown = 0;
      for (const p of list) {
        if (shown >= MAX_AVATARS) break;
        if (bounds.contains([p.lng, p.lat])) {
          wanted.set(p.id, p);
          shown += 1;
        }
      }
    }
    const selected = selId && list.find((p) => p.id === selId);
    if (selected) wanted.set(selected.id, selected);

    markersRef.current.forEach((entry, id) => {
      const person = wanted.get(id);
      const stale = !person || entry.selected !== (id === selId) || entry.person !== person;
      if (stale) {
        entry.marker.remove();
        markersRef.current.delete(id);
      }
    });
    wanted.forEach((person, id) => {
      if (markersRef.current.has(id)) return;
      const isSelected = id === selId;
      const marker = new mapboxgl.Marker({
        element: buildAvatarEl(person, { selected: isSelected, onClick: (p) => select(p) }),
        anchor: 'bottom',
      })
        .setLngLat([person.lng, person.lat])
        .addTo(map);
      markersRef.current.set(id, { marker, selected: isSelected, person });
    });
  };

  // 1. Create the globe.
  useEffect(() => {
    if (!token || !containerRef.current) return undefined;

    let map;
    try {
      map = new mapboxgl.Map({
        accessToken: token,
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        projection: 'globe',
        ...WORLD_VIEW,
        // Start far out; the globe eases in once it has loaded.
        zoom: prefersReducedMotion() ? WORLD_VIEW.zoom : INTRO_START_ZOOM,
        antialias: true,
        attributionControl: true,
      });
    } catch (e) {
      setError(e.message || 'The map could not start.');
      return undefined;
    }
    mapRef.current = map;

    map.on('error', (e) => {
      if (e?.error?.status === 401) setError('Mapbox rejected the access token.');
    });

    map.on('style.load', () => {
      map.setFog({
        color: 'rgb(14, 18, 32)',
        'high-color': 'rgb(28, 58, 128)',
        'horizon-blend': 0.06,
        'space-color': 'rgb(5, 6, 12)',
        'star-intensity': 0.55,
      });
    });

    map.on('load', () => {
      const labelLayerId = map
        .getStyle()
        .layers.find((l) => l.type === 'symbol' && l.layout?.['text-field'])?.id;

      // Real city buildings in 3D at street zoom.
      map.addLayer(
        {
          id: 'buildings-3d',
          source: 'composite',
          'source-layer': 'building',
          filter: ['==', 'extrude', 'true'],
          type: 'fill-extrusion',
          minzoom: 12.5,
          paint: {
            'fill-extrusion-color': '#2a2f45',
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 12.5, 0, 13.5, ['get', 'height']],
            'fill-extrusion-base': ['get', 'min_height'],
            'fill-extrusion-opacity': 0.75,
          },
        },
        labelLayerId
      );

      map.addSource('people', {
        type: 'geojson',
        data: toGeoJson([]),
        cluster: true,
        clusterRadius: 46,
        clusterMaxZoom: 8,
      });
      map.addSource('density', { type: 'geojson', data: buildDensityCells([]) });

      // 3D columns: the taller and brighter, the more members in that block.
      map.addLayer(
        {
          id: 'density-columns',
          type: 'fill-extrusion',
          source: 'density',
          minzoom: 8,
          paint: {
            'fill-extrusion-color': [
              'interpolate', ['linear'], ['get', 'count'],
              1, '#1d4ed8',
              3, '#0ea5e9',
              6, '#67e8f9',
            ],
            'fill-extrusion-height': ['+', 120, ['*', ['get', 'count'], 380]],
            'fill-extrusion-opacity': 0.82,
          },
        },
        labelLayerId
      );

      // Kindred lines sit under the member clusters so the dots stay readable.
      map.addSource('kindred-arcs', { type: 'geojson', data: emptyCollection() });
      map.addSource('kindred-pulses', { type: 'geojson', data: emptyCollection() });
      map.addSource('selected-arc', { type: 'geojson', data: emptyCollection() });
      const fadeWithZoom = (max) => ['interpolate', ['linear'], ['zoom'], 1, max, 5, max * 0.7, 9, 0];
      const roundLine = { 'line-cap': 'round', 'line-join': 'round' };

      map.addLayer({
        id: 'kindred-glow',
        type: 'line',
        source: 'kindred-arcs',
        layout: roundLine,
        paint: { 'line-color': '#ff9d2e', 'line-width': 9, 'line-blur': 8, 'line-opacity': fadeWithZoom(0.5) },
      });
      map.addLayer({
        id: 'kindred-core',
        type: 'line',
        source: 'kindred-arcs',
        layout: roundLine,
        paint: { 'line-color': '#ffd699', 'line-width': 1.6, 'line-opacity': fadeWithZoom(0.95) },
      });
      map.addLayer({
        id: 'selected-arc-glow',
        type: 'line',
        source: 'selected-arc',
        layout: roundLine,
        paint: { 'line-color': '#ffffff', 'line-width': 10, 'line-blur': 9, 'line-opacity': 0.45 },
      });
      map.addLayer({
        id: 'selected-arc-core',
        type: 'line',
        source: 'selected-arc',
        layout: roundLine,
        paint: { 'line-color': '#ffffff', 'line-width': 2.2, 'line-opacity': 1 },
      });
      map.addSource('wave-pulses', { type: 'geojson', data: emptyCollection() });
      map.addLayer({
        id: 'wave-pulse-glow',
        type: 'circle',
        source: 'wave-pulses',
        paint: {
          'circle-color': '#ff9d2e',
          'circle-radius': 20,
          'circle-blur': 1,
          'circle-opacity': ['get', 'o'],
        },
      });
      map.addLayer({
        id: 'wave-pulse',
        type: 'circle',
        source: 'wave-pulses',
        paint: { 'circle-color': '#ffffff', 'circle-radius': 4.5, 'circle-opacity': ['get', 'o'] },
      });

      map.addLayer({
        id: 'kindred-pulse-glow',
        type: 'circle',
        source: 'kindred-pulses',
        paint: {
          'circle-color': '#ffb347',
          'circle-radius': 11,
          'circle-blur': 1,
          'circle-opacity': ['*', ['get', 'o'], 0.9],
        },
      });
      map.addLayer({
        id: 'kindred-pulse',
        type: 'circle',
        source: 'kindred-pulses',
        paint: { 'circle-color': '#fff6e0', 'circle-radius': 2.6, 'circle-opacity': ['get', 'o'] },
      });

      map.addLayer({
        id: 'cluster-glow',
        type: 'circle',
        source: 'people',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#22d3ee',
          'circle-radius': ['interpolate', ['linear'], ['get', 'point_count'], 2, 22, 40, 44, 150, 64],
          'circle-opacity': 0.18,
          'circle-blur': 0.6,
        },
      });
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'people',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': ['interpolate', ['linear'], ['get', 'point_count'], 2, '#0ea5e9', 40, '#22d3ee', 150, '#a5f3fc'],
          'circle-radius': ['interpolate', ['linear'], ['get', 'point_count'], 2, 13, 40, 22, 150, 32],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': 'rgba(255,255,255,0.7)',
        },
      });
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'people',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-size': 12,
          'text-font': ['DIN Pro Bold', 'Arial Unicode MS Bold'],
          'text-allow-overlap': true,
        },
        paint: { 'text-color': '#06202b' },
      });
      map.addLayer({
        id: 'people-points',
        type: 'circle',
        source: 'people',
        filter: ['!', ['has', 'point_count']],
        maxzoom: AVATAR_ZOOM,
        paint: {
          'circle-color': '#67e8f9',
          'circle-radius': 5,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#0b1220',
        },
      });

      map.on('click', 'clusters', (e) => {
        const feature = e.features[0];
        spinRef.current = false;
        map.getSource('people').getClusterExpansionZoom(feature.properties.cluster_id, (err, zoom) => {
          if (err) return;
          map.easeTo({ center: feature.geometry.coordinates, zoom: zoom + 0.6, duration: 900 });
        });
      });
      map.on('click', 'people-points', (e) => {
        const id = e.features[0].properties.id;
        const person = latestRef.current.people.find((p) => p.id === id);
        if (person) latestRef.current.onSelect(person);
      });
      map.on('click', 'density-columns', (e) => {
        if (map.getZoom() >= 12.5) return;
        map.easeTo({ center: e.lngLat, zoom: 13, pitch: 60, duration: 1200 });
      });
      ['clusters', 'people-points', 'density-columns'].forEach((layer) => {
        map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; });
      });

      map.on('moveend', syncMarkers);
      // Up close the avatar pins take over, so the kindred pins step back.
      map.on('zoom', () => {
        map.getContainer().classList.toggle('iw-close', map.getZoom() >= AVATAR_ZOOM - 1.5);
      });
      setLoaded(true);
    });

    // The globe spins on its own, hands over the moment someone touches it,
    // and picks up again shortly after they let go (only while zoomed out to the globe).
    let resumeTimer;
    const stopAuto = () => {
      clearTimeout(resumeTimer);
      spinRef.current = false;
      userTouchedRef.current = true;
    };
    const resumeSoon = () => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        if (map.getZoom() < 3.5) spinRef.current = true;
      }, SPIN_RESUME_MS);
    };
    map.on('mousedown', stopAuto);
    map.on('touchstart', stopAuto);
    map.on('wheel', () => {
      stopAuto();
      resumeSoon();
    });
    map.on('mouseup', resumeSoon);
    map.on('touchend', resumeSoon);
    map.on('dragend', resumeSoon);

    let frame;
    let last = performance.now();
    const spin = (now) => {
      const dt = Math.min(now - last, 100);
      last = now;
      if (spinRef.current && !handHoldRef.current && !prefersReducedMotion() && !map.isMoving() && map.getZoom() < 3.5) {
        const c = map.getCenter();
        map.jumpTo({ center: [c.lng - (SPIN_DEG_PER_SEC * dt) / 1000, c.lat] });
      }
      frame = requestAnimationFrame(spin);
    };
    frame = requestAnimationFrame(spin);

    return () => {
      clearTimeout(resumeTimer);
      cancelAnimationFrame(frame);
      markersRef.current.forEach((entry) => entry.marker.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
      setLoaded(false);
    };
  }, [token]);

  // 2. Keep the area left of the map clear of the filter panel.
  useEffect(() => {
    if (!loaded) return;
    const padding = { left: leftPad, top: 0, right: 0, bottom: 0 };
    if (!openedRef.current && !prefersReducedMotion()) {
      // Opening: drift in from deep space; the kindred lines draw themselves as it settles.
      // The padding rides along with the zoom so the two never fight over the camera.
      openedRef.current = true;
      mapRef.current.easeTo({ zoom: WORLD_VIEW.zoom, padding, duration: INTRO_MS, easing: easeOutCubic });
      return;
    }
    openedRef.current = true;
    mapRef.current.setPadding(padding);
  }, [leftPad, loaded]);

  // 3. Push data into the map.
  useEffect(() => {
    if (!loaded) return;
    const map = mapRef.current;
    map.getSource('people').setData(toGeoJson(people));
    map.getSource('density').setData(buildDensityCells(people));
    syncMarkers();
  }, [people, me, selectedId, loaded]);

  // 4. Fly to whatever was just filtered or selected.
  useEffect(() => {
    if (!loaded || !focus) return;
    const map = mapRef.current;
    const flight = flightRef.current + 1;
    flightRef.current = flight;
    spinRef.current = false;
    userTouchedRef.current = false;

    if (focus.type === 'world') {
      map.flyTo({ ...WORLD_VIEW, center: map.getCenter(), duration: 2600 });
      map.once('moveend', () => {
        if (flightRef.current === flight && !userTouchedRef.current) spinRef.current = true;
      });
      return;
    }

    if (focus.type === 'bbox') {
      map.fitBounds(focus.bbox, {
        padding: 70,
        pitch: 55,
        bearing: -18,
        maxZoom: 13.5,
        duration: 4200,
        curve: 1.5,
      });
    } else {
      map.flyTo({
        center: focus.center,
        zoom: focus.zoom,
        pitch: 60,
        bearing: -18,
        duration: 2800,
        curve: 1.4,
      });
    }

    // After landing, drift the camera slowly around the area.
    map.once('moveend', () => {
      if (flightRef.current !== flight || userTouchedRef.current || prefersReducedMotion()) return;
      map.easeTo({ bearing: map.getBearing() + 40, duration: 50000, easing: (t) => t });
    });
  }, [focus, loaded]);

  // 5. Kindred lines: draw one warm arc at a time from me to each of my closest minds,
  //    drop a pin where it lands, then keep a point of light travelling along every arc.
  useEffect(() => {
    if (!loaded) return undefined;
    const map = mapRef.current;
    const reduced = prefersReducedMotion();
    const list = kindred || [];
    const arcs = list.map((person) => ({ person, coords: greatCircleArc(me, person), pinned: false }));

    const firstRun = !introPlayedRef.current;
    introPlayedRef.current = true;
    const startAt = performance.now() + (firstRun && !reduced ? INTRO_MS * 0.7 : 150);
    let drawn = false;
    let frame;

    const dropPin = (arc) => {
      const marker = new mapboxgl.Marker({
        element: buildKindredEl(arc.person, (p) => latestRef.current.onSelect(p)),
        anchor: 'center',
      })
        .setLngLat([arc.person.lng, arc.person.lat])
        .addTo(map);
      kindredPinsRef.current.push({ marker, person: arc.person });
      hideFarSidePins();
    };

    // A pin on the far side of the globe must not show through the planet.
    const QUARTER_GLOBE_KM = 6371 * (Math.PI / 2) * 0.97;
    function hideFarSidePins() {
      const c = map.getCenter();
      const globeView = map.getZoom() < 5;
      kindredPinsRef.current.forEach(({ marker, person }) => {
        const far = globeView && haversineKm({ lat: c.lat, lng: c.lng }, person) > QUARTER_GLOBE_KM;
        marker.getElement().classList.toggle('iw-far', far);
      });
    }
    map.on('move', hideFarSidePins);

    const tick = (now) => {
      const lines = [];
      const pulses = [];
      let allDrawn = true;

      arcs.forEach((arc, i) => {
        const t0 = startAt + i * ARC_STAGGER_MS;
        const progress = reduced ? 1 : clamp01((now - t0) / ARC_DRAW_MS);
        if (progress < 1) allDrawn = false;

        if (!drawn) {
          const part = sliceLine(arc.coords, easeOutCubic(progress));
          if (part.length > 1) lines.push(lineFeature(part));
        }
        if (progress >= 1 && !arc.pinned) {
          arc.pinned = true;
          dropPin(arc);
        }
        if (progress >= 1 && !reduced) {
          const period = PULSE_PERIOD_MS + i * 380;
          const u = ((now - t0 - ARC_DRAW_MS) % period) / period;
          pulses.push({
            type: 'Feature',
            // Fade in as it leaves home and out as it arrives.
            properties: { o: Math.sin(Math.PI * u) },
            geometry: { type: 'Point', coordinates: pointOnLine(arc.coords, u) },
          });
        }
      });

      if (!drawn) {
        map.getSource('kindred-arcs').setData({ type: 'FeatureCollection', features: lines });
        drawn = allDrawn;
      }
      if (!reduced) {
        map.getSource('kindred-pulses').setData({ type: 'FeatureCollection', features: pulses });
        frame = requestAnimationFrame(tick);
      } else if (!drawn) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      map.off('move', hideFarSidePins);
      kindredPinsRef.current.forEach(({ marker }) => marker.remove());
      kindredPinsRef.current = [];
      try {
        map.getSource('kindred-arcs')?.setData(emptyCollection());
        map.getSource('kindred-pulses')?.setData(emptyCollection());
      } catch (e) {
        // The map was already removed.
      }
    };
  }, [kindred, me, loaded]);

  // 6. Selecting someone draws a bright line from me to them.
  useEffect(() => {
    if (!loaded) return undefined;
    const map = mapRef.current;
    const source = map.getSource('selected-arc');
    const person = selectedId && people.find((p) => p.id === selectedId);
    if (!person) {
      source.setData(emptyCollection());
      return undefined;
    }

    const coords = greatCircleArc(me, person);
    if (prefersReducedMotion()) {
      source.setData({ type: 'FeatureCollection', features: [lineFeature(coords)] });
      return undefined;
    }
    const startAt = performance.now();
    let frame;
    const tick = (now) => {
      const progress = clamp01((now - startAt) / SELECTED_ARC_MS);
      const part = sliceLine(coords, easeOutCubic(progress));
      if (part.length > 1) source.setData({ type: 'FeatureCollection', features: [lineFeature(part)] });
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [selectedId, me, loaded]);

  // 7. A wave: bursts of light leave me, travel the line, and ripple where they land.
  useEffect(() => {
    if (!loaded || !wave?.tick) return undefined;
    const map = mapRef.current;
    const source = map.getSource('wave-pulses');
    const routes = (wave.targets || []).map((person) => ({ person, coords: greatCircleArc(me, person) }));
    if (!routes.length) return undefined;

    const ripples = [];
    const land = (person) => {
      const el = document.createElement('span');
      el.className = 'iw-wave-ripple';
      ripples.push(new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat([person.lng, person.lat]).addTo(map));
    };

    if (prefersReducedMotion()) {
      routes.forEach((r) => land(r.person));
      const timer = setTimeout(() => ripples.forEach((m) => m.remove()), 1600);
      return () => {
        clearTimeout(timer);
        ripples.forEach((m) => m.remove());
      };
    }

    const startAt = performance.now();
    const total = WAVE_PULSE_MS + (WAVE_PULSES - 1) * WAVE_PULSE_GAP_MS;
    let landed = false;
    let frame;
    const tick = (now) => {
      const elapsed = now - startAt;
      const features = [];
      routes.forEach((r) => {
        for (let i = 0; i < WAVE_PULSES; i += 1) {
          const u = (elapsed - i * WAVE_PULSE_GAP_MS) / WAVE_PULSE_MS;
          if (u <= 0 || u >= 1) continue;
          features.push({
            type: 'Feature',
            properties: { o: Math.min(1, Math.sin(Math.PI * u) * 1.6) },
            geometry: { type: 'Point', coordinates: pointOnLine(r.coords, easeOutCubic(u)) },
          });
        }
      });
      source.setData({ type: 'FeatureCollection', features });
      if (!landed && elapsed >= WAVE_PULSE_MS * 0.8) {
        landed = true;
        routes.forEach((r) => land(r.person));
      }
      if (elapsed < total) frame = requestAnimationFrame(tick);
      else source.setData(emptyCollection());
    };
    frame = requestAnimationFrame(tick);
    const cleanupTimer = setTimeout(() => ripples.forEach((m) => m.remove()), total + 1800);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(cleanupTimer);
      ripples.forEach((m) => m.remove());
      try {
        source.setData(emptyCollection());
      } catch (e) {
        // The map was already removed.
      }
    };
  }, [wave?.tick, loaded]);

  // 8. Camera controls for hand control: drag the globe by pixels, zoom, pause the idle spin.
  useEffect(() => {
    if (!apiRef) return undefined;
    if (!loaded) {
      apiRef.current = null;
      return undefined;
    }
    const map = mapRef.current;
    apiRef.current = {
      panBy: (dx, dy) => {
        userTouchedRef.current = true;
        map.panBy([-dx, -dy], { animate: false });
      },
      zoomBy: (delta) => {
        userTouchedRef.current = true;
        map.setZoom(Math.min(16, Math.max(0.6, map.getZoom() + delta)));
      },
      holdSpin: (hold) => {
        handHoldRef.current = hold;
        if (!hold && map.getZoom() < 3.5) spinRef.current = true;
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, loaded]);

  if (!token || error) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#0b0d14',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 420 }}>
          <p className="type-title" style={{ color: '#ffffff', marginBottom: 8 }}>
            {error || 'The map needs a Mapbox access token.'}
          </p>
          <p className="type-body-sm" style={{ color: '#adadad' }}>
            Add VITE_MAPBOX_ACCESS_TOKEN to the .env file in the project root, then restart the dev server.
          </p>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} style={{ position: 'absolute', inset: 0, background: '#05060c' }} />;
}
