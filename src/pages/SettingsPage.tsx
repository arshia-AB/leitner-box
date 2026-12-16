import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { createExportJson, parseImportJson } from '../logic/storage';

export const SettingsPage: React.FC = () => {
  const { state, updateSettings, importData } = useApp();
  const [importMsg, setImportMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const handleExport = () => {
    const json = createExportJson(state.decks, state.cards);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leitner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportJson(text);
      if (!result.valid) {
        setImportMsg({ type: 'error', text: result.error });
      } else {
        importData(result.decks, result.cards);
        setImportMsg({
          type: 'success',
          text: `${result.decks.length} مجموعه و ${result.cards.length} کارت با موفقیت وارد شد.`,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <main className="container">
      <h1>تنظیمات</h1>

      <div className="card">
        <h2>حالت آزمایشی (فاصله مرور دقیقه‌ای)</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          در حالت عادی فاصله مرور جعبه‌های ۱ تا ۵ به ترتیب ۱، ۲، ۴، ۸ و ۱۶ روز است. با فعال کردن
          این گزینه، فواصل بر حسب دقیقه محاسبه می‌شوند.
        </p>
        <label className="flex-row" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={state.settings.testMode}
            onChange={(e) => updateSettings({ testMode: e.target.checked })}
          />
          <span>فعال‌سازی حالت آزمایشی (بر حسب دقیقه)</span>
        </label>
      </div>

      <div className="card">
        <h2>ورود و خروج داده‌ها (JSON)</h2>
        <div className="flex-row" style={{ marginTop: '1rem' }}>
          <button type="button" className="btn btn-primary" onClick={handleExport}>
            خروجی گرفتن (Export JSON)
          </button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            ورود فایل JSON (Import)
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </label>
        </div>
        {importMsg && (
          <div className={importMsg.type === 'error' ? 'error-text' : 'success-text'}>
            {importMsg.text}
          </div>
        )}
      </div>
    </main>
  );
};
