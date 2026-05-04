import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Edit3 } from 'lucide-react';
import memberApi from '../../api/memberClient';

function RestTimer({ seconds }) {
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            setRunning(false);
            clearInterval(intervalRef.current);
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, timeLeft]);

  const reset = () => {
    setTimeLeft(seconds);
    setRunning(false);
    clearInterval(intervalRef.current);
  };

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');

  return (
    <div className="flex items-center justify-between px-5 py-3 bg-gray-950">
      <span className="text-base text-white font-mono font-bold">{mins}:{secs}  <span className="text-gray-500 text-sm font-normal">(Descanso entre series)</span></span>
      <div className="flex gap-3">
        <button onClick={reset} className="text-gray-500">
          <RotateCcw size={18} />
        </button>
        <button onClick={() => setRunning(!running)} className="text-white">
          {running ? <Pause size={20} /> : <Play size={20} />}
        </button>
      </div>
    </div>
  );
}

function ExerciseMedia({ url }) {
  const isVideo = url && url.match(/\.(mp4|webm|mov)$/i);

  if (!url) return null;

  if (isVideo) {
    return (
      <video
        src={url}
        autoPlay
        loop
        muted
        playsInline
        className="w-full aspect-[4/5] object-cover bg-black"
      />
    );
  }

  return <img src={url} alt="" className="w-full aspect-[4/5] object-cover bg-black" />;
}

export default function PortalRoutineDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [routine, setRoutine] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    memberApi.get(`/member-portal/routines/${id}`)
      .then(({ data }) => setRoutine(data))
      .catch(() => navigate('/app/routines'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleFinish = async () => {
    setFinishing(true);
    const durationMinutes = Math.round((Date.now() - startTime) / 60000);
    try {
      await memberApi.post('/member-portal/workout-log', {
        routine_id: parseInt(id),
        duration_minutes: durationMinutes,
      });
      navigate('/app/routines');
    } catch (err) {
      alert(err.response?.data?.error || 'Error al registrar entrenamiento');
    } finally {
      setFinishing(false);
    }
  };

  if (loading || !routine) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Cargando...</div>;
  }

  const exercises = routine.WorkoutExercises || [];
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const letter = LETTERS[routine.order - 1] || 'A';
  const exercise = exercises[currentIndex];

  if (!exercise) {
    return <div className="flex items-center justify-center h-64 text-gray-500">No hay ejercicios</div>;
  }

  const techniqueColors = {
    'Fatiga excéntrica': 'text-primary-400',
    'Pico de contracción': 'text-orange-400',
    'Isométrico': 'text-blue-400',
    'Tempo': 'text-purple-400',
    'Drop set': 'text-red-400',
    'Super serie': 'text-pink-400',
    'Rest pause': 'text-teal-400',
  };

  return (
    <div className="flex flex-col min-h-screen bg-black">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-950 z-10">
        <button onClick={() => navigate('/app/routines')} className="text-gray-400 hover:text-white">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-sm font-semibold text-white">
          Entrenamiento {letter}
        </h1>
        <div className="text-xs text-gray-500">
          {currentIndex + 1}/{exercises.length}
        </div>
      </div>

      {/* Video / Image area */}
      {exercise.media_url ? (
        <ExerciseMedia url={exercise.media_url} />
      ) : (
        <div className="w-full aspect-[4/5] bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl font-black text-gray-700 mb-2">{currentIndex + 1}</div>
            <p className="text-gray-600 text-sm">{exercise.name}</p>
          </div>
        </div>
      )}

      {/* Dots indicator */}
      <div className="flex justify-center gap-1.5 py-2 bg-gray-950">
        {exercises.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentIndex(i)}
            className={`w-2 h-2 rounded-full transition-colors ${
              i === currentIndex ? 'bg-white' : 'bg-gray-700'
            }`}
          />
        ))}
      </div>

      {/* Exercise info */}
      <div className="flex-1 bg-gray-950 px-5 pb-4">
        {/* Exercise name */}
        <h2 className="text-2xl font-bold text-white mb-1">{exercise.name}</h2>
        {exercise.technique && (
          <p className={`text-xs font-semibold mb-3 ${techniqueColors[exercise.technique] || 'text-gray-400'}`}>
            {exercise.technique}
            {exercise.technique_notes && <span className="text-gray-500 font-normal"> &middot; {exercise.technique_notes}</span>}
          </p>
        )}

        {/* Stats cards */}
        <div className="flex gap-3 mb-4">
          <div className="flex-1 bg-gray-900 border border-gray-800 rounded-xl p-3">
            <p className="text-[11px] text-gray-500 mb-1">Series y Repeticiones</p>
            <p className="text-lg font-bold text-white">
              {exercise.sets}x {exercise.reps_min}
              {exercise.reps_max && exercise.reps_max !== exercise.reps_min ? ` a ${exercise.reps_max}` : ''}
            </p>
          </div>
          <div className="flex-1 bg-gray-900 border border-gray-800 rounded-xl p-3 relative">
            <p className="text-[11px] text-gray-500 mb-1">Carga (kg)</p>
            <p className="text-lg font-bold text-white">{exercise.weight_kg || '-'}</p>
          </div>
        </div>

        {/* Navigation arrows */}
        <div className="flex gap-3 mb-4">
          <button
            onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
            className="flex-1 bg-gray-900 border border-gray-800 rounded-xl py-3 flex items-center justify-center gap-2 text-sm text-gray-300 disabled:opacity-30"
          >
            <ChevronLeft size={18} /> Anterior
          </button>
          {currentIndex < exercises.length - 1 ? (
            <button
              onClick={() => setCurrentIndex(currentIndex + 1)}
              className="flex-1 bg-primary-600 rounded-xl py-3 flex items-center justify-center gap-2 text-sm text-white font-semibold"
            >
              Siguiente <ChevronRight size={18} />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={finishing}
              className="flex-1 bg-primary-600 rounded-xl py-3 flex items-center justify-center gap-2 text-sm text-white font-semibold disabled:opacity-50"
            >
              {finishing ? 'Registrando...' : 'Finalizar'}
            </button>
          )}
        </div>
      </div>

      {/* Rest timer - fixed bottom */}
      <RestTimer seconds={exercise.rest_seconds || 60} />
    </div>
  );
}
