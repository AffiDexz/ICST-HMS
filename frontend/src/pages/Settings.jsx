import { useState } from 'react';
import { Save } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { useToast } from '../components/ToastHost';

function Toggle({ initial, onToggle }) {
  const [on, setOn] = useState(initial);
  return <button className={'switch' + (on ? ' on' : '')} onClick={() => { setOn(!on); onToggle && onToggle(!on); }} />;
}

export default function Settings() {
  const toast = useToast();
  const isDark = document.documentElement.dataset.theme === 'dark';

  function toggleTheme(next) {
    const theme = next ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bsTheme = theme;
    localStorage.setItem('icst_theme', theme);
  }

  return (
    <>
      <PageHeader title="System Settings" crumb="Settings" />
      <div className="grid-2">
        <div className="card2"><div className="card2-head"><h5>Preferences</h5></div><div className="card2-body">
          <div className="settings-row"><div><strong>Dark mode</strong><small>Switch between light and dark themes</small></div><Toggle initial={isDark} onToggle={toggleTheme} /></div>
          <div className="settings-row"><div><strong>Email notifications</strong><small>Complaint & fee alerts to your inbox</small></div><Toggle initial onToggle={() => toast('Setting saved')} /></div>
          <div className="settings-row"><div><strong>Auto-approve day outpass</strong><small>Same-day passes skip manual review</small></div><Toggle initial={false} onToggle={() => toast('Setting saved')} /></div>
          <div className="settings-row"><div><strong>Two-factor authentication</strong><small>Extra security for admin accounts</small></div><Toggle initial onToggle={() => toast('Setting saved')} /></div>
        </div></div>

        <div className="card2"><div className="card2-head"><h5>Institution Profile</h5></div><div className="card2-body">
          <div className="ff"><input defaultValue="ICST University Park" placeholder=" " /><label>Institution name</label></div>
          <div className="ff"><input defaultValue="Mr. L. Thurshna" placeholder=" " /><label>Hostel warden</label></div>
          <div className="ff"><input defaultValue="4 blocks · 520 rooms" placeholder=" " /><label>Capacity</label></div>
          <div className="ff"><input defaultValue="Semester 2 · 2026" placeholder=" " /><label>Active term</label></div>
          <button className="btn-primary-2" style={{ width: '100%', justifyContent: 'center' }} onClick={() => toast('Profile updated')}><Save size={16} /> Save Changes</button>
        </div></div>
      </div>
    </>
  );
}
