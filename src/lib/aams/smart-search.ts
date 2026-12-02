/**
 * Smart Arabic-Normalized & Typo-Tolerant Fuzzy Search for AAMS Dashboard.
 *
 * Handles:
 * - Arabic letter normalization: أ إ آ ٱ -> ا, ة -> ه, ى ئ -> ي, ؤ -> و
 * - Arabic diacritics (تشكيل) & tatweel (ـ) removal
 * - Arabic-Indic digits (٠-٩) -> Western digits (0-9)
 * - Multi-word out-of-order matching (e.g. "محمد علي" matches "محمد أحمد علي")
 * - Typo tolerance (Levenshtein + adjacent swap) so 1–2 wrong/missing letters still match
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640\u200B-\u200D\uFEFF]/g;

export function normalizeSearchText(input: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .toLowerCase()
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, ' ')
    .trim();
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

function tokenMatchesText(token: string, normalizedField: string): boolean {
  if (!normalizedField) return false;
  // 1. Fast path: normalized substring match (handles أ/ا/إ/آ, ة/ه, ى/ي, digits)
  if (normalizedField.includes(token)) return true;

  // 2. Numeric-only tokens (IDs, phone numbers, plate numbers) require exact substring
  if (/^\d+$/.test(token)) return false;

  // 3. Fuzzy typo match on individual words (and prefixes of longer words)
  if (token.length < 3) return false;
  const maxDist = token.length >= 6 ? 2 : 1;

  const words = normalizedField.split(/[\s\-_/.,()]+/);
  for (const word of words) {
    if (!word) continue;
    if (editDistanceWithin(token, word, maxDist)) return true;
    // Also allow fuzzy prefix match when user hasn't finished typing a long word
    if (word.length > token.length && token.length >= 4) {
      if (editDistanceWithin(token, word.slice(0, token.length), 1)) return true;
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

  const normalizedFields = fields.map(normalizeSearchText).filter(Boolean);
  if (normalizedFields.length === 0) return false;

  // Fast check: full normalized query anywhere in combined text
  const combined = normalizedFields.join(' ');
  if (combined.includes(normQuery)) return true;

  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((token) => normalizedFields.some((field) => tokenMatchesText(token, field)));
}
