import { AppState, BoxNumber, Deck, ExportPayload, Flashcard, StudySession } from '../types';

export const STORAGE_KEY = 'leitner_box_app_state_v1';

export const DEFAULT_STATE: AppState = {
  decks: [],
  cards: [],
  activeSession: null,
  settings: {
    testMode: false,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidBox(value: unknown): value is BoxNumber {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function isValidDeck(value: unknown): value is Deck {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.createdAt === 'number' &&
    Number.isFinite(value.createdAt)
  );
}

function isValidFlashcard(value: unknown): value is Flashcard {
  if (!isRecord(value)) return false;
  const typeValid = value.type === 'standard' || value.type === 'cloze';
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.deckId === 'string' &&
    value.deckId.trim().length > 0 &&
    typeValid &&
    typeof value.question === 'string' &&
    value.question.trim().length > 0 &&
    typeof value.answer === 'string' &&
    value.answer.trim().length > 0 &&
    isValidBox(value.box) &&
    typeof value.nextReview === 'number' &&
    Number.isFinite(value.nextReview) &&
    typeof value.createdAt === 'number' &&
    Number.isFinite(value.createdAt)
  );
}

function isValidSession(value: unknown): value is StudySession {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.deckId === 'string' &&
    typeof value.isTimed === 'boolean' &&
    Array.isArray(value.cardIds) &&
    value.cardIds.every((id) => typeof id === 'string') &&
    typeof value.currentIndex === 'number' &&
    typeof value.correctCount === 'number' &&
    typeof value.wrongCount === 'number' &&
    typeof value.timedOutCount === 'number' &&
    typeof value.boxChangedCount === 'number' &&
    typeof value.startedAt === 'number' &&
    typeof value.isFinished === 'boolean'
  );
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_STATE;

    const decks = Array.isArray(parsed.decks) ? parsed.decks.filter(isValidDeck) : [];
    const deckIds = new Set(decks.map((d) => d.id));

    const cards = Array.isArray(parsed.cards)
      ? parsed.cards.filter((c): c is Flashcard => isValidFlashcard(c) && deckIds.has(c.deckId))
      : [];

    const activeSession =
      isValidSession(parsed.activeSession) && deckIds.has(parsed.activeSession.deckId)
        ? parsed.activeSession
        : null;

    const testMode =
      isRecord(parsed.settings) && typeof parsed.settings.testMode === 'boolean'
        ? parsed.settings.testMode
        : false;

    return {
      decks,
      cards,
      activeSession,
      settings: { testMode },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage errors gracefully
  }
}

export function createExportJson(decks: Deck[], cards: Flashcard[]): string {
  const payload: ExportPayload = {
    version: 1,
    exportedAt: Date.now(),
    decks,
    cards,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportJson(
  rawText: string
): { valid: true; decks: Deck[]; cards: Flashcard[] } | { valid: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!isRecord(parsed)) {
      return { valid: false, error: 'ساختار فایل JSON معتبر نیست.' };
    }
    if (!Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
      return { valid: false, error: 'فایل باید شامل آرایه‌های decks و cards باشد.' };
    }

    const decks: Deck[] = [];
    for (const d of parsed.decks) {
      if (!isValidDeck(d)) {
        return { valid: false, error: 'یکی از مجموعه‌ها ساختار نامعتبر دارد.' };
      }
      decks.push(d);
    }

    const deckIds = new Set(decks.map((d) => d.id));
    const cards: Flashcard[] = [];
    for (const c of parsed.cards) {
      if (!isValidFlashcard(c) || !deckIds.has(c.deckId)) {
        return { valid: false, error: 'یکی از فلش‌کارت‌ها ساختار نامعتبر دارد یا به مجموعه ناموجود اشاره می‌کند.' };
      }
      cards.push(c);
    }

    return { valid: true, decks, cards };
  } catch {
    return { valid: false, error: 'فایل انتخاب شده یک JSON معتبر نیست.' };
  }
}
