import { useEffect, useState, useCallback } from 'react';
import { Plus, Eye, Pencil, Settings2, Search, X } from 'lucide-react';
import client from '../api/client';
import { PageHeader, StatusChip, MiniStat, Spinner } from '../components/ui';
import { useToast } from '../components/ToastHost';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Closed'];
const CATEGORIES = ['Electrical', 'Plumbing', 'Carpentry', 'Network', 'Sanitation', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const STUDENT_EDITABLE = ['Pending', 'Under Review'];

export default function Complaints() {
  const toast = useToast();
  const { user } = useAuth();
  const isStaff = user.role === 'Administrator' || user.role === 'Warden';

  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit'|'manage', complaint }

  const load = useCallback(() => {
    setRows(null);
    client.get('/complaints', { params: { search, status } }).then((r) => setRows(r.data)).catch(() => setRows([]));
  }, [search, status]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const counts = (rows || []).reduce((a, c) => { a[c.status] = (a[c.status] || 0) + 1; return a; }, {});

  return (
    <>
      <PageHeader title="Complaint Management" crumb="Complaints" actions={
        <button className="btn-primary-2" onClick={() => setModal({ mode: 'create' })}><Plus size={16} /> {isStaff ? 'Log Complaint' : 'Submit Complaint'}</button>
      } />

      {isStaff && (
        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
          <MiniStat icon="Inbox" value={counts.Pending || 0} label="Pending" color="#8B1E3F" />
          <MiniStat icon="Loader" value={(counts['Under Review'] || 0) + (counts['In Progress'] || 0)} label="Active" color="#C89B3C" />
          <MiniStat icon="CheckCircle" value={counts.Resolved || 0} label="Resolved" color="#28A745" />
          <MiniStat icon="Archive" value={counts.Closed || 0} label="Closed" color="#64748B" />
        </div>
      )}

      <div className="card2" style={{ marginTop: 6 }}><div className="card2-body">
        <div className="tbl-tools">
          <div className="search"><Search className="icon" /><input placeholder="Search complaints…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {rows === null ? <Spinner /> : (
          <div className="table-wrap">
            <table className="dt">
              <thead><tr><th>Ticket</th><th>Issue</th>{isStaff && <th>Raised by</th>}<th>Category</th><th>Status</th>{isStaff && <th>Assigned</th>}<th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td><strong>#{c.ticket_no}</strong></td>
                    <td>{c.issue}</td>
                    {isStaff && <td className="text-muted-2">{c.raised_by}</td>}
                    <td>{c.category}</td>
                    <td><StatusChip status={c.status} /></td>
                    {isStaff && <td className="text-muted-2">{c.assigned_to || '—'}</td>}
                    <td style={{ textAlign: 'right' }}>
                      <button className="act-btn" onClick={() => setModal({ mode: 'view', complaint: c })}><Eye size={15} /></button>{' '}
                      {isStaff
                        ? <button className="act-btn" title="Manage" onClick={() => setModal({ mode: 'manage', complaint: c })}><Settings2 size={15} /></button>
                        : STUDENT_EDITABLE.includes(c.status) && <button className="act-btn" title="Edit" onClick={() => setModal({ mode: 'edit', complaint: c })}><Pencil size={15} /></button>}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={isStaff ? 7 : 5} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No complaints yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div></div>

      {modal && (
        <ComplaintModal
          mode={modal.mode}
          complaint={modal.complaint}
          isStaff={isStaff}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); toast('Complaint saved'); }}
        />
      )}
    </>
  );
}

function ComplaintModal({ mode, complaint, isStaff, onClose, onSaved }) {
  const view = mode === 'view';
  const manage = mode === 'manage';
  const [form, setForm] = useState({
    issue: complaint?.issue || '', description: complaint?.description || '',
    category: complaint?.category || 'Other', priority: complaint?.priority || 'Medium',
    status: complaint?.status || 'Pending', assigned_to: complaint?.assigned_to || '', remarks: complaint?.remarks || '',
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    if (manage) {
      await client.patch(`/complaints/${complaint.id}/manage`, { assigned_to: form.assigned_to, remarks: form.remarks, status: form.status });
    } else if (mode === 'edit') {
      await client.put(`/complaints/${complaint.id}`, { issue: form.issue, description: form.description, category: form.category, priority: form.priority });
    } else {
      await client.post('/complaints', { issue: form.issue, description: form.description, category: form.category, priority: form.priority });
    }
    onSaved();
  }

  const title = { create: 'Submit Complaint', edit: 'Edit Complaint', manage: 'Manage Complaint', view: `Complaint #${complaint?.ticket_no}` }[mode];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>{title}</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          {view ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><strong>{complaint.issue}</strong></div>
              <p className="text-muted-2" style={{ margin: 0 }}>{complaint.description || 'No description provided.'}</p>
              <div className="text-muted-2" style={{ fontSize: '.85rem' }}>Category: {complaint.category} · Priority: {complaint.priority}</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>Status: <StatusChip status={complaint.status} /></div>
              {complaint.assigned_to && <div className="text-muted-2" style={{ fontSize: '.85rem' }}>Assigned to: {complaint.assigned_to}</div>}
              {complaint.remarks && <div style={{ fontSize: '.85rem' }}><b>Remarks:</b> {complaint.remarks}</div>}
            </div>
          ) : manage ? (
            <>
              <div className="ff"><input placeholder=" " value={form.assigned_to} onChange={set('assigned_to')} /><label>Assign to (staff name)</label></div>
              <div className="ff"><select value={form.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select><label>Status</label></div>
              <div className="ff"><textarea placeholder=" " value={form.remarks} onChange={set('remarks')} /><label>Remarks</label></div>
            </>
          ) : (
            <>
              <div className="ff"><input placeholder=" " value={form.issue} onChange={set('issue')} /><label>Issue title</label></div>
              <div className="ff"><textarea placeholder=" " value={form.description} onChange={set('description')} /><label>Description</label></div>
              <div className="two-col">
                <div className="ff"><select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select><label>Category</label></div>
                <div className="ff"><select value={form.priority} onChange={set('priority')}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select><label>Priority</label></div>
              </div>
            </>
          )}
        </div>
        {!view && (
          <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
            <button className="btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn-primary-2" onClick={save}>Save</button>
          </div>
        )}
      </div>
    </div>
  );
}
