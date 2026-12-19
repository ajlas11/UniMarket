type LogoProps = {
  variant?: 'horizontal' | 'stacked' | 'icon';
  tone?: 'light' | 'dark';
};
export function Logo({ variant = 'horizontal', tone = 'dark' }: LogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-heading text-2xl font-extrabold tracking-tight ${variant === 'stacked' ? 'flex-col' : ''} ${tone === 'dark' ? 'text-forest' : 'text-cream'}`}
    >
      <svg
        role={variant === 'icon' ? 'img' : undefined}
        aria-label={variant === 'icon' ? 'UniMarket' : undefined}
        aria-hidden={variant !== 'icon'}
        className="size-11"
        viewBox="0 0 60 60"
        fill="none"
      >
        <g
          transform="translate(5 4)"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M0 16 L25 3 L50 16 L25 29 Z" />
          <path d="M8 22 V39 L25 48 L42 39 V22" />
          <path d="M25 29 V48" />
          <path d="M37 9 L45 5" stroke="#E9A15B" strokeWidth="6" />
        </g>
      </svg>
      {variant !== 'icon' && 'UniMarket'}
    </span>
  );
}
