import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { POPULAR_AREAS } from '../data/seedListings';
import { normalizeWhatsAppNumber } from '../utils/formatters';

export function Footer() {
  const { t, siteSettings, lang, setLang } = useApp();

  const socialLinks = [
    { label: 'Instagram', url: siteSettings.instagram_url },
    { label: 'Facebook', url: siteSettings.facebook_url },
    { label: 'YouTube', url: siteSettings.youtube_url },
    { label: 'TikTok', url: siteSettings.tiktok_url },
  ].filter((item) => item.url && item.url.startsWith('http'));

  return (
    <footer className="bg-[#0F2942] text-slate-200 border-t border-[#163A5F] pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-block" aria-label={siteSettings.site_name}>
              <img
                src="/logo-rumahisal-putih.svg"
                alt={siteSettings.site_name || 'rumahisal.com'}
                className="h-10 w-auto"
                width={184}
                height={40}
              />
            </Link>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
              {siteSettings.tagline}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <span className="text-xs text-slate-400">Bahasa:</span>
              <div className="inline-flex items-center p-0.5 bg-[#163A5F] rounded-lg">
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                    lang === 'id' ? 'bg-[#EA580C] text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                    lang === 'en' ? 'bg-[#EA580C] text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.footer.navigation}</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/properti" className="hover:text-white transition-colors">
                  {t.nav.listings}
                </Link>
              </li>
              <li>
                <Link to="/dijual" className="hover:text-white transition-colors">
                  {t.nav.forSale}
                </Link>
              </li>
              <li>
                <Link to="/disewa" className="hover:text-white transition-colors">
                  {t.nav.forRent}
                </Link>
              </li>
              <li>
                <Link to="/favorit" className="hover:text-white transition-colors">
                  {t.nav.favorites}
                </Link>
              </li>
              <li>
                <Link to="/privasi" className="hover:text-white transition-colors">
                  {t.footer.privacy}
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Areas SEO Links */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.footer.popularAreas}</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {POPULAR_AREAS.map((area) => (
                <li key={area.slug}>
                  <Link
                    to={`/${area.listingTypeSlug}/${area.propertyTypeSlug}/${area.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {area.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.footer.contact}</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                <span>{siteSettings.office_address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#EA580C] shrink-0" />
                <a
                  href={`tel:${siteSettings.phone_number.replace(/\s+/g, '')}`}
                  className="hover:text-white transition-colors font-mono-num"
                >
                  {siteSettings.phone_number}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#EA580C] shrink-0" />
                <a
                  href={`mailto:${siteSettings.email}`}
                  className="hover:text-white transition-colors"
                >
                  {siteSettings.email}
                </a>
              </li>
            </ul>

            {socialLinks.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline underline-offset-4 decoration-slate-500 hover:decoration-[#EA580C]"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#163A5F] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {siteSettings.site_name}. {t.footer.rights}
          </p>
          <div className="flex items-center gap-4">
            <a
              href={`https://wa.me/${normalizeWhatsAppNumber(siteSettings.whatsapp_number)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              WhatsApp
            </a>
            <span aria-hidden="true">·</span>
            <Link to="/privasi" className="hover:text-white transition-colors">
              {t.footer.privacy}
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/admin" className="hover:text-white transition-colors">
              {t.footer.adminLogin}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
