import { useEffect, useState, useCallback } from 'react';
import { FileText, Plus, Receipt, Bell, Search, Upload, X } from 'lucide-react';
import client from '../api/client';
import { PageHeader, StatusChip, MiniStat, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import { useToast } from '../components/ToastHost';
import { useAuth } from '../context/AuthContext';
import StudentDetail from '../components/StudentDetail';
import { printTable } from '../lib/print';

const fmt = (n) => Number(n).toLocaleString();

export default function Fees() {
  const { user } = useAuth();
  return user.role === 'Student' ? <StudentFees /> : <StaffFees />;
}

/* ---------------- STUDENT ---------------- */
function StudentFees() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [uploading, setUploading] = useState(false);

  const load = () => {
    setData(null);
    client.get('/fees/me').then((r) => setData(r.data)).catch(() => setData(false));
    client.get('/fees/me/history').then((r) => setHistory(r.data)).catch(() => setHistory([]));
  };
  useEffect(() => { load(); }, []);

  async function uploadReceipt(file) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('receipt', file);
      const { data: res } = await client.post('/fees/me/receipt', fd);
      toast(res.message || 'Receipt uploaded'); load();
    } catch (err) { toast(err.response?.data?.message || 'Upload failed'); }
    finally { setUploading(false); }
  }

  if (data === null) return (<><PageHeader title="My Fees" crumb="Fee Management" /><Spinner /></>);
  if (data === false) return (<><PageHeader title="My Fees" crumb="Fee Management" /><div className="card2"><div className="card2-body">No fee records linked to your account.</div></div></>);

  const hasOutstanding = data.outstanding > 0;

  return (
    <>
      <PageHeader title="My Fees" crumb="Fee Management" actions={
        hasOutstanding ? (
          <label className="btn-primary-2" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
            <Upload size={16} /> {uploading ? 'Uploading…' : 'Upload Payment Receipt'}
            <input type="file" accept="image/*" hidden disabled={uploading} onChange={(e) => uploadReceipt(e.target.files[0])} />
          </label>
        ) : null
      } />

      {hasOutstanding && (
        <div className="card2" style={{ marginBottom: 20, borderLeft: '4px solid var(--maroon)' }}>
          <div className="card2-body" style={{ fontSize: '.9rem' }}>
            After paying at the treasurer's office, upload a photo of your receipt here. Your fee status will be updated to <b>Paid</b> once the receipt is submitted.
          </div>
        </div>
      )}

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <MiniStat icon="Wallet" value={`LKR ${fmt(data.paid)}`} label="Total paid" color="#28A745" />
        <MiniStat icon="Hourglass" value={`LKR ${fmt(data.outstanding)}`} label="Outstanding" color="#8B1E3F" />
        <MiniStat icon="Receipt" value={`LKR ${fmt(data.due)}`} label="Total due" color="#C89B3C" />
      </div>

      <div className="card2" style={{ marginBottom: 18 }}><div className="card2-head"><h5>Fee Records</h5></div><div className="card2-body">
        <div className="table-wrap">
          <table className="dt">
            <thead><tr><th>Term</th><th>Due (LKR)</th><th>Paid (LKR)</th><th>Balance (LKR)</th><th>Status</th><th>Receipt</th></tr></thead>
            <tbody>
              {data.records.map((f) => (
                <tr key={f.id}>
                  <td>{f.term}</td><td>{fmt(f.amount_due)}</td><td>{fmt(f.amount_paid)}</td>
                  <td>{fmt(f.amount_due - f.amount_paid)}</td><td><StatusChip status={f.status} /></td>
                  <td>{f.receipt ? <a href={f.receipt} target="_blank" rel="noreferrer" style={{ color: 'var(--maroon)', fontWeight: 600 }}>View</a> : <span className="text-muted-2">—</span>}</td>
                </tr>
              ))}
              {data.records.length === 0 && <tr><td colSpan={6} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No fee records.</td></tr>}
            </tbody>
          </table>
        </div>
      </div></div>

      <div className="card2"><div className="card2-head"><h5>Payment History</h5></div><div className="card2-body">
        {history.length === 0 ? <div className="text-muted-2">No payments recorded yet.</div> : (
          <div className="table-wrap"><table className="dt">
            <thead><tr><th>Date</th><th>For</th><th>Method</th><th>Amount (LKR)</th></tr></thead>
            <tbody>{history.map((p) => (
              <tr key={p.id}><td>{new Date(p.created_at).toLocaleDateString()}</td><td>{p.month_label || '—'}</td><td>{p.method}</td><td>{fmt(p.amount)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div></div>
    </>
  );
}

/* ---------------- STAFF ---------------- */
function StaffFees() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [summary, setSummary] = useState({});
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [payFor, setPayFor] = useState(null); // fee row or {} for generic

  const load = useCallback(() => {
    setRows(null);
    client.get('/fees', { params: { search, status } }).then((r) => setRows(r.data)).catch(() => setRows([]));
    client.get('/fees/summary').then((r) => setSummary(r.data)).catch(() => {});
  }, [search, status]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function collect(f) {
    const amount = f.amount_due - f.amount_paid;
    if (amount <= 0) return toast('Already fully paid');
    await client.post(`/fees/${f.id}/pay`, { amount });
    toast(`Recorded LKR ${fmt(amount)} for ${f.student_name}`); load();
  }

  function report() {
    if (!rows || rows.length === 0) return toast('Nothing to export');
    printTable({
      title: 'Fee Collection Report — B20 Hostel',
      subtitle: `Collected LKR ${fmt(summary.collected || 0)} · Outstanding LKR ${fmt(summary.outstanding || 0)} · Rate ${summary.rate || 0}%`,
      columns: ['Student', 'ID', 'Course', 'Due', 'Paid', 'Balance', 'Status'],
      rows: rows.map((f) => [f.student_name, f.student_no, f.course || '—', fmt(f.amount_due), fmt(f.amount_paid), fmt(f.amount_due - f.amount_paid), f.status]),
    });
  }

  const [sendingDue, setSendingDue] = useState(false);
  async function sendDueEmails() {
    if (!confirm('Send a Due Email Alert to all students with outstanding payments?')) return;
    setSendingDue(true);
    try {
      const { data } = await client.post('/fees/send-due-emails');
      toast(data.message || 'Due emails sent');
    } catch { toast('Could not send due emails'); }
    finally { setSendingDue(false); }
  }

  return (
    <>
      <PageHeader title="Fee Management" crumb="Fees" actions={<>
        <button className="btn-ghost" onClick={sendDueEmails} disabled={sendingDue}><Bell size={16} /> {sendingDue ? 'Sending…' : 'Send Due Emails'}</button>
        <button className="btn-ghost" onClick={report}><FileText size={16} /> Report</button>
        <button className="btn-primary-2" onClick={() => setPayFor({})}><Plus size={16} /> Record Payment</button>
      </>} />

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <MiniStat icon="Wallet" value={`LKR ${fmt(summary.collected || 0)}`} label="Collected" color="#28A745" />
        <MiniStat icon="Hourglass" value={`LKR ${fmt(summary.outstanding || 0)}`} label="Outstanding" color="#8B1E3F" />
        <MiniStat icon="Percent" value={`${summary.rate || 0}%`} label="Collection rate" color="#C89B3C" />
      </div>

      <div className="card2" style={{ marginTop: 6 }}><div className="card2-body">
        <div className="tbl-tools">
          <div className="search"><Search className="icon" /><input placeholder="Search students…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Paid</option><option>Unpaid</option></select>
        </div>
        {rows === null ? <Spinner /> : (
          <div className="table-wrap">
            <table className="dt">
              <thead><tr><th>Student</th><th>Course</th><th>Due</th><th>Paid</th><th>Balance</th><th>Status</th><th>Receipt</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
              <tbody>
                {rows.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div className="cellname" style={{ cursor: f.student_id ? 'pointer' : 'default' }} onClick={() => f.student_id && setDetailId(f.student_id)}>
                        <div className="mini-avatar" style={{ background: avatarColor(f.student_name) }}>{initials(f.student_name)}</div>
                        <div><strong>{f.student_name}</strong><small>{f.student_no}</small></div>
                      </div>
                    </td>
                    <td>{f.course || '—'}{f.batch ? ` · ${f.batch}` : ''}</td>
                    <td>{fmt(f.amount_due)}</td><td>{fmt(f.amount_paid)}</td><td>{fmt(f.amount_due - f.amount_paid)}</td>
                    <td><StatusChip status={f.status} /></td>
                    <td>{f.receipt ? <a href={f.receipt} target="_blank" rel="noreferrer" style={{ color: 'var(--maroon)', fontWeight: 600 }}>View</a> : <span className="text-muted-2">—</span>}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="act-btn ok" onClick={() => setPayFor(f)} title="Record payment"><Receipt size={15} /></button>{' '}
                      <button className="act-btn" onClick={() => toast(`Reminder sent to ${f.student_name}`)} title="Send reminder"><Bell size={15} /></button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={8} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No fee records match.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div></div>

      {detailId && <StudentDetail studentId={detailId} onClose={() => setDetailId(null)} />}
      {payFor && <RecordPaymentModal fee={payFor} rows={rows || []} onClose={() => setPayFor(null)} onDone={(msg) => { setPayFor(null); toast(msg); load(); }} />}
    </>
  );
}

function RecordPaymentModal({ fee, rows, onClose, onDone }) {
  const preset = fee && fee.student_no;
  const [studentNo, setStudentNo] = useState(preset ? fee.student_no : '');
  const [amount, setAmount] = useState(preset ? Math.max(0, fee.amount_due - fee.amount_paid) : '');
  const [month, setMonth] = useState('');
  const [method, setMethod] = useState('Cash');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!studentNo || !(Number(amount) > 0)) return;
    setSaving(true);
    try {
      const { data } = await client.post('/fees/record', { student_no: studentNo, amount: Number(amount), month_label: month, method });
      onDone(data.message || 'Payment recorded');
    } catch (err) { alert(err.response?.data?.message || 'Could not record payment'); setSaving(false); }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Record Payment</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          <div className="ff"><select value={studentNo} onChange={(e) => setStudentNo(e.target.value)} disabled={preset}>
            <option value="">Select student…</option>
            {rows.map((r) => <option key={r.id} value={r.student_no}>{r.student_name} · {r.student_no}</option>)}
          </select><label>Student</label></div>
          <div className="two-col">
            <div className="ff"><input type="number" min="1" placeholder=" " value={amount} onChange={(e) => setAmount(e.target.value)} /><label>Amount (LKR)</label></div>
            <div className="ff"><input placeholder=" " value={month} onChange={(e) => setMonth(e.target.value)} /><label>For month (e.g. July 2026)</label></div>
          </div>
          <div className="ff"><select value={method} onChange={(e) => setMethod(e.target.value)}><option>Cash</option><option>Bank Transfer</option><option>Online</option><option>Cheque</option></select><label>Method</label></div>
        </div>
        <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary-2" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Record Payment'}</button>
        </div>
      </div>
    </div>
  );
}
