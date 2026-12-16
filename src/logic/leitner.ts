import { BoxNumber, Flashcard } from '../types';

export const BOX_INTERVALS: Record<BoxNumber, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function calculateNextBox(currentBox: BoxNumber, isCorrect: boolean): BoxNumber {
  if (!isCorrect) {
    return 1;
  }
  if (currentBox >= 5) {
    return 5;
  }
  return (currentBox + 1) as BoxNumber;
}

export function calculateNextReview(
  nextBox: BoxNumber,
  testMode: boolean,
  now: number = Date.now()
): number {
  const intervalUnits = BOX_INTERVALS[nextBox];
  const multiplier = testMode ? MS_PER_MINUTE : MS_PER_DAY;
  return now + intervalUnits * multiplier;
}

export function isCardDue(card: Flashcard, now: number = Date.now()): boolean {
  return card.nextReview <= now;
}

export function getDueCards(
  cards: Flashcard[],
  deckId: string,
  now: number = Date.now()
): Flashcard[] {
  return cards
    .filter((c) => c.deckId === deckId && isCardDue(c, now))
    .sort((a, b) => a.nextReview - b.nextReview);
}

export function getNearestNextReview(cards: Flashcard[], deckId: string): number | null {
  const deckCards = cards.filter((c) => c.deckId === deckId);
  if (deckCards.length === 0) return null;
  return deckCards.reduce(
    (min, card) => (card.nextReview < min ? card.nextReview : min),
    deckCards[0].nextReview
  );
}

export function formatRemainingTime(targetTimestamp: number, now: number = Date.now()): string {
  const diff = targetTimestamp - now;
  if (diff <= 0) return 'هم‌اکنون آماده مرور';
  const totalMinutes = Math.ceil(diff / MS_PER_MINUTE);
  if (totalMinutes < 60) {
    return `${totalMinutes} دقیقه دیگر`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  if (totalHours < 24) {
    return remMinutes > 0
      ? `${totalHours} ساعت و ${remMinutes} دقیقه دیگر`
      : `${totalHours} ساعت دیگر`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days} روز و ${remHours} ساعت دیگر` : `${days} روز دیگر`;
}
