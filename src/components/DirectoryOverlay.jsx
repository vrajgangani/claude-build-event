import React, { useState } from 'react';
import {
  getRuntimeCredentials,
  saveRuntimeCredentials,
  SUPABASE_SQL_SCHEMA,
} from '../services/authAndDb';

/**
 * 1. Bottom Segmented Control View Switcher + Leaderboard / New Launches Views
 * 2. ⌘K Instant Search Modal
 * 3. Credentials & API Setup Modal (X.com OAuth 2.0 + Supabase)
 */

export function LeaderboardView({ hackers, onSelectHacker, onUpvote }) {
  const sorted = [...hackers].sort((a, b) => b.upvotes - a.upvotes);

  return (
    <div
      className="clean-scroll"
      style={{
        position: 'fixed',
        top: '88px',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: '88px',
        width: '960px',
        maxWidth: 'calc(100vw - 48px)',
        zIndex: 35,
        overflowY: 'auto',
      }}
    >
      <div className="surface-card" style={{ padding: '32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h1 className="type-h2">The indie leaderboard.</h1>
            <p className="type-body-lg" style={{ color: '#707070', marginTop: '6px' }}>
              Top-fueled indie hacker cabins ranked by community coffee upvotes and verified revenue.
            </p>
          </div>
          <span className="badge-popular">Updated Live</span>
        </div>

        {/* Mobbin compare-table Chrome */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {sorted.map((hacker, idx) => (
            <div
              key={hacker.id}
              onClick={() => onSelectHacker(hacker)}
              style={{
                display: 'grid',
                gridTemplateColumns: '44px 56px 1.6fr 1fr 120px 110px',
                alignItems: 'center',
                gap: '12px',
                padding: '14px 16px',
                borderBottom: '1px solid #f0f0f0',
                backgroundColor: idx < 3 ? '#f3f3f3' : '#ffffff',
                borderRadius: idx < 3 ? '16px' : '0px',
                marginBottom: idx < 3 ? '6px' : '0px',
                cursor: 'pointer',
              }}
            >
              <span
                className="type-h4"
                style={{
                  fontSize: '18px',
                  color: idx === 0 ? '#0066ff' : '#707070',
                }}
              >
                #{idx + 1}
              </span>

              <span
                className="app-icon-squircle"
                style={{
                  width: '42px',
                  height: '42px',
                  backgroundColor: hacker.logoBg || '#0066ff',
                  color: '#ffffff',
                  fontSize: '15px',
                }}
              >
                {hacker.logoText}
              </span>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="type-link" style={{ fontSize: '16px' }}>
                    {hacker.saasName}.
                  </span>
                  <span className="badge-neutral">{hacker.category}</span>
                </div>
                <div className="type-body-sm" style={{ color: '#707070' }}>
                  {hacker.oneLiner}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img
                  src={hacker.avatar}
                  alt={hacker.name}
                  className="founder-portrait"
                  style={{ width: '28px', height: '28px', borderRadius: '9999px' }}
                />
                <div>
                  <div className="type-body-sm" style={{ fontWeight: 600 }}>
                    {hacker.xHandle}
                  </div>
                  <div className="type-caption" style={{ color: '#707070' }}>
                    {hacker.city}, {hacker.country}
                  </div>
                </div>
              </div>

              <div>
                {hacker.verifiedMrr ? (
                  <span className="badge-popular">✓ {hacker.mrrBracket}</span>
                ) : (
                  <span className="badge-neutral">{hacker.mrrBracket}</span>
                )}
              </div>

              <div style={{ textAlign: 'right' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpvote(hacker.id);
                  }}
                  className="btn-outline"
                  style={{ height: '34px', padding: '0 12px', fontSize: '13px' }}
                >
                  ☕ {hacker.upvotes}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LaunchesGridView({ hackers, onSelectHacker }) {
  return (
    <div
      className="clean-scroll"
      style={{
        position: 'fixed',
        top: '88px',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: '88px',
        width: '1080px',
        maxWidth: 'calc(100vw - 48px)',
        zIndex: 35,
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
          gap: '16px',
        }}
      >
        {hackers.map((hacker) => (
          <div
            key={hacker.id}
            onClick={() => onSelectHacker(hacker)}
            className="surface-card"
            style={{
              padding: '22px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
              backgroundColor: hacker.featured ? '#f3f3f3' : '#ffffff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span
                className="app-icon-squircle"
                style={{
                  width: '48px',
                  height: '48px',
                  backgroundColor: hacker.logoBg || '#0066ff',
                  color: '#ffffff',
                  fontSize: '17px',
                }}
              >
                {hacker.logoText}
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {hacker.featured && <span className="badge-popular">Featured</span>}
                <span className="badge-neutral">📍 {hacker.city}</span>
              </div>
            </div>

            <div>
              <h3 className="type-h4">{hacker.saasName}.</h3>
              <p className="type-body-sm" style={{ color: '#707070', marginTop: '6px' }}>
                {hacker.oneLiner}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {(hacker.techStack || []).slice(0, 4).map((t) => (
                <span key={t} className="badge-neutral" style={{ backgroundColor: '#ffffff' }}>
                  {t}
                </span>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '12px',
                borderTop: '1px solid #e0e0e0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img
                  src={hacker.avatar}
                  alt={hacker.name}
                  className="founder-portrait"
                  style={{ width: '26px', height: '26px', borderRadius: '9999px' }}
                />
                <span className="type-label">{hacker.xHandle}</span>
              </div>
              <span className="type-label" style={{ color: '#141414' }}>
                Inspect 3D Cabin →
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CommandSearchModal({ isOpen, onClose, hackers, onSelectHacker }) {
  const [query, setQuery] = useState('');
  if (!isOpen) return null;

  const q = query.toLowerCase().trim();
  const filtered = hackers.filter(
    (h) =>
      !q ||
      h.saasName.toLowerCase().includes(q) ||
      h.name.toLowerCase().includes(q) ||
      h.xHandle.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q) ||
      h.country.toLowerCase().includes(q) ||
      (h.techStack || []).some((t) => t.toLowerCase().includes(q))
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(20, 20, 20, 0.42)',
        zIndex: 70,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '110px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card"
        style={{
          width: '600px',
          maxWidth: '92vw',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <input
          type="text"
          autoFocus
          className="text-input"
          placeholder="Search by SaaS name, @x_handle, city (e.g. Surat, Tokyo), or stack (React, Rust)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div
          className="clean-scroll"
          style={{
            maxHeight: '340px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          {filtered.map((h) => (
            <button
              key={h.id}
              onClick={() => {
                onSelectHacker(h);
                onClose();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: '14px',
                border: '1px solid #f0f0f0',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  className="app-icon-squircle"
                  style={{
                    width: '34px',
                    height: '34px',
                    backgroundColor: h.logoBg || '#0066ff',
                    color: '#ffffff',
                    fontSize: '12px',
                  }}
                >
                  {h.logoText}
                </span>
                <div>
                  <div className="type-label" style={{ fontSize: '14px', color: '#141414' }}>
                    {h.saasName} · <span style={{ color: '#707070' }}>{h.xHandle}</span>
                  </div>
                  <div className="type-caption" style={{ color: '#707070' }}>
                    {h.oneLiner}
                  </div>
                </div>
              </div>
              <span className="badge-neutral">📍 {h.city}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CredentialsModal({ isOpen, onClose, onCredentialsSaved }) {
  const initial = getRuntimeCredentials();
  const [creds, setCreds] = useState(initial);
  const [copiedSql, setCopiedSql] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    saveRuntimeCredentials(creds);
    onCredentialsSaved();
    onClose();
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(20, 20, 20, 0.48)',
        zIndex: 75,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card clean-scroll"
        style={{
          width: '640px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="type-h3">Connect live API credentials.</h2>
          <button onClick={onClose} className="btn-pill-soft">
            ✕
          </button>
        </div>

        <p className="type-body-sm" style={{ color: '#707070' }}>
          Argon works out-of-the-box with local persistence and a zero-key 3D vector globe. Paste your{' '}
          <strong>Supabase</strong> and <strong>X.com OAuth 2.0</strong> keys below (or in{' '}
          <code>.env.local</code>) to enable live cloud sync and real X login.
        </p>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label className="type-label">SUPABASE PROJECT URL (VITE_SUPABASE_URL)</label>
            <input
              type="text"
              className="text-input"
              style={{ marginTop: '4px' }}
              placeholder="https://xyzcompany.supabase.co"
              value={creds.supabaseUrl}
              onChange={(e) => setCreds({ ...creds, supabaseUrl: e.target.value })}
            />
          </div>

          <div>
            <label className="type-label">SUPABASE ANON PUBLIC KEY (VITE_SUPABASE_ANON_KEY)</label>
            <input
              type="password"
              className="text-input"
              style={{ marginTop: '4px' }}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              value={creds.supabaseAnonKey}
              onChange={(e) => setCreds({ ...creds, supabaseAnonKey: e.target.value })}
            />
          </div>

          <div>
            <label className="type-label">X.COM (TWITTER) OAUTH 2.0 CLIENT ID (VITE_X_CLIENT_ID)</label>
            <input
              type="text"
              className="text-input"
              style={{ marginTop: '4px' }}
              placeholder="e.g. V1p5d2R..."
              value={creds.xClientId}
              onChange={(e) => setCreds({ ...creds, xClientId: e.target.value })}
            />
          </div>

          <div
            className="surface-card-soft"
            style={{
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="type-label">SUPABASE SQL TABLE SCHEMA</span>
              <button
                type="button"
                onClick={handleCopySql}
                className="btn-outline"
                style={{ height: '28px', fontSize: '12px', padding: '0 10px' }}
              >
                {copiedSql ? '✓ Copied SQL' : 'Copy SQL Schema'}
              </button>
            </div>
            <pre
              style={{
                fontSize: '11px',
                color: '#262626',
                overflowX: 'auto',
                maxHeight: '110px',
                backgroundColor: '#ffffff',
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid #e0e0e0',
              }}
            >
              {SUPABASE_SQL_SCHEMA}
            </pre>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
            <button type="button" onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save & Connect Keys
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
