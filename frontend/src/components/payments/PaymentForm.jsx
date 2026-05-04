import { useState, useEffect } from 'react';
import { X, Save, Search } from 'lucide-react';
import api from '../../api/client';
import { formatGs } from '../../utils/format';

export default function PaymentForm({ onClose, onSaved, preselectedMember }) {
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showMemberSearch, setShowMemberSearch] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    member_id: preselectedMember?.id || '',
    member_name: preselectedMember ? `${preselectedMember.first_name} ${preselectedMember.last_name}` : '',
    amount: '',
    payment_method: 'cash',
    payment_date: new Date().toISOString().split('T')[0],
    invoice_number: '',
    notes: '',
    // Subscription
    create_subscription: true,
    plan_id: '',
    start_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    api.get('/plans').then(({ data }) => setPlans(data)).catch(() => {});
  }, []);

  const searchMembers = async (term) => {
    if (term.length < 2) { setMembers([]); return; }
    try {
      const { data } = await api.get('/members', { params: { search: term, limit: 10 } });
      setMembers(data.members);
    } catch { setMembers([]); }
  };

  const selectMember = (member) => {
    setForm(prev => ({
      ...prev,
      member_id: member.id,
      member_name: `${member.first_name} ${member.last_name}`,
    }));
    setShowMemberSearch(false);
    setMembers([]);
    setSearchTerm('');
  };

  const handlePlanSelect = (planId) => {
    const plan = plans.find(p => p.id === parseInt(planId));
    setForm(prev => ({
      ...prev,
      plan_id: planId,
      amount: plan ? plan.price : prev.amount,
    }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.member_id) { setError('Selecciona un miembro'); return; }
    if (!form.amount || parseInt(form.amount) <= 0) { setError('Ingresa un monto válido'); return; }

    setSaving(true);
    try {
      // Create subscription if selected
      if (form.create_subscription && form.plan_id) {
        await api.post('/subscriptions', {
          member_id: form.member_id,
          plan_id: parseInt(form.plan_id),
          start_date: form.start_date,
        });
      }

      // Create payment
      await api.post('/payments', {
        member_id: form.member_id,
        amount: parseInt(form.amount),
        payment_method: form.payment_method,
        payment_date: form.payment_date,
        invoice_number: form.invoice_number || null,
        notes: form.notes || null,
      });

      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar pago');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto py-8">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
          <h2 className="text-lg font-bold text-gray-800">Registrar Pago</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

          {/* Member Search */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">Miembro *</label>
            {form.member_id ? (
              <div className="flex items-center justify-between bg-primary-50 border border-primary-200 rounded-lg px-3 py-2">
                <span className="text-sm font-medium text-primary-700">{form.member_name}</span>
                <button type="button" onClick={() => { setForm(prev => ({ ...prev, member_id: '', member_name: '' })); setShowMemberSearch(true); }}
                  className="text-xs text-primary-600 hover:underline">Cambiar</button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    placeholder="Buscar miembro por nombre o cédula..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); searchMembers(e.target.value); }}
                    onFocus={() => setShowMemberSearch(true)}
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  />
                </div>
                {showMemberSearch && members.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                    {members.map(m => (
                      <button key={m.id} type="button" onClick={() => selectMember(m)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b last:border-0">
                        <span className="font-medium">{m.first_name} {m.last_name}</span>
                        <span className="text-gray-400 ml-2">{m.cedula || ''}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Plan + Subscription */}
          <div>
            <label className="flex items-center gap-2 mb-2">
              <input type="checkbox" name="create_subscription" checked={form.create_subscription} onChange={handleChange}
                className="w-4 h-4 text-primary-600 rounded" />
              <span className="text-sm font-medium text-gray-700">Asignar/renovar membresía</span>
            </label>
            {form.create_subscription && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Plan</label>
                  <select name="plan_id" value={form.plan_id} onChange={(e) => handlePlanSelect(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    <option value="">Seleccionar plan</option>
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>{p.name} - {formatGs(p.price)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Fecha inicio</label>
                  <input type="date" name="start_date" value={form.start_date} onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              </div>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Monto (Gs) *</label>
            <input type="number" name="amount" value={form.amount} onChange={handleChange} required min="1"
              placeholder="250000"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-lg font-semibold" />
            {form.amount && <p className="text-xs text-gray-400 mt-1">{formatGs(parseInt(form.amount))}</p>}
          </div>

          {/* Payment details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Método de Pago</label>
              <select name="payment_method" value={form.payment_method} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
                <option value="cash">Efectivo</option>
                <option value="card">Tarjeta</option>
                <option value="transfer">Transferencia</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de Pago</label>
              <input type="date" name="payment_date" value={form.payment_date} onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">N° Factura</label>
            <input name="invoice_number" value={form.invoice_number} onChange={handleChange}
              placeholder="000-000-0000000"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
            <input name="notes" value={form.notes} onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2">
              <Save size={18} />
              {saving ? 'Registrando...' : 'Registrar Pago'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
