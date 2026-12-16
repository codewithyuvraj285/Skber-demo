import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Inbox,
  Loader2,
  Search,
  Star,
  X,
  XCircle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { avatarGradient, cn, initials, TONE_CLASSES } from '../lib/utils'
import { useApp } from '../context/AppContext'

/* ------------------------------------------------------------------ icons */
export const icons = { CheckCircle2, AlertTriangle, Info, XCircle }

/* ------------------------------------------------------------------ avatar */
export function Avatar({ name = '', size = 40, src = null, status, className = '', square = false }) {
  const [a, b] = avatarGradient(name)
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      {src ? (
        <img
          src={src}
          alt={name}
          style={{ width: size, height: size }}
          className={cn('object-cover ring-1 ring-ink-200', square ? 'rounded-xl' : 'rounded-full')}
        />
      ) : (
        <span
          style={{
            width: size,
            height: size,
            background: `linear-gradient(135deg, ${a}, ${b})`,
            fontSize: Math.max(10, size * 0.34),
          }}
          className={cn(
            'inline-grid place-items-center font-bold tracking-tight text-white ring-2 ring-white',
            square ? 'rounded-xl' : 'rounded-full',
          )}
        >
          {initials(name) || 'MG'}
        </span>
      )}
      {status && (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white',
            status === 'online' || status === 'available' || status === 'active'
              ? 'bg-emerald-500'
              : status === 'on_trip' || status === 'busy'
                ? 'bg-amber-500'
                : 'bg-ink-300',
          )}
        />
      )}
    </span>
  )
}

/* ------------------------------------------------------------------ badge */
export function Badge({ children, tone = 'slate', className = '', dot = false }) {
  return (
    <span className={cn('chip', TONE_CLASSES[tone] || TONE_CLASSES.slate, className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />}
      {children}
    </span>
  )
}

export function StatusBadge({ map, value, locale = 'es', fallback = '—', className }) {
  const item = map?.[value]
  if (!item) return <Badge tone="slate" className={className}>{fallback}</Badge>
  return (
    <Badge tone={item.tone || 'slate'} className={className}>
      {item[locale] || item.es}
    </Badge>
  )
}

/* ------------------------------------------------------------------ button */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  ...props
}) {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    dark: 'btn-dark',
    danger: 'btn-danger',
    success: 'btn-success',
  }
  const sizes = {
    sm: '!px-3 !py-1.5 text-[12.5px] rounded-lg',
    md: '',
    lg: '!px-5 !py-3 text-[15px]',
  }
  return (
    <button
      type="button"
      className={cn(variants[variant] || variants.primary, sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
      {IconRight && <IconRight className="h-4 w-4" />}
    </button>
  )
}

export function IconButton({ icon: Icon, label, className = '', size = 'md', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'icon-btn',
        size === 'sm' && 'h-8 w-8 rounded-lg',
        className,
      )}
      {...props}
    >
      <Icon className={cn(size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]')} />
    </button>
  )
}

/* ------------------------------------------------------------------ modal */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  bodyClassName = '',
}) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 animate-fade-in bg-navy-950/55 backdrop-blur-[2px]"
        onClick={closeOnBackdrop ? onClose : undefined}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Diálogo'}
        className={cn(
          'relative z-10 max-h-[92vh] w-full animate-rise-in overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl',
          widths[size],
        )}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4 sm:px-6 sm:py-5">
            <div>
              {title && <h3 className="text-[17px] font-bold tracking-tight text-ink-900">{title}</h3>}
              {description && <p className="mt-1 text-[13px] leading-relaxed text-ink-500">{description}</p>}
            </div>
            {onClose && <IconButton icon={X} label="Cerrar" onClick={onClose} />}
          </div>
        )}
        <div className={cn('max-h-[70vh] overflow-y-auto px-5 py-5 sm:px-6', bodyClassName)}>{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-ink-100 bg-ink-50/60 px-5 py-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = '¿Confirmar acción?',
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  loading = false,
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children || (
        <div className="flex items-start gap-3 rounded-xl bg-ink-50 p-4 text-[13px] leading-relaxed text-ink-600">
          <AlertTriangle className={cn('mt-0.5 h-5 w-5', tone === 'danger' ? 'text-red-500' : 'text-amber-500')} />
          <p>Esta acción se aplicará únicamente a los datos simulados de esta demo.</p>
        </div>
      )}
    </Modal>
  )
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width = 'max-w-xl', flush = false }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[75]">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <aside
        className={cn(
          'absolute inset-y-0 right-0 flex h-[100dvh] w-full animate-slide-in-right flex-col bg-white shadow-lift',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight text-ink-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12.5px] text-ink-500">{subtitle}</p>}
          </div>
          <IconButton icon={X} label="Cerrar" onClick={onClose} />
        </div>
        <div className={flush ? 'min-h-0 flex-1 overflow-hidden' : 'flex-1 overflow-y-auto px-5 py-5'}>{children}</div>
        {footer && <div className="border-t border-ink-100 bg-ink-50/60 px-5 py-4">{footer}</div>}
      </aside>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ fields */
export function Field({ label, error, hint, required, children, className = '', htmlFor }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-[11.5px] font-medium text-red-600">
          <AlertTriangle className="h-3 w-3" /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[11.5px] text-ink-400">{hint}</p>
      ) : null}
    </div>
  )
}

