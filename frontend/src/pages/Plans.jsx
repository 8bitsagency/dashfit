import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import api from '../api/client';
import { formatGs } from '../utils/format';

export default function Plans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', duration_days: '', price: '', description: '', promo_price: '', promo_label: '', show_on_landing: true });
  const [saving, setSaving] = useState(false);

  const fetchPlans = () => {
    setLoading(true);
    api.get('/plans/all')
      .then(({ data }) => setPlans(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPlans(); }, []);

  const handleEdit = (plan) => {
    setEditing(plan);
    setForm({
      name: plan.name,
      duration_days: plan.duration_days,
      price: plan.price,
      description: plan.description || '',
      promo_price: plan.promo_price || '',
      promo_label: plan.promo_label || '',
      show_on_landing: plan.show_on_landing !== false,
    });
    setShowForm(true);
  };

  const handleCreate = () => {
    setEditing(null);
    setForm({ name: '', duration_days: '', price: '', description: '', promo_price: '', promo_label: '', show_on_landing: true });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        name: form.name,
        duration_days: parseInt(form.duration_days),
        price: parseInt(form.price),
        description: form.description || null,
        promo_price: form.promo_price ? parseInt(form.promo_price) : null,
        promo_label: form.promo_label || null,
        show_on_landing: form.show_on_landing,
      };

      if (editing) {
        await api.put(`/plans/${editing.id}`, data);
      } else {
        await api.post('/plans', data);
      }
      setShowForm(false);
      fetchPlans();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(`¿Desactivar el plan "${plan.name}"?`)) return;
    try {
      await api.delete(`/plans/${plan.id}`);
      fetchPlans();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Planes de Membresía</h1>
        <button onClick={handleCreate}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2">
          <Plus size={18} /> Nuevo Plan
        </button>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {loading ? (
          <p className="text-gray-400 col-span-3 text-center py-8">Cargando planes...</p>
        ) : plans.length === 0 ? (
          <p className="text-gray-400 col-span-3 text-center py-8">No hay planes creados. Crea el primero.</p>
        ) : (
          plans.map(plan => (
            <div key={plan.id} className={`bg-white rounded-xl shadow-sm border-2 p-6 ${plan.active ? 'border-primary-200' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{plan.name}</h3>
                  <p className="text-sm text-gray-400">{plan.duration_days} días</p>
                </div>
                {!plan.active && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">Inactivo</span>
                )}
              </div>

              {plan.promo_label && (
                <span className="inline-block bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full mb-2">{plan.promo_label}</span>
              )}
              {plan.promo_price != null ? (
                <div className="mb-2">
                  <p className="text-sm text-gray-400 line-through">{formatGs(plan.price)}</p>
                  <p className="text-3xl font-bold text-primary-600">{formatGs(plan.promo_price)}</p>
                </div>
              ) : (
                <p className="text-3xl font-bold text-primary-600 mb-2">{formatGs(plan.price)}</p>
              )}

              {plan.description && (
                <p className="text-sm text-gray-500 mb-4">{plan.description}</p>
              )}

              <div className="flex gap-2 pt-4 border-t">
                <button onClick={() => handleEdit(plan)}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800">
                  <Edit size={14} /> Editar
                </button>
                {plan.active && (
                  <button onClick={() => handleDelete(plan)}
                    className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700">
                    <Trash2 size={14} /> Desactivar
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
              <h2 className="text-lg font-bold">{editing ? 'Editar Plan' : 'Nuevo Plan'}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Plan *</label>
                <input value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} required
                  placeholder="Ej: Mensual, Trimestral..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duración (días) *</label>
                  <input type="number" value={form.duration_days} onChange={(e) => setForm(prev => ({ ...prev, duration_days: e.target.value }))} required min="1"
                    placeholder="30"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Precio (Gs) *</label>
                  <input type="number" value={form.price} onChange={(e) => setForm(prev => ({ ...prev, price: e.target.value }))} required min="1"
                    placeholder="250000"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <textarea value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none" />
              </div>
              <div className="border-t pt-4">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3 cursor-pointer">
                  <input type="checkbox" checked={form.show_on_landing} onChange={e => setForm(prev => ({ ...prev, show_on_landing: e.target.checked }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                  Mostrar en página pública (landing)
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Precio promo (Gs)</label>
                    <input type="number" value={form.promo_price} onChange={e => setForm(prev => ({ ...prev, promo_price: e.target.value }))}
                      placeholder="Opcional"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Etiqueta promo</label>
                    <input value={form.promo_label} onChange={e => setForm(prev => ({ ...prev, promo_label: e.target.value }))}
                      placeholder="Ej: 50% OFF"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm" />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" disabled={saving}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2">
                  <Save size={18} /> {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
