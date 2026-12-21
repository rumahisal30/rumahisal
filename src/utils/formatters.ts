import { FacingDirection, FurnishingType, RentPeriod } from '../types/property';

export function formatIDRCompact(amount: number, rentPeriod?: RentPeriod | null): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Hubungi Kami';

  let formatted = '';
  if (amount >= 1_000_000_000_000) {
    formatted = `Rp ${(amount / 1_000_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} T`;
  } else if (amount >= 1_000_000_000) {
    formatted = `Rp ${(amount / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  } else if (amount >= 1_000_000) {
    formatted = `Rp ${(amount / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Jt`;
  } else {
    formatted = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  if (rentPeriod) {
    return `${formatted} / ${rentPeriod === 'per bulan' ? 'bln' : 'thn'}`;
  }
  return formatted;
}

export function formatIDRFull(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function deslugifyCity(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const FACING_EN: Record<FacingDirection, string> = {
  Utara: 'North',
  'Timur Laut': 'Northeast',
  Timur: 'East',
  Tenggara: 'Southeast',
  Selatan: 'South',
  'Barat Daya': 'Southwest',
  Barat: 'West',
  'Barat Laut': 'Northwest',
};

/** Arah hadap dalam bahasa yang dipilih. Nilai tersimpan selalu bahasa Indonesia. */
export function formatFacing(facing: FacingDirection, lang: 'id' | 'en' = 'id'): string {
  return lang === 'en' ? FACING_EN[facing] ?? facing : facing;
}

export function formatFurnishing(furnishing: FurnishingType, lang: 'id' | 'en' = 'id'): string {
  if (lang === 'en') {
    if (furnishing === 'full') return 'Fully Furnished';
    if (furnishing === 'semi') return 'Semi-Furnished';
    return 'Unfurnished';
  }
  if (furnishing === 'full') return 'Full Furnished';
  if (furnishing === 'semi') return 'Semi Furnished';
  return 'Unfurnished';
}

export function extractYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    let videoId = '';
    if (parsed.hostname.includes('youtu.be')) {
      videoId = parsed.pathname.slice(1);
    } else if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1];
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1];
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
    }
    const cleanId = videoId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) return null;
    return `https://www.youtube-nocookie.com/embed/${cleanId}`;
  } catch {
    return null;
  }
}

export function normalizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return `62${digits}`;
}

export function calculateKPRMonthly(
  propertyPrice: number,
  downPaymentPercent: number,
  annualInterestRate: number,
  tenorYears: number
): {
  loanAmount: number;
  downPaymentAmount: number;
  monthlyInstallment: number;
  totalPayment: number;
  totalInterest: number;
} {
  const dp = Math.max(0, Math.min(90, downPaymentPercent));
  const downPaymentAmount = Math.round((propertyPrice * dp) / 100);
  const loanAmount = Math.max(0, propertyPrice - downPaymentAmount);
  const months = Math.max(1, tenorYears * 12);
  const monthlyRate = annualInterestRate / 100 / 12;

  if (loanAmount === 0) {
    return {
      loanAmount: 0,
      downPaymentAmount,
      monthlyInstallment: 0,
      totalPayment: 0,
      totalInterest: 0,
    };
  }

  let monthlyInstallment = 0;
  if (monthlyRate === 0) {
    monthlyInstallment = loanAmount / months;
  } else {
    const factor = Math.pow(1 + monthlyRate, months);
    monthlyInstallment = (loanAmount * (monthlyRate * factor)) / (factor - 1);
  }

  const roundedMonthly = Math.round(monthlyInstallment);
  const totalPayment = roundedMonthly * months;
  const totalInterest = Math.max(0, totalPayment - loanAmount);

  return {
    loanAmount,
    downPaymentAmount,
    monthlyInstallment: roundedMonthly,
    totalPayment,
    totalInterest,
  };
}
