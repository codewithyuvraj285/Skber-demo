import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'

export function LogoMark({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="movego-mark" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60a5fa" />
          <stop offset="0.55" stopColor="#2563eb" />
          <stop offset="1" stopColor="#1e40af" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#movego-mark)" />
      <path
        d="M12 31.5V19.6c0-1.8 1.5-3.3 3.3-3.3h6.2c1.6 0 3.1.8 4 2.2l1.8 2.8h3.4c2 0 3.6 1.6 3.6 3.6v6.6"
        stroke="white"
        strokeWidth="3.4"
        strokeLinecap="round"
        opacity="0.96"
      />
      <path d="M11 31.5h26" stroke="white" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="18" cy="33.5" r="2.7" fill="white" />
      <circle cx="31" cy="33.5" r="2.7" fill="white" />
      <circle cx="33" cy="14.5" r="3" fill="#7dd3fc" />
    </svg>
  )
}

export function Brand({ light = false, size = 34, showTagline = false, compact = false, className = '' }) {
  const { settings } = useApp()
  const name = settings.brandName || 'MOVEGO'
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      {!compact && (
        <span className="flex flex-col">
          <span
            className={cn(
              'text-[19px] font-extrabold leading-none tracking-[-0.04em]',
              light ? 'text-white' : 'text-navy-950',
            )}
          >
            {name}
          </span>
          {showTagline && (
            <span className={cn('mt-1 text-[10px] font-medium', light ? 'text-white/50' : 'text-ink-400')}>
              {settings.tagline}
            </span>
          )}
        </span>
      )}
    </span>
  )
}
