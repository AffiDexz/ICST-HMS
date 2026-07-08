import { useEffect, useState } from 'react';
import { X, KeyRound } from 'lucide-react';
import client from '../api/client';
import { initials, avatarColor } from '../data/nav';
import { StatusChip, Spinner } from './ui';
import { useAuth } from '../context/AuthContext';

// Shared student-details modal.
//   showFees=true      -> show fee records + payment history (Fee Management, Rooms)
//   showPassword=true  -> show staff-only password change (Student Management)
export default function StudentDetail({ studentId, onClose, showFees = true, showPassword = false }) {
  const { user } = useAuth();
  const isStaff = user?.role === 'Administrator' || user?.role === 'Warden';
  const [s, setS] = useState(null);
  const [fees, setFees] = useState(null);
  const [history, setHistory] = useState(null);
  const [pwd, setPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    client.get(`/students/${studentId}`).then((r) => setS(r.data)).catch(() => setS(false));
    if (showFees) {
      client.get(`/fees/student/${studentId}`).then((r) => setFees(r.data)).catch(() => setFees([]));
      client.get(`/fees/history/${studentId}`).then((r) => setHistory(r.data)).catch(() => setHistory([]));
    }
  }, [studentId, showFees]);

  async function changePassword() {
    if (pwd.length < 6) { setPwdMsg('Password must be at least 6 characters.'); return; }
    setSavingPwd(true); setPwdMsg('');
    try {
      const { data } = await client.post(`/students/${studentId}/password`, { password: pwd });
      setPwdMsg(data.message || 'Password updated.'); setPwd('');
    } catch (err) { setPwdMsg(err.response?.data?.message || 'Could not update password.'); }
    finally { setSavingPwd(false); }
  }

  const rows = s ? [
    ['Student number', s.student_no], ['Course', `${s.course || '—'}${s.batch ? ' · ' + s.batch : ''}`],
    ['University email', s.email], ['Contact', s.contact || '—'],
    ['Hostel', s.block || '—'], ['Room', s.room_no || 'Not assigned'], ['Bed', s.bed_no || '—'],
    ['Term', s.term || '—'],
  ] : [];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3200, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Student Details</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          {s === null ? <Spinner /> : s === false ? <div className="text-muted-2">Could not load student.</div> : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
                <div className="mini-avatar" style={{ width: 56, height: 56, borderRadius: 14, fontSize: '1.2rem', background: avatarColor(s.name) }}>{initials(s.name)}</div>
                <div>
                  <h4 className="brandfont" style={{ margin: 0 }}>{s.name}</h4>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                    <span className="text-muted-2">{s.student_no}</span>
                    {showFees && <StatusChip status={s.fee_status} />}
                  </div>
                </div>
              </div>
              {rows.map(([k, v]) => (
                <div className="settings-row" key={k}><span className="text-muted-2">{k}</span><strong>{v}</strong></div>
              ))}

              {showFees && (
                <>
                  <div style={{ marginTop: 16, marginBottom: 6, fontWeight: 700, fontSize: '.85rem' }}>Fee Records</div>
                  {fees === null ? <Spinner /> : fees.length === 0 ? (
                    <div className="text-muted-2" style={{ fontSize: '.85rem' }}>No fee records.</div>
                  ) : (
                    <div className="table-wrap"><table className="dt"><thead><tr><th>Term</th><th>Due</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
                      <tbody>{fees.map((f) => (
                        <tr key={f.id}><td>{f.term}</td><td>{Number(f.amount_due).toLocaleString()}</td><td>{Number(f.amount_paid).toLocaleString()}</td>
                          <td>{Number(f.amount_due - f.amount_paid).toLocaleString()}</td><td><StatusChip status={f.status} /></td></tr>
                      ))}</tbody></table></div>
                  )}
                  <div style={{ marginTop: 16, marginBottom: 6, fontWeight: 700, fontSize: '.85rem' }}>Payment History</div>
                  {history === null ? <Spinner /> : history.length === 0 ? (
                    <div className="text-muted-2" style={{ fontSize: '.85rem' }}>No payments recorded yet.</div>
                  ) : (
                    <div className="table-wrap"><table className="dt"><thead><tr><th>Date</th><th>For</th><th>Method</th><th>Amount</th></tr></thead>
                      <tbody>{history.map((p) => (
                        <tr key={p.id}><td>{new Date(p.created_at).toLocaleDateString()}</td><td>{p.month_label || '—'}</td>
                          <td>{p.method}</td><td>LKR {Number(p.amount).toLocaleString()}</td></tr>
                      ))}</tbody></table></div>
                  )}
                </>
              )}

              {showPassword && isStaff && (
                <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
                  <div style={{ fontWeight: 700, fontSize: '.85rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <KeyRound size={15} /> Password
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="text" placeholder="Set a new password" value={pwd} onChange={(e) => setPwd(e.target.value)}
                      style={{ flex: 1, padding: '9px 12px', borderRadius: 8, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--text)' }} />
                    <button className="btn-primary-2" onClick={changePassword} disabled={savingPwd}>{savingPwd ? 'Saving…' : 'Change & Notify'}</button>
                  </div>
                  {pwdMsg && <div className="text-muted-2" style={{ fontSize: '.8rem', marginTop: 8 }}>{pwdMsg}</div>}
                  <div className="text-muted-2" style={{ fontSize: '.76rem', marginTop: 6 }}>The new password is emailed to the student. Students cannot see or change this field.</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
