import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  calculateNextBox,
  calculateNextReview,
  formatRemainingTime,
  getDueCards,
  getNearestNextReview,
} from '../logic/leitner';
import { SessionAnswerRecord, StudySession } from '../types';

const TIMED_SECONDS = 15;

export const StudyPage: React.FC = () => {
  const { deckId } = useParams<{ deckId: string }>();
  const [searchParams] = useSearchParams();
  const requestedTimed = searchParams.get('timed') === '1';

  const { state, updateCard, setActiveSession } = useApp();
  const deck = state.decks.find((d) => d.id === deckId);

  const [showAnswer, setShowAnswer] = useState(false);
  const [remainingSec, setRemainingSec] = useState(TIMED_SECONDS);
  const [undoStack, setUndoStack] = useState<SessionAnswerRecord[]>([]);
  const [redoStack, setRedoStack] = useState<SessionAnswerRecord[]>([]);

  // Lock to prevent duplicate submissions (e.g., fast double-click or timeout race)
  const submittingRef = useRef(false);
  const cardStartTimeRef = useRef<number>(Date.now());

  const session = state.activeSession;

  // Initialize or resume session
  useEffect(() => {
    if (!deckId || !deck) return;
    if (session && !session.isFinished && session.deckId === deckId) {
      return; // Resume existing session
    }
    if (session && !session.isFinished && session.deckId !== deckId) {
      return; // Another deck has an active session
    }

    const due = getDueCards(state.cards, deckId);
    if (due.length === 0) return;

    const newSession: StudySession = {
      id: `${Date.now()}`,
      deckId,
      isTimed: requestedTimed,
      cardIds: due.map((c) => c.id),
      currentIndex: 0,
      correctCount: 0,
      wrongCount: 0,
      timedOutCount: 0,
      boxChangedCount: 0,
      startedAt: Date.now(),
      isFinished: false,
    };
    setActiveSession(newSession);
    setShowAnswer(false);
    setUndoStack([]);
    setRedoStack([]);
  }, [deckId, deck, requestedTimed]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentCardId =
    session && !session.isFinished ? session.cardIds[session.currentIndex] : undefined;
  const currentCard = state.cards.find((c) => c.id === currentCardId);

  const handleAnswer = useCallback(
    (isCorrect: boolean, timedOut: boolean = false) => {
      if (!session || session.isFinished || !currentCard || submittingRef.current) return;
      submittingRef.current = true;

      const now = Date.now();
      const newBox = calculateNextBox(currentCard.box, isCorrect);
      const newNextReview = calculateNextReview(newBox, state.settings.testMode, now);
      const boxChanged = newBox !== currentCard.box;

      const record: SessionAnswerRecord = {
        cardId: currentCard.id,
        previousBox: currentCard.box,
        newBox,
        previousNextReview: currentCard.nextReview,
        newNextReview,
        isCorrect,
        timedOut,
      };

      updateCard({
        ...currentCard,
        box: newBox,
        nextReview: newNextReview,
      });

      const nextIndex = session.currentIndex + 1;
      const isFinished = nextIndex >= session.cardIds.length;

      setActiveSession({
        ...session,
        currentIndex: nextIndex,
        correctCount: session.correctCount + (isCorrect ? 1 : 0),
        wrongCount: session.wrongCount + (isCorrect ? 0 : 1),
        timedOutCount: session.timedOutCount + (timedOut ? 1 : 0),
        boxChangedCount: session.boxChangedCount + (boxChanged ? 1 : 0),
        isFinished,
        finishedAt: isFinished ? now : undefined,
      });

      if (!session.isTimed) {
        setUndoStack((prev) => [...prev, record]);
        setRedoStack([]);
      }

      setShowAnswer(false);
      cardStartTimeRef.current = Date.now();
      setRemainingSec(TIMED_SECONDS);

      setTimeout(() => {
        submittingRef.current = false;
      }, 0);
    },
    [session, currentCard, state.settings.testMode, updateCard, setActiveSession]
  );

  // Accurate timestamp-based timer for Timed Mode (resilient to tab switching)
  useEffect(() => {
    if (!session || session.isFinished || !session.isTimed || !currentCard) return;

    cardStartTimeRef.current = Date.now();
    setRemainingSec(TIMED_SECONDS);

    const intervalId = window.setInterval(() => {
      const elapsedSec = (Date.now() - cardStartTimeRef.current) / 1000;
      const left = Math.max(0, Math.ceil(TIMED_SECONDS - elapsedSec));
      setRemainingSec(left);
      if (elapsedSec >= TIMED_SECONDS) {
        window.clearInterval(intervalId);
        handleAnswer(false, true);
      }
    }, 200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [session?.id, session?.currentIndex, session?.isFinished, session?.isTimed, currentCard?.id, handleAnswer]);

  const handleUndo = () => {
    if (!session || session.isTimed || undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    const targetCard = state.cards.find((c) => c.id === last.cardId);
    if (!targetCard) return;

    updateCard({
      ...targetCard,
      box: last.previousBox,
      nextReview: last.previousNextReview,
    });

    const boxChanged = last.newBox !== last.previousBox;
    setActiveSession({
      ...session,
      currentIndex: Math.max(0, session.currentIndex - 1),
      correctCount: session.correctCount - (last.isCorrect ? 1 : 0),
      wrongCount: session.wrongCount - (last.isCorrect ? 0 : 1),
      boxChangedCount: session.boxChangedCount - (boxChanged ? 1 : 0),
      isFinished: false,
      finishedAt: undefined,
    });

    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, last]);
    setShowAnswer(false);
  };

  const handleRedo = () => {
    if (!session || session.isTimed || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const targetCard = state.cards.find((c) => c.id === next.cardId);
    if (!targetCard) return;

    updateCard({
      ...targetCard,
      box: next.newBox,
      nextReview: next.newNextReview,
    });

    const boxChanged = next.newBox !== next.previousBox;
    const nextIdx = session.currentIndex + 1;
    const isFinished = nextIdx >= session.cardIds.length;

    setActiveSession({
      ...session,
      currentIndex: nextIdx,
      correctCount: session.correctCount + (next.isCorrect ? 1 : 0),
      wrongCount: session.wrongCount + (next.isCorrect ? 0 : 1),
      boxChangedCount: session.boxChangedCount + (boxChanged ? 1 : 0),
      isFinished,
      finishedAt: isFinished ? Date.now() : undefined,
    });

    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, next]);
    setShowAnswer(false);
  };

  const handleEndEarly = () => {
    if (!session) return;
    setActiveSession({
      ...session,
      isFinished: true,
      finishedAt: Date.now(),
    });
    setUndoStack([]);
    setRedoStack([]);
  };

  if (!deck || !deckId) {
    return (
      <main className="container">
        <div className="card empty-state">
          مجموعه یافت نشد. <Link to="/">بازگشت</Link>
        </div>
      </main>
    );
  }

  // Another deck already has an active unfinished session
  if (session && !session.isFinished && session.deckId !== deckId) {
    const otherDeck = state.decks.find((d) => d.id === session.deckId);
    return (
      <main className="container">
        <div className="card empty-state">
          <p>
            در هر زمان فقط یک جلسه نیمه‌تمام مجاز است. شما یک جلسه فعال در مجموعه «
            {otherDeck?.name ?? 'نامشخص'}» دارید.
          </p>
          <div className="flex-row" style={{ justifyContent: 'center' }}>
            <Link to={`/study/${session.deckId}`} className="btn btn-primary">
              ادامه جلسه فعال
            </Link>
            <button type="button" className="btn btn-danger" onClick={() => setActiveSession(null)}>
              لغو جلسه قبلی
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Session Finished Summary
  if (session && session.isFinished && session.deckId === deckId) {
    const answered = session.correctCount + session.wrongCount;
    const successRate = answered > 0 ? Math.round((session.correctCount / answered) * 100) : 0;
    const durationSec = Math.max(
      1,
      Math.round(((session.finishedAt ?? Date.now()) - session.startedAt) / 1000)
    );

    return (
      <main className="container">
        <div className="card study-card">
          <h1>نتیجه جلسه مطالعه</h1>
          <p>مجموعه: {deck.name}</p>
          <div style={{ margin: '1.5rem 0', textAlign: 'right' }}>
            <p>پاسخ‌های درست: <strong>{session.correctCount}</strong></p>
            <p>پاسخ‌های غلط: <strong>{session.wrongCount}</strong></p>
            <p>درصد موفقیت: <strong>{successRate}%</strong></p>
            <p>مدت جلسه: <strong>{durationSec} ثانیه</strong></p>
            <p>تعداد کارت‌هایی که جعبه‌شان تغییر کرد: <strong>{session.boxChangedCount}</strong></p>
            {session.isTimed && (
              <p>تعداد کارت‌هایی که زمانشان تمام شد: <strong>{session.timedOutCount}</strong></p>
            )}
          </div>
          <Link
            to="/"
            className="btn btn-primary"
            onClick={() => setActiveSession(null)}
          >
            بازگشت به مجموعه‌ها
          </Link>
        </div>
      </main>
    );
  }

  // No due cards
  if (!session || !currentCard) {
    const nearest = getNearestNextReview(state.cards, deckId);
    return (
      <main className="container">
        <div className="card empty-state">
          <h2>کارت سررسید شده‌ای وجود ندارد</h2>
          <p>
            {nearest
              ? `نزدیک‌ترین زمان مرور بعدی: ${formatRemainingTime(nearest)}`
              : 'هیچ کارتی در این مجموعه وجود ندارد.'}
          </p>
          <Link to="/" className="btn btn-primary">
            بازگشت به مجموعه‌ها
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="space-between">
        <div>
          <strong>{deck.name}</strong> — کارت {session.currentIndex + 1} از {session.cardIds.length}
        </div>
        <div className="flex-row">
          <span className="badge">درست: {session.correctCount}</span>
          <span className="badge">غلط: {session.wrongCount}</span>
          {!session.isTimed && (
            <>
              <button
                type="button"
                className="btn"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
              >
                Undo
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
              >
                Redo
              </button>
            </>
          )}
          <button type="button" className="btn btn-danger" onClick={handleEndEarly}>
            پایان زودهنگام
          </button>
        </div>
      </div>

      <div className="card study-card">
        {session.isTimed && (
          <div className={`timer-bar ${remainingSec <= 5 ? 'timer-warning' : ''}`}>
            زمان باقی‌مانده: {remainingSec} ثانیه
          </div>
        )}

        <div style={{ marginBottom: '0.75rem' }}>
          <span className="badge badge-box">جعبه {currentCard.box}</span>
        </div>

        <h2 style={{ margin: '1rem 0' }}>{currentCard.question}</h2>

        {showAnswer ? (
          <>
            <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '1.5rem 0' }} />
            <p style={{ fontSize: '1.2rem', fontWeight: 600 }}>{currentCard.answer}</p>
            <div className="flex-row" style={{ justifyContent: 'center', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => handleAnswer(true)}
              >
                بلد بودم
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleAnswer(false)}
              >
                بلد نبودم
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: '1.5rem' }}
            onClick={() => setShowAnswer(true)}
          >
            نمایش پاسخ
          </button>
        )}
      </div>
    </main>
  );
};
