import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Users, AlertTriangle, CreditCard, ChevronLeft, ChevronRight, ShoppingBag, DoorOpen, UserPlus, Wallet, Minus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { formatGs, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { canSeeFinancials } from '../utils/permissions';

const COLORS = ['#16a34a', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

function DailyCashPanel({ dailyCash, isOwner }) {
  if (!dailyCash) return null;

  // Build activity feed sorted by time (merge payments, sales, expenses)
  const activities = [];
  (dailyCash.recentPayments || []).forEach(p => {
    activities.push({
      id: 'p-' + p.id,
      type: 'payment',
      amount: parseInt(p.amount),
      label: `${p.Member?.first_name || ''} ${p.Member?.last_name || ''}`.trim() || 'Cobro',
      sub: isOwner && p.User ? p.User.full_name : 'Cobro de plan',
      time: p.createdAt,
    });
  });
  (dailyCash.recentSales || []).forEach(s => {
    const items = (s.SaleItems || []).map(i => i.Product?.name).filter(Boolean).join(', ');
    activities.push({
      id: 's-' + s.id,
      type: 'sale',
      amount: parseInt(s.total),
      label: items || 'Venta',
      sub: isOwner && s.User ? s.User.full_name : 'Venta de producto',
      time: s.createdAt,
    });
  });
  (dailyCash.recentExpenses || []).forEach(e => {
    activities.push({
      id: 'e-' + e.id,
      type: 'expense',
      amount: parseInt(e.amount),
      label: e.description || e.category,
      sub: e.category + (isOwner && e.User ? ` - ${e.User.full_name}` : ''),
      time: e.createdAt,
    });
  });
  activities.sort((a, b) => new Date(b.time) - new Date(a.time));

  return (
    <div className="bg-white rounded-2xl shadow-sm border-2 border-primary-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-gray-500 uppercase tracking-wide">
          {isOwner ? 'Caja del Día (Total)' : 'Mi Caja del Día'}
        </p>
        <Link to="/daily-closing" className="text-xs text-primary-600 hover:underline">Ver cierre completo</Link>
      </div>

      {/* Net balance big number */}
      <p className={`text-4xl font-black ${dailyCash.net >= 0 ? 'text-primary-600' : 'text-red-600'}`}>
        {formatGs(dailyCash.net)}
      </p>
      <p className="text-xs text-gray-400 mt-0.5">Saldo neto (ingresos - egresos)</p>

      {/* Breakdown cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
        <div className="bg-blue-50 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <CreditCard size={12} className="text-blue-500" />
            <p className="text-[10px] text-blue-600 uppercase font-semibold">Cobros</p>
          </div>
          <p className="text-lg font-bold text-blue-700">{formatGs(dailyCash.payments)}</p>
        </div>
        <div className="bg-amber-50 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <ShoppingBag size={12} className="text-amber-500" />
            <p className="text-[10px] text-amber-600 uppercase font-semibold">Ventas</p>
          </div>
          <p className="text-lg font-bold text-amber-700">{formatGs(dailyCash.sales)}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingDown size={12} className="text-red-500" />
            <p className="text-[10px] text-red-600 uppercase font-semibold">Egresos</p>
          </div>
          <p className="text-lg font-bold text-red-700">{formatGs(dailyCash.expenses)}</p>
        </div>
      </div>

      {/* Activity feed */}
      {activities.length > 0 && (
        <div className="mt-4 border-t pt-3">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold mb-2">Movimientos recientes</p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {activities.slice(0, 8).map(a => (
              <div key={a.id} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    a.type === 'payment' ? 'bg-blue-500' : a.type === 'sale' ? 'bg-amber-500' : 'bg-red-500'
                  }`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-700 truncate">{a.label}</p>
                    <p className="text-[10px] text-gray-400 truncate">{a.sub}</p>
                  </div>
                </div>
                <p className={`text-xs font-semibold flex-shrink-0 ml-2 ${
                  a.type === 'expense' ? 'text-red-600' : 'text-gray-700'
                }`}>
                  {a.type === 'expense' ? '-' : '+'}{formatGs(a.amount)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const showFinancials = canSeeFinancials(user?.role);
  const isReceptionist = user?.role === 'receptionist';
  const isOwner = user?.role === 'owner' || user?.role === 'superadmin';
  const [report, setReport] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [stats, setStats] = useState({ totalMembers: 0, activeMembers: 0 });
  const [loading, setLoading] = useState(true);
  const [dailyCash, setDailyCash] = useState(null);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const goMonth = (dir) => {
    setLoading(true);
    let m = month + dir;
    let y = year;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setMonth(m);
    setYear(y);
  };

  useEffect(() => {
    const promises = [
      showFinancials ? api.get(`/reports/monthly?year=${year}&month=${month}`).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      api.get('/subscriptions?expiring_days=7').catch(() => ({ data: [] })),
      api.get('/members?limit=1').catch(() => ({ data: { total: 0 } })),
      api.get('/members?status=active&limit=1').catch(() => ({ data: { total: 0 } })),
    ];
    Promise.all(promises).then(([reportRes, expiringRes, totalRes, activeRes]) => {
      setReport(reportRes.data);
      setExpiring(expiringRes.data);
      setStats({
        totalMembers: totalRes.data.total || 0,
        activeMembers: activeRes.data.total || 0,
      });
    }).finally(() => setLoading(false));
  }, [year, month, showFinancials]);

  // Daily cash — fetch on mount + refresh every 30s (receptionist + owner)
  useEffect(() => {
    if (!isReceptionist && !isOwner) return;
    const fetchCash = () => api.get('/payments/daily-cash').then(({ data }) => setDailyCash(data)).catch(() => {});
    fetchCash();
    const interval = setInterval(fetchCash, 30000);
    return () => clearInterval(interval);
  }, [isReceptionist, isOwner]);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Cargando dashboard...</div>;
  }

  const monthName = new Date(year, month - 1).toLocaleDateString('es-PY', { month: 'long', year: 'numeric' });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 capitalize">{monthName}</h1>
          <p className="text-gray-500">Resumen de Gestión y Flujo de Caja</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => goMonth(-1)} className="p-2 rounded-lg bg-white shadow-sm hover:bg-gray-50 transition-colors">
            <ChevronLeft size={20} className="text-gray-600" />
          </button>
          <button onClick={() => goMonth(1)} className="p-2 rounded-lg bg-white shadow-sm hover:bg-gray-50 transition-colors"
            disabled={year === now.getFullYear() && month === now.getMonth() + 1}>
            <ChevronRight size={20} className={year === now.getFullYear() && month === now.getMonth() + 1 ? 'text-gray-300' : 'text-gray-600'} />
          </button>
        </div>
      </div>

      {/* Receptionist Quick Actions */}
      {isReceptionist && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <button
            onClick={() => navigate('/payments')}
            className="flex flex-col items-center justify-center bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white rounded-2xl p-8 min-h-[160px] shadow-lg transition-all active:scale-95"
          >
            <CreditCard size={48} strokeWidth={1.5} />
            <span className="text-xl font-bold mt-4">Cobrar Servicio</span>
          </button>
          <button
            onClick={() => navigate('/sales')}
            className="flex flex-col items-center justify-center bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white rounded-2xl p-8 min-h-[160px] shadow-lg transition-all active:scale-95"
          >
            <ShoppingBag size={48} strokeWidth={1.5} />
            <span className="text-xl font-bold mt-4">Vender Producto</span>
          </button>
          <button
            onClick={() => navigate('/access')}
            className="flex flex-col items-center justify-center bg-gray-700 hover:bg-gray-800 active:bg-gray-900 text-white rounded-2xl p-8 min-h-[160px] shadow-lg transition-all active:scale-95"
          >
            <DoorOpen size={48} strokeWidth={1.5} />
            <span className="text-xl font-bold mt-4">Abrir Molinete</span>
          </button>
          <button
            onClick={() => navigate('/members')}
            className="flex flex-col items-center justify-center bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-2xl p-8 min-h-[160px] shadow-lg transition-all active:scale-95"
          >
            <UserPlus size={48} strokeWidth={1.5} />
            <span className="text-xl font-bold mt-4">Nuevo Cliente</span>
          </button>
        </div>
      )}

      {/* Daily Cash Panel — receptionist and owner */}
      {(isReceptionist || isOwner) && <DailyCashPanel dailyCash={dailyCash} isOwner={isOwner} />}

      {/* KPI Cards */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${showFinancials ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-4 mb-6`}>
        {showFinancials && (
          <>
            <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Ingresos</p>
                <TrendingUp className="text-blue-500" size={18} />
              </div>
              <p className="text-2xl font-bold text-gray-800 mt-2">{formatGs(report?.totalIncome || 0)}</p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-red-500">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Egresos</p>
                <CreditCard className="text-red-500" size={18} />
              </div>
              <p className="text-2xl font-bold text-gray-800 mt-2">{formatGs(report?.totalExpenses || 0)}</p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-primary-500">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Saldo Neto</p>
                <CreditCard className="text-primary-500" size={18} />
              </div>
              <p className="text-2xl font-bold text-primary-600 mt-2">{formatGs(report?.netBalance || 0)}</p>
            </div>
          </>
        )}

        <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Miembros Activos</p>
            <Users className="text-purple-500" size={18} />
          </div>
          <p className="text-2xl font-bold text-gray-800 mt-2">{stats.activeMembers}</p>
          <p className="text-xs text-gray-400 mt-1">de {stats.totalMembers} registrados</p>
        </div>
      </div>

      {/* Alerts + Charts row */}
      <div className={`grid grid-cols-1 ${showFinancials ? 'lg:grid-cols-3' : ''} gap-6 mb-6`}>
        {/* Expiring Memberships Alert */}
        <div className="bg-white rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="text-orange-500" size={18} />
            <h3 className="font-semibold text-gray-700">Vencimientos Próximos</h3>
          </div>
          {expiring.length === 0 ? (
            <p className="text-sm text-gray-400">No hay vencimientos en los próximos 7 días</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {expiring.map(sub => {
                const days = Math.ceil((new Date(sub.end_date) - new Date()) / (1000 * 60 * 60 * 24));
                return (
                  <div key={sub.id} className="flex items-center justify-between text-sm bg-orange-50 px-3 py-2 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-700">{sub.Member?.first_name} {sub.Member?.last_name}</p>
                      <p className="text-xs text-gray-400">{sub.Plan?.name}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${days <= 2 ? 'text-red-600' : 'text-orange-600'}`}>
                        {days <= 0 ? 'Vencido' : `${days} días`}
                      </p>
                      <p className="text-xs text-gray-400">{formatDate(sub.end_date)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <Link to="/members?status=active" className="block text-center text-xs text-primary-600 hover:underline mt-3">
            Ver todos los miembros
          </Link>
        </div>

        {/* Daily Income Chart - only for owner */}
        {showFinancials && (
          <div className="bg-white rounded-xl p-5 shadow-sm lg:col-span-2">
            <h3 className="font-semibold text-gray-700 mb-4">Tendencia de Ingresos Diarios</h3>
            {report?.dailyIncome?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={report.dailyIncome}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(d) => new Date(d).getDate()} fontSize={12} />
                  <YAxis tickFormatter={(v) => (v / 1000000).toFixed(1) + 'M'} fontSize={12} />
                  <Tooltip formatter={(v) => formatGs(v)} />
                  <Line type="monotone" dataKey="total" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-gray-400 text-center py-10">Sin datos de ingresos este mes</p>
            )}
          </div>
        )}
      </div>

      {/* Bottom charts - only for owner */}
      {showFinancials && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Income by User/Turn */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <h3 className="font-semibold text-gray-700 mb-4">Ingresos por Turno</h3>
            {report?.incomeByUser?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={report.incomeByUser.map((u) => ({
                      name: u['User.full_name'] || 'Usuario',
                      value: parseInt(u.total),
                    }))}
                    cx="50%" cy="50%" innerRadius={55} outerRadius={90}
                    dataKey="value" label={({ name }) => name}
                  >
                    {report.incomeByUser.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatGs(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-gray-400 text-center py-10">Sin datos</p>
            )}
          </div>

          {/* Expenses by Category */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <h3 className="font-semibold text-gray-700 mb-4">Categoría de Gastos</h3>
            {report?.expensesByCategory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={report.expensesByCategory} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={(v) => (v / 1000000).toFixed(1) + 'M'} fontSize={12} />
                  <YAxis type="category" dataKey="category" width={90} fontSize={12} />
                  <Tooltip formatter={(v) => formatGs(v)} />
                  <Bar dataKey="total" fill="#ef4444" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-gray-400 text-center py-10">Sin gastos registrados este mes</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
