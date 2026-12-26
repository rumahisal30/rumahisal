import { Link, useLocation } from 'react-router-dom';
import { Building2, Heart, Home, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizeWhatsAppNumber } from '../utils/formatters';

export function MobileBottomNav() {
  const location = useLocation();
  const { t, favorites, siteSettings, lang } = useApp();

  // Hide on detail page (replaced by sticky WhatsApp/Call bar) and admin routes
  if (
    location.pathname.startsWith('/properti/') ||
    location.pathname.startsWith('/admin')
  ) {
    return null;
  }

  const isHome = location.pathname === '/';
  const isListings =
    location.pathname === '/properti' ||
    location.pathname.startsWith('/dijual') ||
    location.pathname.startsWith('/disewa');
  const isFav = location.pathname === '/favorit';

  const whatsappHref = `https://wa.me/${normalizeWhatsAppNumber(
    siteSettings.whatsapp_number
  )}?text=${encodeURIComponent(
    lang === 'id'
      ? `Halo ${siteSettings.site_name}, saya ingin berkonsultasi mengenai properti.`
      : `Hello ${siteSettings.site_name}, I would like to inquire about your properties.`
  )}`;

  return (
    <nav
      aria-label="Navigasi seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center"
    >
      <Link
        to="/"
        className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
          isHome ? 'text-clay' : 'text-slate-600'
        }`}
      >
        <Home className="w-5 h-5" />
        <span className="mt-0.5">{t.nav.home}</span>
      </Link>
      <Link
        to="/properti"
        className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
          isListings ? 'text-clay' : 'text-slate-600'
        }`}
      >
        <Building2 className="w-5 h-5" />
        <span className="mt-0.5">{t.nav.listings}</span>
      </Link>
      <Link
        to="/favorit"
        className={`relative flex flex-col items-center justify-center h-full text-[11px] font-medium ${
          isFav ? 'text-clay' : 'text-slate-600'
        }`}
      >
        <Heart className="w-5 h-5" />
        <span className="mt-0.5">
          {t.nav.favorites}
          {favorites.length > 0 ? ` (${favorites.length})` : ''}
        </span>
      </Link>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat WhatsApp"
        className="flex flex-col items-center justify-center h-full text-[11px] font-medium text-forest"
      >
        <MessageCircle className="w-5 h-5 text-clay" />
        <span className="mt-0.5">Chat</span>
      </a>
    </nav>
  );
}
