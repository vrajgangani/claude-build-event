import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Globe2, Hand, LocateFixed, MapPin, Search, Sparkles, X } from 'lucide-react';
import { CITIES, INTERESTS, LOOKING_FOR, SKILLS } from '../data/seedPeople';

const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

// Every searchable area, built from where members actually are.
const AREAS = (() => {
  const out = [];
  const seen = new Set();
  const add = (type, value, sub) => {
    const key = `${type}:${value}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ type, value, sub });
  };
  CITIES.forEach((c) => add('city', c.city, `${c.region}, ${c.country}`));
  CITIES.forEach((c) => add('region', c.region, `State · ${c.country}`));
  CITIES.forEach((c) => add('country', c.country, 'Country'));
  return out;
})();

export function Avatar({ person, size = 40 }) {
  const text = String(person.name || '?')
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = size > 44 ? person.avatarUrlLarge || person.avatarUrl : person.avatarUrl;
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'relative',
        overflow: 'hidden',
        width: size,
        height: size,
        borderRadius: 9999,
        background: person.avatarColor,
        color: '#ffffff',
        fontSize: size * 0.36,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {text}
      {/* The photo sits over the initials, which stay as the fallback if it doesn't load. */}
      {photo && !photoFailed && (
        <img
          src={photo}
          alt=""
          loading="lazy"
          onError={() => setPhotoFailed(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
    </span>
  );
}

function Chip({ active, highlight, onClick, children }) {
  const style = {
    height: 30,
    padding: '0 12px',
    fontSize: 13,
    ...(highlight && !active ? { background: '#e6f0ff', color: '#0052cc' } : null),
  };
  if (!onClick) {
    return (
      <span className="btn-pill-soft" style={{ ...style, cursor: 'default' }}>
        {children}
      </span>
    );
  }
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`btn-pill-soft ${active ? 'active' : ''}`} style={style}>
      {children}
    </button>
  );
}

// Counts up to `value` once, so a match score lands instead of just appearing.
function useCountUp(value, ms = 650) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return undefined;
    }
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shown;
}

// ---------------------------------------------------------------------------
// Bottom dock: the people at the far end of the warm lines on the globe
// ---------------------------------------------------------------------------
export function KindredDock({ kindred, onSelect, leftPad = 0 }) {
  if (!kindred?.length) return null;
  return (
    <nav
      className="iw-dock"
      aria-label="Your kindred minds worldwide"
      style={{ left: `calc(50% + ${leftPad / 2}px)` }}
    >
      <span className="iw-dock-label">
        <span className="iw-dock-ember" aria-hidden="true" />
        Kindred minds worldwide
      </span>
      <span className="iw-dock-people">
        {kindred.map((p) => (
          <button
            key={p.id}
            type="button"
            className="iw-dock-person"
            onClick={() => onSelect(p)}
            aria-label={`${p.name}, ${p.city}, ${p.match}% match`}
          >
            <Avatar person={p} size={30} />
            <span className="iw-dock-meta">
              <span className="iw-dock-city">{p.city}</span>
              <span className="iw-dock-match">{p.match}%</span>
            </span>
          </button>
        ))}
      </span>
    </nav>
  );
}

export function WaveToast({ message, leftPad = 0 }) {
  if (!message) return null;
  return (
    <div className="iw-toast" role="status" style={{ left: `calc(50% + ${leftPad / 2}px)` }}>
      <Hand size={16} className="iw-wave-hand" aria-hidden="true" />
      {message}
    </div>
  );
}

const sectionLabel = { color: '#707070', marginBottom: 8, display: 'block' };

// ---------------------------------------------------------------------------
// Left panel: where to look + who to look for + results
// ---------------------------------------------------------------------------
export function FilterPanel({ me, scope, onScope, similarOnly, onSimilarOnly, results, selectedId, onSelect, onEditProfile, width }) {
  const [query, setQuery] = useState('');
  // On a phone the open panel would cover the whole globe, so it starts collapsed there.
  const [open, setOpen] = useState(() => window.innerWidth > 820);
  const [listOpen, setListOpen] = useState(false);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return AREAS.filter((a) => a.value.toLowerCase().includes(q)).slice(0, 6);
  }, [query]);

  const pick = (area) => {
    onScope({ type: area.type, value: area.value });
    setQuery('');
    setListOpen(false);
  };

  const quick = [
    { label: 'World', icon: <Globe2 size={14} />, scope: { type: 'world' } },
    { label: 'Near me', icon: <LocateFixed size={14} />, scope: { type: 'near' } },
    { label: me.city, scope: { type: 'city', value: me.city } },
    { label: me.region, scope: { type: 'region', value: me.region } },
    { label: me.country, scope: { type: 'country', value: me.country } },
  ].filter((q, i, arr) => q.label && arr.findIndex((o) => o.label === q.label) === i);

  const isActive = (s) => s.type === scope.type && same(s.value, scope.value);
  const scopeTitle =
    scope.type === 'world' ? 'the world' : scope.type === 'near' ? 'your neighbourhood' : scope.value;

  return (
    <aside
      className="surface-card"
      style={{
        position: 'absolute',
        top: 12,
        left: 12,
        width,
        maxWidth: 'calc(100vw - 24px)',
        maxHeight: 'calc(100% - 24px)',
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        userSelect: 'text',
      }}
    >
      <div style={{ padding: '16px 16px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="app-icon-squircle" style={{ width: 32, height: 32, background: '#141414', color: '#fff', fontSize: 14 }}>
          I
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 652, fontSize: 18, lineHeight: 1.1 }}>Indie World</div>
          <div className="type-caption" style={{ color: '#707070' }}>Find indie hackers who think like you.</div>
        </div>
        <button type="button" className="btn-pill-soft" style={{ height: 32, padding: '0 10px' }} onClick={onEditProfile}>
          <Avatar person={me} size={20} />
          Profile
        </button>
        <button
          type="button"
          className="btn-pill-soft"
          style={{ height: 32, width: 32, padding: 0 }}
          aria-label={open ? 'Collapse panel' : 'Expand panel'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {open && (
        <>
          <div style={{ padding: '0 16px 14px', borderBottom: '1px solid #e0e0e0' }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: 14, top: 14, color: '#707070' }} />
              <input
                className="text-input"
                style={{ paddingLeft: 38 }}
                placeholder="Search a city, state or country"
                aria-label="Search a city, state or country"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setListOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && suggestions[0]) pick(suggestions[0]);
                  if (e.key === 'Escape') setListOpen(false);
                }}
              />
              {listOpen && query.trim() && (
                <div
                  className="surface-card"
                  style={{ position: 'absolute', top: 52, left: 0, right: 0, zIndex: 5, padding: 6, borderRadius: 16 }}
                >
                  {suggestions.length === 0 && (
                    <div className="type-body-sm" style={{ padding: 10, color: '#707070' }}>
                      No members there yet. Try Ahmedabad, London or California.
                    </div>
                  )}
                  {suggestions.map((a) => (
                    <button
                      key={`${a.type}:${a.value}`}
                      type="button"
                      onClick={() => pick(a)}
                      className="btn-pill-soft"
                      style={{ width: '100%', justifyContent: 'flex-start', background: 'transparent', height: 40, borderRadius: 12 }}
                    >
                      <MapPin size={14} />
                      <span>{a.value}</span>
                      <span style={{ color: '#707070', fontWeight: 456 }}>{a.sub}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {quick.map((q) => (
                <Chip key={q.label} active={isActive(q.scope)} onClick={() => onScope(q.scope)}>
                  {q.icon}
                  {q.label}
                </Chip>
              ))}
            </div>

            <label
              style={{
                marginTop: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 16,
                background: similarOnly ? '#e6f0ff' : '#f3f3f3',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={similarOnly}
                onChange={(e) => onSimilarOnly(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: '#0066ff' }}
              />
              <Sparkles size={16} color="#0066ff" />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Similar mindset only</span>
              <span className="type-caption" style={{ color: '#707070', marginLeft: 'auto' }}>40%+ match</span>
            </label>
          </div>

          <div style={{ padding: '12px 16px 6px' }} aria-live="polite">
            <span className="type-label">
              {results.length} {results.length === 1 ? 'person' : 'people'} in {scopeTitle}
            </span>
          </div>

          <div className="clean-scroll" style={{ overflowY: 'auto', padding: '0 8px 10px', flex: 1, minHeight: 0 }}>
            {results.length === 0 && (
              <p className="type-body-sm" style={{ padding: '10px 8px', color: '#707070' }}>
                Nobody matches here yet. Turn off "Similar mindset only" or widen the area.
              </p>
            )}
            {results.slice(0, 60).map((p) => (
              <button
                key={p.id}
                type="button"
                className="iw-result"
                onClick={() => onSelect(p)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 8,
                  border: 'none',
                  borderRadius: 16,
                  background: p.id === selectedId ? '#f0f0f0' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  color: 'inherit',
                }}
              >
                <Avatar person={p} size={38} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{p.name}</span>
                  <span
                    className="type-caption"
                    style={{ display: 'block', color: '#707070', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    {p.city} · {(p.detail.sharedInterests.length ? p.detail.sharedInterests : p.interests).slice(0, 2).join(', ')}
                  </span>
                </span>
                <span className={p.match >= 40 ? 'badge-popular' : 'badge-neutral'}>{p.match}%</span>
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Right drawer: one person's profile
// ---------------------------------------------------------------------------
function TagRow({ title, tags, highlighted = [] }) {
  if (!tags?.length) return null;
  return (
    <section style={{ marginTop: 18 }}>
      <span className="type-label" style={sectionLabel}>{title}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {tags.map((t) => (
          <Chip key={t} highlight={highlighted.includes(t)}>{t}</Chip>
        ))}
      </div>
    </section>
  );
}

export function PersonDrawer({ person, distanceKm, onClose, waved, onWave }) {
  const d = person.detail;
  const reasons = [
    d.sharedInterests.length && `You both care about ${d.sharedInterests.slice(0, 3).join(', ')}.`,
    d.canTeachMe.length && `They know ${d.canTeachMe.join(', ')}, which you want to learn.`,
    d.canLearnFromMe.length && `They want to learn ${d.canLearnFromMe.join(', ')}, which you know.`,
    d.sharedGoals.length && `You are both looking for: ${d.sharedGoals.join(', ').toLowerCase()}.`,
  ].filter(Boolean);
  const shownMatch = useCountUp(person.match);

  return (
    <aside
      className="surface-card clean-scroll iw-drawer"
      aria-label={`Profile of ${person.name}`}
      style={{
        position: 'absolute',
        top: 12,
        right: 12,
        bottom: 12,
        width: 360,
        maxWidth: 'calc(100vw - 24px)',
        zIndex: 35,
        padding: 20,
        overflowY: 'auto',
        userSelect: 'text',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <Avatar person={person} size={56} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="type-title">{person.name}</div>
          <div className="type-body-sm" style={{ color: '#707070' }}>{person.handle}</div>
          <div className="type-caption" style={{ color: '#707070', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={12} />
            {person.city}, {person.region}, {person.country}
            {distanceKm != null && ` · ${distanceKm < 1 ? 'under 1' : Math.round(distanceKm).toLocaleString()} km away`}
          </div>
        </div>
        <button type="button" className="btn-pill-soft" style={{ width: 34, height: 34, padding: 0 }} aria-label="Close profile" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <div className="surface-card-inverse" style={{ marginTop: 16, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: 34, fontWeight: 652, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{shownMatch}%</span>
          <span className="type-body-sm" style={{ color: '#adadad' }}>mindset match</span>
        </div>
        {reasons.length > 0 ? (
          <ul style={{ margin: '10px 0 0 16px', fontSize: 13, lineHeight: 1.5, color: '#e0e0e0' }}>
            {reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        ) : (
          <p style={{ marginTop: 8, fontSize: 13, color: '#adadad' }}>Not much overlap yet, which can be a reason to talk.</p>
        )}
      </div>

      <button
        type="button"
        className={waved ? 'btn-outline iw-wave-btn' : 'btn-primary iw-wave-btn'}
        style={{ width: '100%', marginTop: 12 }}
        onClick={onWave}
      >
        {waved ? <Check size={16} aria-hidden="true" /> : <Hand size={16} className="iw-wave-hand" aria-hidden="true" />}
        {waved ? `Waved at ${person.name.split(' ')[0]}. Wave again` : `Wave hello to ${person.name.split(' ')[0]}`}
      </button>

      <p className="type-body-sm" style={{ marginTop: 16 }}>{person.bio}</p>

      <TagRow title="Interested in" tags={person.interests} highlighted={d.sharedInterests} />
      <TagRow title="Knows" tags={person.skills} highlighted={[...d.sharedSkills, ...d.canTeachMe]} />
      <TagRow title="Wants to learn" tags={person.wantsToLearn} highlighted={d.canLearnFromMe} />
      <TagRow title="Looking for" tags={person.lookingFor} highlighted={d.sharedGoals} />

      {person.built?.length > 0 && (
        <section style={{ marginTop: 18 }}>
          <span className="type-label" style={sectionLabel}>Has built</span>
          {person.built.map((b) => (
            <div key={b.name} className="surface-card-soft" style={{ padding: 12, marginBottom: 8, borderRadius: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{b.name}</div>
              <div className="type-caption" style={{ color: '#707070' }}>{b.oneLiner}</div>
            </div>
          ))}
        </section>
      )}

      <p className="type-caption" style={{ marginTop: 16, color: '#adadad' }}>Demo profile with sample data.</p>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Profile modal: who you are, so matches mean something
// ---------------------------------------------------------------------------
function TagPicker({ title, options, value, onChange }) {
  const toggle = (t) => onChange(value.includes(t) ? value.filter((v) => v !== t) : [...value, t]);
  return (
    <fieldset style={{ border: 'none', marginTop: 18 }}>
      <legend className="type-label" style={sectionLabel}>{title}</legend>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {options.map((t) => (
          <Chip key={t} active={value.includes(t)} onClick={() => toggle(t)}>{t}</Chip>
        ))}
      </div>
    </fieldset>
  );
}

export function ProfileModal({ me, detectedCity, onSave, onClose }) {
  const [draft, setDraft] = useState(me);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const setCity = (cityName) => {
    const c = CITIES.find((x) => x.city === cityName);
    if (!c) return;
    // Sit slightly off the city centre rather than on an exact address.
    set({ city: c.city, region: c.region, country: c.country, lat: c.lat + 0.01, lng: c.lng - 0.01 });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your profile"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(5, 6, 12, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
      }}
    >
      <form
        className="surface-card clean-scroll iw-modal"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...draft, name: draft.name.trim() || 'You' });
        }}
        style={{ width: 560, maxWidth: '100%', maxHeight: '100%', overflowY: 'auto', padding: 24, userSelect: 'text' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2 className="type-h4" style={{ flex: 1 }}>Tell us about you</h2>
          <button type="button" className="btn-pill-soft" style={{ width: 34, height: 34, padding: 0 }} aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <p className="type-body-sm" style={{ color: '#707070', marginTop: 4 }}>
          We use this to find people with a similar mindset near you and around the world.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 18 }}>
          <label>
            <span className="type-label" style={sectionLabel}>Name</span>
            <input className="text-input" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
          </label>
          <label>
            <span className="type-label" style={sectionLabel}>Where are you based?</span>
            <select className="text-input" value={draft.city} onChange={(e) => setCity(e.target.value)}>
              {[...CITIES].sort((a, b) => a.city.localeCompare(b.city)).map((c) => (
                <option key={c.city} value={c.city}>{c.city}, {c.country}</option>
              ))}
            </select>
          </label>
        </div>
        {detectedCity && detectedCity !== draft.city && (
          <button type="button" className="btn-pill-soft" style={{ marginTop: 8, height: 30, fontSize: 13 }} onClick={() => setCity(detectedCity)}>
            <LocateFixed size={14} />
            Your network looks closest to {detectedCity}. Use it
          </button>
        )}

        <label style={{ display: 'block', marginTop: 18 }}>
          <span className="type-label" style={sectionLabel}>What are you working on?</span>
          <input className="text-input" value={draft.bio} onChange={(e) => set({ bio: e.target.value })} />
        </label>

        <TagPicker title="What are you interested in?" options={INTERESTS} value={draft.interests} onChange={(v) => set({ interests: v })} />
        <TagPicker title="What do you already know?" options={SKILLS} value={draft.skills} onChange={(v) => set({ skills: v })} />
        <TagPicker title="What do you want to learn?" options={SKILLS} value={draft.wantsToLearn} onChange={(v) => set({ wantsToLearn: v })} />
        <TagPicker title="What are you looking for?" options={LOOKING_FOR} value={draft.lookingFor} onChange={(v) => set({ lookingFor: v })} />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 24 }}>
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">Save and find my people</button>
        </div>
      </form>
    </div>
  );
}
