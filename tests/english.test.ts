import { describe, expect, it } from 'vitest';
import { detectLanguage } from '../src/text/language';
import { normalizeEnglish as n } from '../src/text/normalize-en';
import { normalizeForSpeech } from '../src/text/normalize';
import { buildSegments, splitSentences } from '../src/text/segment';

describe('detectLanguage', () => {
  it('tells Spanish from English', () => {
    expect(detectLanguage('The cat sat on the mat and it was happy with all of that.')).toBe('en');
    expect(detectLanguage('El gato se sentó en la alfombra y estaba contento con todo.')).toBe('es');
    expect(detectLanguage('¿Qué tal?')).toBe('es');
  });
});

describe('normalizeEnglish', () => {
  it('expands abbreviations', () => {
    expect(n('Mr. Smith met Dr. Jones')).toBe('Mister Smith met Doctor Jones.');
    expect(n('Fruits, e.g. apples, are healthy')).toBe('Fruits, for example, apples, are healthy.');
    expect(n('See p. 12 and Fig. 3')).toBe('See page 12 and figure 3.');
  });
  it('reads chapter numerals and ranges', () => {
    expect(n('Chapter IV')).toBe('Chapter four.');
    expect(n('From 1990-2000')).toBe('From 1990 to 2000.');
  });
  it('keeps English punctuation (no Spanish inverted marks)', () => {
    expect(n('Where are you going?')).toBe('Where are you going?');
    expect(n('He left (quietly) at dawn')).toBe('He left, quietly, at dawn.');
    expect(normalizeForSpeech('Dónde vas?')).toBe('¿Dónde vas?');
  });
});

describe('English segmentation', () => {
  it('respects English abbreviations', () => {
    expect(splitSentences('Mr. Brown lives on Main St. in Boston. He is happy.', 'en')).toEqual([
      'Mr. Brown lives on Main St. in Boston.',
      'He is happy.',
    ]);
    expect(splitSentences('It was written by J. K. Rowling. It sold well.', 'en')).toEqual([
      'It was written by J. K. Rowling.',
      'It sold well.',
    ]);
  });
  it('builds English segments', () => {
    const segs = buildSegments([{ kind: 'paragraph', text: 'Hello there. See Ch. 2 now.' }], 'en');
    expect(segs.map((s) => s.spoken)).toEqual(['Hello there.', 'See chapter 2 now.']);
  });
});
