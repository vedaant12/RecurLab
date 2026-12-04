export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="rl-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="var(--surface-strong)" stroke="var(--border-strong)" />
      <rect x="22" y="15" width="20" height="8" rx="4" fill="url(#rl-logo)" />
      <rect x="16" y="27" width="32" height="8" rx="4" fill="url(#rl-logo)" opacity=".8" />
      <rect x="10" y="39" width="44" height="8" rx="4" fill="url(#rl-logo)" opacity=".6" />
      <rect x="8" y="50" width="48" height="3" rx="1.5" fill="var(--faint)" opacity=".6" />
    </svg>
  );
}
