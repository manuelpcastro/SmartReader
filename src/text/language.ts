// Idioma del documento: determina la normalización, la segmentación y las voces.

export type Lang = 'es' | 'en';

const STOPWORDS: Record<Lang, Set<string>> = {
  es: new Set([
    'el', 'la', 'los', 'las', 'de', 'del', 'que', 'y', 'en', 'un', 'una', 'por', 'con', 'para', 'es', 'se', 'no',
    'su', 'al', 'lo', 'como', 'más', 'pero', 'sus', 'le', 'ya', 'o', 'este', 'sí', 'porque', 'esta', 'entre',
    'cuando', 'muy', 'sin', 'sobre', 'también', 'me', 'hasta', 'hay', 'donde', 'quien', 'desde', 'todo', 'nos',
  ]),
  en: new Set([
    'the', 'of', 'and', 'to', 'in', 'is', 'that', 'it', 'was', 'for', 'on', 'are', 'as', 'with', 'his', 'they',
    'at', 'be', 'this', 'have', 'from', 'or', 'had', 'by', 'not', 'but', 'what', 'all', 'were', 'when', 'we',
    'there', 'can', 'an', 'your', 'which', 'their', 'said', 'if', 'do', 'will', 'each', 'about', 'how', 'she',
  ]),
};

/** Detecta español o inglés contando palabras frecuentes en una muestra del texto. */
export function detectLanguage(text: string): Lang {
  const words = text.slice(0, 20000).toLowerCase().match(/\p{L}+/gu) ?? [];
  let es = 0;
  let en = 0;
  for (const w of words) {
    if (STOPWORDS.es.has(w)) es++;
    if (STOPWORDS.en.has(w)) en++;
  }
  // Letras propias del español desempatan textos muy cortos.
  if (/[ñáéíóú¿¡]/i.test(text.slice(0, 20000))) es += 2;
  return en > es ? 'en' : 'es';
}
