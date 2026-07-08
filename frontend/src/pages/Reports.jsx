import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bar, Doughnut, Line, PolarArea } from 'react-chartjs-2';
import {
  Chart, CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement,
  RadialLinearScale, Tooltip, Legend, Filler,
} from 'chart.js';
import { FileDown } from 'lucide-react';
import client from '../api/client';
import { PageHeader, Spinner } from '../components/ui';
import { printTable } from '../lib/print';

Chart.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, RadialLinearScale, Tooltip, Legend, Filler);

const fmt = (n) => Number(n || 0).toLocaleString();

export default function Reports() {
  const { theme } = useOutletContext();
  const [data, setData] = useState(null);

  useEffect(() => { client.get('/reports').then((r) => setData(r.data)).catch(() => setData(false)); }, []);

  const line = theme === 'dark' ? '#2A1C22' : '#E2E8F0';
  const muted = theme === 'dark' ? '#B49AA4' : '#64748B';
  const grid = { grid: { color: line }, ticks: { color: muted } };
  const legendBottom = { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 14, boxWidth: 8, color: muted } } };

  if (data === null) return (<><PageHeader title="Reports & Analytics" crumb="Reports" /><Spinner /></>);
  if (data === false) return (<><PageHeader title="Reports & Analytics" crumb="Reports" /><div className="card2"><div className="card2-body">Could not load analytics.</div></div></>);

  const occ = {}; (data.occupancy || []).forEach((o) => { occ[o.status] = o.count; });
  const courseLabels = (data.byCourse || []).map((c) => c.course);
  const courseCounts = (data.byCourse || []).map((c) => c.count);
  const monthLabels = (data.monthly || []).map((m) => m.month);
  const monthTotals = (data.monthly || []).map((m) => Number(m.total));
  const compLabels = (data.complaints || []).map((c) => c.status);
  const compCounts = (data.complaints || []).map((c) => c.count);

  function exportPdf() {
    const rows = [
      ...(data.byCourse || []).map((c) => ['Students · ' + c.course, String(c.count)]),
      ['Rooms · Occupied', String(occ.Occupied || 0)],
      ['Rooms · Partial', String(occ.Partial || 0)],
      ['Rooms · Vacant', String(occ.Vacant || 0)],
      ['Fees collected (LKR)', fmt(data.fees?.collected)],
      ['Fees outstanding (LKR)', fmt(data.fees?.outstanding)],
    ];
    printTable({ title: 'Hostel Analytics Report — B20', subtitle: 'Summary of occupancy, students, and fee collection', columns: ['Metric', 'Value'], rows });
  }

  return (
    <>
      <PageHeader title="Reports & Analytics" crumb="Reports" actions={
        <button className="btn-ghost" onClick={exportPdf}><FileDown size={16} /> Export PDF</button>
      } />

      <div className="grid-2">
        <div className="card2"><div className="card2-head"><div><h5>Monthly Fee Collection</h5><small className="text-muted-2">LKR · from recorded payments</small></div></div>
          <div className="card2-body">
            {monthLabels.length === 0 ? <div className="text-muted-2" style={{ padding: 20 }}>No payments recorded yet. Use Record Payment in Fee Management to populate this.</div> : (
              <Bar height={130}
                data={{ labels: monthLabels, datasets: [{ label: 'LKR', data: monthTotals, backgroundColor: '#0e7c5a', borderRadius: 8 }] }}
                options={{ plugins: { legend: { display: false } }, scales: { y: grid, x: { grid: { display: false }, ticks: { color: muted } } } }} />
            )}
          </div></div>
        <div className="card2"><div className="card2-head"><h5>Room Occupancy Split</h5></div>
          <div className="card2-body"><Doughnut height={200}
            data={{ labels: ['Occupied', 'Vacant', 'Partial'], datasets: [{ data: [occ.Occupied || 0, occ.Vacant || 0, occ.Partial || 0], backgroundColor: ['#8B1E3F', '#0e7c5a', '#C89B3C'], borderWidth: 0 }] }}
            options={{ cutout: '64%', plugins: legendBottom }} />
          </div></div>
      </div>

      <div className="grid-2">
        <div className="card2"><div className="card2-head"><h5>Complaints by Status</h5></div>
          <div className="card2-body">
            {compLabels.length === 0 ? <div className="text-muted-2" style={{ padding: 20 }}>No complaints logged.</div> : (
              <Line height={130}
                data={{ labels: compLabels, datasets: [{ label: 'Complaints', data: compCounts, borderColor: '#8B1E3F', backgroundColor: 'rgba(139,30,63,.15)', fill: true, tension: 0.4, pointBackgroundColor: '#C89B3C', pointRadius: 4 }] }}
                options={{ plugins: { legend: { display: false } }, scales: { y: grid, x: { grid: { display: false }, ticks: { color: muted } } } }} />
            )}
          </div></div>
        <div className="card2"><div className="card2-head"><h5>Student Distribution by Course</h5></div>
          <div className="card2-body"><PolarArea height={200}
            data={{ labels: courseLabels, datasets: [{ data: courseCounts, backgroundColor: ['rgba(139,30,63,.85)', 'rgba(109,20,47,.85)', 'rgba(200,155,60,.85)', 'rgba(253,126,20,.8)', 'rgba(14,124,90,.8)'] }] }}
            options={{ plugins: legendBottom, scales: { r: { grid: { color: line }, ticks: { display: false } } } }} />
          </div></div>
      </div>
    </>
  );
}
