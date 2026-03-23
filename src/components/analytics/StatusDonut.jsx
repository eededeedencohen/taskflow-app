import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import ChartCard from './ChartCard';

const tooltipStyle = {
  background: 'var(--bg-surface-solid)',
  border: '1px solid var(--border-light)',
  borderRadius: 8,
  color: 'var(--text-primary)',
  fontSize: '0.82rem',
  direction: 'rtl',
};

const legendStyle = {
  fontSize: '0.8rem',
  color: 'var(--text-muted)',
  direction: 'rtl',
};

export default function StatusDonut({ data }) {
  if (!data || data.length === 0) {
    return (
      <ChartCard title="התפלגות סטטוסים" icon="fa-chart-pie">
        <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 40 }}>
          אין נתונים להצגה
        </div>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="התפלגות סטטוסים" icon="fa-chart-pie">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={105}
            paddingAngle={3}
            dataKey="value"
            nameKey="name"
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value, name) => [`${value} משימות`, name]}
          />
          <Legend
            wrapperStyle={legendStyle}
            iconType="circle"
            iconSize={8}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
