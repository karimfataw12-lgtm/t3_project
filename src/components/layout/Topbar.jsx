import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { initialsFromName } from '../../lib/routeTitles';
import './Topbar.css';

const DEFAULT_NAME = 'A.K Fataw';

// separate component, so only this part re-renders as the clock ticks
function Welcome({ name }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const date = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = now.toLocaleTimeString('en-GB');

  return (
    <div className="topbar-welcome">
      <p className="topbar-greeting">{greeting}, {name}</p>
      <p className="topbar-datetime">
        <span>{date}</span>
        <time className="topbar-clock">{time}</time>
      </p>
    </div>
  );
}

export default function Topbar({ collapsed, onToggleCollapse, onOpenDrawer }) {
  const navigate = useNavigate();
  const [name, setName] = useState(() => localStorage.getItem('dk_user_name') || DEFAULT_NAME);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(name);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!localStorage.getItem('dk_user_name')) {
      localStorage.setItem('dk_user_name', DEFAULT_NAME);
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
        setEditingName(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate('/login');
  }

  function startEditName() {
    setNameDraft(name);
    setEditingName(true);
  }

  function saveName(e) {
    e.preventDefault();
    const clean = nameDraft.trim() || DEFAULT_NAME;
    setName(clean);
    localStorage.setItem('dk_user_name', clean);
    setEditingName(false);
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-toggle topbar-toggle-desktop"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? '»' : '«'}
        </button>

        <button
          type="button"
          className="topbar-toggle topbar-toggle-mobile"
          onClick={onOpenDrawer}
          aria-label="Open menu"
        >
          ☰
        </button>

        <Welcome name={name} />
      </div>

      <div className="topbar-right" ref={menuRef}>
        <button
          type="button"
          className="topbar-user"
          onClick={() => setMenuOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <span className="topbar-avatar">{initialsFromName(name)}</span>
          <span className="topbar-username">{name}</span>
          <span className="topbar-caret">▾</span>
        </button>

        {menuOpen && (
          <div className="topbar-menu" role="menu">
            {editingName ? (
              <form className="topbar-name-form" onSubmit={saveName}>
                <input
                  className="topbar-name-input"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  autoFocus
                  placeholder="Your name"
                />
                <button type="submit" className="topbar-name-save">Save</button>
              </form>
            ) : (
              <button
                type="button"
                className="topbar-menu-item"
                onClick={startEditName}
                role="menuitem"
              >
                Change name
              </button>
            )}
            <button
              type="button"
              className="topbar-menu-item topbar-menu-item-danger"
              onClick={handleSignOut}
              role="menuitem"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}