import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock } from 'lucide-react';
import memberApi from '../../api/memberClient';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function PortalRoutines() {
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    memberApi.get('/member-portal/routines')
      .then(({ data }) => setRoutines(data))
      .catch(() => setRoutines([]))
      .finally(() => setLoading(false));
  }, []);

  // Calculate suggested routine (simple rotation based on day)
  const todayIndex = new Date().getDay() % (routines.length || 1);

  // Calculate expiration
  const getExpiration = (routine) => {
    if (!routine.expires_at) return null;
    const days = Math.ceil((new Date(routine.expires_at) - new Date()) / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Cargando rutinas...</div>;
  }

  const firstExpiry = routines.find(r => r.expires_at);
  const expiryDays = firstExpiry ? getExpiration(firstExpiry) : null;

  return (
    <div className="px-5 pt-6">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-bold">Mi entrenamiento</h1>
        {expiryDays !== null && (
          <span className="text-xs text-gray-400">
            Expira en<br /><span className="text-primary-400 font-semibold">{expiryDays} días</span>
          </span>
        )}
      </div>
      <div className="h-1 w-12 bg-primary-500 rounded mb-6" />

      {routines.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">No tienes rutinas asignadas.</p>
          <p className="text-xs text-gray-600 mt-2">Tu instructor te asignará una rutina personalizada.</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">DIVISIONES DE ENTRENAMIENTO</p>
          <div className="space-y-3">
            {routines.map((routine, index) => {
              const isSuggested = index === todayIndex;
              const letter = LETTERS[routine.order - 1] || LETTERS[index] || '?';

              return (
                <Link
                  key={routine.id}
                  to={`/app/routines/${routine.id}`}
                  className={`block bg-gray-900 rounded-2xl p-4 border transition-colors ${
                    isSuggested
                      ? 'border-primary-500 shadow-lg shadow-primary-500/10'
                      : 'border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold ${
                        isSuggested ? 'bg-primary-600 text-white' : 'bg-gray-800 text-gray-300'
                      }`}>
                        {letter}
                      </div>
                      <div>
                        <p className="font-semibold">{routine.name}</p>
                        <p className="text-xs text-gray-500">{routine.exerciseCount} ejercicios</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isSuggested && (
                        <span className="text-[10px] bg-primary-500/20 text-primary-400 px-2 py-0.5 rounded-full font-semibold">
                          Propuesto
                        </span>
                      )}
                      <ChevronRight className="text-gray-600" size={20} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Instructor info */}
          {routines[0]?.Instructor && (
            <p className="text-xs text-gray-500 text-center mt-6">
              Rutinas asignadas por {routines[0].Instructor.name}
            </p>
          )}
        </>
      )}
    </div>
  );
}
