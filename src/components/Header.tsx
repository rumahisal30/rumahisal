import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizeWhatsAppNumber } from '../utils/formatters';

export function Header() {
  const { t, siteSettings, lang, setLang, favorites } = useApp();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  const tools = [
    { to: '/kuis', label: t.nav.quiz },
    { to: '/mampu', label: t.nav.afford },
    { to: '/bandingkan', label: t.nav.compare },
  ];

  // Dropdown dan menu seluler tertutup setiap pindah halaman
  useEffect(() => {
    setToolsOpen(false);
    setMobileMenuOpen(false);
  }, [location.key]);

  // Dropdown tertutup saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!toolsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!toolsRef.current?.contains(e.target as Node)) setToolsOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [toolsOpen]);

  // Di beranda, menu atas baru muncul setelah halaman di-scroll supaya hero bersih di awal.
  const isHome = location.pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [keyboardReveal, setKeyboardReveal] = useState(false);
  const visible = !isHome || scrolled || keyboardReveal;

  useEffect(() => {
    if (!isHome) {
      setScrolled(false);
      setKeyboardReveal(false);
      return;
    }
    let ticking = false;
    const update = () => {
      setScrolled(window.scrollY > 120);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    // Pengguna keyboard tidak bisa "menscroll" ke menu, jadi tombol Tab memunculkannya
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') setKeyboardReveal(true);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, [isHome]);

  // Menu seluler yang terbuka ikut tertutup saat header menghilang
  useEffect(() => {
    if (!visible) {
      setMobileMenuOpen(false);
      setToolsOpen(false);
    }
  }, [visible]);

  const isActive = (path: string) => {
    if (path === '/properti') return /^\/(properti|dijual|disewa)/.test(location.pathname);
    return location.pathname.startsWith(path);
  };

  const navClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
      active ? 'text-forest border-clay font-semibold' : 'border-transparent hover:text-forest'
    }`;

  const whatsappHref = `https://wa.me/${normalizeWhatsAppNumber(
    siteSettings.whatsapp_number
  )}?text=${encodeURIComponent(
    lang === 'id'
      ? `Halo ${siteSettings.site_name}, saya ingin berkonsultasi mengenai properti.`
      : `Hello ${siteSettings.site_name}, I would like to inquire about your properties.`
  )}`;

  return (
    <header
      className={`${
        isHome ? 'fixed inset-x-0' : 'sticky'
      } top-0 z-40 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200`}
      style={
        isHome
          ? {
              transform: visible ? 'translateY(0)' : 'translateY(-100%)',
              visibility: visible ? 'visible' : 'hidden',
              transition: visible
                ? 'transform 0.25s ease'
                : 'transform 0.25s ease, visibility 0s linear 0.25s',
            }
          : undefined
      }
    >
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg md:text-xl font-extrabold tracking-tight text-forest whitespace-nowrap shrink-0"
        >
          {siteSettings.logo_url ? (
            <>
              <img
                src={siteSettings.logo_url}
                alt={siteSettings.site_name}
                className="h-7 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
              <span>{siteSettings.site_name || 'rumahisal.com'}</span>
            </>
          ) : (
            <img
              src="/logo-rumahisal.svg"
              alt={siteSettings.site_name || 'rumahisal.com'}
              className="h-8 md:h-9 w-auto"
              width={165}
              height={36}
            />
          )}
        </Link>

        {/* Zone 2: menu desktop (mulai lg supaya tidak sesak di tablet) */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link to="/properti" className={navClass(isActive('/properti'))}>
            {t.nav.listings}
          </Link>
          <div ref={toolsRef} className="relative">
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={toolsOpen}
              aria-controls="menu-alat"
              className={`inline-flex items-center gap-1 ${navClass(tools.some((x) => isActive(x.to)))}`}
            >
              {t.nav.tools}
              <ChevronDown className={`w-4 h-4 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
            </button>
            {toolsOpen && (
              <div id="menu-alat" className="absolute left-0 top-full mt-3 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {tools.map((x) => (
                  <Link
                    key={x.to}
                    to={x.to}
                    onClick={() => setToolsOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-slate-700 hover:bg-cream hover:text-forest"
                  >
                    {x.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link to="/survey" className={navClass(isActive('/survey'))}>
            {t.nav.survey}
          </Link>
          <Link to="/#cerita" className={navClass(false)}>
            {t.nav.story}
          </Link>
          <Link to="/favorit" className={navClass(isActive('/favorit'))}>
            {t.nav.favorites}
            {favorites.length > 0 ? (
              <span className="ml-1.5 text-xs font-mono-num text-clay">♡ {favorites.length}</span>
            ) : null}
          </Link>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-clay hover:bg-clay-dark rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.contact}
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-forest rounded-lg hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2 shadow-lg max-h-[calc(100dvh-7rem)] overflow-y-auto">
          <Link
            to="/properti"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.listings}
          </Link>
          <p className="px-3 pt-2 text-xs font-semibold text-slate-500">{t.nav.tools}</p>
          <Link
            to="/kuis"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] pl-6 pr-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.quiz}
          </Link>
          <Link
            to="/mampu"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] pl-6 pr-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.afford}
          </Link>
          <Link
            to="/bandingkan"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] pl-6 pr-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.compare}
          </Link>
          <Link
            to="/survey"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.survey}
          </Link>
          <Link
            to="/#cerita"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.story}
          </Link>
          <Link
            to="/favorit"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <span>{t.nav.favorites}</span>
            <span className="font-mono-num text-xs text-clay">{favorites.length}</span>
          </Link>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setLang('id')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  lang === 'id' ? 'bg-white text-forest shadow-sm' : 'text-slate-600'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  lang === 'en' ? 'bg-white text-forest shadow-sm' : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center px-4 text-xs font-semibold text-white bg-clay rounded-lg"
            >
              {t.nav.contact}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
