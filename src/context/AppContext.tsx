import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppSettings, AppState, Deck, Flashcard, StudySession } from '../types';
import { loadAppState, saveAppState } from '../logic/storage';
import { createClozeCards, syncClozeCards } from '../logic/cloze';

interface AppContextValue {
  state: AppState;
  addDeck: (name: string) => { ok: boolean; error?: string };
  updateDeck: (id: string, name: string) => { ok: boolean; error?: string };
  deleteDeck: (id: string) => void;
  addStandardCard: (deckId: string, question: string, answer: string) => { ok: boolean; error?: string };
  updateStandardCard: (cardId: string, question: string, answer: string) => { ok: boolean; error?: string };
  addClozeGroup: (deckId: string, template: string) => { ok: boolean; error?: string };
  updateClozeGroup: (deckId: string, groupId: string, template: string) => { ok: boolean; error?: string };
  deleteCard: (cardId: string) => void;
  updateCard: (card: Flashcard) => void;
  setActiveSession: (session: StudySession | null) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  importData: (decks: Deck[], cards: Flashcard[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadAppState());

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const addDeck = (name: string): { ok: boolean; error?: string } => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, error: 'نام مجموعه نمی‌تواند خالی باشد.' };
    if (state.decks.some((d) => d.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: 'مجموعه‌ای با این نام از قبل وجود دارد.' };
    }
    const newDeck: Deck = { id: generateId(), name: trimmed, createdAt: Date.now() };
    setState((prev) => ({ ...prev, decks: [...prev.decks, newDeck] }));
    return { ok: true };
  };

  const updateDeck = (id: string, name: string): { ok: boolean; error?: string } => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, error: 'نام مجموعه نمی‌تواند خالی باشد.' };
    if (state.decks.some((d) => d.id !== id && d.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: 'مجموعه‌ای با این نام از قبل وجود دارد.' };
    }
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((d) => (d.id === id ? { ...d, name: trimmed } : d)),
    }));
    return { ok: true };
  };

  const deleteDeck = (id: string): void => {
    setState((prev) => ({
      ...prev,
      decks: prev.decks.filter((d) => d.id !== id),
      cards: prev.cards.filter((c) => c.deckId !== id),
      activeSession: prev.activeSession?.deckId === id ? null : prev.activeSession,
    }));
  };

  const addStandardCard = (
    deckId: string,
    question: string,
    answer: string
  ): { ok: boolean; error?: string } => {
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) return { ok: false, error: 'سوال و پاسخ نمی‌توانند خالی باشند.' };
    const now = Date.now();
    const card: Flashcard = {
      id: generateId(),
      deckId,
      type: 'standard',
      question: q,
      answer: a,
      box: 1,
      nextReview: now,
      createdAt: now,
    };
    setState((prev) => ({ ...prev, cards: [...prev.cards, card] }));
    return { ok: true };
  };

  const updateStandardCard = (
    cardId: string,
    question: string,
    answer: string
  ): { ok: boolean; error?: string } => {
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) return { ok: false, error: 'سوال و پاسخ نمی‌توانند خالی باشند.' };
    setState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, question: q, answer: a } : c)),
    }));
    return { ok: true };
  };

  const addClozeGroup = (deckId: string, template: string): { ok: boolean; error?: string } => {
    const created = createClozeCards(deckId, template, generateId);
    if (created.length === 0) {
      return { ok: false, error: 'متن جای خالی نامعتبر است.' };
    }
    setState((prev) => ({ ...prev, cards: [...prev.cards, ...created] }));
    return { ok: true };
  };

  const updateClozeGroup = (
    deckId: string,
    groupId: string,
    template: string
  ): { ok: boolean; error?: string } => {
    setState((prev) => {
      const existingGroup = prev.cards.filter((c) => c.clozeGroupId === groupId);
      const synced = syncClozeCards(existingGroup, deckId, groupId, template, generateId);
      const others = prev.cards.filter((c) => c.clozeGroupId !== groupId);
      return { ...prev, cards: [...others, ...synced] };
    });
    return { ok: true };
  };

  const deleteCard = (cardId: string): void => {
    setState((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
    }));
  };

  const updateCard = (updated: Flashcard): void => {
    setState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === updated.id ? updated : c)),
    }));
  };

  const setActiveSession = (session: StudySession | null): void => {
    setState((prev) => ({ ...prev, activeSession: session }));
  };

  const updateSettings = (partial: Partial<AppSettings>): void => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const importData = (decks: Deck[], cards: Flashcard[]): void => {
    setState((prev) => ({
      ...prev,
      decks,
      cards,
      activeSession: null,
    }));
  };

  return (
    <AppContext.Provider
      value={{
        state,
        addDeck,
        updateDeck,
        deleteDeck,
        addStandardCard,
        updateStandardCard,
        addClozeGroup,
        updateClozeGroup,
        deleteCard,
        updateCard,
        setActiveSession,
        updateSettings,
        importData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
