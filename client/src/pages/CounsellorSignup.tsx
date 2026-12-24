import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/config';
import { saveSession } from '@/utils/session';
import { Errors, isEmail, isPhone, passwordProblem } from '@/utils/validation';
import AuthShell from '@/components/auth/AuthShell';
import Stepper from '@/components/auth/Stepper';
import { CheckField, Field, PasswordField, SelectField, TextareaField } from '@/components/auth/Field';

const TITLES = [
  { value: 'psychologist', label: 'Psychologist' }, { value: 'counsellor', label: 'Counsellor' },
  { value: 'psychiatrist', label: 'Psychiatrist' }, { value: 'mentor', label: 'Mentor' }, { value: 'other', label: 'Other' },
];
const GENDERS = [
  { value: 'female', label: 'Female' }, { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' }, { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

type F = {
  fullName: string; email: string; password: string; confirmPassword: string; phone: string; gender: string;
  professionalTitle: string; qualifications: string; yearsOfExperience: string;
  specializations: string; languages: string; affiliation: string; availability: string; consent: boolean;
};
type K = keyof F | 'form';

const empty: F = {
  fullName: '', email: '', password: '', confirmPassword: '', phone: '', gender: '',
  professionalTitle: '', qualifications: '', yearsOfExperience: '',
  specializations: '', languages: '', affiliation: '', availability: '', consent: false,
};

const list = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean);

export default function CounsellorSignup() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<F>(empty);
  const [errors, setErrors] = useState<Errors<K>>({});
  const [loading, setLoading] = useState(false);

  const set = <T extends keyof F>(k: T, v: F[T]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const validateStep = (s: number): Errors<K> => {
    const e: Errors<K> = {};
    if (s === 0) {
      if (f.fullName.trim().length < 2) e.fullName = 'Enter your full name';
      if (!f.email.trim()) e.email = 'Enter your email address';
      else if (!isEmail(f.email)) e.email = 'That doesn’t look like a valid email';
      const pw = passwordProblem(f.password);
      if (pw) e.password = pw;
      if (!f.confirmPassword) e.confirmPassword = 'Re-enter your password';
      else if (f.password !== f.confirmPassword) e.confirmPassword = 'Passwords do not match';
      if (f.phone && !isPhone(f.phone)) e.phone = 'Enter a valid phone number';
    } else if (s === 1) {
      if (!f.professionalTitle) e.professionalTitle = 'Select your professional role';
      if (f.qualifications.trim().length < 2) e.qualifications = 'List your qualifications (e.g. M.A. Psychology)';
      const yrs = Number(f.yearsOfExperience);
      if (f.yearsOfExperience === '') e.yearsOfExperience = 'Enter your years of experience';
      else if (!Number.isFinite(yrs) || yrs < 0 || yrs > 60) e.yearsOfExperience = 'Enter a number between 0 and 60';
      if (!list(f.specializations).length) e.specializations = 'Add at least one specialization (comma separated)';
      if (!list(f.languages).length) e.languages = 'Add at least one language (comma separated)';
    } else if (!f.consent) {
      e.consent = 'You must agree to the privacy policy and code of ethics to continue';
    }
    return e;
  };

  const go = (target: number) => {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields'); return; }
    setStep(target);
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (step < 2) return go(step + 1);
    for (const s of [0, 1, 2]) {
      const e = validateStep(s);
      if (Object.keys(e).length) { setErrors(e); setStep(s); toast.error('Please fix the highlighted fields'); return; }
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/signup/counsellor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, email: f.email.trim(), fullName: f.fullName.trim(), specializations: list(f.specializations), languages: list(f.languages) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        saveSession(data);
        toast.success('Counsellor account created — welcome to Mindora!');
        navigate('/dashboard', { replace: true });
        return;
      }
      if (data.field) {
        setErrors({ [data.field]: data.message });
        setStep(['email', 'password', 'fullName', 'phone'].includes(data.field) ? 0 : 1);
      }
      toast.error(res.status === 503 ? 'We can’t reach the database right now. Please try again shortly.' : data.message || 'Could not create your account');
    } catch {
      toast.error(`Can’t reach the server at ${API_BASE_URL}. Make sure the backend is running (npm run dev).`);
    } finally {
      setLoading(false);
    }
  };

  const review: [string, string][] = [
    ['Name', f.fullName], ['Email', f.email], ['Role', TITLES.find((t) => t.value === f.professionalTitle)?.label || ''],
    ['Qualifications', f.qualifications], ['Experience', f.yearsOfExperience ? `${f.yearsOfExperience} years` : ''],
    ['Specializations', list(f.specializations).join(', ')], ['Languages', list(f.languages).join(', ')],
  ];

  return (
    <AuthShell
      wide
      badge="Counsellor"
      title="Counsellor registration"
      subtitle="Join Mindora and support students when they need it most."
      headline="Be the human behind the support."
      footer={<>Already registered? <Link to="/login/counsellor" className="font-bold text-[#7C5CFC] hover:underline">Log in</Link></>}
    >
      <Stepper steps={['Account', 'Professional', 'Review']} current={step} />
      <form onSubmit={submit} noValidate className="space-y-4">
        {step === 0 && (
          <>
            <Field id="fullName" label="Full name" required icon={<User size={16} />} placeholder="Dr. Meera Shah" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} error={errors.fullName} autoComplete="name" />
            <Field id="email" label="Email address" required type="email" icon={<Mail size={16} />} placeholder="you@clinic.org" value={f.email} onChange={(e) => set('email', e.target.value)} error={errors.email} autoComplete="email" />
            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordField id="password" label="Password" required showStrength icon={<Lock size={16} />} placeholder="8+ characters" value={f.password} onChange={(e) => set('password', e.target.value)} error={errors.password} autoComplete="new-password" />
              <PasswordField id="confirmPassword" label="Confirm password" required icon={<Lock size={16} />} placeholder="Repeat password" value={f.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} error={errors.confirmPassword} autoComplete="new-password" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="phone" label="Phone (optional)" type="tel" icon={<Phone size={16} />} placeholder="+91 98765 43210" value={f.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} autoComplete="tel" />
              <SelectField id="gender" label="Gender (optional)" options={GENDERS} placeholder="Select gender" value={f.gender} onChange={(e) => set('gender', e.target.value)} />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField id="title" label="Professional role" required options={TITLES} placeholder="Select your role" value={f.professionalTitle} onChange={(e) => set('professionalTitle', e.target.value)} error={errors.professionalTitle} />
              <Field id="years" label="Years of experience" required type="number" min={0} max={60} placeholder="e.g. 8" value={f.yearsOfExperience} onChange={(e) => set('yearsOfExperience', e.target.value)} error={errors.yearsOfExperience} />
            </div>
            <TextareaField id="qualifications" label="Qualifications" required placeholder="M.A. Psychology, Ph.D. Clinical Psychology" value={f.qualifications} onChange={(e) => set('qualifications', e.target.value)} error={errors.qualifications} />
            <Field id="specializations" label="Specializations" required placeholder="Anxiety, Stress, Relationships" hint="Separate with commas" value={f.specializations} onChange={(e) => set('specializations', e.target.value)} error={errors.specializations} />
            <Field id="languages" label="Languages spoken" required placeholder="English, Hindi" hint="Separate with commas" value={f.languages} onChange={(e) => set('languages', e.target.value)} error={errors.languages} />
            <Field id="affiliation" label="Affiliation / institution (optional)" placeholder="Hospital, clinic or university" value={f.affiliation} onChange={(e) => set('affiliation', e.target.value)} />
            <TextareaField id="availability" label="Availability (optional)" placeholder="Mon–Fri, 10am–4pm IST" value={f.availability} onChange={(e) => set('availability', e.target.value)} />
          </>
        )}

        {step === 2 && (
          <>
            <div className="rounded-2xl border-[1.5px] border-[#121214] bg-[#F7F5FF] p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><ShieldCheck size={16} className="text-[#7C5CFC]" /> Review your details</h3>
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                {review.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-bold text-[#121214]/60">{k}</dt>
                    <dd className="break-words text-[#121214]">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="rounded-2xl bg-[#C6F135]/40 p-3 text-xs text-[#121214]/80">
              Our team verifies counsellor credentials after sign-up. You can start using your dashboard right away.
            </p>
            <CheckField id="consent" checked={f.consent} onChange={(v) => set('consent', v)} error={errors.consent}>
              I agree to the <b>privacy policy</b> and <b>code of ethics</b>.
            </CheckField>
          </>
        )}

        <div className="flex gap-3 pt-2">
          {step > 0 && (
            <button type="button" onClick={() => { setErrors({}); setStep(step - 1); }} className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-6 py-3.5 text-sm font-bold hover:bg-[#C6F135]">
              <ArrowLeft size={16} /> Back
            </button>
          )}
          <button type="submit" disabled={loading} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#121214] py-3.5 text-sm font-bold text-white hover:bg-black disabled:opacity-60">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Creating account…</> : step < 2 ? <>Continue <ArrowRight size={16} /></> : 'Create counsellor account'}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
