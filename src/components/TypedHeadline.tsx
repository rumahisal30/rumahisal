import { useEffect, useMemo, useState } from 'react';
import { BRAND } from '../data/brand';

type Segment = { text: string; className?: string } | 'br';

const CHAR_MS = 55; // kecepatan ketik per huruf
const LINE_PAUSE_MS = 240; // jeda singkat di pergantian baris
const FALLBACK_START_MS = 4000; // pengaman kalau sinyal "pembuka selesai" tidak pernah datang

// Cukup mengetik sekali per kunjungan: pindah halaman lalu kembali ke beranda langsung menampilkan teks utuh.
let hasTyped = false;

/**
 * Judul hero yang diketik huruf per huruf dengan kursor berkedip (seperti di referensi).
 * Teks utuh tetap ada di DOM (untuk pembaca layar dan mesin pencari) dan ruangnya dipesan dari awal,
 * jadi tidak ada layout yang melompat saat mengetik.
 */
export function TypedHeadline() {
  const segments = useMemo<Segment[]>(
    () => [
      { text: BRAND.headline },
      'br',
      { text: `${BRAND.headlineLead} ` },
      { text: BRAND.headlineAccent, className: 'italic text-clay' },
    ],
    []
  );
  const total = segments.reduce((n, s) => n + (s === 'br' ? 0 : s.text.length), 0);
  const firstLine = typeof segments[0] === 'object' ? segments[0].text.length : 0;

  const reduced =
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const forced = typeof window !== 'undefined' && /[?&]intro=1(&|$)/.test(window.location.search);
  const skip = reduced || (hasTyped && !forced);

  const [typed, setTyped] = useState(skip ? total : 0);

  useEffect(() => {
    if (skip) return;
    let timer: ReturnType<typeof setTimeout>;
    let started = false;
    let cancelled = false;

    const step = (count: number) => {
      if (cancelled) return;
      setTyped(count);
      if (count >= total) {
        hasTyped = true;
        return;
      }
      timer = setTimeout(() => step(count + 1), count === firstLine ? LINE_PAUSE_MS + CHAR_MS : CHAR_MS);
    };
    const start = () => {
      if (started) return;
      started = true;
      timer = setTimeout(() => step(1), 250);
    };

    // Mulai setelah animasi pembuka (rumah) selesai atau dilewati
    if (window.__rnDone) start();
    window.addEventListener('rn-done', start);
    const fallback = setTimeout(start, FALLBACK_START_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(fallback);
      window.removeEventListener('rn-done', start);
    };
  }, [skip, total, firstLine]);

  // Susun bagian teks yang sudah "diketik"
  let left = typed;
  const visible = segments.map((s, i) => {
    // Pergantian baris baru muncul setelah baris pertama selesai, supaya kursor tidak melompat ke bawah lebih awal
    if (s === 'br') return typed >= firstLine ? <br key={i} /> : null;
    const part = s.text.slice(0, Math.max(0, left));
    left -= s.text.length;
    return s.className ? (
      <span key={i} className={s.className}>
        {part}
      </span>
    ) : (
      part
    );
  });

  const full = segments.map((s, i) =>
    s === 'br' ? (
      <br key={i} />
    ) : s.className ? (
      <span key={i} className={s.className}>
        {s.text}
      </span>
    ) : (
      s.text
    )
  );

  return (
    <h1 className="grid text-5xl sm:text-6xl lg:text-7xl text-forest leading-[1.02] tracking-tight">
      {/* Teks lengkap untuk pembaca layar dan mesin pencari */}
      <span className="sr-only">
        {BRAND.headline} {BRAND.headlineLead} {BRAND.headlineAccent}
      </span>
      {/* Memesan ruang supaya tinggi judul tetap dari awal */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {full}
      </span>
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {visible}
        {!reduced && <span className="type-caret" />}
      </span>
    </h1>
  );
}
