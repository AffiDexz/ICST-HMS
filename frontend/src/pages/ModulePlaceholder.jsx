import * as Icons from 'lucide-react';
import { PageHeader } from '../components/ui';
import { useToast } from '../components/ToastHost';

const CONTENT = {
  hostels: { title: 'Hostel Management', icon: 'Building2', desc: 'Manage all hostel blocks, wardens-in-charge, floor plans and capacity across ICST University Park.', pills: ['4 blocks', '520 rooms', 'Block wardens', 'Floor plans', 'Capacity limits'] },
  beds: { title: 'Bed Allocation', icon: 'BedDouble', desc: 'Assign individual beds within rooms, track bed-level occupancy and manage swap requests.', pills: ['Bed-level map', 'Swap requests', 'Occupancy %', 'Maintenance holds'] },
  attendance: { title: 'Attendance Tracking', icon: 'CalendarCheck', desc: 'Record daily in/out attendance, flag long absences and export monthly attendance registers.', pills: ['Daily register', 'Absence alerts', 'Monthly export', 'Curfew log'] },
  parent: { title: 'Parent Portal', icon: 'HeartHandshake', desc: 'A dedicated portal for parents to view their child’s room, fee status, attendance and outpass history.', pills: ['Fee visibility', 'Attendance view', 'Outpass history', 'Direct messages'] },
};

export default function ModulePlaceholder({ module }) {
  const toast = useToast();
  const c = CONTENT[module] || { title: 'Module', icon: 'LayoutGrid', desc: '', pills: [] };
  const Icon = Icons[c.icon] || Icons.LayoutGrid;

  return (
    <>
      <PageHeader title={c.title} crumb={c.title} />
      <div className="card2"><div className="card2-body placeholder-mod">
        <div className="pm-ic"><Icon className="icon" /></div>
        <h4 className="brandfont">{c.title}</h4>
        <p>{c.desc}</p>
        <div className="feat-pills">{c.pills.map((p) => <span key={p}>{p}</span>)}</div>
        <div style={{ marginTop: 24 }}>
          <button className="btn-primary-2" onClick={() => toast(`${c.title} — coming online`)}><Icons.Rocket size={16} /> Configure Module</button>
        </div>
      </div></div>
    </>
  );
}
