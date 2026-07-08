import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Appbar from './Appbar';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('icst_theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bsTheme = theme;
    localStorage.setItem('icst_theme', theme);
  }, [theme]);

  const cls = ['app', collapsed && 'collapsed', mobileOpen && 'mobile-open'].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <Appbar
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onToggleSidebar={() => setCollapsed((c) => !c)}
        onToggleMobile={() => setMobileOpen((m) => !m)}
      />
      <div className="backdrop" onClick={() => setMobileOpen(false)} />
      <Sidebar />
      <div className="main">
        <div className="content">
          <Outlet context={{ theme }} />
        </div>
      </div>
    </div>
  );
}
