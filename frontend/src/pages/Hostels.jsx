import { useEffect, useState, useCallback } from 'react';
import { Plus, Building2, Layers, DoorOpen, BedDouble, Trash2, X } from 'lucide-react';
import client from '../api/client';
import { PageHeader, MiniStat, Spinner } from '../components/ui';
import { useToast } from '../components/ToastHost';

export default function Hostels() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [modal, setModal] = useState(false);

  const load = useCallback(() => {
    setRows(null);
    client.get('/hostels').then((r) => setRows(r.data)).catch(() => setRows([]));
  }, []);
  useEffect(load, [load]);

  async function remove(h) {
    if (!confirm(`Delete hostel "${h.name}" and all its rooms?`)) return;
    try { await client.delete(`/hostels/${h.id}`); toast('Hostel deleted'); load(); }
    catch (err) { toast(err.response?.data?.message || 'Could not delete'); }
  }

  const totalRooms = (rows || []).reduce((a, h) => a + Number(h.total_rooms), 0);
  const totalBeds = (rows || []).reduce((a, h) => a + Number(h.total_beds), 0);

  return (
    <>
      <PageHeader title="Hostel Management" crumb="Hostels" actions={
        <button className="btn-primary-2" onClick={() => setModal(true)}><Plus size={16} /> Add Hostel</button>
      } />

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <MiniStat icon="Building2" value={(rows || []).length} label="Hostels" color="#8B1E3F" />
        <MiniStat icon="DoorOpen" value={totalRooms} label="Total rooms" color="#C89B3C" />
        <MiniStat icon="BedDouble" value={totalBeds} label="Total beds" color="#1F3B73" />
      </div>

      {rows === null ? <Spinner /> : rows.length === 0 ? (
        <div className="card2"><div className="card2-body text-muted-2">No hostels yet. Click “Add Hostel” to create one.</div></div>
      ) : (
        <div className="two-col" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
          {rows.map((h) => (
            <div className="card2" key={h.id}>
              <div className="card2-head">
                <h5 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Building2 size={18} /> {h.name}</h5>
                <button className="act-btn del" onClick={() => remove(h)}><Trash2 size={15} /></button>
              </div>
              <div className="card2-body" style={{ display: 'grid', gap: 10 }}>
                <Row icon={<Layers size={16} />} label="Floors" value={h.floors} />
                <Row icon={<DoorOpen size={16} />} label="Rooms" value={`${h.occupied_rooms}/${h.total_rooms} occupied`} />
                <Row icon={<BedDouble size={16} />} label="Beds" value={h.total_beds} />
                <div className="text-muted-2" style={{ fontSize: '.8rem' }}>Warden: {h.warden || '—'}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && <AddHostelModal onClose={() => setModal(false)} onSaved={(msg) => { setModal(false); load(); toast(msg); }} />}
    </>
  );
}

function Row({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '.88rem' }}>
      <span style={{ color: 'var(--maroon)' }}>{icon}</span>
      <span className="text-muted-2" style={{ flex: 1 }}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function AddHostelModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', floors: 3, rooms_per_floor: 24, beds_per_room: 4 });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const total = (Number(form.floors) || 0) * (Number(form.rooms_per_floor) || 0);

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const { data } = await client.post('/hostels', form);
      onSaved(data.message);
    } catch (err) { alert(err.response?.data?.message || 'Could not create hostel'); setSaving(false); }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(8,4,10,.55)', display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose}>
      <div className="card2" style={{ width: '100%', maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="card2-head"><h5>Add Hostel</h5><button className="icon-btn" onClick={onClose}><X className="icon" /></button></div>
        <div className="card2-body">
          <div className="ff"><input placeholder=" " value={form.name} onChange={set('name')} /><label>Hostel name (e.g. B20)</label></div>
          <div className="two-col">
            <div className="ff"><input type="number" min="1" max="15" placeholder=" " value={form.floors} onChange={set('floors')} /><label>Number of floors</label></div>
            <div className="ff"><input type="number" min="1" max="99" placeholder=" " value={form.rooms_per_floor} onChange={set('rooms_per_floor')} /><label>Rooms per floor</label></div>
          </div>
          <div className="ff"><input type="number" min="1" max="10" placeholder=" " value={form.beds_per_room} onChange={set('beds_per_room')} /><label>Beds per room</label></div>
          <div className="text-muted-2" style={{ fontSize: '.82rem' }}>
            This will generate <b style={{ color: 'var(--maroon)' }}>{total}</b> rooms — floor 1 as ground (001…), floor 2 as 101…, and so on, each with {form.beds_per_room || 4} beds.
          </div>
        </div>
        <div className="card2-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary-2" onClick={save} disabled={saving}>{saving ? 'Creating…' : 'Create Hostel'}</button>
        </div>
      </div>
    </div>
  );
}
