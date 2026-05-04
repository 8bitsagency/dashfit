import { X, Edit, User, Dumbbell, Clock, Calendar } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const techniqueColors = {
  'Fatiga excéntrica': 'bg-amber-100 text-amber-700',
  'Pico de contracción': 'bg-orange-100 text-orange-700',
  'Isométrico': 'bg-blue-100 text-blue-700',
  'Tempo': 'bg-purple-100 text-purple-700',
  'Drop set': 'bg-red-100 text-red-700',
  'Super serie': 'bg-pink-100 text-pink-700',
  'Rest pause': 'bg-teal-100 text-teal-700',
};

export default function RoutineDetail({ routine, onClose, onEdit }) {
  const letter = LETTERS[routine.order - 1] || '?';
  const exercises = routine.WorkoutExercises || [];
  const expiresIn = routine.expires_at
    ? Math.ceil((new Date(routine.expires_at) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto py-8">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-800 text-white rounded-lg flex items-center justify-center font-bold">
              {letter}
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800">{routine.name}</h2>
              <p className="text-xs text-gray-400">Entrenamiento {letter} — {exercises.length} ejercicios</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onEdit}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors text-blue-600" title="Editar">
              <Edit size={18} />
            </button>
            <button onClick={onClose}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Meta info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <User size={16} className="text-gray-400" />
              <span className="text-gray-400">Miembro:</span>
              <span className="font-medium text-gray-800">
                {routine.Member?.first_name} {routine.Member?.last_name}
              </span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Dumbbell size={16} className="text-gray-400" />
              <span className="text-gray-400">Instructor:</span>
              <span className="font-medium text-gray-800">{routine.Instructor?.name || '-'}</span>
            </div>
            {expiresIn !== null && (
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar size={16} className="text-gray-400" />
                <span className="text-gray-400">Expira:</span>
                <span className={`font-medium ${expiresIn <= 5 ? 'text-red-600' : expiresIn <= 10 ? 'text-orange-600' : 'text-gray-800'}`}>
                  {expiresIn > 0 ? `En ${expiresIn} días` : 'Expirada'}
                  <span className="text-gray-400 font-normal ml-1">
                    ({new Date(routine.expires_at).toLocaleDateString('es-PY')})
                  </span>
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 text-gray-600">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                routine.active ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
              }`}>
                {routine.active ? 'Activa' : 'Inactiva'}
              </span>
            </div>
          </div>

          {routine.description && (
            <p className="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">{routine.description}</p>
          )}

          {/* Exercises list */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Lista de Ejercicios
            </h3>
            <div className="space-y-2">
              {exercises
                .sort((a, b) => a.order - b.order)
                .map((exercise, index) => {
                  const techColor = techniqueColors[exercise.technique] || 'bg-gray-100 text-gray-600';

                  return (
                    <div key={exercise.id} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                      <div className="flex items-start gap-3">
                        <span className="text-xs font-bold text-gray-400 bg-gray-200 w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                          {index + 1}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              {exercise.technique && (
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${techColor} inline-block mb-1`}>
                                  {exercise.technique}
                                </span>
                              )}
                              <p className="font-semibold text-gray-800">{exercise.name}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                            <span>
                              <span className="font-medium text-gray-700">{exercise.sets}</span>
                              x {exercise.reps_min}
                              {exercise.reps_max && exercise.reps_max !== exercise.reps_min ? ` a ${exercise.reps_max}` : ''}
                            </span>
                            {exercise.weight_kg && (
                              <span>
                                <span className="font-medium text-gray-700">{exercise.weight_kg}</span> kg
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {Math.floor(exercise.rest_seconds / 60)}:{String(exercise.rest_seconds % 60).padStart(2, '0')} descanso
                            </span>
                          </div>

                          {exercise.technique_notes && (
                            <p className="text-xs text-gray-400 mt-1 italic">{exercise.technique_notes}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
