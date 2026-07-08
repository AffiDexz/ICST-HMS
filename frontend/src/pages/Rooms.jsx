import { useEffect, useState, useCallback } from 'react';
import { Plus, X, DoorOpen, BedDouble, UserPlus } from 'lucide-react';
import client from '../api/client';
import { PageHeader, MiniStat, Spinner } from '../components/ui';
import { initials, avatarColor } from '../data/nav';
import { useToast } from '../components/ToastHost';
import StudentDetail from '../components/StudentDetail';

const occOf = (room) => room.beds.filter((b) => b.student).length;

export default function Rooms() {
  const toast = useToast();
  const [hostels, setHostels] = useState([]);
  const [block, setBlock] = useState('');
  const [data, setData] = useState(null);
  const [roomModal, setRoomModal] = useState(null);   // room object
  const [listModal, setListModal] = useState(null);   // { kind:'Vacant'|'Occupied' }
  const [allocate, setAllocate] = useState(false);
  const [detailId, setDetailId] = useState(null);

  useEffect(() => {
    client.get('/hostels').then((r) => { setHostels(r.data.map((h) => h.name)); if (r.data[0]) setBlock(r.data[0].name); }).catch(() => {});
  }, []);

  const load = useCallback(() => {
    if (!block) return;
    setData(null);
    client.get('/rooms/allocation', { params: { block } }).then((r) => setData(r.data)).catch(() => setData(false));
  }, [block]);
  useEffect(load, [load]);

  const rooms = data?.rooms || [];
  const vacant = rooms.filter((r) => occOf(r) === 0);
  const occupied = rooms.filter((r) => occOf(r) >= 4);
  const legend = [['Vacant', '#0e7c5a'], ['Partial', '#C89B3C'], ['Occupied', '#8B1E3F']];

  return (
    <>
      <PageHeader title="Room Allocation" crumb="Rooms" actions={
        <button className="btn-primary-2" onClick={() => setAllocate(true)}><Plus size={16} /> Allocate Room</button>
      } />

      <div className="two-col" style={{ marginBottom: 20 }}>
        <div onClick={() => setListModal({ kind: 'Vacant' })} style={{ cursor: 'pointer' }}>
          <MiniStat icon="DoorOpen" value={vacant.length} label="Vacant rooms — click to list" color="#0e7c5a" />
        </div>
        <div onClick={() => setListModal({ kind: 'Occupied' })} style={{ cursor: 'pointer' }}>
          <MiniStat icon="BedDouble" value={occupied.length} label="Occupied rooms — click to list" color="#8B1E3F" />
        </div>
      </div>

      <div className="card2">
        <div className="card2-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h5>Room Map</h5>
            <select value={block} onChange={(e) => setBlock(e.target.value)} style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--text)' }}>
              {hostels.map((h) => <option key={h}>{h}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 14, fontSize: '.75rem' }} className="text-muted-2">
            {legend.map(([l, c]) => <span key={l}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: c, marginRight: 5 }} />{l}</span>)}
          </div>
        </div>
        <div className="card2-body">
          {data === null ? <Spinner /> : data === false ? <div className="text-muted-2">Could not load rooms.</div> : (
            <div className="room-grid">
              {rooms.map((r) => {
                const occ = occOf(r);
                const status = occ >= 4 ? 'Occupied' : occ > 0 ? 'Partial' : 'Vacant';
                return (
                  <div key={r.id} className={`room ${status}`} style={{ cursor: 'pointer' }} onClick={() => setRoomModal(r)}>
                    <div className="rn">{r.room_no}</div>
                    <div className="rb">{occ}/4 beds</div>
                    <span className="rs">{status === 'Occupied' ? 'Full' : status === 'Partial' ? `${occ}/4` : 'Open'}</span>
                  </div>
                );
              })}
              {rooms.length === 0 && <div className="text-muted-2">No rooms found for this hostel.</div>}
            </div>
          )}
        </div>
      </div>

      {roomModal && <RoomModal room={roomModal} onClose={() => setRoomModal(null)} onStudent={(id) => { setRoomModal(null); setDetailId(id); }} />}
      {listModal && <ListModal kind={listModal.kind} rooms={listModal.kind === 'Vacant' ? vacant : occupied}
        onClose={() => setListModal(null)} onRoom={(r) => { setListModal(null); setRoomModal(r); }} />}
      {allocate && <AllocateModal block={block} rooms={rooms} onClose={() => setAllocate(false)}
        onDone={(msg) => { setAllocate(false); toast(msg); load(); }} />}
      {detailId && <StudentDetail studentId={detailId} onClose={() => setDetailId(null)} />}
    </>
  );
}

function Overlay({ children, onClose, max = 520 }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: max }} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

