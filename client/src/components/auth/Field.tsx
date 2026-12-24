import { ReactNode, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { passwordScore } from '@/utils/validation';

const base =
  'w-full rounded-xl border-[1.5px] bg-white px-4 py-3 text-sm text-[#121214] placeholder:text-[#121214]/35 outline-none transition focus:border-[#7C5CFC] focus:ring-4 focus:ring-[#7C5CFC]/15';

type Common = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  icon?: ReactNode;
};

const Wrap = ({ id, label, error, hint, required, children }: Common & { children: ReactNode }) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="text-sm font-bold text-[#121214]">
      {label} {required && <span className="text-[#E5484D]">*</span>}
    </label>
    {children}
    {error ? (
      <p role="alert" className="flex items-center gap-1 text-xs font-semibold text-[#E5484D]">
        <AlertCircle size={13} /> {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-[#121214]/50">{hint}</p>
    ) : null}
  </div>
);

const border = (error?: string) => (error ? 'border-[#E5484D]' : 'border-[#121214]/20');

export function Field({
  icon, error, ...props
}: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  const { id, label, hint, required, className: _c, ...input } = props;
  return (
    <Wrap id={id} label={label} error={error} hint={hint} required={required}>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#121214]/40">{icon}</span>}
        <input id={id} aria-invalid={!!error} className={`${base} ${border(error)} ${icon ? 'pl-10' : ''}`} {...input} />
      </div>
    </Wrap>
  );
}

export function PasswordField({
  icon, error, showStrength, ...props
}: Common & React.InputHTMLAttributes<HTMLInputElement> & { showStrength?: boolean }) {
  const { id, label, hint, required, value, ...input } = props;
  const [show, setShow] = useState(false);
  const score = passwordScore(String(value ?? ''));
  const labels = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'];
  const colors = ['bg-[#E5484D]', 'bg-[#E5484D]', 'bg-amber-400', 'bg-[#14B8A6]', 'bg-[#14B8A6]'];
  return (
    <Wrap id={id} label={label} error={error} hint={hint} required={required}>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#121214]/40">{icon}</span>}
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          aria-invalid={!!error}
          className={`${base} ${border(error)} ${icon ? 'pl-10' : ''} pr-11`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#121214]/50 hover:text-[#121214]"
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {showStrength && String(value ?? '').length > 0 && (
        <div className="pt-1">
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? colors[score] : 'bg-[#121214]/10'}`} />
            ))}
          </div>
          <p className="mt-1 text-xs text-[#121214]/50">Password strength: {labels[score]}</p>
        </div>
      )}
    </Wrap>
  );
}

export function SelectField({
  error, options, placeholder = 'Select…', ...props
}: Common & React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[]; placeholder?: string }) {
  const { id, label, hint, required, icon: _i, ...select } = props;
  return (
    <Wrap id={id} label={label} error={error} hint={hint} required={required}>
      <select id={id} aria-invalid={!!error} className={`${base} ${border(error)} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23121214%22 stroke-width=%222.5%22 stroke-linecap=%22round%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_14px_center] bg-no-repeat`} {...select}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}

export function TextareaField({
  error, ...props
}: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { id, label, hint, required, icon: _i, ...ta } = props;
  return (
    <Wrap id={id} label={label} error={error} hint={hint} required={required}>
      <textarea id={id} rows={3} aria-invalid={!!error} className={`${base} ${border(error)} resize-none`} {...ta} />
    </Wrap>
  );
}

export function CheckField({
  id, checked, onChange, error, children,
}: { id: string; checked: boolean; onChange: (v: boolean) => void; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] p-4 text-sm ${error ? 'border-[#E5484D] bg-[#E5484D]/5' : 'border-[#121214]/20 bg-[#F7F5FF]'}`}>
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#7C5CFC]" />
        <span className="text-[#121214]/80">{children}</span>
      </label>
      {error && <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-[#E5484D]"><AlertCircle size={13} /> {error}</p>}
    </div>
  );
}
