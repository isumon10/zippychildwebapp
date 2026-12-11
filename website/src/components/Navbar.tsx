import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  Compass,
  ClipboardList,
  FileText,
  Home,
  Layers,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserCircle2,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from '../context/RouterContext';
import { formatNum } from '../data/translations';
import { SiteNavLink } from '../types/siteConfig';

function isExternalUrl(href: string) {
  return /^https?:\/\//i.test(href);
}

function getNavIcon(link: SiteNavLink) {
  if (link.iconKey === 'home' || link.href === '/') return Home;
  if (link.iconKey === 'books' || link.href.startsWith('/books')) return BookOpen;
  if (link.iconKey === 'series' || link.href.startsWith('/series')) return Layers;
  if (link.iconKey === 'blog' || link.href.startsWith('/blog')) return FileText;
  if (link.iconKey === 'activity' || link.href.startsWith('/activity-sheets')) return ClipboardList;
  return Compass;
}

export function Navbar() {
  const {
    language,
    setLanguage,
    bedtimeMode,
    toggleBedtimeMode,
    t,
    user,
    isAuthenticated,
    isAuthorizedAdmin,
    openAuthModal,
    logoutUser,
    shelf,
  } = useLanguage();
  const { effectiveSiteConfig } = useContent();
  const { pathname, navigate } = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!isAuthenticated) {
      setProfileMenuOpen(false);
    }
  }, [isAuthenticated]);

  const handleOpenMyShelf = () => {
    setProfileMenuOpen(false);
    navigate('/my-shelf');
  };

  const navLinks = effectiveSiteConfig.navigation.headerLinks
    .filter((link) => link.visible !== false)
    .map((link) => ({
    ...link,
    labelText: link.label[language] || link.label.en || link.href,
    icon: getNavIcon(link),
    external: isExternalUrl(link.href),
    }));
  const booksMenuLabel =
    navLinks.find((l) => l.href === '/books')?.labelText ||
    (language === 'bn' ? 'গল্পের বই' : 'Explore Books');

  const siteTitle =
    effectiveSiteConfig.branding.siteName[language] ||
    effectiveSiteConfig.branding.siteName.en ||
    'Zippy';
  const logoSrc = (effectiveSiteConfig.branding.logoUrl || '').trim();

  useEffect(() => {
    setLogoFailed(false);
  }, [logoSrc]);

  const isActive = (href: string) => {
    if (isExternalUrl(href)) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    external = false
  ) => {
    if (external) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          bedtimeMode
            ? 'border-b border-slate-700/70 bg-[var(--zippy-page-bg)]/95 backdrop-blur-xl'
            : scrolled
              ? 'border-b border-slate-900/10 bg-[var(--zippy-page-bg)]/95 backdrop-blur-xl shadow-[0_6px_24px_rgba(38,30,28,0.06)]'
              : 'border-b border-slate-900/5 bg-[var(--zippy-page-bg)]'
        }`}
      >
        <div className="mx-auto flex min-h-14 sm:min-h-16 max-w-6xl items-center justify-between gap-x-3 sm:gap-x-6 px-3.5 py-2 sm:px-6 lg:px-8">
          {/* Zone 1: Site Logo */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label={`${siteTitle} Home`}
            className="inline-flex items-center whitespace-nowrap shrink-0 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--zippy-primary)]"
          >
            {logoSrc && !logoFailed ? (
              <img
                src={logoSrc}
                alt={siteTitle}
                onError={() => setLogoFailed(true)}
                className="h-6 sm:h-8 w-auto object-contain"
              />
            ) : (
              <span className="inline-flex h-6 sm:h-8 items-center gap-1.5 rounded-lg border border-dashed border-[#331103]/25 dark:border-slate-500 bg-[#FFF3EB]/80 dark:bg-slate-800/80 px-2.5 text-sm sm:text-base font-bold text-[var(--zippy-text)]">
                <BookOpen className="h-4 w-4 text-[var(--zippy-primary)] shrink-0" aria-hidden="true" />
                <span>{siteTitle}</span>
              </span>
            )}
          </a>

          {/* Zone 2: Desktop Top Navigation Links (lg+ only; mobile & tablet use bottom dock) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex flex-wrap items-center gap-2 lg:gap-3"
          >
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <a
                  key={link.id}
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, link.href, link.external)}
                  className={`zippy-nav relative rounded-full px-3 py-1.5 text-[15px] sm:text-base font-medium whitespace-nowrap shrink-0 select-none touch-manipulation transition-all duration-150 active:scale-95 active:bg-[#FFE0D3] active:text-[#331103] dark:active:bg-[#FFC1A9]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                    active
                      ? 'text-[var(--zippy-primary)]'
                      : 'text-[var(--zippy-text)] hover:text-[var(--zippy-primary)]'
                  }`}
                >
                  {link.labelText}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-[var(--zippy-primary)]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Language Switch, Bedtime Toggle, & Login CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Interface language"
              className="inline-flex items-center rounded-full border border-slate-900/15 dark:border-slate-600 bg-white dark:bg-slate-800 p-0.5 shadow-xs"
            >
              <button
                type="button"
                lang="en"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`px-2.5 sm:px-3 py-1 text-[13px] sm:text-[15px] font-medium rounded-full whitespace-nowrap shrink-0 select-none touch-manipulation transition-all duration-150 active:scale-95 active:bg-[#FFC1A9] active:text-[#331103] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--zippy-primary)] ${
                  language === 'en'
                    ? 'bg-[#FFC1A9] text-[#331103]'
                    : 'text-[#331103] dark:text-slate-200 hover:text-[var(--zippy-primary)] dark:hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                lang="bn"
                onClick={() => setLanguage('bn')}
                aria-pressed={language === 'bn'}
                className={`px-2.5 sm:px-3 py-1 text-[13px] sm:text-[15px] font-medium rounded-full whitespace-nowrap shrink-0 select-none touch-manipulation transition-all duration-150 active:scale-95 active:bg-[#FFC1A9] active:text-[#331103] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--zippy-primary)] ${
                  language === 'bn'
                    ? 'bg-[#FFC1A9] text-[#331103]'
                    : 'text-[#331103] dark:text-slate-200 hover:text-[var(--zippy-primary)] dark:hover:text-white'
                }`}
              >
                বাংলা
              </button>
            </div>

            <button
              type="button"
              onClick={toggleBedtimeMode}
              aria-pressed={bedtimeMode}
              aria-label={t.nav.bedtimeLabel}
              title={t.nav.bedtimeLabel}
              className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 select-none touch-manipulation transition-all duration-150 active:scale-95 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                bedtimeMode
                  ? 'border-amber-300/50 bg-slate-800 text-amber-300 hover:bg-slate-700 active:bg-[#FFC1A9]/25'
                  : 'border-[#331103]/20 bg-white text-[#331103] hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] active:bg-[#FFC1A9] active:border-[var(--zippy-primary)] active:text-[#331103]'
              }`}
            >
              {bedtimeMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated && user ? (
              <div ref={profileMenuRef} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={
                    language === 'bn'
                      ? `${user.name} প্রোফাইল ও মাই শেলফ মেনু`
                      : `${user.name} account and My Shelf menu`
                  }
                  className={`inline-flex items-center gap-2 rounded-full border-2 p-1 sm:pl-1.5 sm:pr-3 sm:py-1 text-[15px] font-medium whitespace-nowrap shrink-0 cursor-pointer select-none touch-manipulation transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                    profileMenuOpen
                      ? 'border-[var(--zippy-primary)] bg-[#FFF5EE] text-[#331103] dark:bg-slate-800 dark:text-white'
                      : 'border-[var(--zippy-primary)]/35 bg-white dark:bg-slate-800 dark:border-slate-600 text-[#331103] dark:text-slate-100 hover:border-[var(--zippy-primary)]'
                  }`}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-7 w-7 rounded-full object-cover border border-[var(--zippy-primary)]/40"
                    />
                  ) : (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--zippy-btn-bg)] text-sm font-bold text-[var(--zippy-btn-text)]">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown
                    className={`hidden sm:inline h-3.5 w-3.5 text-[#331103]/65 dark:text-slate-300 transition-transform duration-150 ${
                      profileMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {/* Compact 4-Item Header Account Dropdown */}
                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label={language === 'bn' ? 'প্রোফাইল মেনু' : 'Account menu'}
                    className="absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl border border-[#331103]/12 dark:border-slate-700 bg-[var(--zippy-card-bg)] p-1.5 shadow-[0_14px_36px_rgba(51,17,3,0.14)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/profile');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-medium text-[var(--zippy-text)] hover:bg-[#FFF5EE] hover:text-[var(--zippy-primary)] dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--zippy-primary)]"
                    >
                      <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{language === 'bn' ? 'আমার প্রোফাইল' : 'My Profile'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleOpenMyShelf}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-medium text-[var(--zippy-text)] hover:bg-[#FFF5EE] hover:text-[var(--zippy-primary)] dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--zippy-primary)]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{language === 'bn' ? 'মাই শেলফ' : 'My Shelf'}</span>
                      </span>
                      <span className="text-[13px] font-semibold opacity-65 tabular-nums">
                        ({formatNum(shelf.length, language)}/{formatNum(10, language)})
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/books');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-medium text-[var(--zippy-text)] hover:bg-[#FFF5EE] hover:text-[var(--zippy-primary)] dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--zippy-primary)]"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{booksMenuLabel}</span>
                    </button>

                    {isAuthorizedAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/admin');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-semibold text-[#0D6E66] dark:text-teal-300 hover:bg-[#E6F4F3] dark:hover:bg-teal-950/50 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D6E66]"
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{language === 'bn' ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Dashboard'}</span>
                      </button>
                    )}

                    <div className="my-1 border-t border-[#331103]/10 dark:border-slate-700" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        logoutUser();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-medium text-[var(--zippy-text)] hover:bg-[#FFF5EE] hover:text-[var(--zippy-primary)] dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--zippy-primary)]"
                    >
                      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{language === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border-2 border-[#331103]/20 dark:border-slate-600 bg-[var(--zippy-sec-btn-bg)] px-4 py-2 text-[15px] font-medium text-[var(--zippy-sec-btn-text)] shadow-xs select-none touch-manipulation transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--zippy-primary)] hover:text-[var(--zippy-primary)] active:translate-y-0.5 active:scale-95 active:bg-[#FFC1A9] active:border-[var(--zippy-primary)] active:text-[#331103] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)]"
                >
                  <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.login}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex sm:hidden items-center gap-1 rounded-full bg-[var(--zippy-btn-bg)] px-3 py-1.5 text-[13px] font-medium text-[var(--zippy-btn-text)] shadow-[0_2px_0_0_rgba(0,0,0,0.22)] hover:bg-[var(--zippy-primary-hover)] select-none touch-manipulation transition-all duration-150 active:translate-y-0.5 active:scale-95 active:shadow-none active:bg-[#FFC1A9] whitespace-nowrap shrink-0"
                >
                  <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.login}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Fixed Bottom Navigation Bar (< lg) */}
      <nav
        aria-label={language === 'bn' ? 'মোবাইল ও ট্যাবলেট নেভিগেশন' : 'Mobile and tablet navigation'}
        className={`fixed inset-x-0 bottom-0 z-40 lg:hidden transition-colors duration-300 pb-[env(safe-area-inset-bottom)] ${
          bedtimeMode
            ? 'border-t border-slate-700/80 bg-[var(--zippy-page-bg)]/95 backdrop-blur-xl shadow-[0_-10px_28px_rgba(0,0,0,0.45)]'
            : 'border-t border-[#331103]/10 bg-[var(--zippy-page-bg)]/95 backdrop-blur-xl shadow-[0_-8px_28px_rgba(51,17,3,0.08)]'
        }`}
      >
        <div
          className="mx-auto grid max-w-xl items-stretch gap-1 px-2 py-1.5 sm:px-6 sm:py-2"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(5, navLinks.length))}, minmax(0, 1fr))` }}
        >
          {navLinks.slice(0, 5).map((link) => {
            const active = isActive(link.href);
            const Icon = link.icon;
            return (
              <a
                key={link.id}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, link.href, link.external)}
                className={`zippy-nav group flex min-h-[54px] sm:min-h-[58px] flex-col items-center justify-center gap-0.5 sm:gap-1 rounded-2xl px-1 py-1 text-center select-none touch-manipulation transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--zippy-primary)] ${
                  active
                    ? 'text-[var(--zippy-primary)]'
                    : 'text-[var(--zippy-text)]/80 hover:text-[var(--zippy-primary)]'
                }`}
              >
                <span
                  className={`inline-flex h-7 w-12 sm:h-8 sm:w-14 items-center justify-center rounded-full transition-colors duration-150 ${
                    active
                      ? 'bg-[var(--zippy-primary)]/15 text-[var(--zippy-primary)]'
                      : 'bg-transparent group-hover:bg-[#331103]/5 dark:group-hover:bg-slate-800/70'
                  }`}
                >
                  <Icon
                    className="h-[18px] w-[18px] sm:h-5 sm:w-5"
                    strokeWidth={active ? 2.4 : 2}
                    aria-hidden="true"
                  />
                </span>
                <span className="max-w-full truncate text-[11px] sm:text-xs font-semibold leading-[1.4]">
                  {link.labelText}
                </span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
