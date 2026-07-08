// Sidebar navigation with per-role visibility.
// `roles` lists which roles may see (and reach) each item.
export const NAV = [
  { to: '/dashboard',     label: 'Dashboard',            icon: 'LayoutDashboard',       group: 'Main',       roles: ['Administrator', 'Warden', 'Student'] },
  { to: '/profile',       label: 'My Profile',           icon: 'IdCard',                group: 'Main',       roles: ['Student'] },

  { to: '/students',      label: 'Student Management',   icon: 'Users',                 group: 'Management', roles: ['Administrator', 'Warden'] },
  { to: '/hostels',       label: 'Hostel Management',    icon: 'Building2',             group: 'Management', roles: ['Administrator', 'Warden'] },
  { to: '/rooms',         label: 'Room Allocation',      icon: 'DoorOpen',              group: 'Management', roles: ['Administrator', 'Warden'] },
  { to: '/beds',          label: 'Bed Allocation',       icon: 'BedDouble',             group: 'Management', roles: ['Administrator', 'Warden'] },
  { to: '/attendance',    label: 'Attendance Tracking',  icon: 'CalendarCheck',         group: 'Management', roles: ['Administrator', 'Warden'] },

  { to: '/complaints',    label: 'Complaint Management', icon: 'MessageSquareWarning',  group: 'Operations', roles: ['Administrator', 'Warden', 'Student'] },
  { to: '/fees',          label: 'Fee Management',       icon: 'Wallet',                group: 'Operations', roles: ['Administrator', 'Warden', 'Student'] },
  { to: '/fee-structure', label: 'Fee Structure',        icon: 'Coins',                 group: 'Operations', roles: ['Administrator', 'Warden'] },
  { to: '/notices',       label: 'Notice Board',         icon: 'Megaphone',             group: 'Operations', roles: ['Administrator', 'Warden', 'Student'] },
  { to: '/notifications', label: 'Notifications',        icon: 'Bell',                  group: 'Operations', roles: ['Administrator', 'Warden', 'Student'] },

  { to: '/reports',       label: 'Reports & Analytics',  icon: 'PieChart',              group: 'System',     roles: ['Administrator', 'Warden'] },
  { to: '/reminders',     label: 'Fee Reminders',        icon: 'BellRing',              group: 'System',     roles: ['Administrator'] },
  { to: '/users',         label: 'User Management',      icon: 'UserCog',               group: 'System',     roles: ['Administrator'] },
  { to: '/settings',      label: 'System Settings',      icon: 'Settings',              group: 'System',     roles: ['Administrator', 'Warden'] },
];

export function navForRole(role) {
  return NAV.filter((item) => item.roles.includes(role));
}

const AVATAR_COLORS = ['#8B1E3F', '#6D142F', '#C89B3C', '#0e7c5a', '#1F3B73', '#a3431a'];

export function initials(name = '') {
  const clean = name.replace(/[^a-zA-Z ]/g, '').trim();
  return clean.split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || 'ST';
}
export function avatarColor(name = '') {
  let sum = 0; for (const c of name) sum += c.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}
