import { Link } from 'react-router-dom';

type LogoProps = {
  /** "light" = white wordmark (for dark backgrounds), "dark" = ink wordmark */
  tone?: 'light' | 'dark';
  /** Show only the square mark */
  markOnly?: boolean;
  className?: string;
  to?: string;
};

export const LogoMark = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="52" height="52" rx="16" fill="#7C5CFC" />
    <path
      d="M14 41V28a7.5 7.5 0 0 1 15 0v13M29 41V28a7.5 7.5 0 0 1 15 0v13"
      stroke="#fff"
      strokeWidth="5.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="44" cy="14" r="5" fill="#C6F135" />
  </svg>
);

export default function Logo({ tone = 'light', markOnly = false, className = '', to = '/' }: LogoProps) {
  return (
    <Link to={to} aria-label="Mindora home" className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      {!markOnly && (
        <span
          className={`text-[1.65rem] font-extrabold leading-none tracking-tight ${
            tone === 'light' ? 'text-white' : 'text-[#121214]'
          }`}
        >
          mindora
        </span>
      )}
    </Link>
  );
}
