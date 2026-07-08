import { useEffect, useState } from 'react';
import { Save, Send } from 'lucide-react';
import { PageHeader, MiniStat, Spinner } from '../components/ui';
import client from '../api/client';
import { useToast } from '../components/ToastHost';

export default function FeeReminders() {
  const toast = useToast();
  const [cfg, setCfg] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => { client.get('/fee-reminders/config').then((r) => setCfg(r.data)).catch(() => setCfg(false)); }, []);

  async function saveConfig() {
    await client.put('/fee-reminders/config', cfg);
    toast('Reminder settings saved');
  }
  async function generate() {
    setSending(true);
    try {
      const { data } = await client.post('/fee-reminders/generate');
      toast(data.message);
    } catch { toast('Could not generate reminders'); }
    finally { setSending(false); }
  }

  const [emailing, setEmailing] = useState(false);
  async function emailAll() {
    if (!confirm('Email this reminder message to ALL students?')) return;
    setEmailing(true);
    try {
      const { data } = await client.post('/fee-reminders/email-all');
      toast(data.message);
    } catch { toast('Could not send emails'); }
    finally { setEmailing(false); }
  }

  if (cfg === null) return (<><PageHeader title="Fee Reminders" crumb="Fee Reminders" /><Spinner /></>);
  if (cfg === false) return (<><PageHeader title="Fee Reminders" crumb="Fee Reminders" /><div className="card2"><div className="card2-body">Could not load reminder settings.</div></div></>);

  return (
    <>
      <PageHeader title="Fee Reminders" crumb="Fee Reminders" actions={<>
        <button className="btn-ghost" onClick={generate} disabled={sending}>
          <Send size={16} /> {sending ? 'Sending…' : 'Remind Unpaid Only'}
        </button>
        <button className="btn-primary-2" onClick={emailAll} disabled={emailing}>
          <Send size={16} /> {emailing ? 'Emailing…' : 'Email All Students'}
        </button>
      </>} />

      <div className="two-col" style={{ marginBottom: 20 }}>
        <MiniStat icon="CalendarClock" value={`Day ${cfg.reminder_day}`} label="Monthly reminder date" color="#8B1E3F" />
        <MiniStat icon="CalendarCheck" value={`Day ${cfg.due_day}`} label="Payment due date" color="#C89B3C" />
      </div>

      <div className="card2" style={{ maxWidth: 640 }}>
        <div className="card2-head"><h5>Reminder Settings</h5></div>
        <div className="card2-body">
          <div className="two-col">
            <div className="ff"><input type="number" min="1" max="28" placeholder=" " value={cfg.reminder_day} onChange={(e) => setCfg({ ...cfg, reminder_day: e.target.value })} /><label>Reminder day of month</label></div>
            <div className="ff"><input type="number" min="1" max="28" placeholder=" " value={cfg.due_day} onChange={(e) => setCfg({ ...cfg, due_day: e.target.value })} /><label>Due day of month</label></div>
          </div>
          <div className="ff"><textarea placeholder=" " value={cfg.template || ''} onChange={(e) => setCfg({ ...cfg, template: e.target.value })} style={{ minHeight: 110 }} /><label>Reminder message template</label></div>
          <button className="btn-primary-2" style={{ width: '100%', justifyContent: 'center' }} onClick={saveConfig}><Save size={16} /> Save Settings</button>
          <p className="text-muted-2" style={{ fontSize: '.8rem', marginTop: 14, marginBottom: 0 }}>
            Reminders run automatically at the start of every month for students with unpaid fees, delivered as in-system notifications, a dashboard alert, and email. Use <b>Email All Students</b> to send this message to every student now, or <b>Remind Unpaid Only</b> for those with a pending balance.
          </p>
        </div>
      </div>
    </>
  );
}
