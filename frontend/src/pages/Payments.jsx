import { useState, useEffect } from 'react';
import { Plus, Ban, Filter } from 'lucide-react';
import api from '../api/client';
import { formatGs, formatDate } from '../utils/format';
import PaymentForm from '../components/payments/PaymentForm';

const methodLabels = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' };

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchPayments = () => {
    setLoading(true);
    const params = { page, limit: 20 };
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;

    api.get('/payments', { params })
      .then(({ data }) => {
        setPayments(data.payments);
        setTotalPages(data.totalPages);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPayments(); }, [page]);

  const handleVoid = async (payment) => {
    const name = `${payment.Member?.first_name} ${payment.Member?.last_name}`;
    if (!window.confirm(`¿Anular el pago de ${formatGs(payment.amount)} de ${name}?`)) return;
    try {
      await api.put(`/payments/${payment.id}/void`);
      fetchPayments();
    } catch (err) {
      console.error(err);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPayments();
  };

  const totalAmount = payments.reduce((sum, p) => sum + parseInt(p.amount || 0), 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Registros de Pagos</h1>
          <p className="text-gray-500">Total mostrado: {formatGs(totalAmount)}</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 self-start sm:self-auto">
          <Plus size={18} />
          Registrar Pago
        </button>
      </div>

      {/* Date Filter */}
      <form onSubmit={handleFilter} className="bg-white rounded-xl p-4 shadow-sm mb-6 flex gap-4 items-end flex-wrap">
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
        <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700 flex items-center gap-2 text-sm">
          <Filter size={16} /> Filtrar
        </button>
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Fecha</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Miembro</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Monto</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Método</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Factura</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Cobrado por</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-400">Cargando...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-400">No hay pagos registrados</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className={`hover:bg-gray-50 ${p.voided ? 'opacity-50 line-through' : ''}`}>
                  <td className="px-6 py-4 text-sm">{formatDate(p.payment_date)}</td>
                  <td className="px-6 py-4 text-sm font-medium">
                    {p.Member?.first_name} {p.Member?.last_name}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-primary-600">{formatGs(p.amount)}</td>
                  <td className="px-6 py-4 text-sm">{methodLabels[p.payment_method] || p.payment_method}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{p.invoice_number || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{p.User?.full_name}</td>
                  <td className="px-6 py-4">
                    {!p.voided && (
                      <button onClick={() => handleVoid(p)} title="Anular pago"
                        className="text-gray-400 hover:text-red-600 p-1">
                        <Ban size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <PaymentForm
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchPayments(); }}
        />
      )}
    </div>
  );
}
