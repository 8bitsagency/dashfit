import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, ShoppingBag, CreditCard, Wallet, Minus, Receipt } from 'lucide-react';
import api from '../api/client';
import { formatGs, formatDate } from '../utils/format';

export default function DailyClosing() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchClosing = () => {
    setLoading(true);
    api.get('/payments/daily-closing', { params: { date } })
      .then(({ data }) => setData(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchClosing(); }, [date]);

  const changeDate = (delta) => {
    const d = new Date(date);
    d.setDate(d.getDate() + delta);
    const today = new Date().toISOString().split('T')[0];
    const newDate = d.toISOString().split('T')[0];
    if (newDate > today) return;
    setDate(newDate);
  };

  const isToday = date === new Date().toISOString().split('T')[0];

  const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString('es-PY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const paymentMethodLabel = (m) => ({ cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' }[m] || m);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Cargando cierre del día...</div>;
  }

  const summary = data?.summary || {};
  const payments = data?.payments || [];
  const sales = data?.sales || [];
  const expenses = data?.expenses || [];

  // Group payments by method
  const paymentsByMethod = {};
  payments.forEach(p => {
    const m = p.payment_method || 'cash';
    if (!paymentsByMethod[m]) paymentsByMethod[m] = { count: 0, total: 0 };
    paymentsByMethod[m].count++;
    paymentsByMethod[m].total += parseInt(p.amount);
  });

  // Group sales by method
  const salesByMethod = {};
  sales.forEach(s => {
    const m = s.payment_method || 'cash';
    if (!salesByMethod[m]) salesByMethod[m] = { count: 0, total: 0 };
    salesByMethod[m].count++;
    salesByMethod[m].total += parseInt(s.total);
  });

  return (
    <div>
      {/* Header + date nav */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cierre del Día</h1>
          <p className="text-gray-500 capitalize">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => changeDate(-1)} className="p-2 rounded-lg bg-white shadow-sm hover:bg-gray-50">
            <ChevronLeft size={20} className="text-gray-600" />
          </button>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" />
          <button onClick={() => changeDate(1)} disabled={isToday} className="p-2 rounded-lg bg-white shadow-sm hover:bg-gray-50 disabled:opacity-30">
            <ChevronRight size={20} className="text-gray-600" />
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Cobros (Planes)</p>
            <CreditCard className="text-blue-500" size={18} />
          </div>
          <p className="text-xl font-bold text-gray-800 mt-2">{formatGs(summary.totalPayments)}</p>
          <p className="text-xs text-gray-400 mt-1">{payments.length} cobro{payments.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Ventas (Productos)</p>
            <ShoppingBag className="text-amber-500" size={18} />
          </div>
          <p className="text-xl font-bold text-gray-800 mt-2">{formatGs(summary.totalSales)}</p>
          <p className="text-xs text-gray-400 mt-1">{sales.length} venta{sales.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total Ingresos</p>
            <TrendingUp className="text-green-500" size={18} />
          </div>
          <p className="text-xl font-bold text-green-600 mt-2">{formatGs(summary.totalIncome)}</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Egresos</p>
            <TrendingDown className="text-red-500" size={18} />
          </div>
          <p className="text-xl font-bold text-red-600 mt-2">{formatGs(summary.totalExpenses)}</p>
          <p className="text-xs text-gray-400 mt-1">{expenses.length} gasto{expenses.length !== 1 ? 's' : ''}</p>
        </div>

        <div className={`bg-white rounded-xl p-5 shadow-sm border-l-4 ${summary.netBalance >= 0 ? 'border-primary-500' : 'border-red-400'}`}>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Saldo Neto</p>
            <Wallet className={summary.netBalance >= 0 ? 'text-primary-500' : 'text-red-400'} size={18} />
          </div>
          <p className={`text-xl font-bold mt-2 ${summary.netBalance >= 0 ? 'text-primary-600' : 'text-red-600'}`}>
            {formatGs(summary.netBalance)}
          </p>
        </div>
      </div>

      {/* Desglose por método de pago */}
      {(Object.keys(paymentsByMethod).length > 0 || Object.keys(salesByMethod).length > 0) && (
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h3 className="font-semibold text-gray-700 mb-3">Desglose por Método de Pago</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {['cash', 'card', 'transfer'].map(method => {
              const pmt = paymentsByMethod[method];
              const sls = salesByMethod[method];
              if (!pmt && !sls) return null;
              const total = (pmt?.total || 0) + (sls?.total || 0);
              return (
                <div key={method} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm font-medium text-gray-700 mb-1">{paymentMethodLabel(method)}</p>
                  {pmt && <p className="text-xs text-gray-500">Cobros: {formatGs(pmt.total)} ({pmt.count})</p>}
                  {sls && <p className="text-xs text-gray-500">Ventas: {formatGs(sls.total)} ({sls.count})</p>}
                  <p className="text-sm font-bold text-gray-800 mt-1">{formatGs(total)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cobros de Planes */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-blue-50 border-b border-blue-100 flex items-center gap-2">
            <CreditCard size={16} className="text-blue-600" />
            <h3 className="font-semibold text-blue-800">Cobros de Planes</h3>
            <span className="ml-auto text-sm font-bold text-blue-600">{formatGs(summary.totalPayments)}</span>
          </div>
          <div className="divide-y max-h-[400px] overflow-y-auto">
            {payments.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-gray-400">Sin cobros este día</div>
            ) : payments.map(p => (
              <div key={p.id} className="px-5 py-3 flex items-center justify-between hover:bg-gray-50">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {p.Member?.first_name} {p.Member?.last_name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {p.Subscription?.Plan?.name || 'Plan'}
                    <span className="mx-1">&bull;</span>
                    {paymentMethodLabel(p.payment_method)}
                    {p.User && <span className="ml-1">- {p.User.full_name}</span>}
                  </p>
                </div>
                <p className="text-sm font-semibold text-blue-600">{formatGs(p.amount)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Ventas de Productos */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-amber-50 border-b border-amber-100 flex items-center gap-2">
            <ShoppingBag size={16} className="text-amber-600" />
            <h3 className="font-semibold text-amber-800">Ventas de Productos</h3>
            <span className="ml-auto text-sm font-bold text-amber-600">{formatGs(summary.totalSales)}</span>
          </div>
          <div className="divide-y max-h-[400px] overflow-y-auto">
            {sales.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-gray-400">Sin ventas este día</div>
            ) : sales.map(s => (
              <div key={s.id} className="px-5 py-3 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {s.client_name || s.Member?.first_name ? `${s.Member?.first_name || ''} ${s.Member?.last_name || ''}`.trim() || s.client_name : 'Consumidor final'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {paymentMethodLabel(s.payment_method)}
                      {s.invoice_number && <span> &bull; Fact. {s.invoice_number}</span>}
                      {s.User && <span className="ml-1">- {s.User.full_name}</span>}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-amber-600">{formatGs(s.total)}</p>
                </div>
                {s.SaleItems?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {s.SaleItems.map(item => (
                      <span key={item.id} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                        {item.Product?.name} x{item.quantity}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Egresos */}
      <div className="mt-6 bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 bg-red-50 border-b border-red-100 flex items-center gap-2">
          <Minus size={16} className="text-red-600" />
          <h3 className="font-semibold text-red-800">Egresos / Gastos</h3>
          <span className="ml-auto text-sm font-bold text-red-600">{formatGs(summary.totalExpenses)}</span>
        </div>
        <div className="divide-y max-h-[400px] overflow-y-auto">
          {expenses.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">Sin egresos este día</div>
          ) : expenses.map(e => (
            <div key={e.id} className="px-5 py-3 flex items-center justify-between hover:bg-gray-50">
              <div>
                <p className="text-sm font-medium text-gray-800">{e.description || e.category}</p>
                <p className="text-xs text-gray-400">
                  <span className="inline-block bg-red-50 text-red-600 px-1.5 py-0.5 rounded text-[10px] font-medium mr-1">{e.category}</span>
                  {e.User && <span>{e.User.full_name}</span>}
                </p>
              </div>
              <p className="text-sm font-semibold text-red-600">-{formatGs(e.amount)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
