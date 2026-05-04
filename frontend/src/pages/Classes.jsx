import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Edit, Trash2, CalendarDays, Clock, Users, Bell, BellOff, Volume2 } from 'lucide-react';
import api from '../api/client';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const PLAN_TYPES = [
  { value: 'calistenia', label: 'Calistenia', color: 'bg-amber-100 text-amber-700' },
  { value: 'gap', label: 'GAP', color: 'bg-pink-100 text-pink-700' },
  { value: 'kids', label: 'Barz Kids', color: 'bg-blue-100 text-blue-700' },
  { value: 'fullpower', label: 'Full Power', color: 'bg-red-100 text-red-700' },
  { value: 'colonia', label: 'Colonia', color: 'bg-primary-100 text-primary-700' },
  { value: 'personalizado', label: 'Personalizado', color: 'bg-purple-100 text-purple-700' },
];

const STATUS_LABELS = {
  booked: { text: 'Reservado', cls: 'bg-blue-100 text-blue-700' },
  attended: { text: 'Asistió', cls: 'bg-green-100 text-green-700' },
  cancelled: { text: 'Cancelado', cls: 'bg-gray-100 text-gray-500' },
  no_show: { text: 'No asistió', cls: 'bg-red-100 text-red-700' },
};

// Generate notification sound using Web Audio API
function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    // First tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.value = 880;
    gain1.gain.setValueAtTime(0.3, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.3);

    // Second tone (higher, slight delay)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.value = 1174.66; // D6
    gain2.gain.setValueAtTime(0.3, ctx.currentTime + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.15);
    osc2.stop(ctx.currentTime + 0.5);

    setTimeout(() => ctx.close(), 1000);
  } catch {
    // Audio not supported, silently fail
  }
}

