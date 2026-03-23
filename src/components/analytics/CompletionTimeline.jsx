import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import ChartCard from './ChartCard';

const tooltipStyle = {
  background: 'var(--bg-surface-solid)',
  border: '1px solid var(--border-light)',
  borderRadius: 8,
  color: 'var(--text-primary)',
  fontSize: '0.82rem',
  direction: 'rtl',
};

export default function CompletionTimeline({ data }) {
  if (!data || data.length === 0) {
    return (
      <ChartCard title="קצב השלמה (30 יום)" icon="fa-chart-line">
        <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 40 }}>
          אין נתונים להצגה
        </div>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="קצב השלמה (30 יום)" icon="fa-chart-line">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="completionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <XAxis
            dataKey="date"
            tick={{ fill: 'var(--text-faint)', fontSize: 10 }}
            interval={5}
            axisLine={{ stroke: 'var(--border-subtle)' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--text-faint)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [`${value} משימות`, 'הושלמו']}
            labelFormatter={(label) => label}
          />
          <Area
            type="monotone"
            dataKey="cumulative"
            stroke="#22c55e"
            fill="url(#completionGrad)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, fill: '#22c55e', stroke: 'var(--bg-primary)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
