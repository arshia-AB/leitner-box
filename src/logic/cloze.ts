import { Flashcard } from '../types';

export interface ClozeParseResult {
  valid: boolean;
  blanks: string[];
  error?: string;
}

export function parseClozeText(text: string): ClozeParseResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { valid: false, blanks: [], error: 'متن کارت جای خالی نمی‌تواند خالی باشد.' };
  }

  let i = 0;
  const blanks: string[] = [];
  while (i < trimmed.length) {
    if (trimmed[i] === '[' && trimmed[i + 1] === '[') {
      const endIdx = trimmed.indexOf(']]', i + 2);
      if (endIdx === -1) {
        return { valid: false, blanks: [], error: 'جای خالی بسته نشده (]] یافت نشد).' };
      }
      const content = trimmed.slice(i + 2, endIdx).trim();
      if (!content || content.includes('[[')) {
        return {
          valid: false,
          blanks: [],
          error: 'محتوای داخل [[ ]] نامعتبر یا خالی است.',
        };
      }
      blanks.push(content);
      i = endIdx + 2;
    } else if (trimmed[i] === ']' && trimmed[i + 1] === ']') {
      return { valid: false, blanks: [], error: 'علامت ]] بدون [[ متناظر وجود دارد.' };
    } else {
      i += 1;
    }
  }

  if (blanks.length === 0) {
    return {
      valid: false,
      blanks: [],
      error: 'متن باید حداقل یک جای خالی با فرمت [[پاسخ]] داشته باشد.',
    };
  }

  return { valid: true, blanks };
}

export function buildClozeQuestion(template: string, targetIndex: number): string {
  let current = 0;
  return template.replace(/\[\[(.*?)\]\]/g, (_match, content: string) => {
    const replacement = current === targetIndex ? '[...]' : content.trim();
    current += 1;
    return replacement;
  });
}

export function buildClozeAnswer(template: string, targetIndex: number): string {
  const parsed = parseClozeText(template);
  return parsed.blanks[targetIndex] ?? '';
}

export function createClozeCards(
  deckId: string,
  template: string,
  generateId: () => string,
  now: number = Date.now()
): Flashcard[] {
  const parsed = parseClozeText(template);
  if (!parsed.valid) return [];

  const groupId = generateId();
  return parsed.blanks.map((blank, index) => ({
    id: generateId(),
    deckId,
    type: 'cloze',
    question: buildClozeQuestion(template, index),
    answer: blank,
    box: 1,
    nextReview: now,
    createdAt: now,
    clozeGroupId: groupId,
    clozeTemplate: template.trim(),
    clozeIndex: index,
  }));
}

/**
 * Updates a Cloze group while preserving box and nextReview for unchanged blanks.
 */
export function syncClozeCards(
  existingGroupCards: Flashcard[],
  deckId: string,
  groupId: string,
  newTemplate: string,
  generateId: () => string,
  now: number = Date.now()
): Flashcard[] {
  const parsed = parseClozeText(newTemplate);
  if (!parsed.valid) return existingGroupCards;

  const remainingOld = [...existingGroupCards];

  return parsed.blanks.map((blank, index) => {
    const matchIdx = remainingOld.findIndex((c) => c.answer === blank);
    if (matchIdx !== -1) {
      const matched = remainingOld.splice(matchIdx, 1)[0];
      return {
        ...matched,
        question: buildClozeQuestion(newTemplate.trim(), index),
        answer: blank,
        clozeTemplate: newTemplate.trim(),
        clozeIndex: index,
      };
    }
    return {
      id: generateId(),
      deckId,
      type: 'cloze',
      question: buildClozeQuestion(newTemplate.trim(), index),
      answer: blank,
      box: 1,
      nextReview: now,
      createdAt: now,
      clozeGroupId: groupId,
      clozeTemplate: newTemplate.trim(),
      clozeIndex: index,
    };
  });
}
