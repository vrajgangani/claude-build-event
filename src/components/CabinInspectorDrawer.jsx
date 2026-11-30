import React, { useState } from 'react';
import CabinPreview3D from './CabinPreview3D';
import { CABIN_STYLES, DESK_RIGS } from '../data/mockHackers';

export default function CabinInspectorDrawer({
  hacker,
  onClose,
  onUpvote,
  onAddGuestbookEntry,
  cameraMode,
  onToggleCameraMode,
}) {
  const [guestNote, setGuestNote] = useState('');
  const [guestHandle, setGuestHandle] = useState('');

  if (!hacker) return null;

  const cabinStyleObj =
    CABIN_STYLES.find((c) => c.id === hacker.cabinStyle) || CABIN_STYLES[1];
  const deskRigObj =
    DESK_RIGS.find((r) => r.id === hacker.deskRig) || DESK_RIGS[1];

  const handlePostGuestbook = (e) => {
    e.preventDefault();
    if (!guestNote.trim()) return;
    const formattedHandle = guestHandle.trim()
      ? guestHandle.trim().startsWith('@')
        ? guestHandle.trim()
        : `@${guestHandle.trim()}`
      : '@indie_visitor';
    onAddGuestbookEntry(hacker.id, {
      author: formattedHandle,
      text: guestNote.trim(),
      time: 'Just now',
    });
    setGuestNote('');
  };

  // Pre-filled X.com shoutout link for organic indie hacker networking
  const xConnectIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
    `Just visited ${hacker.xHandle}'s 3D cabin building ${hacker.saasName} (${hacker.saasUrl}) in ${hacker.city} on Argon IndieWorld!`
  )}`;

  return (
    <aside
      className="surface-card clean-scroll"
      style={{
        position: 'fixed',
        top: '84px',
        right: '24px',
        bottom: '28px',
        width: '420px',
        maxWidth: 'calc(100vw - 48px)',
        zIndex: 40,
        padding: '24px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
    >
      {/* Top Bar: Location Breadcrumb + Close Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span className="badge-neutral">
            📍 {hacker.city}, {hacker.country}
          </span>
          {hacker.verifiedMrr && (
            <span className="badge-popular" title="Verified Stripe Revenue">
              ✓ {hacker.mrrBracket}
            </span>
          )}
          {!hacker.verifiedMrr && (
            <span className="badge-neutral">{hacker.mrrBracket}</span>
          )}
        </div>

        <button
          onClick={onClose}
          className="btn-pill-soft"
          style={{ width: '34px', height: '34px', padding: 0 }}
          title="Close cabin inspector"
        >
          ✕
        </button>
      </div>

      {/* SaaS Rooftop Billboard Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
        <div
          className="app-icon-squircle"
          style={{
            width: '60px',
            height: '60px',
            backgroundColor: hacker.logoBg || '#0066ff',
            color: hacker.logoFg || '#ffffff',
            fontSize: '22px',
          }}
        >
          {hacker.logoText || hacker.saasName.slice(0, 2).toUpperCase()}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h2 className="type-h3" style={{ fontSize: '28px' }}>
              {hacker.saasName}.
            </h2>
          </div>
          <p
            className="type-body-lg"
            style={{
              fontSize: '16px',
              color: '#262626',
              marginTop: '6px',
            }}
          >
            {hacker.oneLiner}
          </p>
        </div>
      </div>

      {/* Primary Action Row (Stadium Pills) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <a
          href={hacker.saasUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
          style={{ flex: 1 }}
        >
          Visit {hacker.saasName} ↗
        </a>

        <a
          href={hacker.xUrl || `https://x.com/${hacker.username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline"
        >
          Connect on X
        </a>

        <button
          onClick={() => onUpvote(hacker.id)}
          className="btn-pill-soft"
          style={{ height: '42px', padding: '0 14px' }}
          title="Send coffee fuel to boost this cabin on the global leaderboard"
        >
          ☕ {hacker.upvotes}
        </button>
      </div>

      {/* Interactive 3D Cabin Interior Cut-Away Preview */}
      <div style={{ position: 'relative' }}>
        <CabinPreview3D hacker={hacker} height={210} />
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            display: 'flex',
            gap: '6px',
          }}
        >
          <span className="badge-overlay">
            {hacker.codingNow ? '🟢 Desk Lamp On · Coding Now' : '⚪ Away from Desk'}
          </span>
        </div>
        <button
          onClick={() =>
            onToggleCameraMode(cameraMode === 'globe' ? 'cabin-interior' : 'globe')
          }
          className="btn-outline"
          style={{
            position: 'absolute',
            bottom: '12px',
            right: '12px',
            height: '32px',
            fontSize: '12px',
            padding: '0 12px',
            backgroundColor: 'rgba(255,255,255,0.92)',
          }}
        >
          {cameraMode === 'globe' ? 'Expand Fullscreen 3D Cabin ↗' : 'Back to 3D Globe'}
        </button>
      </div>

      {/* Founder Profile Card (Grayscale Curator Portrait per DESIGN-mobbin.md) */}
      <div
        className="surface-card-soft"
        style={{
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img
            src={hacker.avatar}
            alt={hacker.name}
            className="founder-portrait"
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '9999px',
              border: '1px solid #e0e0e0',
            }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="type-link" style={{ fontSize: '15px' }}>
                {hacker.name}
              </span>
              <a
                href={hacker.xUrl || `https://x.com/${hacker.username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="type-body-sm"
                style={{ color: '#707070', textDecoration: 'underline' }}
              >
                {hacker.xHandle}
              </a>
            </div>
            <div className="type-caption" style={{ color: '#707070', marginTop: '2px' }}>
              Target Audience: <strong style={{ color: '#141414' }}>{hacker.targetAudience}</strong>
            </div>
          </div>

          <a
            href={xConnectIntentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
            style={{ height: '32px', fontSize: '12px', padding: '0 12px' }}
          >
            Shoutout on X ↗
          </a>
        </div>

        {hacker.lookingFor && (
          <div
            className="type-body-sm"
            style={{
              backgroundColor: '#ffffff',
              padding: '10px 12px',
              borderRadius: '12px',
              border: '1px solid #e0e0e0',
              color: '#262626',
            }}
          >
            <span className="type-label" style={{ color: '#707070', display: 'block', marginBottom: '2px' }}>
              ASK ME ABOUT / LOOKING FOR
            </span>
            {hacker.lookingFor}
          </div>
        )}
      </div>

      {/* Cabin Hardware & Startup Rig Breakdown */}
      <div
        className="surface-card"
        style={{
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="type-label" style={{ color: '#707070' }}>
            3D CABIN & DESK HARDWARE
          </span>
          <span className="type-caption" style={{ color: '#141414', fontWeight: 600 }}>
            {cabinStyleObj.name}
          </span>
        </div>

        <div className="type-body-sm" style={{ color: '#262626' }}>
          <strong>{deskRigObj.name}</strong> — {deskRigObj.description}
        </div>

        {/* Desk Gear Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(hacker.deskAccessories || []).map((item) => (
            <span key={item} className="badge-neutral" style={{ backgroundColor: '#f3f3f3' }}>
              💻 {item}
            </span>
          ))}
        </div>

        {/* Tech Stack Pills */}
        <div style={{ marginTop: '4px' }}>
          <div className="type-label" style={{ color: '#707070', marginBottom: '6px' }}>
            TECH STACK
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {(hacker.techStack || []).map((tech) => (
              <span
                key={tech}
                className="badge-neutral"
                style={{ backgroundColor: '#ffffff' }}
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Cabin Guestbook */}
      <div
        className="surface-card-soft"
        style={{
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div className="type-label" style={{ color: '#141414' }}>
          CABIN GUESTBOOK ({(hacker.guestbook || []).length})
        </div>

        <form onSubmit={handlePostGuestbook} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="text-input"
              placeholder="@your_x_handle"
              value={guestHandle}
              onChange={(e) => setGuestHandle(e.target.value)}
              style={{ width: '135px', padding: '8px 12px', fontSize: '13px', backgroundColor: '#ffffff' }}
            />
            <input
              type="text"
              className="text-input"
              placeholder={`Say hi to ${hacker.name}...`}
              value={guestNote}
              onChange={(e) => setGuestNote(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', fontSize: '13px', backgroundColor: '#ffffff' }}
            />
          </div>
          <button
            type="submit"
            className="btn-primary"
            style={{ height: '36px', fontSize: '13px', alignSelf: 'flex-end' }}
          >
            Sign Guestbook
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          {(hacker.guestbook || []).length === 0 ? (
            <div className="type-caption" style={{ color: '#707070' }}>
              No guestbook notes yet. Be the first indie hacker to drop a note!
            </div>
          ) : (
            (hacker.guestbook || []).map((entry, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#ffffff',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  border: '1px solid #f0f0f0',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                  <span className="type-label" style={{ color: '#141414' }}>
                    {entry.author}
                  </span>
                  <span className="type-caption" style={{ color: '#adadad' }}>
                    {entry.time}
                  </span>
                </div>
                <div className="type-body-sm" style={{ color: '#262626' }}>
                  {entry.text}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
