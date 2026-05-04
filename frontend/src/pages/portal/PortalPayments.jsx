import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import memberApi from '../../api/memberClient';

const formatGs = (amount) => `${Number(amount).toLocaleString('es-PY')} Gs`;

const methodLabels = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
};

export default function PortalPayments() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    memberApi.get(`/member-portal/payments?page=${page}&limit=15`)
      .then(({ data }) => {
        setPayments(data.payments);
        setTotalPages(data.totalPages);
      })
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="px-5 pt-4 pb-8">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/app/account')} className="text-gray-400 hover:text-white">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-bold">Historial de Pagos</h1>
      </div>

      {loading ? (
        <div className="text-center text-gray-500 py-12">Cargando pagos...</div>
      ) : payments.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">No hay pagos registrados</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {payments.map(p => (
              <div key={p.id} className="bg-gray-900 rounded-xl px-4 py-3 border border-gray-800">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold text-sm text-primary-400">{formatGs(p.amount)}</p>
                  <span className="text-xs text-gray-500">
                    {new Date(p.payment_date).toLocaleDateString('es-PY', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{p.Subscription?.Plan?.name || 'Pago'}</span>
                  <span>{methodLabels[p.payment_method] || p.payment_method}</span>
                </div>
                {p.invoice_number && (
                  <p className="text-[10px] text-gray-600 mt-1">Factura: {p.invoice_number}</p>
                )}
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="text-sm text-gray-400 disabled:text-gray-700"
              >
                Anterior
              </button>
              <span className="text-xs text-gray-500">{page} / {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="text-sm text-gray-400 disabled:text-gray-700"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
