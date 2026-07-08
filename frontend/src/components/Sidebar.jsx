import { NavLink } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { navForRole, initials } from '../data/nav';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const items = navForRole(user?.role);
  let lastGroup = null;

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <img src="/icst-shield.png" alt="ICST" />
        <div className="sidebar-title">
          <strong>INTERNATIONAL CAMPUS</strong>
          <small>OF SCIENCE AND TECHNOLOGY</small>
        </div>
      </div>

      <nav className="nav-scroll">
        {items.map((item) => {
          const Icon = Icons[item.icon] || Icons.Circle;
          const groupLabel = item.group !== lastGroup ? item.group : null;
          lastGroup = item.group;
          return (
            <div key={item.to}>
              {groupLabel && <div className="nav-label">{groupLabel}</div>}
              <NavLink to={item.to} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                <Icon className="icon" />
                <span>{item.label}</span>
              </NavLink>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-user">
        <div className="avatar">{initials(user?.name)}</div>
        <div className="info">
          <strong>{user?.name}</strong>
          <small>{user?.role}</small>
        </div>
        <button className="logout-ic" onClick={logout} title="Sign out">
          <Icons.LogOut className="icon" size={18} />
        </button>
      </div>
    </aside>
  );
}

