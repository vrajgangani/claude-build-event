import React, { useEffect, useMemo, useRef, useState } from 'react';
import WorldMap from './components/WorldMap';
import HandControl from './components/HandControl';
import { FilterPanel, KindredDock, PersonDrawer, ProfileModal, WaveToast } from './components/Panels';
import { CITIES, DEFAULT_ME, SEED_PEOPLE } from './data/seedPeople';
import { bboxOfPoints, haversineKm, locateByIp, nearestOf } from './services/geo';
import { matchProfiles, pickKindred } from './services/matching';

const STORAGE_KEY = 'indieworld_profile_v1';
const SIMILAR_MIN = 40;
const NEAR_KM = 4;
const PANEL_WIDTH = 368;

const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...DEFAULT_ME, ...saved } : DEFAULT_ME;
  } catch (e) {
    return DEFAULT_ME;
  }
}

function inScope(person, scope, me) {
  switch (scope.type) {
    case 'near':
      return haversineKm(me, person) <= NEAR_KM;
    case 'city':
      return same(person.city, scope.value);
    case 'region':
      return same(person.region, scope.value);
    case 'country':
      return same(person.country, scope.value);
    default:
      return true;
  }
}

export default function App() {
  const [me, setMe] = useState(loadProfile);
  const [scope, setScope] = useState({ type: 'world' });
  const [similarOnly, setSimilarOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const [focus, setFocus] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [detectedCity, setDetectedCity] = useState('');
  const [wide, setWide] = useState(() => window.innerWidth > 820);
  const [wave, setWave] = useState({ tick: 0, targets: [] });
  const [wavedIds, setWavedIds] = useState(() => new Set());
  const [toast, setToast] = useState('');
  const mapApiRef = useRef(null);
  const latestRef = useRef({});

  useEffect(() => {
    const onResize = () => setWide(window.innerWidth > 820);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // City-level guess from the visitor's IP, offered in the profile form.
  useEffect(() => {
    let cancelled = false;
    locateByIp().then((loc) => {
      if (cancelled || !loc) return;
      const { place, km } = nearestOf(loc, CITIES);
      if (place && km < 400) setDetectedCity(place.city);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setProfileOpen(false);
      setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Everyone, scored against me, best matches first.
  const scored = useMemo(
    () =>
      SEED_PEOPLE.map((p) => {
        const detail = matchProfiles(me, p);
        return { ...p, detail, match: detail.score };
      }).sort((a, b) => b.match - a.match),
    [me]
  );

  const visible = useMemo(
    () => scored.filter((p) => inScope(p, scope, me) && (!similarOnly || p.match >= SIMILAR_MIN)),
    [scored, scope, similarOnly, me]
  );

  // My strongest matches in other parts of the world; the map draws a warm line to each.
  const kindred = useMemo(() => pickKindred(scored, me, { distanceKm: haversineKm }), [scored, me]);

  const selectedPerson = selected ? scored.find((p) => p.id === selected) : null;

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // A wave says hello: to the open profile, or to every kindred mind when nobody is open.
  // Called by the button in the profile and by an actual wave of the hand.
  latestRef.current = { selectedPerson, kindred };
  const handleWave = () => {
    const { selectedPerson: person, kindred: minds } = latestRef.current;
    const targets = person ? [person] : minds;
    if (!targets.length) return;
    setWave((w) => ({ tick: w.tick + 1, targets }));
    setWavedIds((prev) => new Set([...prev, ...targets.map((t) => t.id)]));
    setToast(
      person
        ? `You waved at ${person.name}.`
        : `You waved at your ${targets.length} kindred minds.`
    );
  };

  const flyToScope = (nextScope, profile = me) => {
    if (nextScope.type === 'world') {
      setFocus({ type: 'world' });
      return;
    }
    if (nextScope.type === 'near') {
      setFocus({ type: 'point', center: [profile.lng, profile.lat], zoom: 13.4 });
      return;
    }
    // Frame everyone in the area, not just current matches, so the view is stable.
    const bbox = bboxOfPoints(SEED_PEOPLE.filter((p) => inScope(p, nextScope, profile)));
    if (bbox) setFocus({ type: 'bbox', bbox });
  };

  const handleScope = (nextScope) => {
    setScope(nextScope);
    setSelected(null);
    flyToScope(nextScope);
  };

  const handleSelect = (person) => {
    if (person.isMe) {
      setProfileOpen(true);
      return;
    }
    setSelected(person.id);
    setFocus({ type: 'point', center: [person.lng, person.lat], zoom: 14 });
  };

  const handleSaveProfile = (profile) => {
    setMe(profile);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {
      // Profile simply won't persist across reloads.
    }
    setProfileOpen(false);
    setSelected(null);
    // Land the new member in their own city with their best matches.
    const home = { type: 'city', value: profile.city };
    setScope(home);
    setSimilarOnly(true);
    flyToScope(home, profile);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: '#05060c' }}>
      <WorldMap
        people={visible}
        me={me}
        selectedId={selected}
        onSelect={handleSelect}
        focus={focus}
        leftPad={wide ? PANEL_WIDTH + 24 : 0}
        kindred={kindred}
        wave={wave}
        apiRef={mapApiRef}
      />

      {wide && <HandControl apiRef={mapApiRef} onWave={handleWave} leftPad={PANEL_WIDTH + 24} />}
      <WaveToast message={toast} leftPad={wide ? PANEL_WIDTH + 24 : 0} />

      {!selectedPerson && (
        <KindredDock
          kindred={kindred}
          onSelect={handleSelect}
          leftPad={wide ? PANEL_WIDTH + 24 : 0}
        />
      )}

      <FilterPanel
        me={me}
        scope={scope}
        onScope={handleScope}
        similarOnly={similarOnly}
        onSimilarOnly={setSimilarOnly}
        results={visible}
        selectedId={selected}
        onSelect={handleSelect}
        onEditProfile={() => setProfileOpen(true)}
        width={PANEL_WIDTH}
      />

      {selectedPerson && (
        <PersonDrawer
          person={selectedPerson}
          distanceKm={haversineKm(me, selectedPerson)}
          waved={wavedIds.has(selectedPerson.id)}
          onWave={handleWave}
          onClose={() => setSelected(null)}
        />
      )}

      {profileOpen && (
        <ProfileModal
          me={me}
          detectedCity={detectedCity}
          onSave={handleSaveProfile}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
}
