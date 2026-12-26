import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  SlidersHorizontal,
  Menu,
  X,
  Moon,
  Sun,
  BookOpen,
  Lock,
} from 'lucide-react';

function BrandMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="32"
      height="32"
      fill="none"
      className="brand-mark"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <rect x="6.5" y="7" width="19" height="18" rx="2" fill="#FFFFFF" />
      <rect x="8.5" y="9" width="15" height="11" rx="1" fill="#FAF7F2" stroke="#E5DED4" strokeWidth="0.75" />
      <circle cx="12.5" cy="12.75" r="1.4" fill="#6B7B6B" />
      <path
        d="M9.2 19L13.2 15L16.2 18L18.8 15.5L22.8 19"
        stroke="#6B7B6B"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Header({
  d,
  activeView,
  onNavigate,
  isUnlocked,
  onOpenUpload,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  textSize,
  onChangeTextSize,
  onOpenGuide,
  onLock,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const settingsRef = useRef(null);

  useEffect(() => {
    if (!settingsOpen && !drawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setDrawerOpen(false);
      }
    };
    const onPointerDown = (e) => {
      if (settingsOpen && settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [settingsOpen, drawerOpen]);

  const navItems = [
    { id: 'home', label: d.navHome },
    { id: 'albums', label: d.navAlbums },
    { id: 'people', label: d.navPeople },
    { id: 'decades', label: d.navDecades },
  ];

  const textSizes = [
    { value: 'small', short: 'A-', label: d.textSmall },
    { value: 'normal', short: 'A', label: d.textNormal },
    { value: 'large', short: 'A+', label: d.textLarge },
  ];

  const handleNavClick = (viewId) => {
    onNavigate(viewId);
    setDrawerOpen(false);
  };

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={() => handleNavClick('home')}
            aria-label="OmaOpa"
          >
            <BrandMark />
            <span className="brand-name">OmaOpa</span>
          </button>

          {isUnlocked && (
            <nav className="desktop-nav" aria-label={lang === 'id' ? 'Navigasi utama' : 'Main navigation'}>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="nav-btn"
                  aria-current={activeView === item.id ? 'page' : undefined}
                  onClick={() => handleNavClick(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}

          <div className="header-actions">
            {isUnlocked && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm header-cta-full"
                  onClick={onOpenUpload}
                >
                  <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>{d.uploadCta}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-icon header-cta-compact"
                  onClick={onOpenUpload}
                  aria-label={d.uploadCta}
                >
                  <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </>
            )}

            {/* Desktop settings popover */}
            <div className="settings-anchor" ref={settingsRef}>
              <button
                type="button"
                className="btn btn-quiet btn-icon settings-btn-desktop"
                aria-expanded={settingsOpen}
                aria-controls="display-settings-popover"
                aria-label={d.settingsLabel}
                onClick={() => setSettingsOpen((prev) => !prev)}
              >
                <SlidersHorizontal size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>

              {settingsOpen && (
                <div id="display-settings-popover" className="settings-popover" role="region" aria-label={d.settingsLabel}>
                  <div className="popover-row">
                    <span className="popover-label">{d.textSizeLabel}</span>
                    <div className="segmented" role="group" aria-label={d.textSizeLabel}>
                      {textSizes.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="segmented-btn"
                          aria-pressed={textSize === opt.value}
                          aria-label={`${d.textSizeLabel}: ${opt.label}`}
                          onClick={() => onChangeTextSize(opt.value)}
                        >
                          {opt.short}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="popover-row">
                    <span className="popover-label">{d.themeLabel}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={onToggleTheme}
                    >
                      {theme === 'dark' ? (
                        <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
                      )}
                      <span>{theme === 'dark' ? d.themeLight : d.themeDark}</span>
                    </button>
                  </div>

                  <div className="popover-row">
                    <span className="popover-label">{d.langLabel}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={onToggleLang}
                    >
                      <span>{lang === 'id' ? 'ID / EN' : 'EN / ID'}</span>
                    </button>
                  </div>

                  {isUnlocked && (
                    <>
                      <div className="popover-divider" />
                      <div className="popover-actions">
                        <button
                          type="button"
                          className="btn btn-quiet btn-sm btn-full"
                          onClick={() => {
                            setSettingsOpen(false);
                            onOpenGuide();
                          }}
                        >
                          <BookOpen size={16} strokeWidth={1.5} aria-hidden="true" />
                          <span>{d.guide}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet btn-sm btn-full"
                          onClick={() => {
                            setSettingsOpen(false);
                            onLock();
                          }}
                        >
                          <Lock size={16} strokeWidth={1.5} aria-hidden="true" />
                          <span>{d.lock}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Mobile menu trigger */}
            <button
              type="button"
              className="btn btn-secondary btn-sm menu-btn-mobile"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setDrawerOpen((prev) => !prev)}
            >
              {drawerOpen ? (
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{drawerOpen ? d.closeMenu : d.menu}</span>
            </button>
          </div>
        </div>
      </div>

      {drawerOpen && (
        <div id="mobile-nav-drawer" className="mobile-drawer">
          <div className="container">
            {isUnlocked && (
              <>
                <div className="mobile-nav-list">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="nav-btn mobile-nav-item"
                      aria-current={activeView === item.id ? 'page' : undefined}
                      onClick={() => handleNavClick(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  style={{ marginBottom: 16 }}
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenUpload();
                  }}
                >
                  <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>{d.uploadCta}</span>
                </button>
              </>
            )}

            <div className="mobile-drawer-section">
              <div className="popover-row">
                <span className="popover-label">{d.textSizeLabel}</span>
                <div className="segmented" role="group" aria-label={d.textSizeLabel}>
                  {textSizes.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className="segmented-btn"
                      aria-pressed={textSize === opt.value}
                      onClick={() => onChangeTextSize(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="popover-row">
                <span className="popover-label">{d.themeLabel} / {d.langLabel}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={onToggleLang}
                  >
                    {lang === 'id' ? 'ID / EN' : 'EN / ID'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={onToggleTheme}
                  >
                    {theme === 'dark' ? (
                      <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>{theme === 'dark' ? d.themeLight : d.themeDark}</span>
                  </button>
                </div>
              </div>

              {isUnlocked && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenGuide();
                    }}
                  >
                    <BookOpen size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>{d.guide}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={() => {
                      setDrawerOpen(false);
                      onLock();
                    }}
                  >
                    <Lock size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>{d.lock}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
