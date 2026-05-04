import { useState, useEffect } from 'react';
import { ArrowLeft, Flame, Calendar, Clock, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import memberApi from '../../api/memberClient';

export default function PortalProgress() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      memberApi.get('/member-portal/stats').catch(() => ({ data: null })),
      memberApi.get('/member-portal/workout-log?limit=30').catch(() => ({ data: { logs: [] } })),
    ]).then(([statsRes, logsRes]) => {
      setStats(statsRes.data);
      setLogs(logsRes.data.logs || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Cargando...</div>;
  }

  // Build activity calendar for current month
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun

  const activityDates = new Set(
    logs.map(l => new Date(l.completed_at).toISOString().split('T')[0])
  );

  const calendarDays = [];
  // Empty cells for offset
  for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarDays.push({ day: d, active: activityDates.has(dateStr), isToday: d === now.getDate() });
  }

  const monthName = now.toLocaleDateString('es-PY', { month: 'long', year: 'numeric' });

  // Average duration
  const avgDuration = logs.length > 0
    ? Math.round(logs.reduce((sum, l) => sum + (l.duration_minutes || 0), 0) / logs.length)
    : 0;

  return (
    <div className="px-5 pt-4 pb-8">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/app')} className="text-gray-400 hover:text-white">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-bold">Mi Progreso</h1>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-gray-900 rounded-2xl p-4 text-center">
            <TrendingUp className="text-primary-400 mx-auto mb-2" size={22} />
            <p className="text-2xl font-bold">{stats.totalSessions}</p>
            <p className="text-[10px] text-gray-500 uppercase">Sesiones totales</p>
          </div>
          <div className="bg-gray-900 rounded-2xl p-4 text-center">
            <Calendar className="text-blue-400 mx-auto mb-2" size={22} />
            <p className="text-2xl font-bold">{stats.monthSessions}</p>
            <p className="text-[10px] text-gray-500 uppercase">Este mes</p>
          </div>
          <div className="bg-gray-900 rounded-2xl p-4 text-center">
            <Flame className="text-primary-400 mx-auto mb-2" size={22} />
            <p className="text-2xl font-bold">{stats.streak}</p>
            <p className="text-[10px] text-gray-500 uppercase">Racha (semanas)</p>
          </div>
          <div className="bg-gray-900 rounded-2xl p-4 text-center">
            <Clock className="text-blue-400 mx-auto mb-2" size={22} />
            <p className="text-2xl font-bold">{avgDuration}</p>
            <p className="text-[10px] text-gray-500 uppercase">Min. promedio</p>
          </div>
        </div>
      )}

      {/* Calendar */}
      <div className="bg-gray-900 rounded-2xl p-5 mb-6">
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3 capitalize">{monthName}</p>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => (
            <div key={d} className="text-[10px] text-gray-600 py-1">{d}</div>
          ))}
          {calendarDays.map((cell, i) => (
            <div key={i} className="aspect-square flex items-center justify-center">
              {cell && (
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${
                  cell.active
                    ? 'bg-primary-600 text-white font-bold'
                    : cell.isToday
                      ? 'border border-primary-500 text-primary-400'
                      : 'text-gray-600'
                }`}>
                  {cell.day}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      <div className="bg-gray-900 rounded-2xl p-5">
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Actividad reciente</p>
        {logs.length === 0 ? (
          <p className="text-sm text-gray-600">Sin actividad registrada</p>
        ) : (
          <div className="space-y-2">
            {logs.slice(0, 10).map(log => (
              <div key={log.id} className="flex items-center justify-between text-sm bg-gray-800 px-3 py-2.5 rounded-xl">
                <div>
                  <p className="font-medium">{log.WorkoutRoutine?.name || 'Entrenamiento'}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(log.completed_at).toLocaleDateString('es-PY', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                {log.duration_minutes && (
                  <span className="text-xs text-gray-400">{log.duration_minutes} min</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
