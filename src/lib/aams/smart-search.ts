/**
 * Smart Arabic-Normalized & Typo-Tolerant Fuzzy Search for AAMS Dashboard.
 *
 * Handles:
 * - Arabic letter normalization: أ إ آ ٱ -> ا, ة ھ ۀ -> ه, ى ئ ی -> ي, ؤ -> و, ک -> ك
 * - Arabic diacritics (تشكيل), tatweel (ـ), and zero-width marks removal
 * - Arabic-Indic & Persian digits (٠-٩ / ۰-۹) -> Western digits (0-9)
 * - Definite prefix "ال" tolerance (e.g. "عهدة" <-> "العهدة", "كرداسي" <-> "الكرداسي")
 * - Spaceless compound words (e.g. "عبدالله" <-> "عبد الله", "ابوبكر" <-> "ابو بكر")
 * - Phonetic confusable Arabic letters fallback (ت/ط, س/ص/ث, ذ/ز, ض/ظ)
 * - Typo tolerance via bounded Damerau-Levenshtein (wrong, missing, extra, swapped letters)
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640\u200B-\u200D\uFEFF]/g;

export function normalizeSearchText(input: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .toLowerCase()
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئئی]/g, 'ي')
    .replace(/[ةھۀ]/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ک/g, 'ك')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, ' ')
    .trim();
}

function phoneticArabicSkeleton(normalized: string): string {
  return normalized
    .replace(/[تط]/g, 'ت')
    .replace(/[سصث]/g, 'س')
    .replace(/[ذز]/g, 'ز')
    .replace(/[ضظ]/g, 'ض');
}

function stripDefiniteAl(word: string): string {
  return word.startsWith('ال') && word.length >= 4 ? word.slice(2) : word;
}

function flattenFields(fields: Array<unknown>, out: string[] = []): string[] {
  for (const item of fields) {
    if (Array.isArray(item)) {
      flattenFields(item, out);
    } else {
      const normalized = normalizeSearchText(item);
      if (normalized) out.push(normalized);
    }
  }
  return out;
}

/**
 * Bounded Damerau-Levenshtein distance with early exit when distance > maxDist.
 * Counts substitution, insertion, deletion, and adjacent transposition as 1 edit.
 */
function editDistanceWithin(a: string, b: string, maxDist: number): boolean {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return false;
  if (a === b) return true;
  if (maxDist === 0) return false;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      // Adjacent character transposition (e.g. "امحد" -> "احمد")
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return false;
  }

  return dp[lenA][lenB] <= maxDist;
}

function wordFuzzyMatches(token: string, word: string, maxDist: number): boolean {
  if (editDistanceWithin(token, word, maxDist)) return true;

  // Prefix fuzzy match while typing longer words (e.g. "ابراهم" -> "ابراهيم")
  if (word.length > token.length && token.length >= 4) {
    if (editDistanceWithin(token, word.slice(0, token.length), 1)) return true;
  }

  // Strip Arabic "ال" prefix on word/token (e.g. "عهد" <-> "العهدة", "كردسي" <-> "الكرداسي")
  const bareWord = stripDefiniteAl(word);
  const bareToken = stripDefiniteAl(token);
  if (bareWord !== word || bareToken !== token) {
    if (bareWord.includes(bareToken)) return true;
    if (editDistanceWithin(bareToken, bareWord, maxDist)) return true;
    if (bareWord.length > bareToken.length && bareToken.length >= 4) {
      if (editDistanceWithin(bareToken, bareWord.slice(0, bareToken.length), 1)) return true;
    }
  }

  // Confusable Arabic letters fallback (e.g. ت/ط, س/ص/ث, ذ/ز, ض/ظ)
  if (token.length >= 3) {
    const skToken = phoneticArabicSkeleton(bareToken);
    const skWord = phoneticArabicSkeleton(bareWord);
    if (skWord.includes(skToken)) return true;
    if (editDistanceWithin(skToken, skWord, 1)) return true;
  }

  return false;
}

function tokenMatchesText(token: string, normalizedField: string): boolean {
  if (!normalizedField) return false;

  // 1. Fast path: normalized substring match (handles أ/ا/إ/آ, ة/ه, ى/ي, digits)
  if (normalizedField.includes(token)) return true;

  // 2. Numeric-only tokens (IDs, phone numbers, plate numbers) require exact substring
  if (/^\d+$/.test(token)) return false;

  // 3. Compound spaceless match (e.g. "عبدالله" <-> "عبد الله")
  const words = normalizedField.split(/[\s\-_/.,()]+/).filter(Boolean);
  if (token.length >= 4 && words.length > 1) {
    const spacelessField = words.join('');
    if (spacelessField.includes(token)) return true;
  }

  // 4. Fuzzy & Arabic-aware word match (distance 1 for 3–5 chars, 2 for 6+ chars)
  if (token.length < 3) return false;
  const maxDist = token.length >= 6 ? 2 : 1;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (wordFuzzyMatches(token, word, maxDist)) return true;

    // Also compare adjacent joined pair (e.g. "عبدالله" <-> "عبد" + "الله" with 1 typo)
    if (i + 1 < words.length && token.length >= 5) {
      const joined = `${word}${words[i + 1]}`;
      if (editDistanceWithin(token, joined, maxDist)) return true;
    }
  }

  return false;
}

/**
 * Returns true if every word in `query` smart-matches at least one of `fields`.
 */
export function smartMatch(query: string, ...fields: Array<unknown>): boolean {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;

  const normalizedFields = flattenFields(fields);
  if (normalizedFields.length === 0) return false;

  // Fast check: full normalized query anywhere in combined text or spaceless compound form
  const combined = normalizedFields.join(' ');
  if (combined.includes(normQuery)) return true;

  const spacelessQuery = normQuery.replace(/\s+/g, '');
  if (spacelessQuery.length >= 4 && !/^\d+$/.test(spacelessQuery)) {
    const spacelessCombined = combined.replace(/\s+/g, '');
    if (spacelessCombined.includes(spacelessQuery)) return true;
  }

  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((token) => normalizedFields.some((field) => tokenMatchesText(token, field)));
}
