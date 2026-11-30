import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity';

const profanity = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

const LETTERS_AND_SPACES = /^[\p{L} ]+$/u;
const REPEATED_CHARS = /(.)\1{2,}/iu; // 3+ of the same character in a row
const LONG_CONSONANT_RUN = /[bcdfghjklmnpqrstvwxz]{6,}/i;
const VOWEL = /[aeiouy]/i;
const LATIN_WORD = /^[a-z]+$/i;

const stripDiacritics = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');

export type CategoryResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

export function validateCategory(raw: string): CategoryResult {
  const name = raw.trim().replace(/\s+/g, ' ');

  if (name.length < 2) return { ok: false, error: 'Category name is too short.' };
  if (name.length > 60) return { ok: false, error: 'Category name is too long.' };

  if (!LETTERS_AND_SPACES.test(name)) {
    return { ok: false, error: 'Use letters and spaces only.' };
  }

  if (profanity.hasMatch(name)) {
    return { ok: false, error: 'Please choose a different name.' };
  }

  if (REPEATED_CHARS.test(name)) {
    return { ok: false, error: "That doesn't look like a real word." };
  }

  for (const word of name.split(' ')) {
    const plain = stripDiacritics(word);

    // Vowel/consonant heuristics only make sense for Latin-script words
    if (!LATIN_WORD.test(plain)) continue;

    const isShortAcronym = plain === plain.toUpperCase() && plain.length <= 5;
    if (isShortAcronym) continue; // allows HTML, NCAA, BBQ

    if (plain.length > 3 && !VOWEL.test(plain)) {
      return { ok: false, error: "That doesn't look like a real word." };
    }
    if (LONG_CONSONANT_RUN.test(plain)) {
      return { ok: false, error: "That doesn't look like a real word." };
    }
  }

  return { ok: true, value: name };
}