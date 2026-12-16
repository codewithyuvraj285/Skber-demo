import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #e2e5eb',
  boxShadow: '0 12px 32px rgba(15,22,36,0.12)',
  fontSize: 12,
  padding: '10px 12px',
}

const CHART_COLORS = ['#2563eb', '#0f766e', '#7c3aed', '#f59e0b', '#e11d48', '#64748b']

export function RevenueAreaChart({ data, height = 260, keys = [{ key: 'ingresos', name: 'Ingresos', color: '#2563eb' }], stacked = false }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          {keys.map((k) => (
            <linearGradient key={k.key} id={`grad-${k.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={k.color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={k.color} stopOpacity={0.015} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="0" vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} dy={8} />
        <YAxis axisLine={false} tickLine={false} tickFormatter={(v) => `${v} €`} width={58} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${Number(v).toLocaleString('es-ES')} €`, n]} />
        {keys.map((k) => (
          <Area
            key={k.key}
            type="monotone"
            dataKey={k.key}
            name={k.name}
            stroke={k.color}
            strokeWidth={2.4}
            fill={`url(#grad-${k.key})`}
            stackId={stacked ? '1' : undefined}
            activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function BookingsBarChart({ data, height = 230, keys = [{ key: 'reservas', name: 'Reservas', color: '#2563eb' }] }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }} barCategoryGap="24%">
        <CartesianGrid strokeDasharray="0" vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} dy={8} />
        <YAxis axisLine={false} tickLine={false} width={44} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f7f8fa' }} />
        {keys.map((k) => (
          <Bar key={k.key} dataKey={k.key} name={k.name} fill={k.color} radius={[5, 5, 0, 0]} maxBarSize={26} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

export function DonutChart({ data, height = 220, colors = CHART_COLORS, centerLabel, centerValue }) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="66%"
            outerRadius="92%"
            paddingAngle={2.5}
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell key={entry.name} fill={entry.color || colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      {centerValue !== undefined && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[26px] font-extrabold tracking-tight text-ink-950">{centerValue}</span>
          {centerLabel && <span className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-ink-400">{centerLabel}</span>}
        </div>
      )}
    </div>
  )
}

export function DonutLegend({ data, colors = CHART_COLORS }) {
  return (
    <ul className="space-y-2">
      {data.map((item, i) => (
        <li key={item.name} className="flex items-center justify-between gap-3 text-[12px]">
          <span className="flex items-center gap-2 text-ink-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: item.color || colors[i % colors.length] }}
            />
            {item.name}
          </span>
          <span className="font-bold text-ink-800">{item.value}</span>
        </li>
      ))}
    </ul>
  )
}

export function PerformanceLineChart({ data, height = 220, keys }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="0" vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} dy={8} />
        <YAxis axisLine={false} tickLine={false} width={40} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
        {keys.map((k) => (
          <Line
            key={k.key}
            type="monotone"
            dataKey={k.key}
            name={k.name}
            stroke={k.color}
            strokeWidth={2.2}
            dot={{ r: 2.5, strokeWidth: 0, fill: k.color }}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
