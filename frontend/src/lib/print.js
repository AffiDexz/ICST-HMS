// Dependency-free "Export as PDF": opens a print window (user picks Save as PDF).
export function printTable({ title, subtitle = '', columns, rows }) {
  const w = window.open('', '_blank');
  if (!w) { alert('Please allow pop-ups to export.'); return; }
  const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const thead = columns.map((c) => `<th>${esc(c)}</th>`).join('');
  const tbody = rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>
    *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;padding:28px;color:#1E293B;margin:0}
    .brand{display:flex;align-items:center;gap:10px;margin-bottom:14px}
    .brand .b{width:34px;height:34px;border-radius:8px;background:#8B1E3F;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px}
    h1{color:#8B1E3F;margin:0;font-size:20px} .sub{color:#64748B;margin:2px 0 18px;font-size:13px}
    table{width:100%;border-collapse:collapse;font-size:12px}
    th{background:#8B1E3F;color:#fff;text-align:left;padding:8px 10px}
    td{padding:7px 10px;border-bottom:1px solid #E2E8F0}
    tr:nth-child(even) td{background:#FBF5F7}
    .foot{margin-top:20px;color:#94A3B8;font-size:11px;border-top:1px solid #E2E8F0;padding-top:10px}
  </style></head><body>
  <div class="brand"><div class="b">ICST</div><div><h1>${esc(title)}</h1></div></div>
  <div class="sub">${esc(subtitle)}</div>
  <table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
  <div class="foot">ICST Hostel Management System — B20 · Generated ${new Date().toLocaleString()}</div>
  <script>window.onload=function(){window.print()}</script></body></html>`);
  w.document.close();
}
