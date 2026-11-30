import React from 'react';

export default function NavbarPill({
  onOpenSearch,
  onOpenOnboarding,
  currentUser,
}) {
  return (
    <header
      style={{
        position: 'fixed',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 45,
        maxWidth: '96vw',
      }}
    >
      <nav className="nav-pill" style={{ flexWrap: ' nowrap', overflowX: 'auto' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            paddingRight: '8px',
          }}
        >
          <span
            className="app-icon-squircle"
            style={{
              width: '30px',
              height: '30px',
              backgroundColor: '#141414',
              color: '#ffffff',
              fontSize: '13px',
            }}
          >
            A
          </span>
          <span
            style={{
              fontWeight: 652,
              fontVariationSettings: '"wght" 652',
              fontSize: '18px',
              letterSpacing: 0,
              color: '#141414',
              whiteSpace: 'nowrap',
            }}
          >
            Argon.
          </span>
        </div>

        {/* Search Trigger (⌘K) */}
        <button
          onClick={onOpenSearch}
          className="btn-outline"
          style={{
            height: '36px',
            padding: '0 12px',
            fontSize: '13px',
            color: '#707070',
          }}
        >
          <span>Search cabins or stack...</span>
          <span
            style={{
              backgroundColor: '#f3f3f3',
              color: '#141414',
              padding: '2px 6px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 600,
            }}
          >
            ⌘K
          </span>
        </button>

        {/* Primary CTA — Claim Your Cabin / Edit Cabin */}
        <button onClick={onOpenOnboarding} className="btn-primary" style={{ height: '38px' }}>
          {currentUser ? (
            <>
              <span
                className="app-icon-squircle"
                style={{
                  width: '20px',
                  height: '20px',
                  backgroundColor: currentUser.logoBg || '#0066ff',
                  color: '#ffffff',
                  fontSize: '10px',
                }}
              >
                {currentUser.logoText || 'IH'}
              </span>
              <span>My Cabin ({currentUser.xHandle})</span>
            </>
          ) : (
            <span>Claim your cabin with X</span>
          )}
        </button>
      </nav>
    </header>
  );
}
