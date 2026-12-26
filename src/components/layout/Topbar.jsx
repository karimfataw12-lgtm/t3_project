import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { titleForPath, initialsFromName } from '../../lib/routeTitles';
import './Topbar.css';

const DEFAULT_NAME = 'A.K Fataw';

export default function Topbar({ collapsed, onToggleCollapse, onOpenDrawer, title }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [name, setName] = useState(() => localStorage.getItem('dk_user_name') || DEFAULT_NAME);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(name);
  const menuRef = useRef(null);

  const resolvedTitle = title || titleForPath(location.pathname);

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

        <h1 className="topbar-title">{resolvedTitle}</h1>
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