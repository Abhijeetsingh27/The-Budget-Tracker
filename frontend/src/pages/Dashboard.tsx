import { useEffect, useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import type { Summary, CategoryBreakdown, TrendPoint } from '../api/client';
import SummaryCards from '../components/SummaryCards';
import CategoryPieChart from '../components/CategoryPieChart';
import TrendLineChart from '../components/TrendLineChart';
import SuggestionsPanel from '../components/SuggestionsPanel';

type Period = 'week' | 'month' | 'year';

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>('month');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [byCategory, setByCategory] = useState<CategoryBreakdown[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const granularity = period === 'year' ? 'month' : period === 'week' ? 'day' : 'day';
  const days = period === 'year' ? 365 : period === 'week' ? 7 : 30;

  const load = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);

    try {
      const [s, cats, t, sug] = await Promise.all([
        api.dashboard.summary(period),
        api.dashboard.byCategory(period),
        api.dashboard.trend(granularity, days),
        api.suggestions.get(),
      ]);
      setSummary(s);
      setByCategory(cats);
      setTrend(t);
      setSuggestions(sug.suggestions);
    } catch (e) {
      console.error('Dashboard load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period, granularity, days]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            {summary
              ? `${new Date(summary.from).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${new Date(summary.to).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
              : 'Loading…'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="period-tabs">
            {(['week', 'month', 'year'] as Period[]).map((p) => (
              <button
                key={p}
                id={`period-${p}`}
                className={`period-tab ${period === p ? 'active' : ''}`}
                onClick={() => setPeriod(p)}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
          <button
            id="refresh-dashboard"
            className="btn btn-ghost btn-sm"
            onClick={() => load(true)}
            disabled={refreshing}
            title="Refresh"
          >
            <RefreshCw size={14} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>

      <SummaryCards summary={summary} loading={loading} />

      <div className="charts-grid">
        <CategoryPieChart data={byCategory} loading={loading} />
        <TrendLineChart data={trend} loading={loading} />
      </div>

      <SuggestionsPanel suggestions={suggestions} loading={loading} />

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
