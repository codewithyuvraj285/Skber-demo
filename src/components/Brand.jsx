import { SK_PATH, SK_VIEWBOX } from '../config/sk-path'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'

export function LogoMark({ size = 36, className = '' }) {
  // SK mark: traced from the supplied logo, on a dark rounded tile.
  const [w, h] = SK_VIEWBOX
  const scale = 34 / w
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="14" fill="#0b1424" />
      <path
        transform={`translate(7 ${(48 - h * scale) / 2}) scale(${scale})`}
        fill="#00a8e8"
        d={SK_PATH}
      />
    </svg>
  )
}

export function Brand({ light = false, size = 34, showTagline = false, compact = false, className = '' }) {
  const { settings } = useApp()
  const name = settings.brandName || 'Skber'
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
