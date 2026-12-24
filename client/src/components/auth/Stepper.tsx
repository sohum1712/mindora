import { Check } from 'lucide-react';

export default function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-[1.5px] border-[#121214] text-xs font-extrabold ${done ? 'bg-[#C6F135]' : active ? 'bg-[#121214] text-white' : 'bg-white'}`}>
              {done ? <Check size={15} /> : i + 1}
            </span>
            <span className={`hidden text-xs font-bold sm:block ${active ? 'text-[#121214]' : 'text-[#121214]/50'}`}>{s}</span>
            {i < steps.length - 1 && <span className="h-[1.5px] flex-1 bg-[#121214]/15" />}
          </li>
        );
      })}
    </ol>
  );
}
