import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { QuizMistake } from '../types';

export const QuizPage: React.FC = () => {
  const { deckId } = useParams<{ deckId: string }>();
  const { state } = useApp();

  const deck = state.decks.find((d) => d.id === deckId);
  const deckCards = useMemo(
    () => state.cards.filter((c) => c.deckId === deckId),
    [state.cards, deckId]
  );

  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<QuizMistake[]>([]);

  if (!deck || deckCards.length === 0) {
    return (
      <main className="container">
        <div className="card empty-state">
          کارتی برای آزمون نوشتاری وجود ندارد. <Link to="/">بازگشت</Link>
        </div>
      </main>
    );
  }

  const isFinished = index >= deckCards.length;
  const currentCard = deckCards[index];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked !== null || !currentCard) return;

    const normalizedUser = input.trim();
    const normalizedCorrect = currentCard.answer.trim();
    const isCorrect = normalizedUser === normalizedCorrect;

    setChecked(isCorrect);
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    } else {
      setMistakes((prev) => [
        ...prev,
        {
          cardId: currentCard.id,
          question: currentCard.question,
          userAnswer: normalizedUser || '(خالی)',
          correctAnswer: currentCard.answer,
        },
      ]);
    }
  };

  const handleNext = () => {
    setIndex((i) => i + 1);
    setInput('');
    setChecked(null);
  };

  if (isFinished) {
    return (
      <main className="container">
        <div className="card">
          <h1>نتیجه آزمون نوشتاری: {deck.name}</h1>
          <p>
            پاسخ درست: <strong>{correctCount}</strong> | پاسخ غلط:{' '}
            <strong>{mistakes.length}</strong>
          </p>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            این آزمون تمرینی است و تغییری در جعبه یا زمان مرور کارت‌ها ایجاد نکرده است.
          </p>

          {mistakes.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3>مرور اشتباهات:</h3>
              {mistakes.map((m, idx) => (
                <div key={`${m.cardId}-${idx}`} className="card">
                  <div><strong>سوال:</strong> {m.question}</div>
                  <div className="error-text"><strong>پاسخ شما:</strong> {m.userAnswer}</div>
                  <div className="success-text"><strong>پاسخ درست:</strong> {m.correctAnswer}</div>
                </div>
              ))}
            </div>
          )}

          <Link to="/" className="btn btn-primary">
            بازگشت به مجموعه‌ها
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="space-between" style={{ marginBottom: '1rem' }}>
        <h1>آزمون نوشتاری: {deck.name}</h1>
        <span>
          سوال {index + 1} از {deckCards.length}
        </span>
      </div>

      <form className="card study-card" onSubmit={handleSubmit}>
        <h2>{currentCard.question}</h2>
        <div className="form-group" style={{ marginTop: '1.5rem' }}>
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="پاسخ خود را تایپ کنید..."
            disabled={checked !== null}
          />
        </div>

        {checked === null ? (
          <button type="submit" className="btn btn-primary">
            بررسی پاسخ
          </button>
        ) : (
          <div>
            {checked ? (
              <p className="success-text">پاسخ شما درست بود!</p>
            ) : (
              <p className="error-text">نادرست — پاسخ درست: {currentCard.answer}</p>
            )}
            <button type="button" className="btn btn-primary" onClick={handleNext}>
              {index + 1 < deckCards.length ? 'سوال بعدی' : 'مشاهده نتیجه'}
            </button>
          </div>
        )}
      </form>
    </main>
  );
};
