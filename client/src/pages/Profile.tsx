import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, Calendar, Check, Edit3, Flame, GraduationCap, Mail, NotebookPen, Settings as Cog, Sparkles, Star, User, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import PageLoading, { ErrorBox } from '@/components/PageSkeleton';
import { api, apiField, apiMessage } from '@/utils/api';
import { updateStoredUser, useAuth } from '@/hooks/useAuth';
import { Errors } from '@/utils/validation';

type Me = Record<string, any>;

const initials = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'M';
const field = 'w-full rounded-xl border-[1.5px] bg-white px-4 py-3 text-sm focus:border-[#7C5CFC] focus:outline-none disabled:bg-[#F3F0FF] disabled:text-[#121214]/70';

function Input({ label, name, value, onChange, disabled, error, area, hint, ...rest }: {
  label: string; name: string; value: string; onChange: (v: string) => void; disabled?: boolean; error?: string; area?: boolean; hint?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const cls = `${field} ${error ? 'border-[#E5484D]' : 'border-[#121214]/20'}`;
  return (
    <label className={`space-y-1.5 text-sm font-bold ${area ? 'sm:col-span-2' : ''}`}>
      {label}
      {area
        ? <textarea rows={3} className={`${cls} resize-none`} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} maxLength={500} />
        : <input className={cls} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />}
      {error ? <span className="block text-xs font-semibold text-[#E5484D]">{error}</span> : hint ? <span className="block text-xs font-normal text-[#121214]/50">{hint}</span> : null}
    </label>
  );
}

