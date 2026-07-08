import { useEffect, useState, useCallback } from 'react';
import { Bell, BellRing, CheckCheck, Wallet } from 'lucide-react';
import { PageHeader, Spinner } from '../components/ui';
import client from '../api/client';
import { useToast } from '../components/ToastHost';

function ago(ts) {
  const d = new Date(ts); if (isNaN(d)) return '';
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export default function Notifications() {
  const toast = useToast();
  const [rows, setRows] = useState(null);

  const load = useCallback(() => {
    setRows(null);
    client.get('/notifications/me').then((r) => setRows(r.data.notifications)).catch(() => setRows([]));
  }, []);
  useEffect(load, [load]);

  async function markAll() { await client.patch('/notifications/read-all'); toast('All marked as read'); load(); }
  async function markOne(n) { if (n.is_read) return; await client.patch(`/notifications/${n.id}/read`); load(); }

  return (
    <>
      <PageHeader title="Notifications" crumb="Notifications" actions={
        <button className="btn-ghost" onClick={markAll}><CheckCheck size={16} /> Mark all read</button>
      } />

      {rows === null ? <Spinner /> : rows.length === 0 ? (
        <div className="card2"><div className="card2-body text-muted-2" style={{ textAlign: 'center', padding: 40 }}>
          <Bell size={30} style={{ opacity: .4 }} /><div style={{ marginTop: 8 }}>You have no notifications.</div>
        </div></div>
      ) : rows.map((n) => (
        <div className="notice" key={n.id} style={{ cursor: 'pointer', opacity: n.is_read ? .7 : 1 }} onClick={() => markOne(n)}>
          <div className="nb-ic" style={{ background: n.type === 'Fee Reminder' ? '#a3431a' : '#8B1E3F' }}>
            {n.type === 'Fee Reminder' ? <Wallet size={20} /> : <BellRing size={20} />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <h6 style={{ margin: 0 }}>{n.title}</h6>
              {!n.is_read && <span className="chip c-maroon">New</span>}
            </div>
            <p style={{ marginTop: 4 }}>{n.message}</p>
            <div className="meta"><span>{ago(n.created_at)}</span><span>{n.type}</span></div>
          </div>
        </div>
      ))}
    </>
  );
}
