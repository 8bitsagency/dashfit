import { useState, useEffect } from 'react';
import { Plus, Trash2, X, Save, Filter } from 'lucide-react';
import api from '../api/client';
import { formatGs, formatDate } from '../utils/format';

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterCat, setFilterCat] = useState('');

  const [form, setForm] = useState({
    category: '', description: '', amount: '', date: new Date().toISOString().split('T')[0],
  });

  const fetchExpenses = () => {
    setLoading(true);
    const params = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    if (filterCat) params.category = filterCat;
    api.get('/expenses', { params })
      .then(({ data }) => setExpenses(data.expenses))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchExpenses();
    api.get('/expenses/categories').then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/expenses', {
        category: form.category,
        description: form.description || null,
        amount: parseInt(form.amount),
        date: form.date,
      });
      setShowForm(false);
      setForm({ category: '', description: '', amount: '', date: new Date().toISOString().split('T')[0] });
      fetchExpenses();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (expense) => {
    if (!window.confirm('¿Eliminar este gasto?')) return;
    await api.delete(`/expenses/${expense.id}`);
    fetchExpenses();
  };

  const totalExpenses = expenses.reduce((sum, e) => sum + parseInt(e.amount || 0), 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Gastos Operativos</h1>
          <p className="text-gray-500">Total: {formatGs(totalExpenses)}</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center gap-2 self-start sm:self-auto">
          <Plus size={18} /> Registrar Gasto
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm mb-6 flex gap-4 items-end flex-wrap">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Desde</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Hasta</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Categoría</label>
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none">
            <option value="">Todas</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button onClick={fetchExpenses} className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700 flex items-center gap-2 text-sm">
          <Filter size={16} /> Filtrar
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Fecha</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Categoría</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Descripción</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Monto</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Registrado por</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">Cargando...</td></tr>
            ) : expenses.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">No hay gastos registrados</td></tr>
            ) : expenses.map(e => (
              <tr key={e.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm">{formatDate(e.date)}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 bg-red-50 text-red-700 text-xs font-medium rounded-full">{e.category}</span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">{e.description || '-'}</td>
                <td className="px-6 py-4 text-sm text-right font-semibold text-red-600">{formatGs(e.amount)}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{e.User?.full_name}</td>
                <td className="px-6 py-4">
                  <button onClick={() => handleDelete(e)} className="text-gray-400 hover:text-red-600 p-1">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
              <h2 className="text-lg font-bold">Registrar Gasto</h2>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría *</label>
                <select value={form.category} onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))} required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
                  <option value="">Seleccionar</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <input value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Detalle del gasto..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Monto (Gs) *</label>
                  <input type="number" value={form.amount} onChange={(e) => setForm(prev => ({ ...prev, amount: e.target.value }))} required min="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha *</label>
                  <input type="date" value={form.date} onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))} required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" disabled={saving}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2">
                  <Save size={18} /> {saving ? 'Guardando...' : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
