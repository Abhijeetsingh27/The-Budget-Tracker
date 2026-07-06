import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CATEGORY_COLORS, formatINR } from '../utils';
import type { CategoryBreakdown } from '../api/client';

interface Props {
  data: CategoryBreakdown[];
  loading?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload: CategoryBreakdown }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="custom-tooltip">
      <div className="label">{item.categoryName}</div>
      <div style={{ color: '#f1f5f9', fontWeight: 600 }}>{formatINR(item.amount)}</div>
      <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{item.count} transactions</div>
    </div>
  );
}

export default function CategoryPieChart({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="card chart-card" style={{ minHeight: 280 }}>
        <div className="chart-title">💸 Spend by Category</div>
        <div className="skeleton" style={{ height: 220, borderRadius: 12 }} />
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="card chart-card" style={{ minHeight: 280 }}>
        <div className="chart-title">💸 Spend by Category</div>
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <h3>No expense data</h3>
          <p>Log some expenses to see the breakdown</p>
        </div>
      </div>
    );
  }

  const total = data.reduce((s, c) => s + c.amount, 0);

  return (
    <div className="card chart-card" style={{ minHeight: 280 }}>
      <div className="chart-title">💸 Spend by Category</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <ResponsiveContainer width="55%" height={220}>
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="categoryName"
              cx="50%"
              cy="50%"
              outerRadius={90}
              innerRadius={50}
              paddingAngle={3}
            >
              {data.map((_, i) => (
                <Cell
                  key={i}
                  fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                  stroke="none"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="pie-legend" style={{ flex: 1, maxHeight: 220, overflowY: 'auto' }}>
          {data.map((item, i) => (
            <div key={item.categoryId ?? i} className="pie-legend-item">
              <div className="pie-legend-label">
                <span
                  className="cat-dot"
                  style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                />
                {item.categoryName}
              </div>
              <div className="pie-legend-value">
                {formatINR(item.amount)}
                <span style={{ color: '#475569', fontSize: '0.75rem', marginLeft: 4 }}>
                  {total > 0 ? `${Math.round((item.amount / total) * 100)}%` : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
