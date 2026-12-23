import './Topbar.css';

export default function Topbar({ collapsed, onToggleCollapse, onOpenDrawer }) {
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

        <div className="topbar-title">T3 Project — Site Forms</div>
      </div>

      <div className="topbar-right">Shared access</div>
    </header>
  );
}