import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { isCardDue } from '../logic/leitner';

type StatusFilter = 'all' | 'due' | 'not-due';

export const AllCardsPage: React.FC = () => {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const deckNameMap = useMemo(() => {
    const map = new Map<string, string>();
    state.decks.forEach((d) => map.set(d.id, d.name));
    return map;
  }, [state.decks]);

  const filteredCards = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const now = Date.now();
    return state.cards.filter((card) => {
      const due = isCardDue(card, now);
      if (status === 'due' && !due) return false;
      if (status === 'not-due' && due) return false;

      if (!normalizedQuery) return true;
      return (
        card.question.toLowerCase().includes(normalizedQuery) ||
        card.answer.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [state.cards, query, status]);

  return (
    <main className="container">
      <h1>همه کارت‌ها</h1>

      <div className="card flex-row">
        <input
          className="input"
          style={{ flex: 2, minWidth: '200px' }}
          placeholder="جست‌وجو در سوال یا پاسخ..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="select"
          style={{ flex: 1, minWidth: '150px' }}
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
        >
          <option value="all">همه وضعیت‌ها</option>
          <option value="due">سررسید شده</option>
          <option value="not-due">سررسید نشده</option>
        </select>
      </div>

      {filteredCards.length === 0 ? (
        <div className="card empty-state">کارتی با این مشخصات یافت نشد.</div>
      ) : (
        filteredCards.map((card) => {
          const due = isCardDue(card);
          return (
            <div key={card.id} className="card">
              <div className="flex-row" style={{ marginBottom: '0.5rem' }}>
                <span className="badge">{deckNameMap.get(card.deckId) ?? 'مجموعه'}</span>
                <span className="badge badge-box">جعبه {card.box}</span>
                <span className={`badge ${due ? 'badge-due' : ''}`}>
                  {due ? 'سررسید شده' : 'سررسید نشده'}
                </span>
              </div>
              <div>
                <strong>سوال:</strong> {card.question}
              </div>
              <div>
                <strong>پاسخ:</strong> {card.answer}
              </div>
            </div>
          );
        })
      )}
    </main>
  );
};
