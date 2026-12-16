import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getDueCards } from '../logic/leitner';

export const DecksPage: React.FC = () => {
  const { state, addDeck, updateDeck, deleteDeck } = useApp();
  const navigate = useNavigate();

  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addDeck(newName);
    if (!res.ok) {
      setError(res.error ?? 'خطا در ایجاد مجموعه');
    } else {
      setNewName('');
      setError('');
    }
  };

  const handleSaveEdit = (id: string) => {
    const res = updateDeck(id, editName);
    if (!res.ok) {
      setError(res.error ?? 'خطا در ویرایش مجموعه');
    } else {
      setEditingId(null);
      setEditName('');
      setError('');
    }
  };

  const handleDelete = (id: string, name: string) => {
    const confirmed = window.confirm(
      `آیا از حذف مجموعه «${name}» و تمام کارت‌ها و جلسه نیمه‌تمام آن مطمئن هستید؟`
    );
    if (confirmed) {
      deleteDeck(id);
    }
  };

  return (
    <main className="container">
      <h1>مجموعه‌ها</h1>

      <form className="card" onSubmit={handleCreate}>
        <div className="form-group">
          <label className="form-label" htmlFor="deck-name">
            ساخت مجموعه جدید
          </label>
          <div className="flex-row">
            <input
              id="deck-name"
              className="input"
              style={{ flex: 1 }}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="مثلاً: لغات انگلیسی"
            />
            <button type="submit" className="btn btn-primary">
              افزودن مجموعه
            </button>
          </div>
          {error && <div className="error-text">{error}</div>}
        </div>
      </form>

      {state.decks.length === 0 ? (
        <div className="card empty-state">
          هنوز هیچ مجموعه‌ای نساخته‌اید. اولین مجموعه خود را در بالا ایجاد کنید.
        </div>
      ) : (
        state.decks.map((deck) => {
          const totalCards = state.cards.filter((c) => c.deckId === deck.id).length;
          const dueCards = getDueCards(state.cards, deck.id).length;

          return (
            <div key={deck.id} className="card space-between">
              <div>
                {editingId === deck.id ? (
                  <div className="flex-row">
                    <input
                      className="input"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleSaveEdit(deck.id)}
                    >
                      ذخیره
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setEditingId(null);
                        setError('');
                      }}
                    >
                      انصراف
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 style={{ margin: '0 0 0.5rem 0' }}>{deck.name}</h2>
                    <div className="flex-row">
                      <span className="badge">کل کارت‌ها: {totalCards}</span>
                      <span className="badge badge-due">آماده مرور: {dueCards}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex-row">
                <Link to={`/decks/${deck.id}`} className="btn">
                  مدیریت کارت‌ها
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate(`/study/${deck.id}`)}
                >
                  مطالعه عادی
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => navigate(`/study/${deck.id}?timed=1`)}
                >
                  مطالعه زمان‌دار (۱۵ث)
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => navigate(`/quiz/${deck.id}`)}
                  disabled={totalCards === 0}
                >
                  آزمون نوشتاری
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setEditingId(deck.id);
                    setEditName(deck.name);
                  }}
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDelete(deck.id, deck.name)}
                >
                  حذف
                </button>
              </div>
            </div>
          );
        })
      )}
    </main>
  );
};