export default function Profile() {
  const { role } = useAuth();
  const isCounsellor = role === 'counsellor';
  const [me, setMe] = useState<Me | null>(null);
  const [summary, setSummary] = useState<Me | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Me>({});
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [p, s] = await Promise.all([
        api.get('/me'),
        isCounsellor ? api.get(`/counsellor/stats/${JSON.parse(localStorage.getItem('user') || '{}')._id}`) : api.get('/me/summary'),
      ]);
      setMe(p.data); setSummary(s.data);
    } catch (e) { setError(apiMessage(e, 'Could not load your profile')); }
  }, [isCounsellor]);
  useEffect(() => { load(); }, [load]);

  const startEdit = () => {
    if (!me) return;
    setDraft({
      ...me,
      languages: Array.isArray(me.languages) ? me.languages.join(', ') : me.languages || '',
    });
    setErrors({}); setEditing(true);
  };
  const set = (k: string, v: string | boolean) => { setDraft((d) => ({ ...d, [k]: v })); if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined })); };

  const save = async () => {
    const e: Errors = {};
    if (String(draft.fullName || '').trim().length < 2) e.fullName = 'Enter your name';
    if (draft.phone && !/^[+()\d\s-]{7,18}$/.test(draft.phone)) e.phone = 'Enter a valid phone number';
    setErrors(e);
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields'); return; }
    setSaving(true);
    try {
      const keys = isCounsellor
        ? ['fullName', 'phone', 'bio', 'location', 'website', 'professionalTitle', 'qualifications', 'experience', 'specialization', 'languages', 'affiliation', 'department']
        : ['fullName', 'phone', 'bio', 'location', 'website', 'university', 'department'];
      const body: Me = {};
      keys.forEach((k) => { body[k] = draft[k] ?? ''; });
      const { data } = await api.put('/me', body);
      setMe(data); setEditing(false);
      updateStoredUser({ fullName: data.fullName, bio: data.bio, university: data.university, department: data.department, specialization: data.specialization });
      toast.success('Profile saved');
    } catch (err) {
      const f = apiField(err);
      if (f) setErrors({ [f]: apiMessage(err) });
      toast.error(apiMessage(err, 'Could not save your profile'));
    } finally { setSaving(false); }
  };

  const tiles = useMemo(() => {
    if (!me || !summary) return [];
    const joined = me.createdAt ? new Date(me.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '—';
    return isCounsellor
      ? [
        { icon: Users, label: 'Sessions completed', value: summary.totalSessions ?? 0, bg: 'bg-[#FFF3C4]', c: 'text-amber-500' },
        { icon: Star, label: 'Average rating', value: summary.averageRating ? `${summary.averageRating}/5` : '—', bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
        { icon: Award, label: 'Reviews', value: summary.reviewCount ?? 0, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
        { icon: Calendar, label: 'Member since', value: joined, bg: 'bg-[#FFF3C4]', c: 'text-orange-500' },
      ]
      : [
        { icon: Users, label: 'Sessions completed', value: summary.totalSessions ?? 0, bg: 'bg-[#FFF3C4]', c: 'text-amber-500' },
        { icon: Flame, label: 'Day streak', value: summary.streak ?? 0, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
        { icon: NotebookPen, label: 'Journal entries', value: summary.journalEntries ?? 0, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
        { icon: Calendar, label: 'Member since', value: joined, bg: 'bg-[#FFF3C4]', c: 'text-orange-500' },
      ];
  }, [me, summary, isCounsellor]);

  const v = (k: string) => (editing ? String(draft[k] ?? '') : k === 'languages' && Array.isArray(me?.[k]) ? me![k].join(', ') : String(me?.[k] ?? ''));
  const dis = !editing;

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="m-panel space-y-8">
        {error && <ErrorBox message={error} onRetry={load} />}
        {!error && !me && <PageLoading label="Loading your profile…" />}
        {me && (
          <>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-6 text-white sm:p-8">
              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                <div className="grid h-24 w-24 shrink-0 place-items-center rounded-[1.75rem] border-[1.5px] border-[#121214] bg-[#C6F135] text-4xl font-extrabold text-[#121214]">{initials(me.fullName)}</div>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold"><Sparkles size={12} /> {isCounsellor ? 'Counsellor' : 'Student'}</span>
                  <h1 className="mt-2 truncate text-4xl font-extrabold sm:text-5xl">{me.fullName}</h1>
                  <p className="mt-1 text-white/75">{me.bio || 'Add a short bio so people know a little about you.'}</p>
                </div>
                <div className="flex gap-2">
                  {!editing && <button onClick={startEdit} className="flex items-center gap-2 rounded-full bg-[#121214] px-5 py-3 text-sm font-bold hover:bg-black"><Edit3 size={16} /> Edit profile</button>}
                  <Link to="/settings" className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-3 text-sm font-bold hover:bg-white/25"><Cog size={16} /> Settings</Link>
                </div>
              </div>
              <div className="pointer-events-none absolute -right-6 -top-10 h-40 w-40 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-10 right-24 h-28 w-28 rounded-full bg-[#C6F135]/30" />
            </motion.div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tiles.map(({ icon: Icon, label, value, bg, c }) => (
                <div key={label} className={`m-chip ${bg} flex flex-col justify-between p-4`}>
                  <Icon className={`${c} h-7 w-7`} />
                  <div className="mt-4 min-w-0"><div className="truncate text-2xl font-extrabold text-[#121214]">{value}</div><div className="text-xs text-[#121214]/60">{label}</div></div>
                </div>
              ))}
            </div>

            <section className="m-card p-6">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold"><User size={20} className="text-[#7C5CFC]" /> Personal information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full name" name="fullName" value={v('fullName')} onChange={(x) => set('fullName', x)} disabled={dis} error={errors.fullName} />
                <Input label="Email" name="email" value={me.email} onChange={() => undefined} disabled hint={editing ? 'Email can’t be changed' : undefined} />
                <Input label="Phone" name="phone" value={v('phone')} onChange={(x) => set('phone', x)} disabled={dis} error={errors.phone} placeholder="+91 98765 43210" />
                <Input label="Location" name="location" value={v('location')} onChange={(x) => set('location', x)} disabled={dis} placeholder="City, country" />
                <Input label="Website" name="website" value={v('website')} onChange={(x) => set('website', x)} disabled={dis} error={errors.website} placeholder="example.com" />
                {isCounsellor
                  ? <Input label="Affiliation" name="affiliation" value={v('affiliation')} onChange={(x) => set('affiliation', x)} disabled={dis} />
                  : <Input label="University" name="university" value={v('university')} onChange={(x) => set('university', x)} disabled={dis} error={errors.university} />}
                <Input label="Department" name="department" value={v('department')} onChange={(x) => set('department', x)} disabled={dis} error={errors.department} />
                <Input label="Bio" name="bio" area value={v('bio')} onChange={(x) => set('bio', x)} disabled={dis} />
              </div>
            </section>

            {isCounsellor && (
              <section className="m-card p-6">
                <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold"><GraduationCap size={20} className="text-[#7C5CFC]" /> Professional details</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Professional title" name="professionalTitle" value={v('professionalTitle')} onChange={(x) => set('professionalTitle', x)} disabled={dis} />
                  <Input label="Experience" name="experience" value={v('experience')} onChange={(x) => set('experience', x)} disabled={dis} placeholder="8+ years experience" />
                  <Input label="Qualifications" name="qualifications" value={v('qualifications')} onChange={(x) => set('qualifications', x)} disabled={dis} error={errors.qualifications} />
                  <Input label="Specializations" name="specialization" value={v('specialization')} onChange={(x) => set('specialization', x)} disabled={dis} error={errors.specialization} hint="Separate with commas" />
                  <Input label="Languages" name="languages" value={v('languages')} onChange={(x) => set('languages', x)} disabled={dis} error={errors.languages} hint="Separate with commas" />
                </div>
                <p className="mt-4 text-xs text-[#121214]/50">Working days, hours and session length are in <Link to="/settings" className="font-bold text-[#7C5CFC] underline">Settings → Availability</Link>.</p>
              </section>
            )}

            {editing && (
              <div className="sticky bottom-4 z-10 flex gap-3 rounded-full border-[1.5px] border-[#121214] bg-white p-2 shadow-xl sm:w-fit">
                <button onClick={save} disabled={saving} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-60"><Check size={16} /> {saving ? 'Saving…' : 'Save changes'}</button>
                <button onClick={() => { setEditing(false); setErrors({}); }} className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-6 py-3 text-sm font-bold hover:bg-[#C6F135]"><X size={16} /> Cancel</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
