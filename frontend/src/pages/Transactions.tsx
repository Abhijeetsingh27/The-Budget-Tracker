import { useEffect, useState, useCallback } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { api } from '../api/client';
import type { Transaction, Category } from '../api/client';
import TransactionTable from '../components/TransactionTable';

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState('');
  const [filterCat, setFilterCat] = useState('');

  // Add form
  const [addAmount, setAddAmount] = useState('');
  const [addType, setAddType] = useState<'income' | 'expense'>('expense');
  const [addCat, setAddCat] = useState('');
  const [addNote, setAddNote] = useState('');
  const [addDate, setAddDate] = useState(new Date().toISOString().split('T')[0]);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txData, cats] = await Promise.all([
        api.transactions.list({
          type: filterType || undefined,
          categoryId: filterCat ? parseInt(filterCat) : undefined,
          page,
        }),
        api.categories.list(),
      ]);
      setTransactions(txData.transactions);
      setTotal(txData.total);
      setTotalPages(txData.totalPages);
      setCategories(cats);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, filterType, filterCat]);

  useEffect(() => { load(); }, [load]);

  async function handleAdd() {
    if (!addAmount) return;
    setAdding(true);
    try {
      await api.transactions.create({
        amount: parseFloat(addAmount),
        type: addType,
        categoryId: addCat ? parseInt(addCat) : undefined,
        note: addNote,
        occurredAt: new Date(addDate).toISOString(),
      });
      setShowAdd(false);
      setAddAmount('');
      setAddNote('');
      setPage(1);
      load();
    } catch (e) {
      console.error(e);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">{total} total records</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button id="export-csv-btn" className="btn btn-ghost btn-sm" onClick={api.export}>
            <Download size={14} /> Export CSV
          </button>
          <button id="add-transaction-btn" className="btn btn-primary btn-sm" onClick={() => setShowAdd((s) => !s)}>
            <Plus size={14} /> Add Transaction
          </button>
        </div>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="card card-body fade-up" style={{ marginBottom: 'var(--space-lg)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-md)' }}>
            <h3>Add Transaction</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowAdd(false)}><X size={14} /></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Amount (₹)</label>
              <input
                id="add-amount"
                className="input"
                type="number"
                placeholder="500"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select id="add-type" className="select" value={addType} onChange={(e) => setAddType(e.target.value as 'income' | 'expense')}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select id="add-category" className="select" value={addCat} onChange={(e) => setAddCat(e.target.value)}>
                <option value="">Auto-detect</option>
                {categories.filter((c) => c.type === addType || c.name === 'Other').map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                id="add-date"
                className="input"
                type="date"
                value={addDate}
                onChange={(e) => setAddDate(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Note</label>
              <input
                id="add-note"
                className="input"
                placeholder="e.g. Swiggy order"
                value={addNote}
                onChange={(e) => setAddNote(e.target.value)}
              />
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <button id="add-submit-btn" className="btn btn-primary" onClick={handleAdd} disabled={adding || !addAmount}>
              {adding ? 'Adding…' : 'Add Transaction'}
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filter-bar">
        <select
          id="filter-type"
          className="select"
          style={{ width: 'auto', minWidth: 140 }}
          value={filterType}
          onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
        >
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select
          id="filter-category"
          className="select"
          style={{ width: 'auto', minWidth: 160 }}
          value={filterCat}
          onChange={(e) => { setFilterCat(e.target.value); setPage(1); }}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {(filterType || filterCat) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setFilterType(''); setFilterCat(''); setPage(1); }}>
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card card-body">
        <TransactionTable
          transactions={transactions}
          categories={categories}
          loading={loading}
          onUpdate={load}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 'var(--space-lg)' }}>
            <button
              className="btn btn-ghost btn-sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Prev
            </button>
            <span style={{ color: 'var(--color-text-muted)', padding: '6px 8px', fontSize: '0.875rem' }}>
              Page {page} of {totalPages}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
