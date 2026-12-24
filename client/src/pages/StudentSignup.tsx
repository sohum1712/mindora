import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/config';
import { saveSession } from '@/utils/session';
import { ageFrom, Errors, isEmail, isPhone, passwordProblem } from '@/utils/validation';
import AuthShell from '@/components/auth/AuthShell';
import Stepper from '@/components/auth/Stepper';
import { CheckField, Field, PasswordField, SelectField } from '@/components/auth/Field';

const YEARS = [
  ['1st-year', '1st year'], ['2nd-year', '2nd year'], ['3rd-year', '3rd year'], ['4th-year', '4th year'],
  ['final-year', 'Final year'], ['postgraduate', 'Postgraduate'], ['other', 'Other'],
].map(([value, label]) => ({ value, label }));
const LANGS = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati', 'Punjabi', 'Other']
  .map((l) => ({ value: l, label: l }));
const GENDERS = [
  { value: 'female', label: 'Female' }, { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' }, { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

type F = {
  fullName: string; email: string; password: string; confirmPassword: string; phone: string;
  gender: string; dateOfBirth: string; university: string; department: string;
  yearOfStudy: string; preferredLanguage: string; consent: boolean;
};
type K = keyof F | 'form';

const empty: F = {
  fullName: '', email: '', password: '', confirmPassword: '', phone: '', gender: '', dateOfBirth: '',
  university: '', department: '', yearOfStudy: '', preferredLanguage: '', consent: false,
};

export default function StudentSignup() {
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
    } else {
      if (f.dateOfBirth && (ageFrom(f.dateOfBirth) < 16 || ageFrom(f.dateOfBirth) > 100)) e.dateOfBirth = 'You must be at least 16 years old';
      if (!f.university.trim()) e.university = 'Enter your university';
      if (!f.department.trim()) e.department = 'Enter your department or course';
      if (!f.yearOfStudy) e.yearOfStudy = 'Select your year of study';
      if (!f.preferredLanguage) e.preferredLanguage = 'Select a preferred language';
      if (!f.consent) e.consent = 'You need to accept the privacy policy and terms to continue';
    }
    return e;
  };

  const next = () => {
    const e = validateStep(0);
    setErrors(e);
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields'); return; }
    setStep(1);
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (step === 0) return next();
    const e = { ...validateStep(0), ...validateStep(1) };
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error('Please fix the highlighted fields');
      if (Object.keys(validateStep(0)).length) setStep(0);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/signup/student`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, email: f.email.trim(), fullName: f.fullName.trim(), dateOfBirth: f.dateOfBirth || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        saveSession(data);
        toast.success('Account created — welcome to Mindora!');
        navigate('/dashboard', { replace: true });
        return;
      }
      if (data.field) {
        setErrors({ [data.field]: data.message });
        if (['email', 'password', 'fullName', 'phone'].includes(data.field)) setStep(0);
      }
      toast.error(res.status === 503 ? 'We can’t reach the database right now. Please try again shortly.' : data.message || 'Could not create your account');
    } catch {
      toast.error(`Can’t reach the server at ${API_BASE_URL}. Make sure the backend is running (npm run dev).`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      wide
      badge="Student"
      title="Create your account"
      subtitle="It takes a minute. Your information stays private."
      headline="Start feeling understood, one conversation at a time."
      footer={<>Already have an account? <Link to="/login/student" className="font-bold text-[#7C5CFC] hover:underline">Log in</Link></>}
    >
      <Stepper steps={['Account', 'About you']} current={step} />
      <form onSubmit={submit} noValidate className="space-y-4">
        {step === 0 ? (
          <>
            <Field id="fullName" label="Full name" required icon={<User size={16} />} placeholder="Your full name" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} error={errors.fullName} autoComplete="name" />
            <Field id="email" label="University email" required type="email" icon={<Mail size={16} />} placeholder="you@university.edu" value={f.email} onChange={(e) => set('email', e.target.value)} error={errors.email} autoComplete="email" />
            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordField id="password" label="Password" required showStrength icon={<Lock size={16} />} placeholder="8+ characters" value={f.password} onChange={(e) => set('password', e.target.value)} error={errors.password} autoComplete="new-password" />
              <PasswordField id="confirmPassword" label="Confirm password" required icon={<Lock size={16} />} placeholder="Repeat password" value={f.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} error={errors.confirmPassword} autoComplete="new-password" />
            </div>
            <Field id="phone" label="Phone (optional)" type="tel" icon={<Phone size={16} />} placeholder="+91 98765 43210" value={f.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} autoComplete="tel" />
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField id="gender" label="Gender (optional)" options={GENDERS} placeholder="Select gender" value={f.gender} onChange={(e) => set('gender', e.target.value)} />
              <Field id="dob" label="Date of birth (optional)" type="date" max={new Date().toISOString().slice(0, 10)} value={f.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} error={errors.dateOfBirth} />
            </div>
            <Field id="university" label="University" required placeholder="Your university" value={f.university} onChange={(e) => set('university', e.target.value)} error={errors.university} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="department" label="Department / course" required placeholder="e.g. Computer Science" value={f.department} onChange={(e) => set('department', e.target.value)} error={errors.department} />
              <SelectField id="year" label="Year of study" required options={YEARS} placeholder="Select year" value={f.yearOfStudy} onChange={(e) => set('yearOfStudy', e.target.value)} error={errors.yearOfStudy} />
            </div>
            <SelectField id="lang" label="Preferred language" required options={LANGS} placeholder="Select language" value={f.preferredLanguage} onChange={(e) => set('preferredLanguage', e.target.value)} error={errors.preferredLanguage} />
            <CheckField id="consent" checked={f.consent} onChange={(v) => set('consent', v)} error={errors.consent}>
              I agree to the <b>privacy policy</b> and <b>terms of service</b>, and understand Mindora is not a substitute for emergency care.
            </CheckField>
          </>
        )}

        <div className="flex gap-3 pt-2">
          {step === 1 && (
            <button type="button" onClick={() => setStep(0)} className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-6 py-3.5 text-sm font-bold hover:bg-[#C6F135]">
              <ArrowLeft size={16} /> Back
            </button>
          )}
          <button type="submit" disabled={loading} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#121214] py-3.5 text-sm font-bold text-white hover:bg-black disabled:opacity-60">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Creating account…</> : step === 0 ? <>Continue <ArrowRight size={16} /></> : 'Create student account'}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
