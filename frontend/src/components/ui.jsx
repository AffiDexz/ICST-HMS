import * as Icons from 'lucide-react';
import { Home } from 'lucide-react';

export function PageHeader({ title, crumb, actions }) {
  return (
    <div className="page-head">
      <div>
        <div className="crumb">
          <Home size={14} /> ICST Hostel <span>›</span> <b>{crumb || title}</b>
        </div>
        <h2>{title}</h2>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>{actions}</div>
    </div>
  );
}

export function KpiCard({ cls, icon, value, label, note, noteIcon, onClick }) {
  const Icon = Icons[icon] || Icons.Circle;
  const NIcon = noteIcon ? (Icons[noteIcon] || null) : null;
  return (
    <div className={`kpi ${cls}`} onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      <div className="ico"><Icon className="icon" /></div>
      <div className="val">{value}</div>
      <div className="lbl">{label}</div>
      {note && <div className="note">{NIcon ? <NIcon size={13} /> : <span className="nd" />}{note}</div>}
    </div>
  );
}

export function StatusChip({ status }) {
  const map = {
    Paid: 'c-green', Resolved: 'c-green', Approved: 'c-green', Active: 'c-green', 'On premises': 'c-green',
    Unpaid: 'c-red', Pending: 'c-red', Rejected: 'c-red', High: 'c-red',
    Partial: 'c-amber', 'In Progress': 'c-amber', 'Under Review': 'c-amber', Medium: 'c-amber',
    Low: 'c-blue',
    Closed: 'c-gray', 'Checked out': 'c-gray', Inactive: 'c-gray',
  };
  return <span className={`chip ${map[status] || 'c-blue'}`}>{status}</span>;
}

export function MiniStat({ icon, value, label, color }) {
  const Icon = Icons[icon] || Icons.Circle;
  return (
    <div className="card2"><div className="card2-body mini-stat">
      <div className="ms-ic" style={{ background: `${color}1a`, color }}><Icon size={26} /></div>
      <div>
        <div className="ms-v">{value}</div>
        <small className="text-muted-2">{label}</small>
      </div>
    </div></div>
  );
}

export function Spinner() {
  return <div className="spinner-c"><Icons.Loader2 className="icon" style={{ animation: 'spin 1s linear infinite' }} /> &nbsp;Loading…</div>;
}
