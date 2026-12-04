import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizeWhatsAppNumber } from '../utils/formatters';

export function Header() {
  const { t, siteSettings, lang, setLang, favorites } = useApp();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/properti') return location.pathname === '/properti';
    return location.pathname.startsWith(path);
  };

  const whatsappHref = `https://wa.me/${normalizeWhatsAppNumber(
    siteSettings.whatsapp_number
  )}?text=${encodeURIComponent(
    lang === 'id'
      ? `Halo ${siteSettings.site_name}, saya ingin berkonsultasi mengenai properti.`
      : `Hello ${siteSettings.site_name}, I would like to inquire about your properties.`
  )}`;

  return (
    <header className="sticky top-0 z-40 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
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

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link
            to="/properti"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/properti')
                ? 'text-forest border-clay font-semibold'
                : 'border-transparent hover:text-forest'
            }`}
          >
            {t.nav.listings}
          </Link>
          <Link
            to="/dijual"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/dijual')
                ? 'text-forest border-clay font-semibold'
                : 'border-transparent hover:text-forest'
            }`}
          >
            {t.nav.forSale}
          </Link>
          <Link
            to="/disewa"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/disewa')
                ? 'text-forest border-clay font-semibold'
                : 'border-transparent hover:text-forest'
            }`}
          >
            {t.nav.forRent}
          </Link>
          <Link
            to="/survey"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/survey')
                ? 'text-forest border-clay font-semibold'
                : 'border-transparent hover:text-forest'
            }`}
          >
            Survey
          </Link>
          <Link
            to="/favorit"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/favorit')
                ? 'text-forest border-clay font-semibold'
                : 'border-transparent hover:text-forest'
            }`}
          >
            {t.nav.favorites}
            {favorites.length > 0 ? (
              <span className="ml-1.5 text-xs font-mono-num text-clay">
                ({favorites.length})
              </span>
            ) : null}
          </Link>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-clay hover:bg-clay-dark rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.contact}
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-forest rounded-lg hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2 shadow-lg">
          <Link
            to="/properti"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.listings}
          </Link>
          <Link
            to="/dijual"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.forSale}
          </Link>
          <Link
            to="/disewa"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.forRent}
          </Link>
          <Link
            to="/survey"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Survey bareng Isal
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
