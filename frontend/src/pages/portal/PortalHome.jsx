import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Dumbbell, ChevronRight, Flame, TrendingUp } from 'lucide-react';
import { useMemberAuth } from '../../context/MemberAuthContext';
import memberApi from '../../api/memberClient';

export default function PortalHome() {
  const { member } = useMemberAuth();
  const [subscription, setSubscription] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      memberApi.get('/member-portal/subscription').catch(() => ({ data: null })),
      memberApi.get('/member-portal/stats').catch(() => ({ data: null })),
    ]).then(([subRes, statsRes]) => {
      setSubscription(subRes.data);
      setStats(statsRes.data);
    }).finally(() => setLoading(false));
  }, []);

  const firstName = member?.first_name || member?.Subscriptions?.[0]?.Member?.first_name || 'Alumno';
  const planName = subscription?.Plan?.name || 'Sin plan activo';

  const commitmentLevel = (stats) => {
    if (!stats || stats.monthSessions === 0) return { label: 'Nuevo', color: 'text-gray-400' };
    if (stats.monthSessions >= 16) return { label: 'Alto', color: 'text-primary-400' };
    if (stats.monthSessions >= 8) return { label: 'Medio', color: 'text-blue-400' };
    return { label: 'Bajo', color: 'text-red-400' };
  };

  const commitment = commitmentLevel(stats);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Cargando...</div>;
  }

  return (
    <div className="px-5 pt-8">
      {/* Greeting */}
      <h1 className="text-2xl font-bold mb-1">Hola, {firstName}</h1>
      <div className="h-1 w-16 bg-primary-500 rounded mb-6" />

      {/* Plan Status */}
      {subscription && (
        <div className="bg-gray-900 rounded-2xl p-5 mb-5">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">MI ENTRENAMIENTO</p>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-3xl font-bold text-primary-400">{subscription.progressPct}%</p>
              <p className="text-xs text-gray-400">Progreso del período</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold">{subscription.daysRemaining} días</p>
              <p className="text-xs text-gray-400">restantes</p>
            </div>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-primary-500 h-2 rounded-full transition-all"
              style={{ width: `${subscription.progressPct}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">{planName}</p>
        </div>
      )}

      {!subscription && (
        <div className="bg-gray-900 rounded-2xl p-5 mb-5 border border-gray-800">
          <p className="text-gray-400 text-sm">No tienes un plan activo.</p>
          <p className="text-xs text-gray-500 mt-1">Contacta a recepción para renovar tu membresía.</p>
        </div>
      )}

      {/* Training CTAs */}
      <div className="space-y-3 mb-5">
        <Link
          to="/app/routines"
          className="flex items-center justify-between bg-gray-900 rounded-2xl p-4 border border-gray-800 hover:border-primary-500/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-500/20 rounded-xl flex items-center justify-center">
              <Dumbbell className="text-primary-400" size={20} />
            </div>
            <div>
              <p className="font-semibold text-sm">Mi entrenamiento</p>
              <p className="text-xs text-gray-500">Ver mis rutinas asignadas</p>
            </div>
          </div>
          <ChevronRight className="text-gray-600" size={20} />
        </Link>

        <Link
          to="/app/classes"
          className="flex items-center justify-between bg-gray-900 rounded-2xl p-4 border border-gray-800 hover:border-blue-500/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <CalendarDays className="text-blue-400" size={20} />
            </div>
            <div>
              <p className="font-semibold text-sm">Clases grupales</p>
              <p className="text-xs text-gray-500">Ver horarios y reservar</p>
            </div>
          </div>
          <ChevronRight className="text-gray-600" size={20} />
        </Link>
      </div>

      {/* Routine Stats */}
      {stats && (
        <>
          <div className="bg-gray-900 rounded-2xl p-5 mb-5">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">TU RUTINA</p>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <Flame className="text-primary-400" size={18} />
                <div>
                  <p className="text-2xl font-bold">{stats.streak}</p>
                  <p className="text-[10px] text-gray-400 leading-tight">Semanas de<br />entrenamiento<br />consecutivas</p>
                </div>
              </div>
              <div className="border-l border-gray-800 pl-6">
                <p className={`text-2xl font-bold ${commitment.color}`}>{commitment.label}</p>
                <p className="text-[10px] text-gray-400 leading-tight">Compromiso con<br />el entrenamiento</p>
              </div>
            </div>
            {stats.streak > 0 && (
              <div className="bg-gray-800 rounded-xl px-4 py-2 mt-4 text-center">
                <p className="text-sm text-gray-300">
                  {stats.streak >= 4 ? '🔥 ¡Excelente racha!' : '💪 ¡Estás en el camino correcto!'}
                </p>
              </div>
            )}
          </div>

          {/* Monthly Stats */}
          <div className="bg-gray-900 rounded-2xl p-5 mb-5">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-4">EN EL ÚLTIMO MES</p>
            <div className="flex justify-around">
              <div className="text-center">
                <div className="w-16 h-16 border-2 border-primary-600 rounded-full flex items-center justify-center mb-2">
                  <span className="text-2xl font-bold text-primary-400">{stats.monthWorkouts}</span>
                </div>
                <p className="text-[10px] text-gray-400 uppercase">Entrenamientos<br />completados</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 border-2 border-blue-600 rounded-full flex items-center justify-center mb-2">
                  <span className="text-2xl font-bold text-blue-400">{stats.monthClasses}</span>
                </div>
                <p className="text-[10px] text-gray-400 uppercase">Clases<br />asistidas</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Progress link */}
      <Link
        to="/app/progress"
        className="flex items-center justify-between bg-gray-900 rounded-2xl p-4 mb-8 border border-gray-800 hover:border-primary-500/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <TrendingUp className="text-blue-400" size={20} />
          <p className="font-semibold text-sm">Ver mi progreso completo</p>
        </div>
        <ChevronRight className="text-gray-600" size={20} />
      </Link>
    </div>
  );
}
