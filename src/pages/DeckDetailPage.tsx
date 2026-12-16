import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { parseClozeText } from '../logic/cloze';
import { isCardDue } from '../logic/leitner';

export const DeckDetailPage: React.FC = () => {
  const { deckId } = useParams<{ deckId: string }>();
  const {
    state,
    addStandardCard,
    updateStandardCard,
    addClozeGroup,
    updateClozeGroup,
    deleteCard,
  } = useApp();

  const deck = state.decks.find((d) => d.id === deckId);
  const deckCards = state.cards.filter((c) => c.deckId === deckId);

  const [mode, setMode] = useState<'standard' | 'cloze'>('standard');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [clozeText, setClozeText] = useState('');
  const [error, setError] = useState('');

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editQ, setEditQ] = useState('');
  const [editA, setEditA] = useState('');

  const [editingClozeGroupId, setEditingClozeGroupId] = useState<string | null>(null);
  const [editClozeTemplate, setEditClozeTemplate] = useState('');

  if (!deck || !deckId) {
    return (
      <main className="container">
        <div className="card empty-state">
          مجموعه مورد نظر یافت نشد. <Link to="/">بازگشت به مجموعه‌ها</Link>
        </div>
      </main>
    );
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'standard') {
      const res = addStandardCard(deckId, question, answer);
      if (!res.ok) {
        setError(res.error ?? 'خطا در افزودن کارت');
      } else {
        setQuestion('');
        setAnswer('');
      }
    } else {
      const parsed = parseClozeText(clozeText);
      if (!parsed.valid) {
        setError(parsed.error ?? 'متن جای خالی نامعتبر است.');
        return;
      }
      const res = addClozeGroup(deckId, clozeText);
      if (!res.ok) {
        setError(res.error ?? 'خطا در افزودن کارت جای خالی');
      } else {
        setClozeText('');
      }
    }
  };

  const handleSaveStandardEdit = (cardId: string) => {
    const res = updateStandardCard(cardId, editQ, editA);
    if (!res.ok) {
      setError(res.error ?? 'خطا در ویرایش');
    } else {
      setEditingCardId(null);
      setError('');
    }
  };

  const handleSaveClozeEdit = (groupId: string) => {
    const parsed = parseClozeText(editClozeTemplate);
    if (!parsed.valid) {
      setError(parsed.error ?? 'متن جای خالی نامعتبر است.');
      return;
    }
    updateClozeGroup(deckId, groupId, editClozeTemplate);
    setEditingClozeGroupId(null);
    setError('');
  };

  return (
    <main className="container">
      <div className="space-between" style={{ marginBottom: '1rem' }}>
        <h1>فلش‌کارت‌های مجموعه: {deck.name}</h1>
        <Link to="/" className="btn">
          بازگشت
        </Link>
      </div>

      <form className="card" onSubmit={handleAdd}>
        <div className="flex-row" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className={`btn ${mode === 'standard' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('standard');
              setError('');
            }}
          >
            کارت معمولی
          </button>
          <button
            type="button"
            className={`btn ${mode === 'cloze' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('cloze');
              setError('');
            }}
          >
            کارت جای خالی (Cloze)
          </button>
        </div>

        {mode === 'standard' ? (
          <>
            <div className="form-group">
              <label className="form-label">سوال</label>
              <textarea
                className="textarea"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="متن سوال را بنویسید..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">پاسخ</label>
              <textarea
                className="textarea"
                rows={2}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="متن پاسخ را بنویسید..."
              />
            </div>
          </>
        ) : (
          <div className="form-group">
            <label className="form-label">
              متن جای خالی (هر جای خالی را داخل [[ ]] قرار دهید، مثلاً: پایتخت ایران [[تهران]] است)
            </label>
            <textarea
              className="textarea"
              rows={3}
              value={clozeText}
              onChange={(e) => setClozeText(e.target.value)}
              placeholder="پایتخت ایران [[تهران]] و زبان رسمی آن [[فارسی]] است."
            />
          </div>
        )}

        {error && <div className="error-text" style={{ marginBottom: '0.75rem' }}>{error}</div>}
        <button type="submit" className="btn btn-primary">
          افزودن کارت
        </button>
      </form>

      {deckCards.length === 0 ? (
        <div className="card empty-state">هنوز هیچ کارتی در این مجموعه ثبت نشده است.</div>
      ) : (
        deckCards.map((card) => (
          <div key={card.id} className="card">
            {editingCardId === card.id ? (
              <div>
                <div className="form-group">
                  <label className="form-label">سوال</label>
                  <input
                    className="input"
                    value={editQ}
                    onChange={(e) => setEditQ(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">پاسخ</label>
                  <input
                    className="input"
                    value={editA}
                    onChange={(e) => setEditA(e.target.value)}
                  />
                </div>
                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSaveStandardEdit(card.id)}
                  >
                    ذخیره
                  </button>
                  <button type="button" className="btn" onClick={() => setEditingCardId(null)}>
                    انصراف
                  </button>
                </div>
              </div>
            ) : editingClozeGroupId && editingClozeGroupId === card.clozeGroupId ? (
              <div>
                <div className="form-group">
                  <label className="form-label">ویرایش متن جای خالی (وضعیت سایر کارت‌ها حفظ می‌شود)</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={editClozeTemplate}
                    onChange={(e) => setEditClozeTemplate(e.target.value)}
                  />
                </div>
                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSaveClozeEdit(editingClozeGroupId)}
                  >
                    ذخیره تغییرات جای خالی
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setEditingClozeGroupId(null)}
                  >
                    انصراف
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-between">
                <div>
                  <div className="flex-row" style={{ marginBottom: '0.5rem' }}>
                    <span className="badge badge-box">جعبه {card.box}</span>
                    <span className={`badge ${isCardDue(card) ? 'badge-due' : ''}`}>
                      {isCardDue(card) ? 'سررسید شده' : 'سررسید نشده'}
                    </span>
                    {card.type === 'cloze' && <span className="badge">جای خالی</span>}
                  </div>
                  <div>
                    <strong>سوال:</strong> {card.question}
                  </div>
                  <div>
                    <strong>پاسخ:</strong> {card.answer}
                  </div>
                </div>
                <div className="flex-row">
                  {card.type === 'standard' ? (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setEditingCardId(card.id);
                        setEditQ(card.question);
                        setEditA(card.answer);
                      }}
                    >
                      ویرایش
                    </button>
                  ) : (
                    card.clozeGroupId &&
                    card.clozeTemplate && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setEditingClozeGroupId(card.clozeGroupId ?? null);
                          setEditClozeTemplate(card.clozeTemplate ?? '');
                        }}
                      >
                        ویرایش جای خالی
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => deleteCard(card.id)}
                  >
                    حذف
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </main>
  );
};
