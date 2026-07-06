import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { TrendPoint } from '../api/client';
import { formatINR } from '../utils';

interface Props {
  data: TrendPoint[];
  loading?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number; color: string }>;
}

function CustomTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="label">{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {formatINR(p.value)}
        </div>
      ))}
    </div>
  );
}

export default function TrendLineChart({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="card chart-card chart-card-full" style={{ minHeight: 260 }}>
        <div className="chart-title">📈 Income vs Expense Trend</div>
        <div className="skeleton" style={{ height: 200, borderRadius: 12 }} />
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="card chart-card chart-card-full" style={{ minHeight: 260 }}>
        <div className="chart-title">📈 Income vs Expense Trend</div>
        <div className="empty-state">
          <div className="empty-state-icon">📉</div>
          <h3>Not enough data yet</h3>
          <p>Keep logging transactions to see trends</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card chart-card chart-card-full" style={{ minHeight: 260 }}>
      <div className="chart-title">📈 Income vs Expense Trend</div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 5, right: 16, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="date"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: string) => {
              const d = new Date(v);
              return `${d.getDate()}/${d.getMonth() + 1}`;
            }}
          />
          <YAxis
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ color: '#94a3b8', fontSize: '0.8rem' }}
            formatter={(value: string) =>
              value.charAt(0).toUpperCase() + value.slice(1)
            }
          />
          <Line
            type="monotone"
            dataKey="income"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: '#10b981' }}
          />
          <Line
            type="monotone"
            dataKey="expense"
            stroke="#f43f5e"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: '#f43f5e' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
