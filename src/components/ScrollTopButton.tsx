import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ScrollTopButton() {
  const { pathname } = useLocation();
  const { lang } = useApp();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      setShow(window.scrollY > 400);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  if (pathname.startsWith('/admin')) return null;

  // Naik di atas menu bawah (HP) atau bar kontak halaman detail (HP dan tablet)
  const position = pathname.startsWith('/properti/') ? 'bottom-20 lg:bottom-6' : 'bottom-[4.5rem] md:bottom-6';

  const goTop = () => {
    const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={goTop}
      aria-label={lang === 'id' ? 'Kembali ke atas' : 'Back to top'}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      className={`no-print fixed right-4 md:right-6 ${position} z-30 w-11 h-11 flex items-center justify-center rounded-full bg-forest text-cream shadow-lg hover:bg-clay transition-all duration-300 ${
        show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}
