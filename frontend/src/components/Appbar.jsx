import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, PanelLeftClose, Search, Moon, Sun, Bell, LogOut, User, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials } from '../data/nav';
import client from '../api/client';

export default function Appbar({ onToggleSidebar, onToggleMobile, theme, onToggleTheme }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    client.get('/notifications/me').then((r) => setUnread(r.data.unread || 0)).catch(() => {});
  }, []);
  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const isStudent = user?.role === 'Student';

  return (
    <header className="appbar">
      <button className="icon-btn mobile-toggle" onClick={onToggleMobile}><Menu className="icon" /></button>
      <button className="icon-btn" onClick={onToggleSidebar}><PanelLeftClose className="icon" /></button>
      <div className="appbar-sys"><strong>ICST Hostel</strong><small>Management System</small></div>
      <div className="topsearch"><Search className="icon" /><input placeholder="Search…" /></div>
      <div style={{ flex: 1 }} />
      <button className="icon-btn" onClick={onToggleTheme}>{theme === 'dark' ? <Sun className="icon" /> : <Moon className="icon" />}</button>
      <button className="icon-btn" onClick={() => navigate('/notifications')} title="Notifications">
        <Bell className="icon" />{unread > 0 && <span className="dot-badge">{unread}</span>}
      </button>
      <div className="top-avatar" style={{ position: 'relative' }} ref={ref} onClick={() => setOpen((o) => !o)}>
        <div className="nm"><strong>{user?.name}</strong><small>{user?.role}</small></div>
        <div className="avatar" style={{ width: 36, height: 36 }}>{initials(user?.name)}</div>
        <ChevronDown size={15} style={{ color: 'var(--muted)' }} />
        {open && (
          <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: 250, zIndex: 3000, background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 14, boxShadow: 'var(--shadow-lg)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '16px', display: 'flex', gap: 12, alignItems: 'center', borderBottom: '1px solid var(--line)' }}>
              <div className="avatar" style={{ width: 42, height: 42 }}>{initials(user?.name)}</div>
              <div style={{ overflow: 'hidden' }}>
                <strong style={{ display: 'block', fontSize: '.9rem' }}>{user?.name}</strong>
                <small className="text-muted-2" style={{ fontSize: '.75rem', wordBreak: 'break-all' }}>{user?.email}</small>
                <div><span className="chip c-maroon" style={{ marginTop: 4 }}>{user?.role}</span></div>
              </div>
            </div>
            {isStudent && <button className="pm-item" onClick={() => { setOpen(false); navigate('/profile'); }} style={pmStyle}><User size={16} /> My Profile</button>}
            <button className="pm-item" onClick={() => { setOpen(false); logout(); }} style={{ ...pmStyle, color: 'var(--danger)' }}><LogOut size={16} /> Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}
const pmStyle = { width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '.88rem', color: 'var(--text)', textAlign: 'left' };
