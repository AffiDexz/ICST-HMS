import { useEffect, useState, useCallback } from 'react';
import { Download, UserPlus, Eye, Pencil, Trash2, Search, FilterX, X, ArrowLeft, ArrowRight, Check, UserCheck2 } from 'lucide-react';
import client from '../api/client';
import { PageHeader, StatusChip, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import { useToast } from '../components/ToastHost';
import StudentDetail from '../components/StudentDetail';
import { printTable } from '../lib/print';

// Group order: BAIT, HDIT B1-B3, HDQS B1-B2, ACCA, CBIT
function groupRank(s) {
  const c = s.course, b = s.batch || '';
  if (c === 'BAIT') return 1;
  if (c === 'HDIT') return b === 'Batch-01' ? 2 : b === 'Batch-02' ? 3 : b === 'Batch-03' ? 4 : 4.5;
  if (c === 'HDQS') return b === 'Batch-01' ? 5 : b === 'Batch-02' ? 6 : 6.5;
  if (c === 'ACCA') return 7;
  if (c === 'CBIT') return 8;
  return 9;
}

export default function Students() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [feeStatus, setFeeStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [viewId, setViewId] = useState(null);
  const [editStudent, setEditStudent] = useState(null);

  const load = useCallback(() => {
    setRows(null);
    client.get('/students', { params: { search, feeStatus } })
      .then((r) => {
        const sorted = [...r.data].sort((a, b) =>
          groupRank(a) - groupRank(b) ||
          String(a.student_no).localeCompare(String(b.student_no), undefined, { numeric: true }));
        setRows(sorted);
      }).catch(() => setRows([]));
  }, [search, feeStatus]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function removeStudent(s) {
    if (!confirm(`Remove ${s.name}?`)) return;
    await client.delete(`/students/${s.id}`);
    toast('Student removed');
    load();
  }

  function exportPdf() {
    if (!rows || rows.length === 0) return toast('Nothing to export');
    printTable({
      title: 'Student Register — B20 Hostel',
      subtitle: `${rows.length} students · ordered by course`,
      columns: ['Name', 'ID Number', 'Course', 'Batch', 'Hostel', 'Room', 'Bed', 'Fee Status'],
      rows: rows.map((s) => [s.name, s.student_no, s.course, s.batch || '—', s.block || '—', s.room_no || 'Unassigned', s.bed_no || '—', s.fee_status]),
    });
  }

  return (
    <>
      <PageHeader title="Student Management" crumb="Students" actions={<>
        <button className="btn-ghost" onClick={exportPdf}><Download size={16} /> Export PDF</button>
        <button className="btn-primary-2" onClick={() => setShowModal(true)}><UserPlus size={16} /> Add Student</button>
      </>} />

      <div className="card2"><div className="card2-body">
        <div className="tbl-tools">
          <div className="search"><Search className="icon" /><input placeholder="Search by name or ID…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select value={feeStatus} onChange={(e) => setFeeStatus(e.target.value)}>
            <option value="">All payment status</option><option>Paid</option><option>Unpaid</option>
          </select>
          <div style={{ flex: 1 }} />
          <button className="btn-ghost" onClick={() => { setSearch(''); setFeeStatus(''); }}><FilterX size={16} /> Reset</button>
        </div>

        {rows === null ? <Spinner /> : (
          <>
            <div className="table-wrap">
              <table className="dt">
                <thead><tr><th>Student</th><th>ID Number</th><th>Course</th><th>Block</th><th>Room</th><th>Fee Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
                <tbody>
                  {rows.map((s) => (
                    <tr key={s.id}>
                      <td><div className="cellname" style={{ cursor: 'pointer' }} onClick={() => setViewId(s.id)}>
                        <div className="mini-avatar" style={{ background: avatarColor(s.name) }}>{initials(s.name)}</div>
                        <div><strong>{s.name}</strong><small>{s.term}</small></div>
                      </div></td>
                      <td>{s.student_no}</td>
                      <td>{s.course}{s.batch ? ` · ${s.batch}` : ''}</td>
                      <td>{s.block}</td><td>{s.room_no}</td>
                      <td><StatusChip status={s.fee_status} /></td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="act-btn" title="View" onClick={() => setViewId(s.id)}><Eye size={15} /></button>{' '}
                        <button className="act-btn" title="Edit" onClick={() => setEditStudent(s)}><Pencil size={15} /></button>{' '}
                        <button className="act-btn del" title="Remove" onClick={() => removeStudent(s)}><Trash2 size={15} /></button>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={7} className="text-muted-2" style={{ textAlign: 'center', padding: 30 }}>No students match your filters.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="tbl-foot"><small className="text-muted-2">Showing <b>{rows.length}</b> students, ordered by course</small></div>
          </>
        )}
      </div></div>

      {showModal && <AddStudentModal onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); load(); toast('Student added & room allocated'); }} />}
      {viewId && <StudentDetail studentId={viewId} showPassword showFees={false} onClose={() => setViewId(null)} />}
      {editStudent && <EditStudentModal student={editStudent} onClose={() => setEditStudent(null)} onSaved={() => { setEditStudent(null); load(); toast('Student updated'); }} />}
    </>
  );
}

function AddStudentModal({ onClose, onSaved }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: '', student_no: '', contact: '', email: '', block: '', room_no: '', course: 'HDIT', batch: '', fee_status: 'Unpaid' });
  const [hostels, setHostels] = useState([]);
  useEffect(() => { client.get('/hostels').then((r) => setHostels(r.data.map((h) => h.name))).catch(() => {}); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const steps = ['Personal', 'Allocation', 'Confirm'];

  async function next() {
    if (step < 3) return setStep(step + 1);
    await client.post('/students', form);
    onSaved();
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,15,30,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Add New Student</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          <div className="stepper">
            {steps.map((s, i) => (
              <div key={s} className={'step' + (step === i + 1 ? ' active' : step > i + 1 ? ' done' : '')}>
                <div className="sc">{step > i + 1 ? <Check size={16} /> : i + 1}</div><small>{s}</small>
              </div>
            ))}
          </div>

          {step === 1 && <div className="two-col">
            <div className="ff"><input placeholder=" " value={form.name} onChange={set('name')} /><label>Full name</label></div>
            <div className="ff"><input placeholder=" " value={form.student_no} onChange={set('student_no')} /><label>Student ID</label></div>
            <div className="ff"><input placeholder=" " value={form.contact} onChange={set('contact')} /><label>Contact number</label></div>
            <div className="ff"><input placeholder=" " value={form.email} onChange={set('email')} /><label>Email</label></div>
          </div>}

          {step === 2 && <div className="two-col">
            <div className="ff"><select required value={form.course} onChange={set('course')}><option>BAIT</option><option>HDIT</option><option>HDQS</option><option>ACCA</option><option>CBIT</option></select><label>Course</label></div>
            <div className="ff"><select value={form.batch} onChange={set('batch')}><option value="">— No batch —</option><option>Batch-01</option><option>Batch-02</option><option>Batch-03</option></select><label>Batch (optional)</label></div>
            <div className="ff"><select required value={form.block} onChange={set('block')}><option value="" disabled></option>{hostels.map((h) => <option key={h}>{h}</option>)}</select><label>Hostel</label></div>
            <div className="ff"><input placeholder=" " value={form.room_no} onChange={set('room_no')} /><label>Room number</label></div>
            <div className="ff"><select required value={form.fee_status} onChange={set('fee_status')}><option>Unpaid</option><option>Paid</option></select><label>Fee status</label></div>
            <div style={{ display: 'flex', alignItems: 'center', paddingLeft: 4, fontSize: '.82rem', color: 'var(--muted)' }}>
              Hostel fee: <b style={{ color: 'var(--maroon)', marginLeft: 6 }}>LKR {(form.course === 'BAIT' ? 5000 : 7000).toLocaleString()}</b>
            </div>
          </div>}

          {step === 3 && <div style={{ textAlign: 'center', padding: 20 }}>
            <div className="placeholder-mod" style={{ padding: 0 }}><div className="pm-ic" style={{ margin: '0 auto 16px' }}><UserCheck2 className="icon" /></div></div>
            <h5 className="brandfont">Ready to add {form.name || 'student'}</h5>
            <p className="text-muted-2">Confirm to create the record and allocate {form.block} {form.room_no}.</p>
          </div>}
        </div>
        <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
          {step > 1 && <button className="btn-ghost" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button>}
          <button className="btn-primary-2" onClick={next}>{step === 3 ? <><Check size={16} /> Confirm & Add</> : <>Next <ArrowRight size={16} /></>}</button>
        </div>
      </div>
    </div>
  );
}

function EditStudentModal({ student, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: student.name || '', student_no: student.student_no || '', contact: student.contact || '',
    email: student.email || '', block: student.block || '', room_no: student.room_no || '',
    course: student.course || 'HDIT', batch: student.batch || '', fee_status: student.fee_status || 'Unpaid',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    try { await client.put(`/students/${student.id}`, form); onSaved(); }
    catch (err) { alert(err.response?.data?.message || 'Could not update'); setSaving(false); }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Edit Student</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          <div className="two-col">
            <div className="ff"><input placeholder=" " value={form.name} onChange={set('name')} /><label>Full name</label></div>
            <div className="ff"><input placeholder=" " value={form.contact} onChange={set('contact')} /><label>Contact</label></div>
            <div className="ff"><input placeholder=" " value={form.email} onChange={set('email')} /><label>Email</label></div>
            <div className="ff"><select value={form.course} onChange={set('course')}><option>BAIT</option><option>HDIT</option><option>HDQS</option><option>ACCA</option><option>CBIT</option></select><label>Course</label></div>
            <div className="ff"><select value={form.batch} onChange={set('batch')}><option value="">— No batch —</option><option>Batch-01</option><option>Batch-02</option><option>Batch-03</option></select><label>Batch</label></div>
            <div className="ff"><input placeholder=" " value={form.room_no} onChange={set('room_no')} /><label>Room number</label></div>
            <div className="ff"><select value={form.fee_status} onChange={set('fee_status')}><option>Unpaid</option><option>Paid</option></select><label>Fee status</label></div>
          </div>
          <p className="text-muted-2" style={{ fontSize: '.8rem', margin: 0 }}>Changing the course re-aligns the student's hostel fee (BAIT 5,000 / others 7,000).</p>
        </div>
        <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary-2" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
        </div>
      </div>
    </div>
  );
}
