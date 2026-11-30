import React, { useEffect, useState } from 'react';
import NavbarPill from './components/NavbarPill';
import World3DCanvas from './components/World3DCanvas';
import CabinInspectorDrawer from './components/CabinInspectorDrawer';
import OnboardingModal from './components/OnboardingModal';
import {
  CommandSearchModal,
  LaunchesGridView,
  LeaderboardView,
} from './components/DirectoryOverlay';
import {
  extractXProfileFromSupabaseUser,
  fetchHackers,
  getCurrentUser,
  getSupabaseClient,
  saveHackerCabin,
} from './services/authAndDb';
import { INITIAL_HACKERS } from './data/mockHackers';

export default function App() {
  const [hackers, setHackers] = useState(INITIAL_HACKERS);
  const [selectedHacker, setSelectedHacker] = useState(null);
  const [viewMode, setViewMode] = useState('world'); // 'world' | 'leaderboard' | 'launches'
  const [cameraMode, setCameraMode] = useState('globe'); // 'globe' | 'cabin-interior'
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [oauthProfile, setOauthProfile] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3800);
  };

  useEffect(() => {
    async function init() {
      const list = await fetchHackers();
      setHackers(list);
      setSelectedHacker(null);
      const localUser = getCurrentUser();
      setCurrentUser(localUser);

      // Check if returning from X.com OAuth 2.0 redirect
      const supabase = getSupabaseClient();
      if (supabase) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const xProf = extractXProfileFromSupabaseUser(session.user);
          setOauthProfile(xProf);

          // Check if this X user already has a cabin on the map
          const existingCabin = list.find(
            (h) =>
              h.xHandle?.toLowerCase() === xProf.xHandle?.toLowerCase() ||
              h.id === session.user.id
          );

          if (existingCabin) {
            setCurrentUser(existingCabin);
          } else if (
            window.location.hash.includes('access_token') ||
            window.location.search.includes('code=')
          ) {
            // Automatically open the Cabin Builder wizard at Step 2 with their X profile synced!
            setIsOnboardingOpen(true);
            showToast(`Connected X account ${xProf.xHandle}! Complete your 3D cabin.`);
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }

        // Also listen for live auth state changes
        const { data: authListener } = supabase.auth.onAuthStateChange(
          (_event, sessionObj) => {
            if (sessionObj?.user) {
              const xProf = extractXProfileFromSupabaseUser(sessionObj.user);
              setOauthProfile(xProf);
            }
          }
        );

        return () => {
          authListener?.subscription?.unsubscribe();
        };
      }
    }
    init();
  }, []);

  // Global ⌘K / Ctrl+K shortcut for instant search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSaveCabin = async (newCabin) => {
    const updatedList = await saveHackerCabin(newCabin);
    setHackers(updatedList);
    setCurrentUser(newCabin);
    setSelectedHacker(newCabin);
    setIsOnboardingOpen(false);
    setViewMode('world');
    showToast(`Claimed ${newCabin.saasName}'s 3D cabin in ${newCabin.city}!`);
  };

  const handleUpvote = async (hackerId) => {
    const target = hackers.find((h) => h.id === hackerId);
    if (!target) return;
    const updatedHacker = { ...target, upvotes: (target.upvotes || 0) + 1 };
    const updatedList = await saveHackerCabin(updatedHacker);
    setHackers(updatedList);
    if (selectedHacker?.id === hackerId) {
      setSelectedHacker(updatedHacker);
    }
    showToast(`Sent ☕ coffee fuel to ${target.saasName} (${target.xHandle}).`);
  };

  const handleAddGuestbookEntry = async (hackerId, entry) => {
    const target = hackers.find((h) => h.id === hackerId);
    if (!target) return;
    const updatedHacker = {
      ...target,
      guestbook: [entry, ...(target.guestbook || [])],
    };
    const updatedList = await saveHackerCabin(updatedHacker);
    setHackers(updatedList);
    if (selectedHacker?.id === hackerId) {
      setSelectedHacker(updatedHacker);
    }
    showToast(`Signed ${target.name}'s cabin guestbook.`);
  };

  const handleSelectHackerFromList = (hacker) => {
    setSelectedHacker(hacker);
    setViewMode('world');
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* 1. Floating Top Navigation Pill (DESIGN-mobbin.md nav-pill) */}
      <NavbarPill
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenOnboarding={() => setIsOnboardingOpen(true)}
        currentUser={currentUser}
      />

      {/* 2. Interactive 3D Rotating Vector Globe & 3D Cabin Cut-Away Viewport */}
      <World3DCanvas
        hackers={hackers}
        selectedHacker={selectedHacker}
        onSelectHacker={(h) => setSelectedHacker(h)}
        cameraMode={cameraMode}
      />

      {/* 3. Secondary Views: Leaderboard & Launches Masonry Grid */}
      {viewMode === 'leaderboard' && (
        <LeaderboardView
          hackers={hackers}
          onSelectHacker={handleSelectHackerFromList}
          onUpvote={handleUpvote}
        />
      )}

      {viewMode === 'launches' && (
        <LaunchesGridView
          hackers={hackers}
          onSelectHacker={handleSelectHackerFromList}
        />
      )}

      {/* 4. Right-Side Cabin Inspector Drawer */}
      {viewMode === 'world' && selectedHacker && (
        <CabinInspectorDrawer
          hacker={selectedHacker}
          onClose={() => setSelectedHacker(null)}
          onUpvote={handleUpvote}
          onAddGuestbookEntry={handleAddGuestbookEntry}
          cameraMode={cameraMode}
          onToggleCameraMode={(mode) => setCameraMode(mode)}
        />
      )}

      {/* 5. Bottom-Center Segmented Control Mode Switcher (DESIGN-mobbin.md segmented-control) */}
      <div
        style={{
          position: 'fixed',
          bottom: '22px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 45,
        }}
      >
        <div className="segmented-control">
          <button
            className={`segmented-control-item ${viewMode === 'world' && cameraMode === 'globe' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('world');
              setCameraMode('globe');
            }}
          >
            🌍 3D Rotating Globe.
          </button>
          <button
            className={`segmented-control-item ${viewMode === 'world' && cameraMode === 'cabin-interior' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('world');
              if (!selectedHacker && hackers.length > 0) {
                setSelectedHacker(hackers[0]);
              }
              setCameraMode('cabin-interior');
            }}
          >
            🏠 3D Cabin Rig.
          </button>
          <button
            className={`segmented-control-item ${viewMode === 'leaderboard' ? 'active' : ''}`}
            onClick={() => setViewMode('leaderboard')}
          >
            🏆 Leaderboard.
          </button>
          <button
            className={`segmented-control-item ${viewMode === 'launches' ? 'active' : ''}`}
            onClick={() => setViewMode('launches')}
          >
            🚀 All Cabins ({hackers.length}).
          </button>
        </div>
      </div>

      {/* 6. Onboarding & X.com Cabin Claim Modal */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onSaveCabin={handleSaveCabin}
        existingUser={currentUser}
        oauthProfile={oauthProfile}
      />

      {/* 7. Instant Search Modal (⌘K) */}
      <CommandSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        hackers={hackers}
        onSelectHacker={handleSelectHackerFromList}
      />

      {/* 8. Toast Notification (DESIGN-mobbin.md ex-toast) */}
      {toastMessage && (
        <div
          className="surface-card-inverse"
          style={{
            position: 'fixed',
            bottom: '84px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 18px',
            borderRadius: '9999px',
            zIndex: 80,
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
