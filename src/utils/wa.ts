import { normalizeWhatsAppNumber } from './formatters';

export const waLink = (number: string, text: string) =>
  `https://wa.me/${normalizeWhatsAppNumber(number)}?text=${encodeURIComponent(text)}`;
