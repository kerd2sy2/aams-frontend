export const AR_TO_EN_LETTERS: Record<string, string> = {
  أ: 'A',
  ا: 'A',
  إ: 'A',
  آ: 'A',
  ب: 'B',
  ح: 'J',
  د: 'D',
  ذ: 'D',
  ر: 'R',
  ز: 'R',
  س: 'S',
  ش: 'S',
  ص: 'X',
  ض: 'X',
  ط: 'T',
  ظ: 'T',
  ع: 'E',
  غ: 'E',
  ق: 'G',
  ف: 'G',
  ك: 'K',
  ل: 'L',
  م: 'Z',
  ن: 'N',
  'هـ': 'H',
  ه: 'H',
  ة: 'H',
  و: 'U',
  ى: 'V',
  ي: 'V',
  ئ: 'V'
};

export const EN_TO_AR_LETTERS: Record<string, string> = {
  A: 'أ',
  B: 'ب',
  J: 'ح',
  D: 'د',
  R: 'ر',
  S: 'س',
  X: 'ص',
  T: 'ط',
  E: 'ع',
  G: 'ق',
  K: 'ك',
  L: 'ل',
  Z: 'م',
  M: 'م',
  N: 'ن',
  H: 'هـ',
  U: 'و',
  V: 'ى',
  Y: 'ى'
};

export function toArabicDigits(numStr: string): string {
  const ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return (numStr || '').replace(/[0-9]/g, (d) => ar[parseInt(d, 10)] || d);
}

export function toEnglishDigits(numStr: string): string {
  const ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return (numStr || '').replace(/[٠-٩]/g, (w) => `${ar.indexOf(w)}`);
}

export interface PlateLetterSlots {
  arSlots: string[];
  enSlots: string[];
  isThreeLetters: boolean;
}

export function getPlateLetterSlots(input: string): PlateLetterSlots {
  const clean = (input || '').trim();
  if (!clean) {
    return { arSlots: ['', ''], enSlots: ['', ''], isThreeLetters: false };
  }

  const normalizedClean = clean.replace(/هـ/g, 'ه');
  const rawChars = normalizedClean.replace(/[\s\-_]/g, '').split('');
  if (rawChars.length === 0) {
    return { arSlots: ['', ''], enSlots: ['', ''], isThreeLetters: false };
  }

  // Canonical pair handling for 2-letter Saudi motorcycle plates
  if (rawChars.length === 2) {
    if (
      (rawChars.includes('B') && rawChars.includes('E')) ||
      (rawChars.includes('ب') && rawChars.includes('ع')) ||
      /^(?:BE|EB|ب\s*ع|ع\s*ب)$/i.test(normalizedClean)
    ) {
      return { arSlots: ['ب', 'ع'], enSlots: ['B', 'E'], isThreeLetters: false };
    }
    if (
      (rawChars.includes('A') && rawChars.includes('J')) ||
      ((rawChars.includes('ا') || rawChars.includes('أ')) && rawChars.includes('ح')) ||
      /^(?:AJ|JA|[اأ]\s*ح|ح\s*[اأ])$/i.test(normalizedClean)
    ) {
      return { arSlots: ['ا', 'ح'], enSlots: ['A', 'J'], isThreeLetters: false };
    }
    if (
      (rawChars.includes('A') && rawChars.includes('D')) ||
      ((rawChars.includes('ا') || rawChars.includes('أ')) && rawChars.includes('د')) ||
      /^(?:AD|DA|[اأ]\s*د|د\s*[اأ])$/i.test(normalizedClean)
    ) {
      return { arSlots: ['ا', 'د'], enSlots: ['A', 'D'], isThreeLetters: false };
    }
    if (
      (rawChars.includes('B') && rawChars.includes('T')) ||
      (rawChars.includes('ب') && rawChars.includes('ط')) ||
      /^(?:BT|TB|ب\s*ط|ط\s*ب)$/i.test(normalizedClean)
    ) {
      return { arSlots: ['ب', 'ط'], enSlots: ['B', 'T'], isThreeLetters: false };
    }
    if (
      (rawChars.includes('R') && (rawChars.includes('A') || rawChars.includes('E'))) ||
      (rawChars.includes('ر') && rawChars.includes('ع')) ||
      /^(?:RA|AR|RE|ER|ر\s*ع|ع\s*ر)$/i.test(normalizedClean)
    ) {
      return { arSlots: ['ر', 'ع'], enSlots: ['R', 'A'], isThreeLetters: false };
    }
  }

  const isInputArabic = rawChars.some((c) => Boolean(AR_TO_EN_LETTERS[c]));
  const normalizeArChar = (ch: string) => (ch === 'أ' || ch === 'إ' || ch === 'آ' ? 'ا' : ch);

  if (isInputArabic) {
    const ar1 = normalizeArChar(rawChars[0]);
    const ar2 = rawChars[1] ? normalizeArChar(rawChars[1]) : '';
    const ar3 = rawChars[2] ? normalizeArChar(rawChars[2]) : '';
    const en1 = AR_TO_EN_LETTERS[ar1] || ar1;
    const en2 = ar2 ? AR_TO_EN_LETTERS[ar2] || ar2 : '';
    const en3 = ar3 ? AR_TO_EN_LETTERS[ar3] || ar3 : '';

    if (ar3) {
      return { arSlots: [ar1, ar2, ar3], enSlots: [en1, en2, en3], isThreeLetters: true };
    }
    return { arSlots: [ar1, ar2], enSlots: [en1, en2], isThreeLetters: false };
  }

  const en1 = rawChars[0].toUpperCase();
  const en2 = rawChars[1] ? rawChars[1].toUpperCase() : '';
  const en3 = rawChars[2] ? rawChars[2].toUpperCase() : '';
  const ar1 = normalizeArChar(EN_TO_AR_LETTERS[en1] || en1);
  const ar2 = en2 ? normalizeArChar(EN_TO_AR_LETTERS[en2] || en2) : '';
  const ar3 = en3 ? normalizeArChar(EN_TO_AR_LETTERS[en3] || en3) : '';

  if (en3) {
    return { arSlots: [ar1, ar2, ar3], enSlots: [en1, en2, en3], isThreeLetters: true };
  }
  return { arSlots: [ar1, ar2], enSlots: [en1, en2], isThreeLetters: false };
}

export function parsePlateComponents(raw?: string | null): { digits: string; letters: string } {
  const normalized = toEnglishDigits(raw || '');
  const digitsMatch = normalized.match(/\d+/g);
  const digits = digitsMatch ? digitsMatch.join('').slice(0, 4) : '';
  const letters = normalized
    .replace(/[0-9٠-٩\-_/\\,.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { digits, letters };
}

export function getAlignedDigits(englishDigits: string) {
  const clean = toEnglishDigits(englishDigits || '').replace(/\D/g, '');
  const padded = clean.padEnd(4, ' ');
  const enArray = padded.split('').slice(0, 4);
  const arArray = enArray.map((d) => (d === ' ' ? ' ' : toArabicDigits(d)));
  return { enArray, arArray, isEmptyDigits: !clean };
}
