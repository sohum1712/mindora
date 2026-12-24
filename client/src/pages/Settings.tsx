import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, CalendarClock, Download, Eye, HelpCircle, KeyRound, LifeBuoy, Lock, Palette, Phone, Save, Shield, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import PageLoading, { ErrorBox } from '@/components/PageSkeleton';
import { Switch } from '@/components/ui/switch';
import { PasswordField } from '@/components/auth/Field';
import { api, apiField, apiMessage } from '@/utils/api';
import { clearSession } from '@/utils/session';
import { updateStoredUser, useAuth } from '@/hooks/useAuth';
import { applyPrefs, mergePrefs, Prefs } from '@/utils/prefs';
import { passwordProblem } from '@/utils/validation';

type Tab = 'profile' | 'account' | 'notifications' | 'appearance' | 'privacy' | 'availability' | 'help';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 || h === 24 ? 'AM' : 'PM'}`;

function Row({ title, text, checked, onChange, disabled }: { title: string; text: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#121214]/15 bg-[#F7F5FF] p-4">
      <div><div className="font-bold text-[#121214]">{title}</div><div className="text-xs text-[#121214]/60">{text}</div></div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={title} />
    </div>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const isCounsellor = role === 'counsellor';
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'profile';
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true });

  const [me, setMe] = useState<any>(null);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [avail, setAvail] = useState({ isAvailable: true, workingDays: [1, 2, 3, 4, 5], workStart: 10, workEnd: 17, slotMinutes: 50 });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [delPw, setDelPw] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/me');
      setMe(data); setPrefs(mergePrefs(data.preferences));
      if (data.role === 'counsellor') {
        setAvail({ isAvailable: data.isAvailable !== false, workingDays: data.workingDays || [1, 2, 3, 4, 5], workStart: data.workStart ?? 10, workEnd: data.workEnd ?? 17, slotMinutes: data.slotMinutes ?? 50 });
      }
    } catch (e) { setError(apiMessage(e, 'Could not load your settings')); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const savePrefs = async (next: Prefs, message = 'Settings saved') => {
    const prev = prefs;
    setPrefs(next); applyPrefs(next);
    try { await api.put('/me', { preferences: next }); toast.success(message); }
    catch (e) { setPrefs(prev); if (prev) applyPrefs(prev); toast.error(apiMessage(e, 'Could not save your settings')); }
  };
  const setN = (k: keyof Prefs['notifications'], v: boolean) => prefs && savePrefs({ ...prefs, notifications: { ...prefs.notifications, [k]: v } });
  const setP = (k: keyof Prefs['privacy'], v: boolean) => prefs && savePrefs({ ...prefs, privacy: { ...prefs.privacy, [k]: v } });

  const saveAvailability = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/me', avail);
      setMe(data); toast.success('Availability saved — students will see your new slots');
    } catch (e) { toast.error(apiMessage(e)); } finally { setSaving(false); }
  };

  const changePassword = async () => {
    const e: Record<string, string> = {};
    if (!pw.currentPassword) e.currentPassword = 'Enter your current password';
    const problem = passwordProblem(pw.newPassword);
    if (problem) e.newPassword = problem;
    if (pw.newPassword !== pw.confirm) e.confirm = 'Passwords do not match';
    setPwErr(e);
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields'); return; }
    setSaving(true);
    try {
      await api.put('/me/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' }); toast.success('Password updated');
    } catch (err) {
      const f = apiField(err); if (f) setPwErr({ [f]: apiMessage(err) });
      toast.error(apiMessage(err));
    } finally { setSaving(false); }
  };

  const exportData = async () => {
    try {
      const { data } = await api.get('/me/export');
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = 'mindora-my-data.json'; a.click(); URL.revokeObjectURL(url);
      toast.success('Your data was downloaded');
    } catch (e) { toast.error(apiMessage(e)); }
  };

  const deleteAccount = async () => {
    if (!delPw) { toast.error('Enter your password to confirm'); return; }
    setSaving(true);
    try {
      await api.delete('/me', { data: { password: delPw } });
      clearSession(); toast.success('Your account was deleted'); navigate('/', { replace: true });
    } catch (e) { toast.error(apiMessage(e)); } finally { setSaving(false); }
  };

  const tabs: { id: Tab; label: string; icon: typeof User }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'account', label: 'Account', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'privacy', label: 'Privacy & data', icon: Eye },
    ...(isCounsellor ? [{ id: 'availability' as Tab, label: 'Availability', icon: CalendarClock }] : []),
    { id: 'help', label: 'Help & support', icon: HelpCircle },
  ];

  const Section = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
    <motion.section key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div><h2 className="text-2xl font-extrabold">{title}</h2><p className="text-sm text-[#121214]/60">{text}</p></div>
      {children}
    </motion.section>
  );

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="m-panel">
        <div className="relative mb-6 overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-6 text-white">
          <span className="rounded-full bg-[#C6F135] px-3 py-1 text-xs font-bold text-[#121214]">{isCounsellor ? 'Counsellor account' : 'Student account'}</span>
          <h1 className="mt-3 text-4xl font-extrabold">Settings</h1>
          <p className="mt-1 text-sm text-white/75">{me ? `Signed in as ${me.fullName} · ${me.email}` : 'Manage your account, notifications and privacy.'}</p>
          <div className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-10 right-16 h-24 w-24 rounded-full bg-[#C6F135]/30" />
        </div>

        {error && <ErrorBox message={error} onRetry={load} />}
        {!error && (!me || !prefs) && <PageLoading />}
        {me && prefs && (
          <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
            <nav className="m-card flex gap-1 overflow-x-auto p-2 lg:sticky lg:top-28 lg:flex-col lg:self-start">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => setTab(id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-bold transition ${tab === id ? 'border-[1.5px] border-[#121214] bg-[#C6F135]' : 'border-[1.5px] border-transparent text-[#121214]/70 hover:bg-[#ECE8FF]'}`}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </nav>

            <div className="min-w-0">
              {tab === 'profile' && (
                <Section title="Profile" text="Your public details. Edit them on your profile page.">
                  <div className="m-card m-lime-panel flex flex-wrap items-center justify-between gap-4 p-6">
                    <div><div className="text-2xl font-extrabold">{me.fullName}</div><div className="text-sm text-[#121214]/70">{me.email}</div>
                      <div className="mt-1 text-xs text-[#121214]/60">{isCounsellor ? me.specialization : [me.university, me.department].filter(Boolean).join(' · ')}</div></div>
                    <Link to="/profile" className="rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black">Edit profile</Link>
                  </div>
                </Section>
              )}

              {tab === 'account' && (
                <Section title="Account" text="Change your password or delete your account.">
                  <div className="m-card space-y-4 p-6">
                    <h3 className="flex items-center gap-2 font-extrabold"><KeyRound size={18} className="text-[#7C5CFC]" /> Change password</h3>
                    <PasswordField id="cur" label="Current password" icon={<Lock size={16} />} value={pw.currentPassword} onChange={(e) => { setPw({ ...pw, currentPassword: e.target.value }); setPwErr({ ...pwErr, currentPassword: '' }); }} error={pwErr.currentPassword} autoComplete="current-password" />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <PasswordField id="new" label="New password" showStrength icon={<Lock size={16} />} value={pw.newPassword} onChange={(e) => { setPw({ ...pw, newPassword: e.target.value }); setPwErr({ ...pwErr, newPassword: '' }); }} error={pwErr.newPassword} autoComplete="new-password" />
                      <PasswordField id="conf" label="Confirm new password" icon={<Lock size={16} />} value={pw.confirm} onChange={(e) => { setPw({ ...pw, confirm: e.target.value }); setPwErr({ ...pwErr, confirm: '' }); }} error={pwErr.confirm} autoComplete="new-password" />
                    </div>
                    <button onClick={changePassword} disabled={saving} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-60"><Save size={16} /> Update password</button>
                  </div>
                  <div className="rounded-[1.5rem] border-[1.5px] border-[#E5484D] bg-[#E5484D]/5 p-6">
                    <h3 className="flex items-center gap-2 font-extrabold text-[#B4232A]"><Trash2 size={18} /> Delete account</h3>
                    <p className="mt-1 text-sm text-[#121214]/70">This permanently removes your profile, posts and saved data, and cancels upcoming sessions. This can’t be undone.</p>
                    {!confirmDelete ? (
                      <button onClick={() => setConfirmDelete(true)} className="mt-4 rounded-full border-[1.5px] border-[#E5484D] px-5 py-2.5 text-sm font-bold text-[#B4232A] hover:bg-[#E5484D] hover:text-white">Delete my account…</button>
                    ) : (
                      <div className="mt-4 max-w-sm space-y-3">
                        <PasswordField id="delpw" label="Confirm with your password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" />
                        <div className="flex gap-2">
                          <button onClick={deleteAccount} disabled={saving} className="rounded-full bg-[#E5484D] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">Permanently delete</button>
                          <button onClick={() => { setConfirmDelete(false); setDelPw(''); }} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-2.5 text-sm font-bold">Cancel</button>
                        </div>
                      </div>
                    )}
                  </div>
                </Section>
              )}

              {tab === 'notifications' && (
                <Section title="Notifications" text="Choose what Mindora tells you about. Changes save instantly.">
                  <Row title="Enable notifications" text="Master switch for in-app notifications" checked={prefs.notifications.enabled} onChange={(v) => setN('enabled', v)} />
                  <Row title="Email updates" text="Booking confirmations and reminders by email" checked={prefs.notifications.email} onChange={(v) => setN('email', v)} disabled={!prefs.notifications.enabled} />
                  <Row title="Push notifications" text="Alerts for messages and session requests" checked={prefs.notifications.push} onChange={(v) => setN('push', v)} disabled={!prefs.notifications.enabled} />
                  <Row title="Sound" text="Play a sound for new messages" checked={prefs.notifications.sound} onChange={(v) => setN('sound', v)} disabled={!prefs.notifications.enabled} />
                </Section>
              )}

              {tab === 'appearance' && (
                <Section title="Appearance" text="Make Mindora comfortable to read.">
                  <div className="m-card space-y-4 p-6">
                    <div className="flex items-center justify-between"><span className="font-bold">Text size</span><span className="rounded-full bg-[#C6F135] px-3 py-1 text-sm font-extrabold">{prefs.appearance.fontSize}px</span></div>
                    <input type="range" min={12} max={22} step={1} value={prefs.appearance.fontSize} className="w-full accent-[#7C5CFC]"
                      onChange={(e) => { const next = { ...prefs, appearance: { ...prefs.appearance, fontSize: Number(e.target.value) } }; setPrefs(next); applyPrefs(next); }}
                      onMouseUp={() => savePrefs(prefs, 'Text size saved')} onTouchEnd={() => savePrefs(prefs, 'Text size saved')} onKeyUp={() => savePrefs(prefs, 'Text size saved')} />
                    <p className="text-sm text-[#121214]/60">The quick brown fox jumps over the lazy dog.</p>
                  </div>
                  <Row title="Reduce motion" text="Turn off animations and transitions" checked={prefs.appearance.reduceMotion} onChange={(v) => savePrefs({ ...prefs, appearance: { ...prefs.appearance, reduceMotion: v } })} />
                </Section>
              )}

              {tab === 'privacy' && (
                <Section title="Privacy & data" text="Control what is shared and take your data with you.">
                  <Row title="Show me in Community suggestions" text="Let others find and follow you" checked={prefs.privacy.showInCommunity} onChange={(v) => setP('showInCommunity', v)} />
                  <Row title="Activity status" text="Show when you were last active" checked={prefs.privacy.activityStatus} onChange={(v) => setP('activityStatus', v)} />
                  <Row title="Anonymous usage analytics" text="Help us improve Mindora" checked={prefs.privacy.analytics} onChange={(v) => setP('analytics', v)} />
                  <Row title="Share data for research" text="Allow de-identified data in the wellbeing study" checked={prefs.privacy.dataCollection} onChange={(v) => setP('dataCollection', v)} />
                  <div className="m-card flex flex-wrap items-center justify-between gap-4 p-5">
                    <div><div className="font-bold">Download my data</div><div className="text-xs text-[#121214]/60">A JSON file with your profile, journal, bookings and posts.</div></div>
                    <button onClick={exportData} className="flex items-center gap-2 rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white hover:bg-black"><Download size={15} /> Download</button>
                  </div>
                </Section>
              )}

              {tab === 'availability' && isCounsellor && (
                <Section title="Availability" text="Students can only book slots inside these hours.">
                  <Row title="Accepting new sessions" text="Turn off to hide yourself from the booking list" checked={avail.isAvailable} onChange={(v) => setAvail({ ...avail, isAvailable: v })} />
                  <div className="m-card space-y-5 p-6">
                    <div>
                      <div className="mb-2 font-bold">Working days</div>
                      <div className="flex flex-wrap gap-2">
                        {DAYS.map((d, i) => {
                          const on = avail.workingDays.includes(i);
                          return <button key={d} type="button" onClick={() => setAvail({ ...avail, workingDays: on ? avail.workingDays.filter((x) => x !== i) : [...avail.workingDays, i].sort() })}
                            className={`rounded-full border-[1.5px] border-[#121214] px-4 py-2 text-sm font-bold ${on ? 'bg-[#121214] text-white' : 'bg-white hover:bg-[#C6F135]'}`}>{d}</button>;
                        })}
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {([['workStart', 'Start', 0, 23], ['workEnd', 'End', 1, 24]] as const).map(([k, label, min, max]) => (
                        <label key={k} className="space-y-1.5 text-sm font-bold">{label}
                          <select value={avail[k]} onChange={(e) => setAvail({ ...avail, [k]: Number(e.target.value) })} className="w-full rounded-xl border-[1.5px] border-[#121214]/20 bg-white px-4 py-3 text-sm">
                            {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
                          </select>
                        </label>
                      ))}
                      <label className="space-y-1.5 text-sm font-bold">Session length
                        <select value={avail.slotMinutes} onChange={(e) => setAvail({ ...avail, slotMinutes: Number(e.target.value) })} className="w-full rounded-xl border-[1.5px] border-[#121214]/20 bg-white px-4 py-3 text-sm">
                          {[30, 45, 50, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}
                        </select>
                      </label>
                    </div>
                    <button onClick={saveAvailability} disabled={saving} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-60"><Save size={16} /> Save availability</button>
                  </div>
                </Section>
              )}

              {tab === 'help' && (
                <Section title="Help & support" text="We’re here if something isn’t working.">
                  <div className="m-card m-lime-panel p-6">
                    <h3 className="flex items-center gap-2 text-lg font-extrabold"><LifeBuoy size={18} /> Need to talk to someone now?</h3>
                    <p className="mt-1 max-w-md text-sm text-[#121214]/70">If you’re in crisis or thinking about harming yourself, please contact local emergency services or a helpline right away.</p>
                    <a href="tel:14416" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white"><Phone size={15} /> Tele-MANAS 14416</a>
                  </div>
                  <div className="m-card p-6 text-sm text-[#121214]/70">
                    <p>Browse guides and FAQs in <Link to="/resources" className="font-bold text-[#7C5CFC] underline">Resources</Link>, or email <a className="font-bold text-[#7C5CFC] underline" href="mailto:support@mindora.app">support@mindora.app</a>.</p>
                  </div>
                </Section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
