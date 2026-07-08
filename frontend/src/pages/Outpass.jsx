import { useEffect, useState, useCallback } from 'react';
import { Plus, Eye, Check, X, Search } from 'lucide-react';
import client from '../api/client';
import { PageHeader, StatusChip, Spinner } from '../components/ui';
import { useToast } from '../components/ToastHost';

export default function Outpass() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(() => {
    setRows(null);
    client.get('/outpass', { params: { search, status } }).then((r) => setRows(r.data)).catch(() => setRows([]));
  }, [search, status]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function decide(o, decision) {
    await client.patch(`/outpass/${o.id}/decision`, { status: decision });
    toast(`${o.request_no} ${decision.toLowerCase()}`);
    load();
  }

  return (
    <>
      <PageHeader title="Outpass Management" crumb="Outpass" actions={
        <button className="btn-primary-2" onClick={() => toast('New outpass request')}><Plus size={16} /> Request Outpass</button>
      } />

      <div className="card2"><div className="card2-body">
        <div className="tbl-tools">
          <div className="search"><Search className="icon" /><input placeholder="Search requests…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Pending</option><option>Approved</option><option>Rejected</option></select>
        </div>

        {rows === null ? <Spinner /> : (
          <div className="table-wrap">
            <table className="dt">
              <thead><tr><th>Request</th><th>Student</th><th>Reason</th><th>Duration</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td><strong>#{o.request_no}</strong></td><td className="text-muted-2">{o.student}</td><td>{o.reason}</td><td>{o.duration}</td>
                    <td><StatusChip status={o.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      {o.status === 'Pending' ? <>
                        <button className="act-btn ok" onClick={() => decide(o, 'Approved')} title="Approve"><Check size={15} /></button>{' '}
                        <button className="act-btn del" onClick={() => decide(o, 'Rejected')} title="Reject"><X size={15} /></button>
                      </> : <button className="act-btn" onClick={() => toast(`View #${o.request_no}`)}><Eye size={15} /></button>}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={6} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No outpass requests.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div></div>
    </>
  );
}
