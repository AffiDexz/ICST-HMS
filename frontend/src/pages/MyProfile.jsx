import { useEffect, useState } from 'react';
import { Pencil, Save, X, Lock } from 'lucide-react';
import { PageHeader, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import client from '../api/client';
import { useToast } from '../components/ToastHost';

export default function MyProfile() {
  const toast = useToast();
  const [s, setS] = useState(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ name: '', contact: '' });
  const [saving, setSaving] = useState(false);

  const load = () => client.get('/students/me').then((r) => { setS(r.data); setForm({ name: r.data.name, contact: r.data.contact || '' }); }).catch(() => setS(false));
  useEffect(() => { load(); }, []);

  async function save() {
    if (!form.name.trim()) return toast('Name cannot be empty');
    setSaving(true);
    try {
      await client.put('/students/me', { name: form.name, contact: form.contact });
      toast('Profile updated');
      setEdit(false);
      load();
    } catch { toast('Could not update profile'); }
    finally { setSaving(false); }
  }

  if (s === null) return (<><PageHeader title="My Profile" crumb="Profile" /><Spinner /></>);
  if (s === false) return (<><PageHeader title="My Profile" crumb="Profile" /><div className="card2"><div className="card2-body">No profile linked to this account.</div></div></>);

  // Editable vs locked (managed by the warden's office) fields.
  const locked = [
    ['Student number', s.student_no], ['University email', s.email],
    ['Hostel block', s.block || '—'], ['Room', s.room_no || '—'],
    ['Bed', s.bed_no || '—'], ['Term', s.term], ['Fee status', s.fee_status],
  ];

  return (
    <>
      <PageHeader title="My Profile" crumb="Profile" actions={
        !edit
          ? <button className="btn-primary-2" onClick={() => setEdit(true)}><Pencil size={16} /> Edit Profile</button>
          : <>
              <button className="btn-ghost" onClick={() => { setEdit(false); setForm({ name: s.name, contact: s.contact || '' }); }}><X size={16} /> Cancel</button>
              <button className="btn-primary-2" onClick={save} disabled={saving}><Save size={16} /> {saving ? 'Saving…' : 'Save'}</button>
            </>
      } />

      <div className="card2" style={{ maxWidth: 640 }}>
        <div className="card2-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
            <div className="mini-avatar" style={{ width: 64, height: 64, borderRadius: 16, fontSize: '1.4rem', background: avatarColor(s.name) }}>{initials(form.name || s.name)}</div>
            <div>
              <h4 className="brandfont" style={{ margin: 0 }}>{form.name || s.name}</h4>
              <div className="text-muted-2">{s.student_no} · Student</div>
            </div>
          </div>

          {/* Editable fields */}
          {edit ? (
            <div className="two-col" style={{ marginBottom: 6 }}>
              <div className="ff"><input placeholder=" " value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><label>Full name</label></div>
              <div className="ff"><input placeholder=" " value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /><label>Contact number</label></div>
            </div>
          ) : (
            <>
              <div className="settings-row"><span className="text-muted-2">Full name</span><strong>{s.name}</strong></div>
              <div className="settings-row"><span className="text-muted-2">Contact</span><strong>{s.contact || '—'}</strong></div>
            </>
          )}

          {/* Locked fields */}
          {locked.map(([k, v]) => (
            <div className="settings-row" key={k}>
              <span className="text-muted-2" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Lock size={13} /> {k}</span>
              <strong>{v}</strong>
            </div>
          ))}
          <p className="text-muted-2" style={{ fontSize: '.8rem', marginTop: 12, marginBottom: 0 }}>
            Locked fields (block, room, bed, term, fee status) are managed by the warden's office.
          </p>
        </div>
      </div>
    </>
  );
}
