import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { state } = useApp();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <strong>جعبه لایتنر</strong>
        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            مجموعه‌ها
          </NavLink>
          <NavLink to="/cards" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            همه کارت‌ها
          </NavLink>
          {state.activeSession && !state.activeSession.isFinished && (
            <NavLink
              to={`/study/${state.activeSession.deckId}`}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              ادامه جلسه فعال
            </NavLink>
          )}
          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            تنظیمات
          </NavLink>
        </nav>
      </div>
    </header>
  );
};
