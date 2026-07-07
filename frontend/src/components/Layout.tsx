import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <header className="app-header">
        <span className="wordmark">
          Ticket Tracker<span className="dot">.</span>
        </span>
        <nav className="app-nav">
          <NavLink to="/board">Board</NavLink>
          <NavLink to="/teams">Teams</NavLink>
          <NavLink to="/epics">Epics</NavLink>
        </nav>
        <span className="app-spacer" />
        <div className="user-menu">
          <button
            className="user-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
          >
            {user?.email} <span aria-hidden>▾</span>
          </button>
          {menuOpen && (
            <div className="user-pop" onMouseLeave={() => setMenuOpen(false)}>
              <button onClick={handleLogout}>Log out</button>
            </div>
          )}
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