function RoomModal({ room, onClose, onStudent }) {
  return (
    <Overlay onClose={onClose}>
      <div className="card2-head"><h5>Room {room.room_no} · Floor {room.floor}</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
      <div className="card2-body" style={{ display: 'grid', gap: 8 }}>
        {room.beds.map((b) => (
          <div key={b.bed_no} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', border: '1px solid var(--line)', borderRadius: 10 }}>
            <span className="text-muted-2" style={{ fontSize: '.72rem', fontWeight: 700, minWidth: 44 }}>BED {b.bed_no}</span>
            {b.student ? (
              <>
                <div className="mini-avatar" style={{ background: avatarColor(b.student.name), marginRight: 0 }}>{initials(b.student.name)}</div>
                <div style={{ flex: 1 }}><strong style={{ fontSize: '.86rem' }}>{b.student.name}</strong><div className="text-muted-2" style={{ fontSize: '.73rem' }}>{b.student.student_no}</div></div>
                <button className="btn-ghost" style={{ padding: '5px 10px' }} onClick={() => onStudent(b.student.id)}>Details</button>
              </>
            ) : <span className="text-muted-2" style={{ fontSize: '.85rem' }}>Empty</span>}
          </div>
        ))}
      </div>
    </Overlay>
  );
}

function ListModal({ kind, rooms, onClose, onRoom }) {
  return (
    <Overlay onClose={onClose}>
      <div className="card2-head"><h5>{kind} Rooms ({rooms.length})</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
      <div className="card2-body">
        {rooms.length === 0 ? <div className="text-muted-2">None.</div> : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {rooms.map((r) => (
              <button key={r.id} className="btn-ghost" onClick={() => onRoom(r)} style={{ minWidth: 70, justifyContent: 'center' }}>
                {r.room_no}{kind === 'Occupied' ? ` · ${occOf(r)}/4` : ''}
              </button>
            ))}
          </div>
        )}
        <p className="text-muted-2" style={{ fontSize: '.8rem', margintop: 12, marginBottom: 0 }}>Click a room number to see its occupants.</p>
      </div>
    </Overlay>
  );
}

function AllocateModal({ block, rooms, onClose, onDone }) {
  const [students, setStudents] = useState(null);
  const [studentId, setStudentId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [bed, setBed] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { client.get('/students/unassigned').then((r) => setStudents(r.data)).catch(() => setStudents([])); }, []);

  const openRooms = rooms.filter((r) => occOf(r) < 4);
  const chosen = openRooms.find((r) => String(r.id) === String(roomId)) || null;
  const roomNo = chosen ? (chosen.room_num ?? chosen.room_no) : '';
  const freeBeds = chosen ? chosen.beds.filter((b) => !b.student).map((b) => b.bed_no) : [];

  async function save() {
    if (!studentId || !chosen || !bed) return;
    setSaving(true);
    try {
      await client.post(`/students/${studentId}/allocate`, { block, room_no: String(roomNo), bed_no: Number(bed) });
      onDone('Student allocated to room ' + (chosen.room_no || roomNo));
    } catch (err) { alert(err.response?.data?.message || 'Could not allocate'); setSaving(false); }
  }

  return (
    <Overlay onClose={onClose}>
      <div className="card2-head"><h5>Allocate Room — {block}</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
      <div className="card2-body">
        {students === null ? <Spinner /> : (
          <>
            <div className="ff"><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
              <option value="">Select an unassigned student…</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.student_no}</option>)}
            </select><label>Student</label></div>
            {students.length === 0 && <p className="text-muted-2" style={{ fontSize: '.82rem' }}>Every student already has a room.</p>}
            <div className="two-col">
              <div className="ff"><select value={roomId} onChange={(e) => { setRoomId(e.target.value); setBed(''); }}>
                <option value="">Room…</option>
                {openRooms.map((r) => <option key={r.id} value={r.id}>{r.room_no} ({occOf(r)}/4 filled)</option>)}
              </select><label>Room</label></div>
              <div className="ff"><select value={bed} onChange={(e) => setBed(e.target.value)} disabled={!chosen || freeBeds.length === 0}>
                <option value="">{!chosen ? 'Pick a room first' : freeBeds.length === 0 ? 'Room full' : 'Bed…'}</option>
                {freeBeds.map((b) => <option key={b} value={b}>Bed {b}</option>)}
              </select><label>Bed</label></div>
            </div>
            {chosen && <p className="text-muted-2" style={{ fontSize: '.8rem', margin: '4px 2px 0' }}>Room {chosen.room_no} has {freeBeds.length} free bed{freeBeds.length === 1 ? '' : 's'}: {freeBeds.join(', ') || 'none'}.</p>}
          </>
        )}
      </div>
      <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
        <button className="btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn-primary-2" onClick={save} disabled={saving || !studentId || !chosen || !bed}><UserPlus size={15} /> Allocate</button>
      </div>
    </Overlay>
  );
}
