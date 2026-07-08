import { useEffect, useState } from 'react';
import { useOutletContext, Link, useNavigate } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { AlertTriangle, Wallet } from 'lucide-react';
import { PageHeader, KpiCard, Spinner, StatusChip } from '../components/ui';
import client from '../api/client';

Chart.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const fmtLKR = (n) => (n >= 1e6 ? 'LKR ' + (n / 1e6).toFixed(1) + 'M' : 'LKR ' + Number(n).toLocaleString());

export default function Dashboard() {
  const { theme } = useOutletContext();
  const [data, setData] = useState(null);

  useEffect(() => {
    client.get('/dashboard/stats').then((r) => setData(r.data)).catch(() => setData(false));
  }, []);

  if (data === null) return (<><PageHeader title="Dashboard" crumb="Overview" /><Spinner /></>);
  if (data === false) return (<><PageHeader title="Dashboard" crumb="Overview" /><div className="card2"><div className="card2-body">Could not load the dashboard. Make sure the API and database are running.</div></div></>);

  return data.role === 'Student'
    ? <StudentDashboard data={data} />
    : <StaffDashboard data={data} theme={theme} />;
}

/* ---------------- STUDENT ---------------- */
function StudentDashboard({ data }) {
  const navigate = useNavigate();
  const s = data.student;
  if (!s) return (<><PageHeader title="Dashboard" crumb="Overview" /><div className="card2"><div className="card2-body">No student profile is linked to this account. Please contact the warden's office.</div></div></>);
  const outstanding = data.fees?.outstanding || 0;

  return (
    <>
      <PageHeader title={`Welcome, ${s.name.split(' ')[0]}`} crumb="My Dashboard" />

      {outstanding > 0 && (
        <div className="card2" style={{ marginBottom: 22, borderLeft: '4px solid var(--maroon)' }}>
          <div className="card2-body" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(139,30,63,.12)', color: 'var(--maroon)', display: 'grid', placeItems: 'center' }}>
              <AlertTriangle size={22} />
            </div>
            <div style={{ flex: 1 }}>
              <strong>Hostel fee pending</strong>
              <div className="text-muted-2" style={{ fontSize: '.86rem' }}>
                You have an outstanding balance of <b>{fmtLKR(outstanding)}</b>. Please complete payment before the due date.
              </div>
            </div>
            <Link to="/fees" className="btn-primary-2"><Wallet size={16} /> View Fees</Link>
          </div>
        </div>
      )}

      <div className="kpi-grid">
        <KpiCard cls="k4" icon="DoorOpen" value={s.room_no || '—'} label="My Room" note={s.block || 'Hostel'} noteIcon="MapPin" />
        <KpiCard cls="k1" icon="Building2" value={s.block || '—'} label="My Hostel" note="ICST University Park" noteIcon="Check" />
        <KpiCard cls={outstanding > 0 ? 'k5' : 'k3'} icon="Wallet" value={s.fee_status} label="My Fee Status" note={outstanding > 0 ? 'Payment pending' : 'Up to date'} noteIcon={outstanding > 0 ? 'AlertTriangle' : 'Check'} onClick={() => navigate('/fees')} />
        <KpiCard cls="k8" icon="HandCoins" value={fmtLKR(outstanding)} label="Pending Amount" note="Outstanding balance" noteIcon="TrendingUp" onClick={() => navigate('/fees')} />
      </div>

      <div className="two-col">
        <div className="card2"><div className="card2-body mini-stat">
          <div className="ms-ic" style={{ background: 'rgba(139,30,63,.1)', color: 'var(--maroon)' }}><AlertTriangle size={26} /></div>
          <div>
            <div className="ms-v">{data.complaints.open} / {data.complaints.total}</div>
            <small className="text-muted-2">Open / total complaints — <Link to="/complaints" style={{ color: 'var(--maroon)', fontWeight: 600 }}>manage</Link></small>
          </div>
        </div></div>
        <div className="card2"><div className="card2-body mini-stat">
          <div className="ms-ic" style={{ background: 'rgba(200,155,60,.16)', color: '#a3781b' }}><Wallet size={26} /></div>
          <div>
            <div className="ms-v">{data.notices}</div>
            <small className="text-muted-2">Notices on the board — <Link to="/notices" style={{ color: 'var(--maroon)', fontWeight: 600 }}>view</Link></small>
          </div>
        </div></div>
      </div>
    </>
  );
}

/* ---------------- ADMIN / WARDEN ---------------- */
function StaffDashboard({ data, theme }) {
  const navigate = useNavigate();
  const k = data.kpis;
  const line = theme === 'dark' ? '#2A1C22' : '#E2E8F0';
  const muted = theme === 'dark' ? '#B49AA4' : '#64748B';

  const statusData = {
    labels: data.complaintsByStatus.map((c) => c.status),
    datasets: [{ data: data.complaintsByStatus.map((c) => c.count), backgroundColor: ['#8B1E3F', '#C89B3C', '#FD7E14', '#28A745', '#64748B'], borderWidth: 0 }],
  };
  const noticeData = {
    labels: data.noticesByCategory.map((c) => c.category),
    datasets: [{ label: 'Notices', data: data.noticesByCategory.map((c) => c.count), backgroundColor: '#8B1E3F', borderRadius: 6 }],
  };
  const isWarden = data.role === 'Warden';

  return (
    <>
      <PageHeader title={isWarden ? 'Warden Dashboard' : 'Dashboard'} crumb="Overview" />

      <div className="kpi-grid">
        <KpiCard cls="k1" icon="Users" value={k.totalStudents} label="Total Students" note="hostel residents" noteIcon="TrendingUp" onClick={() => navigate('/students')} />
        <KpiCard cls="k2" icon="Building2" value={k.totalHostels} label={isWarden ? 'Assigned Hostels' : 'Total Hostels'} note="all blocks active" noteIcon="Check" onClick={() => navigate('/hostels')} />
        <KpiCard cls="k3" icon="DoorOpen" value={k.availableRooms} label="Available Rooms" note="ready to allocate" noteIcon="TrendingUp" onClick={() => navigate('/rooms')} />
        <KpiCard cls="k4" icon="BedDouble" value={k.occupiedRooms} label="Occupied Rooms" note="live occupancy" noteIcon="Activity" onClick={() => navigate('/beds')} />
        <KpiCard cls="k5" icon="Wallet" value={fmtLKR(k.feeCollection)} label="Fee Collection" note={`${fmtLKR(k.feeOutstanding)} outstanding`} noteIcon="TrendingUp" onClick={() => navigate('/fees')} />
        <KpiCard cls="k6" icon="MessageSquareWarning" value={k.pendingComplaints} label="Pending Complaints" note="need attention" noteIcon="AlertTriangle" onClick={() => navigate('/complaints')} />
        <KpiCard cls="k7" icon="Megaphone" value={k.totalNotices} label="Notices Published" note="on the board" noteIcon="Check" onClick={() => navigate('/notices')} />
        <KpiCard cls="k8" icon="Percent" value={`${Math.round(100 * k.feeCollection / (k.feeCollection + k.feeOutstanding || 1))}%`} label="Collection Rate" note="this semester" noteIcon="TrendingUp" onClick={() => navigate('/reports')} />
      </div>

      <div className="grid-2">
        <div className="card2">
          <div className="card2-head"><h5>Notices by Category</h5></div>
          <div className="card2-body">
            <Bar data={noticeData} options={{ plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: line }, ticks: { color: muted, precision: 0 } }, x: { grid: { display: false }, ticks: { color: muted } } } }} height={130} />
            <div style={{ marginTop: 14, display: 'grid', gap: 6 }}>
              {data.noticesByCategory.length === 0 ? <small className="text-muted-2">No notices published yet.</small>
                : data.noticesByCategory.map((c) => (
                  <div key={c.category} className="settings-row" style={{ padding: '6px 0' }}>
                    <span className="text-muted-2">{c.category}</span><strong>{c.count}</strong>
                  </div>
                ))}
            </div>
          </div>
        </div>
        <div className="card2">
          <div className="card2-head"><h5>Complaints Summary</h5></div>
          <div className="card2-body">
            <Doughnut data={statusData} options={{ cutout: '62%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 12, boxWidth: 8, color: muted, font: { size: 11 } } } } }} height={200} />
            <div style={{ marginTop: 14, display: 'grid', gap: 6 }}>
              {data.complaintsByStatus.length === 0 ? <small className="text-muted-2">No complaints logged.</small>
                : data.complaintsByStatus.map((c) => (
                  <div key={c.status} className="settings-row" style={{ padding: '6px 0' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><StatusChip status={c.status} /></span>
                    <strong>{c.count}</strong>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
