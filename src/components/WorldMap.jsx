import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { buildDensityCells } from '../services/geo';

const WORLD_VIEW = { center: [60, 22], zoom: 1.7, pitch: 0, bearing: 0 };
const AVATAR_ZOOM = 10.5;
const MAX_AVATARS = 70;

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

function buildAvatarEl(person, { selected, onClick }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', `${person.name}, ${person.city}`);
  el.style.cssText =
    'background:none;border:none;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;';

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
 */
export default function WorldMap({ people, me, selectedId, onSelect, focus, leftPad }) {
  const token = mapboxKeyFromEnv();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const spinRef = useRef(true);
  const userTouchedRef = useRef(false);
  const flightRef = useRef(0);
  const latestRef = useRef({});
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
      setLoaded(true);
    });

    const stopAuto = () => {
      spinRef.current = false;
      userTouchedRef.current = true;
    };
    map.on('mousedown', stopAuto);
    map.on('touchstart', stopAuto);
    map.on('wheel', stopAuto);

    // Slow idle spin of the globe until someone touches it.
    let frame;
    const spin = () => {
      if (spinRef.current && !prefersReducedMotion() && !map.isMoving() && map.getZoom() < 3.5) {
        const c = map.getCenter();
        map.jumpTo({ center: [c.lng - 0.05, c.lat] });
      }
      frame = requestAnimationFrame(spin);
    };
    frame = requestAnimationFrame(spin);

    return () => {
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
    mapRef.current.setPadding({ left: leftPad, top: 0, right: 0, bottom: 0 });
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
