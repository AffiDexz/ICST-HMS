import { useEffect, useState, useCallback } from 'react';
import { Save, Calendar } from 'lucide-react';
import client from '../api/client';
import { PageHeader, Spinner } from '../components/ui';
import { useToast } from '../components/ToastHost';

const now = new Date().getFullYear();
const YEARS = [now - 1, now, now + 1, now + 2];

export default function FeeStructure() {
  const toast = useToast();
  const [year, setYear] = useState(now);
  const [courses, setCourses] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setCourses(null);
    client.get('/fee-structure', { params: { year } }).then((r) => setCourses(r.data.courses)).catch(() => setCourses([]));
  }, [year]);
  useEffect(load, [load]);

  function setAmount(course, val) {
    setCourses((cs) => cs.map((c) => (c.course === course ? { ...c, amount: val } : c)));
  }

  async function save() {
    setSaving(true);
    try {
      const { data } = await client.put('/fee-structure', { year, courses: courses.map((c) => ({ course: c.course, amount: Number(c.amount) || 0 })) });
      toast(data.message || 'Saved');
    } catch { toast('Could not save fee structure'); }
    finally { setSaving(false); }
  }

  return (
    <>
      <PageHeader title="Fee Structure" crumb="Fees" actions={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={16} style={{ color: 'var(--muted)' }} />
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--text)' }}>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      } />

      <div className="card2" style={{ maxWidth: 620 }}>
        <div className="card2-head"><h5>Hostel Fee by Course — {year}</h5></div>
        <div className="card2-body">
          <p className="text-muted-2" style={{ marginTop: 0, fontSize: '.86rem' }}>
            Set the hostel fee charged to each course for {year}. New students are billed at these rates, and the amounts can differ every year.
          </p>
          {courses === null ? <Spinner /> : courses.map((c) => (
            <div key={c.course} className="settings-row" style={{ alignItems: 'center' }}>
              <span style={{ fontWeight: 600 }}>{c.course}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="text-muted-2" style={{ fontSize: '.82rem' }}>LKR</span>
                <input type="number" min="0" value={c.amount} onChange={(e) => setAmount(c.course, e.target.value)}
                  style={{ width: 130, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--text)', textAlign: 'right' }} />
              </div>
            </div>
          ))}
          {courses !== null && (
            <button className="btn-primary-2" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }} onClick={save} disabled={saving}>
              <Save size={16} /> {saving ? 'Saving…' : `Save ${year} Fee Structure`}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
