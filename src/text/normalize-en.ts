// Preparación del texto en inglés para la síntesis de voz.
//
// Las voces inglesas ya leen bien números, fechas y monedas, así que aquí solo
// resolvemos lo que suele sonar mal: abreviaturas, enlaces, números romanos en
// títulos y la puntuación que guía la entonación.

import { finishForSpeech } from './normalize';
import { parseRoman } from './numbers';

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Cardinal inglés (0–999), suficiente para capítulos y siglos. */
export function englishCardinal(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  const rest = n % 100;
  return `${ONES[Math.floor(n / 100)]} hundred${rest ? ` ${englishCardinal(rest)}` : ''}`;
}

const ABBREVIATIONS: [RegExp, string][] = [
  [/\be\.\s?g\.,?/gi, 'for example,'],
  [/\bi\.\s?e\.,?/gi, 'that is,'],
  [/\betc\.(?=\s*[a-z,;:)]|$)/g, 'et cetera,'],
  [/\betc\./g, 'et cetera.'],
  [/\bvs\.?(?=\s)/g, 'versus'],
  [/\bapprox\./gi, 'approximately'],
  [/\bMrs\.(?=\s)/g, 'Missus'],
  [/\bMr\.(?=\s)/g, 'Mister'],
  [/\bMs\.(?=\s)/g, 'Miz'],
  [/\bDr\.(?=\s+\p{Lu})/gu, 'Doctor'],
  [/\bProf\.(?=\s)/g, 'Professor'],
  [/\bSt\.(?=\s+\p{Lu})/gu, 'Saint'],
  [/\bNo\.(?=\s*\d)/g, 'number'],
  [/\bpp\.(?=\s*\d)/g, 'pages'],
  [/\bp\.(?=\s*\d)/g, 'page'],
  [/\b[Ff]ig\.(?=\s*\d)/g, 'figure'],
  [/\b[Cc]h\.(?=\s*\d)/g, 'chapter'],
  [/\b[Vv]ol\.(?=\s*\d)/g, 'volume'],
  [/\b[Ee]d\.(?=\s*\d)/g, 'edition'],
  [/\bU\.S\.A?\.(?=\s|$|,)/g, 'U S'],
];

const ROMAN_KEYWORDS = 'chapter|chapters|part|book|volume|act|scene|section|canto|appendix|lesson|unit|world war';

export function normalizeEnglish(input: string): string {
  let s = ` ${input} `;

  s = s.replace(/[\u00AD\u200B-\u200D\uFEFF]/g, '').replace(/[\u00A0\u2009\u202F]/g, ' ');

  s = s.replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, (url) => {
    const host = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];
    return ` link to ${host.replace(/\./g, ' dot ')} `;
  });
  s = s.replace(/\b([\w.+-]+)@([\w-]+(?:\.[\w-]+)+)\b/g, (_m, user: string, domain: string) =>
    ` ${user.replace(/\./g, ' dot ')} at ${domain.replace(/\./g, ' dot ')} `,
  );

  s = s.replace(/[*_`#]+/g, '').replace(/^\s*[•·▪◦‣●■□➢►-]\s+/, ' ');

  // "Chapter IV" → "Chapter four"; "Henry VIII" se deja (los motores suelen leerlo bien).
  s = s.replace(new RegExp(`\\b(${ROMAN_KEYWORDS})\\s+([IVXLCDM]+)\\b`, 'gi'), (m, kw: string, roman: string) => {
    const n = parseRoman(roman);
    return n && n < 1000 ? `${kw} ${englishCardinal(n)}` : m;
  });

  for (const [re, rep] of ABBREVIATIONS) s = s.replace(re, rep);

  // Rangos: "1990-2000" → "1990 to 2000"; "pages 4–7" → "4 to 7".
  s = s.replace(/(\d)\s?[–-]\s?(\d)/g, '$1 to $2');

  s = s
    .replace(/\s&\s/g, ' and ')
    .replace(/\band\/or\b/gi, 'and or')
    .replace(/\s\+\s/g, ' plus ')
    .replace(/\s=\s/g, ' equals ')
    .replace(/§\s?/g, 'section ')
    .replace(/\s\/\s/g, ', ');

  return finishForSpeech(s, 'en');
}