export function Input({ error, className = '', ...props }) {
  return <input className={cn('input', error && 'input-error', className)} {...props} />
}

export function Select({ error, className = '', children, ...props }) {
  return (
    <div className="relative">
      <select className={cn('input appearance-none pr-9', error && 'input-error', className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
    </div>
  )
}

export function Textarea({ error, className = '', ...props }) {
  return <textarea className={cn('input min-h-[96px] resize-y', error && 'input-error', className)} {...props} />
}

export function SearchInput({ value, onChange, placeholder = 'Buscar…', className = '' }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input !pl-9"
        type="search"
      />
    </div>
  )
}

export function Toggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <label className={cn('flex cursor-pointer items-start justify-between gap-4', disabled && 'cursor-not-allowed opacity-60')}>
      <span>
        {label && <span className="block text-[13px] font-semibold text-ink-800">{label}</span>}
        {description && <span className="mt-0.5 block text-[12px] leading-relaxed text-ink-500">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100',
          checked ? 'bg-brand-600' : 'bg-ink-200',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </label>
  )
}

export function Checkbox({ checked, onChange, label, className = '' }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-700', className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
        className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-200"
      />
      {label}
    </label>
  )
}

/* ------------------------------------------------------------------ tabs */
export function Tabs({ tabs, value, onChange, className = '', size = 'md' }) {
  return (
    <div className={cn('flex gap-1 overflow-x-auto rounded-xl bg-ink-100/80 p-1', className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'flex shrink-0 items-center gap-2 rounded-lg font-semibold transition',
            size === 'sm' ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3.5 py-2 text-[12.5px]',
            value === tab.id
              ? 'bg-white text-ink-900 shadow-sm'
              : 'text-ink-500 hover:text-ink-800',
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                value === tab.id ? 'bg-brand-50 text-brand-700' : 'bg-white/70 text-ink-500',
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ misc */
export function ProgressBar({ value = 0, className = '', tone = 'bg-brand-600', showLabel = false }) {
  const pct = Math.max(0, Math.min(100, value * 100))
  return (
    <div className={className}>
      <div className="h-2 overflow-hidden rounded-full bg-ink-100">
        <div
          className={cn('h-full rounded-full transition-all duration-700', tone)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && <p className="mt-1.5 text-right text-[11px] font-semibold text-ink-500">{Math.round(pct)}%</p>}
    </div>
  )
}

export function Rating({ value = 0, size = 14, showValue = true, count, className = '' }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      <span className="flex items-center">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            style={{ width: size, height: size }}
            className={cn(i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-ink-100 text-ink-200')}
          />
        ))}
      </span>
      {showValue && <span className="text-[12px] font-semibold text-ink-700">{Number(value || 0).toFixed(2).replace('.', ',')}</span>}
      {count !== undefined && <span className="text-[11px] text-ink-400">({count})</span>}
    </span>
  )
}

export function StatCard({ label, value, icon: Icon, tone = 'brand', trend, sub, className = '', onClick }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600',
    navy: 'bg-navy-100 text-navy-700',
    teal: 'bg-teal-50 text-teal-600',
  }
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        'card group p-4 text-left transition sm:p-[18px]',
        onClick && 'hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-lift',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-semibold leading-tight text-ink-500">{label}</p>
        {Icon && (
          <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', tones[tone] || tones.brand)}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink-950">{value}</p>
      <div className="mt-2 flex items-center gap-1.5">
        {trend !== undefined && (
          <span
            className={cn(
              'text-[11px] font-bold',
              trend >= 0 ? 'text-emerald-600' : 'text-red-600',
            )}
          >
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
        {sub && <span className="truncate text-[11px] text-ink-400">{sub}</span>}
      </div>
    </Wrapper>
  )
}

export function PageHeader({ title, subtitle, actions, eyebrow, children }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-600">{eyebrow}</p>}
        <h1 className="text-[22px] font-extrabold tracking-[-0.035em] text-ink-950 sm:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-500">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon, className = '' }) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-100 text-ink-600">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div>
          <h2 className="text-[14.5px] font-bold tracking-tight text-ink-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12px] leading-relaxed text-ink-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title = 'Sin resultados', description, action, className = '' }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink-100 text-ink-400">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-[14px] font-bold text-ink-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ data table */
export function DataTable({
  columns,
  data,
  empty,
  onRowClick,
  initialSort,
  pageSize = 8,
  footerLeft,
  className = '',
  dense = false,
}) {
  const [sort, setSort] = useState(initialSort || null)
  const [page, setPage] = useState(1)
  const sorted = useMemo(() => {
    if (!sort) return data
    const col = columns.find((c) => c.key === sort.key)
    const acc = col?.sortValue || ((row) => row[sort.key])
    return [...data].sort((a, b) => {
      const av = acc(a)
      const bv = acc(b)
      if (av === bv) return 0
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      const res = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv), 'es')
      return sort.dir === 'asc' ? res : -res
    })
  }, [data, sort, columns])
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visible = useMemo(
    () => sorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sorted, safePage, pageSize],
  )
  useEffect(() => setPage(1), [data.length])

  const toggleSort = (key) => {
    setSort((prev) =>
      prev?.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    )
  }

  return (
    <div className={className}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="bg-ink-50/80">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn('table-th', col.className, col.headerClassName)}
                  style={col.width ? { width: col.width } : undefined}
                >
                  {col.sortable ? (
                    <button
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 transition hover:text-ink-700"
                    >
                      {col.label}
                      {sort?.key === col.key ? (
                        sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-40" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  {empty || <EmptyState className="!py-10" />}
                </td>
              </tr>
            ) : (
              visible.map((row, i) => (
                <tr
                  key={row.id || i}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn('table-row', onRowClick && 'cursor-pointer')}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(dense ? 'px-3 py-2.5 text-[12.5px]' : 'table-td', col.className)}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-2 border-t border-ink-100 px-4 py-3 sm:flex-row">
          <p className="text-[11.5px] text-ink-500">
            {footerLeft || (
              <>
                Mostrando <span className="font-semibold text-ink-700">{visible.length}</span> de{' '}
                <span className="font-semibold text-ink-700">{data.length}</span> registros
              </>
            )}
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <IconButton
                icon={ChevronLeft}
                label="Página anterior"
                size="sm"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              />
              <span className="px-2 text-[11.5px] font-semibold text-ink-600">
                {safePage} / {totalPages}
              </span>
              <IconButton
                icon={ChevronRight}
                label="Página siguiente"
                size="sm"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ toasts */
export function ToastContainer() {
  const { toasts, dismissToast } = useApp()
  const styles = {
    success: { icon: CheckCircle2, cls: 'border-emerald-200 bg-white text-emerald-600' },
    error: { icon: XCircle, cls: 'border-red-200 bg-white text-red-600' },
    warning: { icon: AlertTriangle, cls: 'border-amber-200 bg-white text-amber-600' },
    info: { icon: Info, cls: 'border-blue-200 bg-white text-blue-600' },
  }
  return createPortal(
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6">
      {toasts.map((t) => {
        const style = styles[t.type] || styles.success
        const Icon = style.icon
        return (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex animate-rise-in items-start gap-3 rounded-2xl border bg-white p-3.5 shadow-lift',
              style.cls,
            )}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-[12.5px] font-bold text-ink-900">{t.title}</p>}
              <p className="text-[12.5px] leading-snug text-ink-600">{t.message}</p>
            </div>
            <button onClick={() => dismissToast(t.id)} className="text-ink-300 transition hover:text-ink-600" aria-label="Cerrar aviso">
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ misc 2 */
export function Divider({ className = '', label }) {
  if (label) {
    return (
      <div className={cn('flex items-center gap-3', className)}>
        <span className="h-px flex-1 bg-ink-100" />
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-ink-400">{label}</span>
        <span className="h-px flex-1 bg-ink-100" />
      </div>
    )
  }
  return <div className={cn('h-px bg-ink-100', className)} />
}

export function InfoBanner({ children, icon: Icon = Info, tone = 'blue', className = '' }) {
  const tones = {
    blue: 'border-blue-200 bg-blue-50/70 text-blue-800',
    amber: 'border-amber-200 bg-amber-50/70 text-amber-800',
    green: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
    red: 'border-red-200 bg-red-50/70 text-red-800',
    slate: 'border-ink-200 bg-ink-50 text-ink-700',
  }
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl border p-3.5 text-[12px] leading-relaxed', tones[tone], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export function Kbd({ children }) {
  return (
    <kbd className="rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500">
      {children}
    </kbd>
  )
}

export function Section({ title, description, action, children, className = '' }) {
  return (
    <section className={cn('card card-pad', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="section-title">{title}</h2>
          {description && <p className="mt-0.5 text-[12px] text-ink-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false))
  useEffect(() => {
    const media = window.matchMedia(query)
    const listener = () => setMatches(media.matches)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [query])
  return matches
}
