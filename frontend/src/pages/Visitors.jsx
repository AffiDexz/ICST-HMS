import { useEffect, useState, useCallback } from 'react';
import { UserPlus, Search } from 'lucide-react';
import client from '../api/client';
import { PageHeader, StatusChip, MiniStat, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import { useToast } from '../components/ToastHost';

function fmtTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d) ? v : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Visitors() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setRows(null);
    client.get('/visitors', { params: { search } }).then((r) => setRows(r.data)).catch(() => setRows([]));
  }, [search]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const onPremises = (rows || []).filter((v) => v.status === 'On premises').length;

  return (
    <>
      <PageHeader title="Visitor Management" crumb="Visitors" actions={
        <button className="btn-primary-2" onClick={() => toast('New visitor check-in')}><UserPlus size={16} /> Register Visitor</button>
      } />

      <div className="two-col" style={{ marginBottom: 20 }}>
        <MiniStat icon="UserCheck" value={(rows || []).length} label="Visitors today" color="#8B1E3F" />
        <MiniStat icon="Users" value={onPremises} label="Currently on premises" color="#0e7c5a" />
      </div>

      <div className="card2"><div className="card2-body">
        <div className="tbl-tools">
          <div className="search"><Search className="icon" /><input placeholder="Search visitor or student…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        </div>

        {rows === null ? <Spinner /> : (
          <div className="table-wrap">
            <table className="dt">
              <thead><tr><th>Visitor</th><th>Visiting</th><th>Relation</th><th>Time In</th><th>Time Out</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((v) => (
                  <tr key={v.id}>
                    <td><div className="cellname"><div className="mini-avatar" style={{ background: avatarColor(v.visitor_name) }}>{initials(v.visitor_name)}</div><strong>{v.visitor_name}</strong></div></td>
                    <td className="text-muted-2">{v.visiting}</td><td>{v.relation}</td>
                    <td>{fmtTime(v.time_in)}</td><td>{fmtTime(v.time_out)}</td>
                    <td><StatusChip status={v.status} /></td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={6} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No visitors recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div></div>
    </>
  );
}
