import React, { useEffect, useState } from 'react';
import CabinPreview3D from './CabinPreview3D';
import { CABIN_STYLES, DESK_RIGS, GLOBAL_CITIES } from '../data/mockHackers';
import { signInWithXAccount } from '../services/authAndDb';

const LOGO_COLORS = ['#0066ff', '#141414', '#10b981', '#ff4757', '#7c3aed', '#f59e0b', '#ec4899'];

export default function OnboardingModal({
  isOpen,
  onClose,
  onSaveCabin,
  existingUser,
  oauthProfile,
}) {
  const [step, setStep] = useState(oauthProfile ? 2 : 1);
  const [isConnectingX, setIsConnectingX] = useState(false);

  const [form, setForm] = useState({
    id: existingUser?.id || oauthProfile?.authUserId || `ih-${Date.now()}`,
    xHandle: existingUser?.xHandle || oauthProfile?.xHandle || '@vraj_indie',
    name: existingUser?.name || oauthProfile?.name || 'Vraj G.',
    avatar:
      existingUser?.avatar ||
      oauthProfile?.avatar ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80',
    saasName: existingUser?.saasName || '',
    saasUrl: existingUser?.saasUrl || 'https://',
    oneLiner: existingUser?.oneLiner || '',
    targetAudience: existingUser?.targetAudience || 'Indie Hackers & SaaS Founders',
    category: existingUser?.category || 'AI',
    mrrBracket: existingUser?.mrrBracket || 'Building / Beta',
    verifiedMrr: existingUser?.verifiedMrr ?? true,
    logoText: existingUser?.logoText || '',
    logoBg: existingUser?.logoBg || '#0066ff',
    cityIndex: 0, // Defaults to Surat, India
    cabinStyle: existingUser?.cabinStyle || 'glass-loft',
    deskRig: existingUser?.deskRig || 'ultrawide-command',
    techStackInput: (existingUser?.techStack || ['React', 'Three.js', 'Supabase', 'Stripe']).join(', '),
    deskAccessoriesInput: (
      existingUser?.deskAccessories || [
        '16" MacBook Pro',
        '49" Ultrawide Monitor',
        'Keychron Mechanical',
        'Espresso Mug',
      ]
    ).join(', '),
    lookingFor: existingUser?.lookingFor || 'Early adopters & fellow indie hackers on X',
    codingNow: true,
  });

  // Sync OAuth profile when returning from X.com OAuth redirect
  useEffect(() => {
    if (oauthProfile) {
      setForm((prev) => ({
        ...prev,
        id: oauthProfile.authUserId || prev.id,
        xHandle: oauthProfile.xHandle || prev.xHandle,
        name: oauthProfile.name || prev.name,
        avatar: oauthProfile.avatar || prev.avatar,
      }));
      setStep(2);
    }
  }, [oauthProfile]);

  if (!isOpen) return null;

  const selectedCity = GLOBAL_CITIES[form.cityIndex] || GLOBAL_CITIES[0];

  const previewHacker = {
    ...form,
    saasName: form.saasName || 'YourSaaS',
    logoText:
      form.logoText ||
      (form.saasName ? form.saasName.slice(0, 2).toUpperCase() : 'YS'),
    city: selectedCity.city,
    country: selectedCity.country,
    lat: selectedCity.lat,
    lng: selectedCity.lng,
  };

  const handleXConnect = async () => {
    setIsConnectingX(true);
    const res = await signInWithXAccount(form.xHandle);
    setIsConnectingX(false);
    if (!res.redirected && res.profile) {
      setForm((prev) => ({
        ...prev,
        xHandle: res.profile.xHandle,
        name: res.profile.name || prev.name,
        avatar: res.profile.avatar || prev.avatar,
      }));
      setStep(2);
    }
  };

  const handleFinalSubmit = (e) => {
    e.preventDefault();
    const cleanHandle = form.xHandle.startsWith('@')
      ? form.xHandle
      : `@${form.xHandle}`;
    const newCabin = {
      id: form.id,
      username: cleanHandle.replace('@', ''),
      name: form.name || 'Indie Founder',
      xHandle: cleanHandle,
      xUrl: `https://x.com/${cleanHandle.replace('@', '')}`,
      avatar: form.avatar,
      city: selectedCity.city,
      country: selectedCity.country,
      // Add slight coordinate offset so multiple cabins in the same city sit side-by-side
      lat: selectedCity.lat + (Math.random() - 0.5) * 0.8,
      lng: selectedCity.lng + (Math.random() - 0.5) * 0.8,
      saasName: form.saasName.trim() || 'IndieSaaS',
      saasUrl: form.saasUrl.startsWith('http')
        ? form.saasUrl
        : `https://${form.saasUrl}`,
      oneLiner:
        form.oneLiner.trim() ||
        'Helping indie hackers ship faster and grow recurring revenue.',
      targetAudience: form.targetAudience.trim() || 'Indie Hackers & Developers',
      category: form.category,
      logoText:
        form.logoText.trim().toUpperCase() ||
        (form.saasName ? form.saasName.slice(0, 2).toUpperCase() : 'IS'),
      logoBg: form.logoBg,
      logoFg: '#ffffff',
      mrrBracket: form.mrrBracket,
      verifiedMrr: form.verifiedMrr,
      featured: true,
      codingNow: form.codingNow,
      upvotes: existingUser?.upvotes || 1,
      cabinStyle: form.cabinStyle,
      deskRig: form.deskRig,
      techStack: form.techStackInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      deskAccessories: form.deskAccessoriesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      lookingFor: form.lookingFor,
      guestbook: existingUser?.guestbook || [],
    };

    onSaveCabin(newCabin);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(20, 20, 20, 0.48)',
        backdropFilter: 'blur(6px)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="surface-card clean-scroll"
        style={{
          width: '980px',
          maxWidth: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
          padding: '0',
          overflow: 'hidden',
        }}
      >
        {/* LEFT PANEL: Mobbin ex-auth-form-card (#f3f3f3 soft canvas) */}
        <div
          style={{
            backgroundColor: '#f3f3f3',
            padding: '36px 32px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '24px',
          }}
        >
          <div>
            {/* Step Progress Pills */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[1, 2, 3].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStep(s)}
                    className="btn-pill-soft"
                    style={{
                      height: '28px',
                      padding: '0 12px',
                      fontSize: '12px',
                      backgroundColor: step === s ? '#141414' : '#ffffff',
                      color: step === s ? '#ffffff' : '#707070',
                    }}
                  >
                    Step {s}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-pill-soft"
                style={{ backgroundColor: '#ffffff', width: '32px', height: '32px', padding: 0 }}
              >
                ✕
              </button>
            </div>

            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h2 className="type-h3">Claim your cabin on the globe.</h2>
                <p className="type-body-lg" style={{ fontSize: '17px', color: '#707070' }}>
                  Connect your X.com account to sync your founder identity and drop your 3D startup cabin on the world map.
                </p>

                <div
                  className="surface-card"
                  style={{
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    marginTop: '8px',
                  }}
                >
                  <label className="type-label" style={{ color: '#141414' }}>
                    YOUR X.COM (TWITTER) HANDLE
                  </label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="@your_x_handle"
                    value={form.xHandle}
                    onChange={(e) => setForm({ ...form, xHandle: e.target.value })}
                  />

                  <label className="type-label" style={{ color: '#141414' }}>
                    FOUNDER DISPLAY NAME
                  </label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. Vraj G."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />

                  <button
                    type="button"
                    onClick={handleXConnect}
                    className="btn-primary"
                    style={{ width: '100%', height: '46px', marginTop: '4px' }}
                  >
                    {isConnectingX ? 'Connecting X.com (OAuth 2.0)...' : 'Continue with X.com →'}
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h2 className="type-h3">Your SaaS rooftop board.</h2>
                <p className="type-body-sm" style={{ color: '#707070' }}>
                  Every cabin features an elevated rooftop billboard displaying your SaaS squircle logo, product name, and pitch.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="type-label">SAAS PRODUCT NAME *</label>
                    <input
                      type="text"
                      className="text-input"
                      style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                      placeholder="e.g. ArgonCloud"
                      value={form.saasName}
                      onChange={(e) => setForm({ ...form, saasName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="type-label">PRODUCT URL *</label>
                    <input
                      type="text"
                      className="text-input"
                      style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                      placeholder="https://yourproduct.com"
                      value={form.saasUrl}
                      onChange={(e) => setForm({ ...form, saasUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="type-label">ONE-LINE SUMMARY OF WHAT YOU ARE BUILDING *</label>
                  <input
                    type="text"
                    className="text-input"
                    style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                    placeholder="e.g. Automated changelog & feedback widget for solo founders."
                    value={form.oneLiner}
                    onChange={(e) => setForm({ ...form, oneLiner: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="type-label">TARGET AUDIENCE</label>
                    <input
                      type="text"
                      className="text-input"
                      style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                      placeholder="e.g. SaaS Founders, Developers"
                      value={form.targetAudience}
                      onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="type-label">CATEGORY & STAGE / MRR</label>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                      <select
                        className="text-input"
                        style={{ backgroundColor: '#ffffff', padding: '10px' }}
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                      >
                        <option value="AI">AI</option>
                        <option value="DevTools">DevTools</option>
                        <option value="Design">Design</option>
                        <option value="B2B SaaS">B2B SaaS</option>
                        <option value="Community">Community</option>
                      </select>
                      <input
                        type="text"
                        className="text-input"
                        style={{ backgroundColor: '#ffffff', padding: '10px' }}
                        placeholder="$2.5k MRR"
                        value={form.mrrBracket}
                        onChange={(e) => setForm({ ...form, mrrBracket: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Squircle Logo Customizer */}
                <div>
                  <label className="type-label">SQUIRCLE LOGO INITIALS & BRAND COLOR</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                    <input
                      type="text"
                      maxLength={3}
                      className="text-input"
                      style={{ width: '76px', backgroundColor: '#ffffff', textAlign: 'center', fontWeight: 600 }}
                      placeholder="AC"
                      value={form.logoText}
                      onChange={(e) => setForm({ ...form, logoText: e.target.value })}
                    />
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {LOGO_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setForm({ ...form, logoBg: c })}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '9999px',
                            backgroundColor: c,
                            border: form.logoBg === c ? '3px solid #141414' : '1px solid #e0e0e0',
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                  <button type="button" onClick={() => setStep(1)} className="btn-outline">
                    ← Back
                  </button>
                  <button type="button" onClick={() => setStep(3)} className="btn-primary">
                    Customize 3D Cabin & Location →
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleFinalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h2 className="type-h3">Design your 3D cabin setup.</h2>

                <div>
                  <label className="type-label">CITY & COUNTRY (3D GLOBE COORDINATES)</label>
                  <select
                    className="text-input"
                    style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                    value={form.cityIndex}
                    onChange={(e) => setForm({ ...form, cityIndex: Number(e.target.value) })}
                  >
                    {GLOBAL_CITIES.map((loc, idx) => (
                      <option key={`${loc.city}-${loc.country}`} value={idx}>
                        📍 {loc.city}, {loc.country} ({loc.lat.toFixed(2)}°, {loc.lng.toFixed(2)}°)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="type-label">CABIN ARCHITECTURE</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                    {CABIN_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setForm({ ...form, cabinStyle: style.id })}
                        className="surface-card"
                        style={{
                          padding: '10px 12px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderRadius: '16px',
                          borderColor: form.cabinStyle === style.id ? '#141414' : '#e0e0e0',
                          borderWidth: form.cabinStyle === style.id ? '2px' : '1px',
                        }}
                      >
                        <div className="type-label" style={{ color: '#141414' }}>
                          {style.name}
                        </div>
                        <div className="type-caption" style={{ color: '#707070', marginTop: '2px' }}>
                          {style.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="type-label">DESK & CODING RIG</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                    {DESK_RIGS.map((rig) => (
                      <button
                        key={rig.id}
                        type="button"
                        onClick={() => setForm({ ...form, deskRig: rig.id })}
                        className="surface-card"
                        style={{
                          padding: '10px 14px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderRadius: '16px',
                          borderColor: form.deskRig === rig.id ? '#141414' : '#e0e0e0',
                          borderWidth: form.deskRig === rig.id ? '2px' : '1px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div className="type-label">{rig.name}</div>
                          <div className="type-caption" style={{ color: '#707070' }}>
                            {rig.description}
                          </div>
                        </div>
                        <span className="badge-neutral">{rig.monitors}x Display</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="type-label">TECH STACK (COMMA SEPARATED)</label>
                    <input
                      type="text"
                      className="text-input"
                      style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                      value={form.techStackInput}
                      onChange={(e) => setForm({ ...form, techStackInput: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="type-label">ASK ME ABOUT / LOOKING FOR</label>
                    <input
                      type="text"
                      className="text-input"
                      style={{ backgroundColor: '#ffffff', marginTop: '4px' }}
                      value={form.lookingFor}
                      onChange={(e) => setForm({ ...form, lookingFor: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                  <button type="button" onClick={() => setStep(2)} className="btn-outline">
                    ← Back
                  </button>
                  <button type="submit" className="btn-primary">
                    Launch 3D Cabin on Map →
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="type-caption" style={{ color: '#707070' }}>
            Built with Mobbin gallery-white monochrome architecture. Your SaaS logo & 3D cabin supply all visual chroma.
          </div>
        </div>

        {/* RIGHT PANEL: Live Interactive 3D Cabin & Rooftop Billboard Preview */}
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '36px 32px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '20px',
            borderLeft: '1px solid #f0f0f0',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span className="type-label" style={{ color: '#707070' }}>
                LIVE 3D CABIN & BILLBOARD PREVIEW
              </span>
              <span className="badge-popular">Interactive 3D</span>
            </div>

            {/* Live 3D Cabin Cut-Away WebGL Canvas */}
            <CabinPreview3D hacker={previewHacker} height={290} />

            {/* Live Preview of Rooftop Billboard Card */}
            <div
              className="surface-card-soft"
              style={{
                marginTop: '18px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span
                  className="app-icon-squircle"
                  style={{
                    width: '48px',
                    height: '48px',
                    backgroundColor: previewHacker.logoBg,
                    color: '#ffffff',
                    fontSize: '18px',
                  }}
                >
                  {previewHacker.logoText}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="type-h4" style={{ fontSize: '20px' }}>
                      {previewHacker.saasName}.
                    </span>
                    <span className="badge-popular">{previewHacker.mrrBracket}</span>
                  </div>
                  <div className="type-body-sm" style={{ color: '#707070', marginTop: '2px' }}>
                    {previewHacker.oneLiner || 'Your one-line SaaS summary will appear here.'}
                  </div>
                </div>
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
                    src={previewHacker.avatar}
                    alt={previewHacker.name}
                    className="founder-portrait"
                    style={{ width: '28px', height: '28px', borderRadius: '9999px' }}
                  />
                  <span className="type-label">{previewHacker.name}</span>
                  <span className="type-caption" style={{ color: '#707070' }}>
                    {previewHacker.xHandle}
                  </span>
                </div>
                <span className="type-caption" style={{ color: '#141414', fontWeight: 600 }}>
                  📍 {previewHacker.city}, {previewHacker.country}
                </span>
              </div>
            </div>
          </div>

          <div
            className="surface-card-inverse"
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div className="type-label" style={{ color: '#ffffff' }}>
                Direct X.com Social Graph.
              </div>
              <div className="type-caption" style={{ color: '#adadad' }}>
                Visitors can 1-click connect with {previewHacker.xHandle} or visit your SaaS.
              </div>
            </div>
            <span className="badge-popular">Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
}
