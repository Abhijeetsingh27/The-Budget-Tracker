import { useState } from 'react';

interface Props {
  suggestions: string[];
  loading?: boolean;
}

export default function SuggestionsPanel({ suggestions, loading }: Props) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="card chart-card-full" style={{ marginBottom: 0 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--space-lg)',
          cursor: 'pointer',
          userSelect: 'none',
        }}
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="chart-title" style={{ marginBottom: 0 }}>
          🤖 AI Suggestions
        </div>
        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
          {expanded ? '▲ Collapse' : '▼ Expand'}
        </span>
      </div>

      {expanded && (
        <div style={{ padding: '0 var(--space-lg) var(--space-lg)' }}>
          {loading ? (
            <div className="suggestions-list">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton" style={{ height: 52 }} />
              ))}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-lg)' }}>
              <p>No suggestions yet — keep logging transactions!</p>
            </div>
          ) : (
            <div className="suggestions-list">
              {suggestions.map((s, i) => (
                <div key={i} className="suggestion-item fade-up" style={{ animationDelay: `${i * 50}ms` }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
