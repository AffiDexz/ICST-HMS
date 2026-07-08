import { useEffect, useState, useCallback } from 'react';
import { Plus, Megaphone, Pencil, Trash2, User, Clock, X } from 'lucide-react';
import client from '../api/client';
import { PageHeader, Spinner } from '../components/ui';
import { useToast } from '../components/ToastHost';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['General', 'Hostel', 'Maintenance', 'Fee Reminder', 'Emergency', 'Events'];
const CAT_COLOR = {
  General: '#1F3B73', Hostel: '#8B1E3F', Maintenance: '#C89B3C',
  'Fee Reminder': '#a3431a', Emergency: '#DC3545', Events: '#0e7c5a',
};

function ago(ts) {
  const d = new Date(ts); if (isNaN(d)) return '';
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export default function Notices() {
  const toast = useToast();
  const { user } = useAuth();
  const isStaff = user.role === 'Administrator' || user.role === 'Warden';

  const [rows, setRows] = useState(null);
  const [category, setCategory] = useState('');
  const [modal, setModal] = useState(null);

  const load = useCallback(() => {
    setRows(null);
    client.get('/notices', { params: { category } }).then((r) => setRows(r.data)).catch(() => setRows([]));
  }, [category]);

  useEffect(load, [load]);

  async function remove(n) {
    if (!confirm(`Delete "${n.title}"?`)) return;
    await client.delete(`/notices/${n.id}`);
    toast('Notice deleted'); load();
  }

  return (
    <>
      <PageHeader title="Notice Board" crumb="Notices" actions={
        isStaff ? <button className="btn-primary-2" onClick={() => setModal({})}><Plus size={16} /> Post Notice</button> : null
      } />

      <div className="tbl-tools" style={{ marginBottom: 18 }}>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {rows === null ? <Spinner /> : rows.length === 0 ? (
        <div className="card2"><div className="card2-body text-muted-2">No notices to show.</div></div>
      ) : rows.map((n) => (
        <div className="notice" key={n.id}>
          <div className="nb-ic" style={{ background: CAT_COLOR[n.category] || '#8B1E3F' }}><Megaphone size={20} /></div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <h6 style={{ margin: 0 }}>{n.title}</h6>
              <span className="chip" style={{ background: `${CAT_COLOR[n.category]}1a`, color: CAT_COLOR[n.category] }}>{n.category}</span>
            </div>
            <p style={{ marginTop: 4 }}>{n.body}</p>
            <div className="meta"><span><User size={13} /> {n.posted_by}</span><span><Clock size={13} /> {ago(n.created_at)}</span><span>{n.audience}</span></div>
          </div>
          {isStaff && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="act-btn" onClick={() => setModal(n)}><Pencil size={15} /></button>
              <button className="act-btn del" onClick={() => remove(n)}><Trash2 size={15} /></button>
            </div>
          )}
        </div>
      ))}

      {modal && <NoticeModal notice={modal.id ? modal : null} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); toast('Notice saved'); }} />}
    </>
  );
}

function NoticeModal({ notice, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: notice?.title || '', body: notice?.body || '',
    category: notice?.category || 'General', audience: notice?.audience || 'All residents',
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    if (!form.title || !form.body) return;
    if (notice) await client.put(`/notices/${notice.id}`, form);
    else await client.post('/notices', form);
    onSaved();
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>{notice ? 'Edit Notice' : 'Post Notice'}</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          <div className="ff"><input placeholder=" " value={form.title} onChange={set('title')} /><label>Notice title</label></div>
          <div className="two-col">
            <div className="ff"><select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select><label>Category</label></div>
            <div className="ff"><select value={form.audience} onChange={set('audience')}><option>All residents</option><option>Block A</option><option>Block B</option><option>Block C</option><option>Block D</option></select><label>Audience</label></div>
          </div>
          <div className="ff"><textarea placeholder=" " value={form.body} onChange={set('body')} /><label>Message</label></div>
        </div>
        <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary-2" onClick={save}>Publish</button>
        </div>
      </div>
    </div>
  );
}
