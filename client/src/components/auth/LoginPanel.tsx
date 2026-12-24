import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, GraduationCap, HeartHandshake, Loader2, Lock, Mail, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/config';
import { clearSession, saveSession } from '@/utils/session';
import { getRole, getStoredUser, isLoggedIn } from '@/hooks/useAuth';
import { Errors, isEmail } from '@/utils/validation';
import AuthShell from './AuthShell';
import { Field, PasswordField } from './Field';

type Role = 'student' | 'counsellor';

const DEMO: Record<Role, { email: string; password: string }> = {
  student: { email: 'student.demo@mindora.app', password: 'Demo@1234' },
  counsellor: { email: 'counsellor.demo@mindora.app', password: 'Demo@1234' },
};

const copy: Record<Role, { title: string; subtitle: string; badge: string; icon: typeof Mail }> = {
  student: { title: 'Welcome back', subtitle: 'Log in to your student account to continue.', badge: 'Student', icon: GraduationCap },
  counsellor: { title: 'Welcome back, counsellor', subtitle: 'Log in to manage your sessions and students.', badge: 'Counsellor', icon: HeartHandshake },
};

export default function LoginPanel({ role: fixedRole }: { role?: Role }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState<Role>(fixedRole ?? 'student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors<'email' | 'password' | 'form'>>({});
  const [loading, setLoading] = useState(false);
  const [already, setAlready] = useState(isLoggedIn());
  const current = getStoredUser();
  const expired = new URLSearchParams(location.search).get('expired') === '1';

  const validate = () => {
    const e: Errors<'email' | 'password'> = {};
    if (!email.trim()) e.email = 'Enter your email address';
    else if (!isEmail(email)) e.email = 'That doesn’t look like a valid email';
    if (!password) e.password = 'Enter your password';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const fail = (message: string) => {
    setErrors((p) => ({ ...p, form: message }));
    toast.error(message);
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    setLoading(true);
    setErrors({});
    try {
      const res = await fetch(`${API_BASE_URL}/login/${role}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        saveSession(data);
        toast.success(`Welcome back, ${String(data.user?.fullName || '').split(' ')[0] || 'there'}!`);
        const from = (location.state as { from?: string } | null)?.from;
        navigate(from || '/dashboard', { replace: true });
        return;
      }
      if (res.status === 401) fail('Incorrect email or password. Please check and try again.');
      else if (res.status === 429) fail('Too many attempts. Please wait a few minutes and try again.');
      else if (res.status === 503) fail('We can’t reach the database right now. Please try again shortly.');
      else fail(data.message || 'Something went wrong. Please try again.');
    } catch {
      fail(`Can’t reach the server at ${API_BASE_URL}. Make sure the backend is running (npm run dev).`);
    } finally {
      setLoading(false);
    }
  };

  const c = copy[role];
  const Icon = c.icon;

  return (
    <AuthShell
      title={c.title}
      subtitle={c.subtitle}
      badge={c.badge}
      footer={
        <>
          New to Mindora?{' '}
          <Link to={`/signup/${role}`} className="font-bold text-[#7C5CFC] hover:underline">Create a {role} account</Link>
          <div className="mt-2">
            {role === 'student' ? 'Are you a counsellor? ' : 'Are you a student? '}
            <Link to={role === 'student' ? '/login/counsellor' : '/login/student'} className="font-bold text-[#7C5CFC] hover:underline">
              Log in as {role === 'student' ? 'counsellor' : 'student'}
            </Link>
          </div>
        </>
      }
    >
      {already && (
        <div className="mb-5 rounded-2xl border-[1.5px] border-[#121214] bg-[#C6F135]/40 p-4 text-sm">
          <p>You’re already signed in as <b>{String(current?.fullName || current?.email || 'a user')}</b> ({getRole()}).</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => navigate('/dashboard')} className="rounded-full bg-[#121214] px-4 py-2 text-xs font-bold text-white">Go to dashboard</button>
            <button type="button" onClick={() => { clearSession(); setAlready(false); toast.success('Signed out'); }} className="rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-2 text-xs font-bold hover:bg-white/60">Log out &amp; switch account</button>
          </div>
        </div>
      )}
      {expired && !already && (
        <div role="alert" className="mb-5 rounded-2xl border-[1.5px] border-[#121214] bg-[#FFF3C4] p-3 text-sm font-semibold">Your session expired. Please log in again.</div>
      )}

      {!fixedRole && (
        <div className="mb-5 flex w-full gap-1 rounded-full border-[1.5px] border-[#121214] bg-white p-1">
          {(['student', 'counsellor'] as Role[]).map((r) => (
            <button key={r} type="button" onClick={() => { setRole(r); setErrors({}); }}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-bold capitalize transition ${role === r ? 'bg-[#121214] text-white' : 'hover:bg-[#ECE8FF]'}`}>
              {r}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-4">
        {errors.form && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl border-[1.5px] border-[#E5484D] bg-[#E5484D]/10 p-3 text-sm font-semibold text-[#B4232A]">
            <AlertCircle size={18} className="mt-0.5 shrink-0" /> {errors.form}
          </div>
        )}
        <Field id="email" label="Email address" type="email" autoComplete="email" placeholder={role === 'student' ? 'you@university.edu' : 'you@clinic.org'}
          icon={<Mail size={16} />} value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <PasswordField id="password" label="Password" autoComplete="current-password" placeholder="Your password"
          icon={<Lock size={16} />} value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />

        <button type="submit" disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#121214] py-3.5 text-sm font-bold text-white transition hover:bg-black disabled:opacity-60">
          {loading ? <><Loader2 size={16} className="animate-spin" /> Signing in…</> : <><Icon size={16} /> Log in <ArrowRight size={16} /></>}
        </button>

        {import.meta.env.DEV && (
          <button type="button" onClick={() => { setEmail(DEMO[role].email); setPassword(DEMO[role].password); setErrors({}); }}
            className="flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-dashed border-[#121214]/40 py-2.5 text-xs font-bold text-[#121214]/70 hover:border-[#121214] hover:bg-[#C6F135]/40">
            <Wand2 size={14} /> Fill demo {role} credentials
          </button>
        )}
      </form>
    </AuthShell>
  );
}
