import { useState } from 'react';
import { Trash2, Pencil, Check, X } from 'lucide-react';
import type { Transaction, Category } from '../api/client';
import { formatINR, formatDate, CATEGORY_COLORS } from '../utils';
import { api } from '../api/client';

interface Props {
  transactions: Transaction[];
  categories: Category[];
  loading?: boolean;
  onUpdate: () => void;
}

export default function TransactionTable({ transactions, categories, loading, onUpdate }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCat, setEditCat] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const catIndex = new Map(categories.map((c, i) => [c.id, i]));

  async function handleUpdateCategory(tx: Transaction) {
    if (editCat === null) return;
    try {
      await api.transactions.update(tx.id, { categoryId: editCat, userCorrected: true });
      setEditingId(null);
      onUpdate();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.transactions.delete(id);
      setDeletingId(null);
      onUpdate();
    } catch (e) {
      console.error(e);
    }
  }

  if (loading) {
    return (
      <div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton" style={{ height: 52, marginBottom: 8 }} />
        ))}
      </div>
    );
  }

  if (!transactions.length) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">💬</div>
        <h3>No transactions yet</h3>
        <p>Use the Chat tab to log your first expense via WhatsApp-style messages</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="tx-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Note</th>
            <th>Category</th>
            <th>Type</th>
            <th style={{ textAlign: 'right' }}>Amount</th>
            <th style={{ textAlign: 'center' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const cat = catMap.get(tx.categoryId ?? 0);
            const colorIdx = cat ? (catIndex.get(cat.id) ?? 0) : 0;
            const isEditing = editingId === tx.id;
            const isDeleting = deletingId === tx.id;

            return (
              <tr key={tx.id}>
                <td style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                  {formatDate(tx.occurredAt)}
                </td>
                <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {tx.note || tx.rawMessage || '—'}
                  {tx.userCorrected && (
                    <span style={{ marginLeft: 6, fontSize: '0.7rem', color: 'var(--color-indigo-light)' }}>✏️</span>
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <select
                        className="select"
                        style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        defaultValue={tx.categoryId ?? ''}
                        onChange={(e) => setEditCat(parseInt(e.target.value))}
                      >
                        {categories
                          .filter((c) => c.type === tx.type || c.name === 'Other')
                          .map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                      </select>
                      <button className="btn btn-sm btn-primary" onClick={() => handleUpdateCategory(tx)} title="Confirm">
                        <Check size={12} />
                      </button>
                      <button className="btn btn-sm btn-ghost" onClick={() => setEditingId(null)} title="Cancel">
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        className="cat-dot"
                        style={{ background: CATEGORY_COLORS[colorIdx % CATEGORY_COLORS.length] }}
                      />
                      <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                        {cat?.name ?? 'Other'}
                      </span>
                    </div>
                  )}
                </td>
                <td>
                  <span className={`badge badge-${tx.type}`}>
                    {tx.type === 'income' ? '↑ Income' : '↓ Expense'}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className={`tx-amount ${tx.type}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatINR(Number(tx.amount))}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                    {isDeleting ? (
                      <>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(tx.id)}
                          title="Confirm delete"
                        >
                          <Trash2 size={12} /> Confirm
                        </button>
                        <button
                          className="btn btn-sm btn-ghost"
                          onClick={() => setDeletingId(null)}
                          title="Cancel"
                        >
                          <X size={12} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="btn btn-sm btn-ghost"
                          onClick={() => { setEditingId(tx.id); setEditCat(tx.categoryId); }}
                          title="Edit category"
                          id={`edit-tx-${tx.id}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => setDeletingId(tx.id)}
                          title="Delete"
                          id={`delete-tx-${tx.id}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
