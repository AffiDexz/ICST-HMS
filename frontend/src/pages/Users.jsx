import { useEffect, useState, useCallback } from 'react';
import { UserPlus, Shield, UserX, Search, X } from 'lucide-react';
import client from '../api/client';
import { PageHeader, StatusChip, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import { useToast } from '../components/ToastHost';
import { useAuth } from '../context/AuthContext';

export default function Users() {
  const toast = useToast();
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [denied, setDenied] = useState(false);
  const [invite, setInvite] = useState(false);

  const load = useCallback(() => {
    setRows(null); setDenied(false);
    client.get('/users', { params: { search, role } })
      .then((r) => setRows(r.data))
      .catch((e) => { if (e.response?.status === 403) setDenied(true); setRows([]); });
  }, [search, role]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  return (
    <>
      <PageHeader title="User Management" crumb="Users" actions={
        <button className="btn-primary-2" onClick={() => setInvite(true)}><UserPlus size={16} /> Invite User</button>
      } />

      {denied ? (
        <div className="card2"><div className="card2-body text-muted-2">
          User Management is restricted to Administrators. You are signed in as <b>{user?.role}</b>. Sign in with the admin account (affan@icst.lk) to view this module.
        </div></div>
      ) : (
        <div className="card2"><div className="card2-body">
          <div className="tbl-tools">
            <div className="search"><Search className="icon" /><input placeholder="Search users…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <select value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option>Administrator</option><option>Warden</option><option>Student</option></select>
          </div>

          {rows === null ? <Spinner /> : (
            <div className="table-wrap">
              <table className="dt">
                <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id}>
                      <td><div className="cellname"><div className="mini-avatar" style={{ background: avatarColor(u.name) }}>{initials(u.name)}</div><strong>{u.name}</strong></div></td>
                      <td className="text-muted-2">{u.email}</td><td><span className="chip c-blue">{u.role}</span></td>
                      <td><StatusChip status={u.status} /></td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={4} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No users found.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div></div>
      )}

      {invite && <InviteModal onClose={() => setInvite(false)} onSaved={(msg) => { setInvite(false); load(); toast(msg); }} />}
    </>
  );
}

function InviteModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', role: 'Student', password: 'hms@2026' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    if (!form.name.trim() || !form.email.trim()) return;
    setSaving(true);
    try {
      const { data } = await client.post('/users', form);
      onSaved(data.message || 'User invited');
    } catch (err) { alert(err.response?.data?.message || 'Could not invite user'); setSaving(false); }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Invite User</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          <div className="ff"><input placeholder=" " value={form.name} onChange={set('name')} /><label>Full name</label></div>
          <div className="ff"><input placeholder=" " value={form.email} onChange={set('email')} /><label>Email</label></div>
          <div className="two-col">
            <div className="ff"><select value={form.role} onChange={set('role')}><option>Student</option><option>Warden</option><option>Administrator</option></select><label>Role</label></div>
            <div className="ff"><input placeholder=" " value={form.password} onChange={set('password')} /><label>Temporary password</label></div>
          </div>
          <p className="text-muted-2" style={{ fontSize: '.8rem', margin: 0 }}>The user signs in with this email and temporary password. You can bulk-create student accounts later from your email list.</p>
        </div>
        <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary-2" onClick={save} disabled={saving}>{saving ? 'Inviting…' : 'Send Invite'}</button>
        </div>
      </div>
    </div>
  );
}
