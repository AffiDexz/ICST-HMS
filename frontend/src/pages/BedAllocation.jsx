import { useEffect, useState, useCallback } from 'react';
import { BedDouble, UserPlus, X, UserMinus } from 'lucide-react';
import client from '../api/client';
import { PageHeader, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import { useToast } from '../components/ToastHost';
import StudentDetail from '../components/StudentDetail';

const FLOOR_LABEL = { 1: 'Ground Floor', 2: 'First Floor', 3: 'Second Floor' };

export default function BedAllocation() {
  const toast = useToast();
  const [hostels, setHostels] = useState([]);
  const [block, setBlock] = useState('');
  const [data, setData] = useState(null);
  const [picker, setPicker] = useState(null); // { room, bed_no }
  const [detail, setDetail] = useState(null); // studentId

  useEffect(() => {
    client.get('/hostels').then((r) => {
      setHostels(r.data.map((h) => h.name));
      if (r.data[0]) setBlock(r.data[0].name);
    }).catch(() => {});
  }, []);

  const load = useCallback(() => {
    if (!block) return;
    setData(null);
    client.get('/rooms/allocation', { params: { block } }).then((r) => setData(r.data)).catch(() => setData(false));
  }, [block]);

  useEffect(load, [load]);

  async function assign(studentId, room, bed_no) {
    try {
      await client.post(`/students/${studentId}/allocate`, { block, room_no: room.room_num, bed_no });
      toast('Student allocated'); setPicker(null); load();
    } catch (err) { toast(err.response?.data?.message || 'Could not allocate'); }
  }
  async function remove(studentId) {
    if (!confirm('Remove this student from the bed?')) return;
    await client.post(`/students/${studentId}/deallocate`); toast('Student removed'); load();
  }

  // group rooms by floor
  const byFloor = {};
  (data?.rooms || []).forEach((r) => { (byFloor[r.floor] = byFloor[r.floor] || []).push(r); });

  return (
    <>
      <PageHeader title="Bed Allocation" crumb="Bed Allocation" actions={
        <select value={block} onChange={(e) => setBlock(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--text)' }}>
          {hostels.map((b) => <option key={b}>{b}</option>)}
        </select>
      } />

      {data === null ? <Spinner /> : data === false ? (
        <div className="card2"><div className="card2-body">Could not load allocation data.</div></div>
      ) : Object.keys(byFloor).sort().map((floor) => (
        <div key={floor} style={{ marginBottom: 26 }}>
          <div className="nav-label" style={{ color: 'var(--muted)', padding: '0 0 10px' }}>
            {FLOOR_LABEL[floor] || `Floor ${floor}`}
          </div>
          <div className="two-col" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
            {byFloor[floor].map((room) => {
              const filled = room.beds.filter((b) => b.student).length;
              return (
                <div className="card2" key={room.id}>
                  <div className="card2-head" style={{ padding: '14px 18px' }}>
                    <h5 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><BedDouble size={17} /> Room {room.room_no}</h5>
                    <span className="chip" style={{ background: filled >= 4 ? 'rgba(139,30,63,.12)' : filled > 0 ? 'rgba(200,155,60,.16)' : 'rgba(40,167,69,.13)', color: filled >= 4 ? '#8B1E3F' : filled > 0 ? '#a3781b' : '#1e8e3e' }}>
                      {filled}/4 beds
                    </span>
                  </div>
                  <div className="card2-body" style={{ display: 'grid', gap: 8 }}>
                    {room.beds.map((b) => (
                      <div key={b.bed_no} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 10 }}>
                        <span className="text-muted-2" style={{ fontSize: '.72rem', fontWeight: 700, minWidth: 44 }}>BED {b.bed_no}</span>
                        {b.student ? (
                          <>
                            <div className="mini-avatar" style={{ background: avatarColor(b.student.name), marginRight: 0, cursor: 'pointer' }} onClick={() => setDetail(b.student.id)}>{initials(b.student.name)}</div>
                            <div style={{ flex: 1, lineHeight: 1.1, cursor: 'pointer' }} onClick={() => setDetail(b.student.id)}>
                              <strong style={{ fontSize: '.85rem' }}>{b.student.name}</strong>
                              <div className="text-muted-2" style={{ fontSize: '.72rem' }}>{b.student.student_no}</div>
                            </div>
                            <button className="act-btn del" title="Remove" onClick={() => remove(b.student.id)}><UserMinus size={15} /></button>
                          </>
                        ) : (
                          <button className="btn-ghost" style={{ flex: 1, justifyContent: 'center', padding: '7px' }} onClick={() => setPicker({ room, bed_no: b.bed_no })}>
                            <UserPlus size={15} /> Assign student
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {picker && <StudentPicker onClose={() => setPicker(null)} onPick={(id) => assign(id, picker.room, picker.bed_no)} room={picker.room} bed={picker.bed_no} />}
      {detail && <StudentDetail studentId={detail} onClose={() => setDetail(null)} />}
    </>
  );
}

function StudentPicker({ onClose, onPick, room, bed }) {
  const [list, setList] = useState(null);
  useEffect(() => { client.get('/students/unassigned').then((r) => setList(r.data)).catch(() => setList([])); }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Assign to {room.room_no} · Bed {bed}</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body" style={{ maxHeight: 360, overflowY: 'auto' }}>
          {list === null ? <Spinner /> : list.length === 0 ? (
            <div className="text-muted-2" style={{ textAlign: 'center', padding: 20 }}>No unassigned students. Every student already has a bed.</div>
          ) : list.map((s) => (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 8px', borderBottom: '1px solid var(--line)', cursor: 'pointer' }} onClick={() => onPick(s.id)}>
              <div className="mini-avatar" style={{ background: avatarColor(s.name), marginRight: 0 }}>{initials(s.name)}</div>
              <div style={{ flex: 1 }}><strong style={{ fontSize: '.88rem' }}>{s.name}</strong><div className="text-muted-2" style={{ fontSize: '.75rem' }}>{s.student_no}</div></div>
              <UserPlus size={16} style={{ color: 'var(--maroon)' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
