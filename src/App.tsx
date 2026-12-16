import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { DecksPage } from './pages/DecksPage';
import { DeckDetailPage } from './pages/DeckDetailPage';
import { StudyPage } from './pages/StudyPage';
import { AllCardsPage } from './pages/AllCardsPage';
import { SettingsPage } from './pages/SettingsPage';
import { QuizPage } from './pages/QuizPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<DecksPage />} />
          <Route path="/decks/:deckId" element={<DeckDetailPage />} />
          <Route path="/study/:deckId" element={<StudyPage />} />
          <Route path="/cards" element={<AllCardsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/quiz/:deckId" element={<QuizPage />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