function ClassFormModal({ classData, instructors, onClose, onSaved }) {
  const isEditing = !!classData;
  const [form, setForm] = useState({
    plan_type: classData?.plan_type || 'calistenia',
    title: classData?.title || '',
    instructor_id: classData?.instructor_id || '',
    day_of_week: classData?.day_of_week ?? '',
    start_time: classData?.start_time?.slice(0, 5) || '',
    end_time: classData?.end_time?.slice(0, 5) || '',
    max_capacity: classData?.max_capacity || 20,
    location: classData?.location || 'Barz Academy',
    notes: classData?.notes || '',
    valid_from: classData?.valid_from || '',
    valid_until: classData?.valid_until || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Auto-set valid dates to current week if empty
  useEffect(() => {
    if (!form.valid_from) {
      const today = new Date();
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      setForm(f => ({
        ...f,
        valid_from: monday.toISOString().split('T')[0],
        valid_until: sunday.toISOString().split('T')[0],
      }));
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        day_of_week: form.day_of_week !== '' ? parseInt(form.day_of_week) : null,
        max_capacity: parseInt(form.max_capacity),
        instructor_id: parseInt(form.instructor_id),
      };

      if (isEditing) {
        await api.put(`/classes/${classData.id}`, payload);
      } else {
        await api.post('/classes', payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
          <h2 className="text-lg font-bold text-gray-800">{isEditing ? 'Editar Clase' : 'Nueva Clase'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
              <select value={form.plan_type} onChange={e => setForm(f => ({ ...f, plan_type: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" required>
                {PLAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Instructor *</label>
              <select value={form.instructor_id} onChange={e => setForm(f => ({ ...f, instructor_id: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" required>
                <option value="">Seleccionar</option>
                {instructors.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Ej: Calistenia Cuadrilla - Mañana" required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Día</label>
              <select value={form.day_of_week} onChange={e => setForm(f => ({ ...f, day_of_week: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500">
                <option value="">-</option>
                {DAY_NAMES.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Inicio *</label>
              <input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                required className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fin *</label>
              <input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                required className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Capacidad</label>
              <input type="number" value={form.max_capacity} onChange={e => setForm(f => ({ ...f, max_capacity: e.target.value }))}
                min="1" className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Válido desde</label>
              <input type="date" value={form.valid_from} onChange={e => setForm(f => ({ ...f, valid_from: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Válido hasta</label>
              <input type="date" value={form.valid_until} onChange={e => setForm(f => ({ ...f, valid_until: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="px-5 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-primary-400">
              {saving ? 'Guardando...' : isEditing ? 'Guardar' : 'Crear Clase'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TodayBookingsPanel() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newIds, setNewIds] = useState(new Set());
  const knownIdsRef = useRef(new Set());
  const isFirstLoadRef = useRef(true);

  const fetchBookings = useCallback(() => {
    api.get('/classes/bookings/today')
      .then(({ data }) => {
        const incoming = data || [];
        // Detect new bookings (not on first load)
        if (!isFirstLoadRef.current) {
          const freshIds = [];
          incoming.forEach(b => {
            if (!knownIdsRef.current.has(b.id)) {
              freshIds.push(b.id);
            }
          });
          if (freshIds.length > 0) {
            setNewIds(prev => {
              const next = new Set(prev);
              freshIds.forEach(id => next.add(id));
              return next;
            });
            if (soundEnabled) playNotificationSound();
            // Clear highlight after 5 seconds
            setTimeout(() => {
              setNewIds(prev => {
                const next = new Set(prev);
                freshIds.forEach(id => next.delete(id));
                return next;
              });
            }, 5000);
          }
        }
        isFirstLoadRef.current = false;
        // Update known IDs
        knownIdsRef.current = new Set(incoming.map(b => b.id));
        setBookings(incoming);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [soundEnabled]);

  useEffect(() => {
    fetchBookings();
    const interval = setInterval(fetchBookings, 15000);
    return () => clearInterval(interval);
  }, [fetchBookings]);

  const activeBookings = bookings.filter(b => b.status !== 'cancelled');
  const cancelledBookings = bookings.filter(b => b.status === 'cancelled');

  const formatTime = (t) => t?.slice(0, 5) || '';

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="bg-primary-50 px-5 py-3 border-b border-primary-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-primary-600" />
          <h3 className="font-semibold text-primary-800">Reservas de Hoy</h3>
          {activeBookings.length > 0 && (
            <span className="bg-primary-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {activeBookings.length}
            </span>
          )}
        </div>
        <button
          onClick={() => setSoundEnabled(prev => !prev)}
          title={soundEnabled ? 'Silenciar notificaciones' : 'Activar sonido'}
          className={`p-1.5 rounded-lg transition-colors ${soundEnabled ? 'text-primary-600 hover:bg-primary-100' : 'text-gray-400 hover:bg-gray-100'}`}
        >
          {soundEnabled ? <Volume2 size={16} /> : <BellOff size={16} />}
        </button>
      </div>

      <div className="divide-y max-h-[500px] overflow-y-auto">
        {loading ? (
          <div className="px-5 py-8 text-center text-gray-400 text-sm">Cargando reservas...</div>
        ) : activeBookings.length === 0 ? (
          <div className="px-5 py-8 text-center text-gray-400 text-sm">No hay reservas para hoy</div>
        ) : (
          activeBookings.map(b => {
            const typeObj = PLAN_TYPES.find(t => t.value === b.ClassSchedule?.plan_type);
            const statusObj = STATUS_LABELS[b.status] || STATUS_LABELS.booked;
            const isNew = newIds.has(b.id);
            return (
              <div key={b.id} className={`px-5 py-3 flex items-center gap-3 transition-colors duration-500 ${isNew ? 'bg-green-50' : 'hover:bg-gray-50'}`}>
                {/* Member avatar */}
                <div className="w-9 h-9 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden">
                  {b.Member?.photo_url ? (
                    <img src={b.Member.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs font-bold">
                      {b.Member?.first_name?.[0]}{b.Member?.last_name?.[0]}
                    </div>
                  )}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {b.Member?.first_name} {b.Member?.last_name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${typeObj?.color || 'bg-gray-100 text-gray-600'}`}>
                      {typeObj?.label || b.ClassSchedule?.plan_type}
                    </span>
                    <span className="text-xs text-gray-400 truncate">
                      {b.ClassSchedule?.title}
                    </span>
                  </div>
                </div>
                {/* Time + status */}
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-gray-500">
                    {formatTime(b.ClassSchedule?.start_time)}
                  </p>
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusObj.cls}`}>
                    {statusObj.text}
                  </span>
                </div>
                {/* New indicator */}
                {isNew && (
                  <span className="flex-shrink-0 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                )}
              </div>
            );
          })
        )}
        {cancelledBookings.length > 0 && (
          <>
            <div className="px-5 py-2 bg-gray-50">
              <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Canceladas ({cancelledBookings.length})</p>
            </div>
            {cancelledBookings.map(b => {
              const typeObj = PLAN_TYPES.find(t => t.value === b.ClassSchedule?.plan_type);
              return (
                <div key={b.id} className="px-5 py-2.5 flex items-center gap-3 opacity-50">
                  <div className="w-7 h-7 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden">
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-[10px] font-bold">
                      {b.Member?.first_name?.[0]}{b.Member?.last_name?.[0]}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 truncate">{b.Member?.first_name} {b.Member?.last_name}</p>
                    <span className="text-[10px] text-gray-400">{b.ClassSchedule?.title}</span>
                  </div>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">Cancelado</span>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

export default function Classes() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState(null);

  const canManage = user?.role === 'owner' || user?.role === 'superadmin' || user?.role === 'trainer';

  const fetchClasses = useCallback(() => {
    setLoading(true);
    const params = {};
    if (filterType) params.plan_type = filterType;

    api.get('/classes', { params })
      .then(({ data }) => setClasses(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filterType]);

  useEffect(() => { fetchClasses(); }, [fetchClasses]);
  useEffect(() => {
    api.get('/instructors').then(({ data }) => setInstructors(data)).catch(() => {});
  }, []);

  const handleEdit = (cls) => {
    setEditingClass(cls);
    setShowForm(true);
  };

  const handleDelete = async (cls) => {
    if (!window.confirm(`¿Desactivar la clase "${cls.title}"?`)) return;
    try {
      await api.delete(`/classes/${cls.id}`);
      fetchClasses();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    setEditingClass(null);
    fetchClasses();
  };

  // Group by day of week
  const byDay = {};
  classes.forEach(c => {
    const day = c.day_of_week ?? -1;
    if (!byDay[day]) byDay[day] = [];
    byDay[day].push(c);
  });

  // Sort days 1-6, 0 (Mon-Sat, Sun)
  const sortedDays = Object.keys(byDay)
    .map(Number)
    .sort((a, b) => {
      const aOrder = a === 0 ? 7 : a;
      const bOrder = b === 0 ? 7 : b;
      return aOrder - bOrder;
    });

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Horarios de Clases</h1>
          <p className="text-gray-500">{classes.length} clases programadas</p>
        </div>
        {canManage && (
          <button onClick={() => { setEditingClass(null); setShowForm(true); }}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 self-start sm:self-auto">
            <Plus size={18} />
            Nueva Clase
          </button>
        )}
      </div>

      {/* Today's Bookings Panel + Schedule Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Schedule */}
        <div className="lg:col-span-2">
          {/* Filters */}
          <div className="bg-white rounded-xl p-4 shadow-sm mb-4 flex gap-4 items-center">
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 outline-none">
              <option value="">Todos los tipos</option>
              {PLAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          {/* Schedule grid */}
          {loading ? (
            <div className="text-center text-gray-400 py-12">Cargando clases...</div>
          ) : classes.length === 0 ? (
            <div className="bg-white rounded-xl p-12 shadow-sm text-center">
              <CalendarDays className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500">No hay clases programadas</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedDays.map(day => (
                <div key={day} className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="bg-gray-50 px-6 py-3 border-b">
                    <h3 className="font-semibold text-gray-700">{day >= 0 ? DAY_NAMES[day] : 'Fecha específica'}</h3>
                  </div>
                  <div className="divide-y">
                    {byDay[day]
                      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''))
                      .map(cls => {
                        const typeObj = PLAN_TYPES.find(t => t.value === cls.plan_type);

                        return (
                          <div key={cls.id} className="px-4 sm:px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                              <div className="text-sm text-gray-500 w-20 sm:w-24 shrink-0">
                                <Clock size={14} className="inline mr-1" />
                                {cls.start_time?.slice(0, 5)} - {cls.end_time?.slice(0, 5)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${typeObj?.color || 'bg-gray-100 text-gray-600'}`}>
                                    {typeObj?.label || cls.plan_type}
                                  </span>
                                  <span className="text-sm font-medium text-gray-800">{cls.title}</span>
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {cls.Instructor?.name}
                                  <span className="mx-1">&bull;</span>
                                  <Users size={10} className="inline" /> {cls.bookingCount || 0}/{cls.max_capacity}
                                </p>
                              </div>
                            </div>
                            {canManage && (
                              <div className="flex gap-2">
                                <button onClick={() => handleEdit(cls)} title="Editar"
                                  className="text-gray-400 hover:text-blue-600 p-1"><Edit size={16} /></button>
                                <button onClick={() => handleDelete(cls)} title="Desactivar"
                                  className="text-gray-400 hover:text-red-600 p-1"><Trash2 size={16} /></button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Today's Bookings */}
        <div>
          <TodayBookingsPanel />
        </div>
      </div>

      {showForm && (
        <ClassFormModal
          classData={editingClass}
          instructors={instructors}
          onClose={() => { setShowForm(false); setEditingClass(null); }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
