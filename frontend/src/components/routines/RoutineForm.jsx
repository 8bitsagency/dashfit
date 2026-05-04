import { useState, useEffect } from 'react';
import { X, Plus, Trash2, GripVertical, ChevronUp, ChevronDown, Upload, Film, Loader2 } from 'lucide-react';
import api from '../../api/client';

const TECHNIQUES = [
  'Fatiga excéntrica',
  'Pico de contracción',
  'Isométrico',
  'Tempo',
  'Drop set',
  'Super serie',
  'Rest pause',
];

const emptyExercise = () => ({
  _key: Date.now() + Math.random(),
  name: '',
  technique: '',
  sets: 3,
  reps_min: 10,
  reps_max: 15,
  rest_seconds: 60,
  weight_kg: '',
  technique_notes: '',
  media_url: '',
});

export default function RoutineForm({ routine, preselectedMember, members, instructors, onClose, onSaved }) {
  const isEditing = !!routine;

  const [form, setForm] = useState({
    member_id: routine?.member_id || preselectedMember?.id || '',
    instructor_id: routine?.instructor_id || '',
    name: routine?.name || '',
    description: routine?.description || '',
    order: routine?.order || 1,
    expires_at: routine?.expires_at || '',
  });

  const [exercises, setExercises] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(null); // index of exercise being uploaded

  // Load exercises if editing
  useEffect(() => {
    if (routine?.WorkoutExercises?.length > 0) {
      setExercises(routine.WorkoutExercises.map(e => ({ ...e, _key: e.id })));
    } else if (!isEditing) {
      setExercises([emptyExercise()]);
    }
  }, [routine]);

  // Auto-set expiry 30 days from now for new routines
  useEffect(() => {
    if (!isEditing && !form.expires_at) {
      const d = new Date();
      d.setDate(d.getDate() + 30);
      setForm(f => ({ ...f, expires_at: d.toISOString().split('T')[0] }));
    }
  }, []);

  const handleChange = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
  };

  const handleExerciseChange = (index, field, value) => {
    setExercises(prev => prev.map((e, i) => i === index ? { ...e, [field]: value } : e));
  };

  const addExercise = () => {
    setExercises(prev => [...prev, emptyExercise()]);
  };

  const removeExercise = (index) => {
    if (exercises.length <= 1) return;
    setExercises(prev => prev.filter((_, i) => i !== index));
  };

  const handleMediaUpload = async (index, file) => {
    if (!file) return;
    setUploading(index);
    try {
      const formData = new FormData();
      formData.append('media', file);
      const { data } = await api.post('/uploads/exercise-media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      handleExerciseChange(index, 'media_url', data.url);
    } catch (err) {
      setError('Error al subir el archivo');
    } finally {
      setUploading(null);
    }
  };

  const moveExercise = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= exercises.length) return;
    const updated = [...exercises];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setExercises(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.member_id) { setError('Selecciona un miembro'); return; }
    if (!form.instructor_id) { setError('Selecciona un instructor'); return; }
    if (!form.name) { setError('Ingresa el nombre de la rutina'); return; }
    if (exercises.some(ex => !ex.name)) { setError('Todos los ejercicios deben tener nombre'); return; }

    setSaving(true);
    try {
      if (isEditing) {
        // Update routine metadata
        await api.put(`/routines/${routine.id}`, {
          name: form.name,
          instructor_id: form.instructor_id,
          description: form.description,
          order: parseInt(form.order),
          expires_at: form.expires_at || null,
        });

        // Delete existing exercises and recreate
        const existingExercises = routine.WorkoutExercises || [];
        for (const ex of existingExercises) {
          await api.delete(`/routines/${routine.id}/exercises/${ex.id}`);
        }

        // Create new exercises
        for (let i = 0; i < exercises.length; i++) {
          const ex = exercises[i];
          await api.post(`/routines/${routine.id}/exercises`, {
            name: ex.name,
            technique: ex.technique || null,
            sets: parseInt(ex.sets) || 3,
            reps_min: parseInt(ex.reps_min) || 10,
            reps_max: parseInt(ex.reps_max) || null,
            rest_seconds: parseInt(ex.rest_seconds) || 60,
            weight_kg: ex.weight_kg ? parseFloat(ex.weight_kg) : null,
            technique_notes: ex.technique_notes || null,
            media_url: ex.media_url || null,
            order: i + 1,
          });
        }
      } else {
        // Create routine with exercises
        await api.post('/routines', {
          member_id: parseInt(form.member_id),
          instructor_id: parseInt(form.instructor_id),
          name: form.name,
          description: form.description,
          order: parseInt(form.order),
          expires_at: form.expires_at || null,
          exercises: exercises.map((ex, i) => ({
            name: ex.name,
            technique: ex.technique || null,
            sets: parseInt(ex.sets) || 3,
            reps_min: parseInt(ex.reps_min) || 10,
            reps_max: parseInt(ex.reps_max) || null,
            rest_seconds: parseInt(ex.rest_seconds) || 60,
            weight_kg: ex.weight_kg ? parseFloat(ex.weight_kg) : null,
            technique_notes: ex.technique_notes || null,
            media_url: ex.media_url || null,
            order: i + 1,
          })),
        });
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar la rutina');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto py-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
          <h2 className="text-lg font-bold text-gray-800">
            {isEditing ? 'Editar Rutina' : 'Nueva Rutina'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">
              {error}
            </div>
          )}

          {/* Routine info */}
          <div className="grid grid-cols-2 gap-4">
            <div className={isEditing ? 'col-span-2' : ''}>
              {!isEditing && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Miembro *</label>
                  <select value={form.member_id} onChange={(e) => handleChange('member_id', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500"
                    required disabled={!!preselectedMember}>
                    <option value="">Seleccionar miembro</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.cedula || m.code || m.id})</option>
                    ))}
                  </select>
                </div>
              )}
              {isEditing && (
                <p className="text-sm text-gray-500 mb-4">
                  Miembro: <span className="font-semibold text-gray-800">{routine.Member?.first_name} {routine.Member?.last_name}</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Instructor *</label>
              <select value={form.instructor_id} onChange={(e) => handleChange('instructor_id', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" required>
                <option value="">Seleccionar instructor</option>
                {instructors.map(i => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la rutina *</label>
              <input type="text" value={form.name} onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Ej: Pectorales, Tríceps" required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Orden (A=1, B=2...)</label>
              <input type="number" value={form.order} onChange={(e) => handleChange('order', e.target.value)}
                min="1" max="8"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de expiración</label>
              <input type="date" value={form.expires_at} onChange={(e) => handleChange('expires_at', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <input type="text" value={form.description} onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Notas generales..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          {/* Exercises */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Ejercicios ({exercises.length})
              </h3>
              <button type="button" onClick={addExercise}
                className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
                <Plus size={14} />
                Agregar ejercicio
              </button>
            </div>

            <div className="space-y-3">
              {exercises.map((exercise, index) => (
                <div key={exercise._key || exercise.id || index}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  {/* Exercise header with reorder + delete */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col">
                        <button type="button" onClick={() => moveExercise(index, -1)}
                          disabled={index === 0}
                          className="text-gray-400 hover:text-gray-600 disabled:opacity-20 p-0.5">
                          <ChevronUp size={14} />
                        </button>
                        <button type="button" onClick={() => moveExercise(index, 1)}
                          disabled={index === exercises.length - 1}
                          className="text-gray-400 hover:text-gray-600 disabled:opacity-20 p-0.5">
                          <ChevronDown size={14} />
                        </button>
                      </div>
                      <span className="text-xs font-bold text-gray-500 bg-gray-200 w-6 h-6 rounded flex items-center justify-center">
                        {index + 1}
                      </span>
                    </div>
                    <button type="button" onClick={() => removeExercise(index)}
                      disabled={exercises.length <= 1}
                      className="text-gray-400 hover:text-red-500 disabled:opacity-20 p-1">
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Exercise fields */}
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="col-span-2">
                      <input type="text" value={exercise.name}
                        onChange={(e) => handleExerciseChange(index, 'name', e.target.value)}
                        placeholder="Nombre del ejercicio *"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                        required />
                    </div>
                    <div>
                      <select value={exercise.technique || ''}
                        onChange={(e) => handleExerciseChange(index, 'technique', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">Técnica (opcional)</option>
                        {TECHNIQUES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-gray-400 mb-0.5">Series</label>
                        <input type="number" value={exercise.sets}
                          onChange={(e) => handleExerciseChange(index, 'sets', e.target.value)}
                          min="1" max="10"
                          className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 mb-0.5">Rep. mín</label>
                        <input type="number" value={exercise.reps_min}
                          onChange={(e) => handleExerciseChange(index, 'reps_min', e.target.value)}
                          min="1"
                          className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 mb-0.5">Rep. máx</label>
                        <input type="number" value={exercise.reps_max || ''}
                          onChange={(e) => handleExerciseChange(index, 'reps_max', e.target.value)}
                          min="1"
                          className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] text-gray-400 mb-0.5">Descanso (seg)</label>
                      <input type="number" value={exercise.rest_seconds}
                        onChange={(e) => handleExerciseChange(index, 'rest_seconds', e.target.value)}
                        min="0"
                        className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 mb-0.5">Peso (kg)</label>
                      <input type="number" step="0.5" value={exercise.weight_kg || ''}
                        onChange={(e) => handleExerciseChange(index, 'weight_kg', e.target.value)}
                        min="0"
                        className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 mb-0.5">Notas técnica</label>
                      <input type="text" value={exercise.technique_notes || ''}
                        onChange={(e) => handleExerciseChange(index, 'technique_notes', e.target.value)}
                        placeholder="Ej: 4 seg bajada"
                        className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                    </div>
                  </div>

                  {/* Video/media upload */}
                  <div className="mt-3 flex items-center gap-3">
                    {exercise.media_url ? (
                      <div className="flex items-center gap-3 flex-1">
                        {exercise.media_url.match(/\.(mp4|webm|mov)$/i) ? (
                          <video src={exercise.media_url} className="w-16 h-16 rounded-lg object-cover bg-black" muted />
                        ) : (
                          <img src={exercise.media_url} alt="" className="w-16 h-16 rounded-lg object-cover" />
                        )}
                        <span className="text-xs text-gray-500 truncate flex-1">
                          <Film size={12} className="inline mr-1" />
                          Video cargado
                        </span>
                        <button type="button" onClick={() => handleExerciseChange(index, 'media_url', '')}
                          className="text-xs text-red-500 hover:text-red-700">
                          Quitar
                        </button>
                      </div>
                    ) : (
                      <label className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                        uploading === index ? 'bg-gray-200 text-gray-400' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                      }`}>
                        {uploading === index ? (
                          <><Loader2 size={14} className="animate-spin" /> Subiendo...</>
                        ) : (
                          <><Upload size={14} /> Video de ejemplo</>
                        )}
                        <input type="file" accept="video/mp4,video/webm,video/quicktime,image/*"
                          onChange={(e) => handleMediaUpload(index, e.target.files[0])}
                          disabled={uploading === index}
                          className="hidden" />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button type="button" onClick={addExercise}
              className="mt-3 w-full border-2 border-dashed border-gray-300 rounded-xl py-3 text-sm text-gray-400 hover:text-primary-600 hover:border-primary-300 transition-colors flex items-center justify-center gap-2">
              <Plus size={16} />
              Agregar otro ejercicio
            </button>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="px-5 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-primary-400 transition-colors">
              {saving ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Crear Rutina'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
