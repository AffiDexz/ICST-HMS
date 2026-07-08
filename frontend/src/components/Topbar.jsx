import { Menu, PanelLeftClose, Search, Plus, Moon, Sun, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ToastHost';
import { initials } from '../data/nav';

export default function Topbar({ onToggleSidebar, onToggleMobile, theme, onToggleTheme }) {
  const { user } = useAuth();
  const toast = useToast();

  return (
    <header className="topbar">
      <button className="icon-btn mobile-toggle" onClick={onToggleMobile}><Menu className="icon" /></button>
      <button className="icon-btn" onClick={onToggleSidebar}><PanelLeftClose className="icon" /></button>

      <div className="topsearch">
        <Search className="icon" />
        <input placeholder="Search students, rooms, complaints…" />
      </div>

      <div style={{ flex: 1 }} />

      <button className="icon-btn" onClick={() => toast('Quick actions')}><Plus className="icon" /></button>
      <button className="icon-btn" onClick={onToggleTheme}>
        {theme === 'dark' ? <Sun className="icon" /> : <Moon className="icon" />}
      </button>
      <button className="icon-btn" onClick={() => toast('3 new notifications')}>
        <Bell className="icon" /><span className="dot" />
      </button>

      <div className="top-avatar" onClick={() => toast('Profile menu')}>
        <div className="nm">
          <strong>{user?.name}</strong>
          <small>{user?.role}</small>
        </div>
        <div className="avatar" style={{ width: 36, height: 36 }}>{initials(user?.name)}</div>
      </div>
    </header>
  );
}
