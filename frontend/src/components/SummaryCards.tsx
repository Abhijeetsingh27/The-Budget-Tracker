import { useAnimatedNumber, formatINR } from '../utils';

interface SummaryCardsProps {
  summary: {
    income: number;
    expense: number;
    net: number;
    savingsRate: number;
    txCount: number;
  } | null;
  loading?: boolean;
}

function SkeletonCard() {
  return (
    <div className="summary-card">
      <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 32, width: '80%', marginBottom: 6 }} />
      <div className="skeleton" style={{ height: 12, width: '50%' }} />
    </div>
  );
}

function AnimatedCard({
  label,
  value,
  sub,
  variant,
  prefix = '',
}: {
  label: string;
  value: number;
  sub: string;
  variant: 'income' | 'expense' | 'net' | 'savings';
  prefix?: string;
}) {
  const animated = useAnimatedNumber(value);
  const isPercent = variant === 'savings';

  return (
    <div className={`summary-card ${variant} fade-up`}>
      <div className="summary-card-label">{label}</div>
      <div className="summary-card-value">
        {isPercent
          ? `${animated.toFixed(1)}%`
          : `${prefix}${formatINR(animated)}`}
      </div>
      <div className="summary-card-sub">{sub}</div>
    </div>
  );
}

export default function SummaryCards({ summary, loading }: SummaryCardsProps) {
  if (loading || !summary) {
    return (
      <div className="summary-grid">
        {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  const { income, expense, net, savingsRate, txCount } = summary;

  return (
    <div className="summary-grid">
      <AnimatedCard
        label="Total Income"
        value={income}
        sub={`${txCount} transactions this period`}
        variant="income"
      />
      <AnimatedCard
        label="Total Expenses"
        value={expense}
        sub="Logged spending"
        variant="expense"
      />
      <AnimatedCard
        label="Net Savings"
        value={net}
        sub={net >= 0 ? 'In the green 🎉' : 'Spending exceeds income ⚠️'}
        variant="net"
      />
      <AnimatedCard
        label="Savings Rate"
        value={savingsRate * 100}
        sub={savingsRate >= 0.2 ? 'Above 20% target ✅' : 'Below 20% target'}
        variant="savings"
      />
    </div>
  );
}
