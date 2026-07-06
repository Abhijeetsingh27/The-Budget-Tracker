import { useState } from 'react';
import ChatWidget from '../components/ChatWidget';

export default function Chat() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">💬 Chat Interface</h1>
          <p className="page-subtitle">
            Dev fallback — same parsing pipeline as WhatsApp. Test expense logging here.
          </p>
        </div>
        <div style={{
          padding: '6px 14px',
          background: 'rgba(37, 211, 102, 0.1)',
          border: '1px solid rgba(37, 211, 102, 0.2)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.8rem',
          color: '#25D366',
          fontWeight: 500,
        }}>
          🟢 WhatsApp-compatible
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 'var(--space-lg)' }}>
        <ChatWidget onTransactionLogged={() => setRefreshKey((k) => k + 1)} />

        <div className="card card-body" style={{ alignSelf: 'start' }}>
          <h3 style={{ marginBottom: 'var(--space-md)' }}>📋 Example Messages</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            {[
              { msg: 'dining 100', desc: 'Quick expense log' },
              { msg: 'spent 350 on groceries', desc: 'Natural language' },
              { msg: 'uber 60 yesterday', desc: 'With date' },
              { msg: 'salary 75000', desc: 'Log income' },
              { msg: 'netflix 599', desc: 'Leisure expense' },
              { msg: '₹200 on medicine', desc: 'With rupee symbol' },
              { msg: 'received 5000 freelance', desc: 'Freelance income' },
              { msg: 'summary', desc: 'Monthly overview' },
              { msg: 'report', desc: 'Category breakdown' },
              { msg: 'help', desc: 'Show all commands' },
            ].map(({ msg, desc }) => (
              <div
                key={msg}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--color-indigo-light)', marginBottom: 2 }}>
                  {msg}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>{desc}</div>
              </div>
            ))}
          </div>

          {refreshKey > 0 && (
            <div style={{
              marginTop: 'var(--space-md)',
              padding: '8px 12px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8rem',
              color: 'var(--color-income)',
            }}>
              ✅ Transaction logged! Go to Dashboard to see it.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
