import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Edit, Trash2, Eye, ChevronLeft, ChevronRight, Dumbbell } from 'lucide-react';
import api from '../api/client';
import RoutineForm from '../components/routines/RoutineForm';
import RoutineDetail from '../components/routines/RoutineDetail';

export default function Routines() {
  const [routines, setRoutines] = useState([]);
  const [members, setMembers] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterMember, setFilterMember] = useState('');
  const [filterInstructor, setFilterInstructor] = useState('');
  const [filterActive, setFilterActive] = useState('true');
  const [search, setSearch] = useState('');

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [viewingRoutine, setViewingRoutine] = useState(null);
  const [selectedMemberForNew, setSelectedMemberForNew] = useState(null);

  const fetchRoutines = useCallback(() => {
    setLoading(true);
    const params = {};
    if (filterMember) params.member_id = filterMember;
    if (filterInstructor) params.instructor_id = filterInstructor;
    if (filterActive) params.active = filterActive;

    api.get('/routines', { params })
      .then(({ data }) => setRoutines(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filterMember, filterInstructor, filterActive]);

  useEffect(() => { fetchRoutines(); }, [fetchRoutines]);

  useEffect(() => {
    api.get('/members?status=active&limit=200').then(({ data }) => setMembers(data.members || [])).catch(() => {});
    api.get('/instructors').then(({ data }) => setInstructors(data)).catch(() => {});
  }, []);

  const handleCreate = (member = null) => {
    setEditingRoutine(null);
    setSelectedMemberForNew(member);
    setShowForm(true);
  };

  const handleEdit = async (routine) => {
    try {
      const { data } = await api.get(`/routines/${routine.id}`);
      setEditingRoutine(data);
      setSelectedMemberForNew(null);
      setShowForm(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleView = async (routine) => {
    try {
      const { data } = await api.get(`/routines/${routine.id}`);
      setViewingRoutine(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeactivate = async (routine) => {
    if (!window.confirm(`¿Desactivar la rutina "${routine.name}" de ${routine.Member?.first_name}?`)) return;
    try {
      await api.delete(`/routines/${routine.id}`);
      fetchRoutines();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    setEditingRoutine(null);
    setSelectedMemberForNew(null);
    fetchRoutines();
  };

  // Group routines by member
  const grouped = {};
  const filtered = search
    ? routines.filter(r => {
        const memberName = `${r.Member?.first_name || ''} ${r.Member?.last_name || ''}`.toLowerCase();
        return memberName.includes(search.toLowerCase()) || r.name.toLowerCase().includes(search.toLowerCase());
      })
    : routines;

  filtered.forEach(r => {
    const memberId = r.member_id;
    if (!grouped[memberId]) {
      grouped[memberId] = {
        member: r.Member,
        instructor: r.Instructor,
        routines: [],
      };
    }
    grouped[memberId].routines.push(r);
  });

  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Rutinas de Entrenamiento</h1>
          <p className="text-gray-500">{routines.length} rutinas — {Object.keys(grouped).length} miembros</p>
        </div>
        <button onClick={() => handleCreate()}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 self-start sm:self-auto">
          <Plus size={18} />
          Nueva Rutina
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm mb-6 flex gap-4 items-center flex-wrap">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por miembro o rutina..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          />
        </div>
        <select value={filterInstructor} onChange={(e) => setFilterInstructor(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 outline-none">
          <option value="">Todos los instructores</option>
          {instructors.map(i => (
            <option key={i.id} value={i.id}>{i.name}</option>
          ))}
        </select>
        <select value={filterActive} onChange={(e) => setFilterActive(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 outline-none">
          <option value="true">Activas</option>
          <option value="false">Inactivas</option>
          <option value="">Todas</option>
        </select>
      </div>

      {/* Routines grouped by member */}
      {loading ? (
        <div className="text-center text-gray-400 py-12">Cargando rutinas...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="bg-white rounded-xl p-12 shadow-sm text-center">
          <Dumbbell className="mx-auto text-gray-300 mb-4" size={48} />
          <p className="text-gray-500 mb-2">No hay rutinas registradas</p>
          <p className="text-sm text-gray-400">Crea una rutina para un miembro con plan personalizado</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([memberId, { member, instructor, routines: memberRoutines }]) => (
            <div key={memberId} className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Member header */}
              <div className="bg-gray-50 px-4 sm:px-6 py-3 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-3">
                  {member?.photo_url ? (
                    <img src={member.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-sm">
                      {member?.first_name?.[0]}{member?.last_name?.[0]}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-gray-800">{member?.first_name} {member?.last_name}</p>
                    <p className="text-xs text-gray-400">
                      Instructor: {instructor?.name || '-'}
                      <span className="mx-2">•</span>
                      {memberRoutines.length} rutinas
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleCreate(member)}
                  className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                >
                  <Plus size={14} />
                  Agregar rutina
                </button>
              </div>

              {/* Routines list */}
              <div className="divide-y">
                {memberRoutines
                  .sort((a, b) => a.order - b.order)
                  .map((routine, idx) => {
                    const letter = LETTERS[routine.order - 1] || LETTERS[idx] || '?';
                    const expiresIn = routine.expires_at
                      ? Math.ceil((new Date(routine.expires_at) - new Date()) / (1000 * 60 * 60 * 24))
                      : null;

                    return (
                      <div key={routine.id} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                        <div className="flex items-center gap-4">
                          <div className="w-9 h-9 bg-gray-800 text-white rounded-lg flex items-center justify-center font-bold text-sm">
                            {letter}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-800">{routine.name}</p>
                            <p className="text-xs text-gray-400">
                              {routine.exerciseCount} ejercicios
                              {expiresIn !== null && (
                                <span className={`ml-2 ${expiresIn <= 5 ? 'text-red-500' : expiresIn <= 10 ? 'text-orange-500' : 'text-gray-400'}`}>
                                  • {expiresIn > 0 ? `Expira en ${expiresIn} días` : 'Expirada'}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleView(routine)} title="Ver detalle"
                            className="text-gray-400 hover:text-primary-600 p-1"><Eye size={16} /></button>
                          <button onClick={() => handleEdit(routine)} title="Editar"
                            className="text-gray-400 hover:text-blue-600 p-1"><Edit size={16} /></button>
                          <button onClick={() => handleDeactivate(routine)} title="Desactivar"
                            className="text-gray-400 hover:text-red-600 p-1"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <RoutineForm
          routine={editingRoutine}
          preselectedMember={selectedMemberForNew}
          members={members}
          instructors={instructors}
          onClose={() => { setShowForm(false); setEditingRoutine(null); setSelectedMemberForNew(null); }}
          onSaved={handleSaved}
        />
      )}

      {/* Detail Modal */}
      {viewingRoutine && (
        <RoutineDetail
          routine={viewingRoutine}
          onClose={() => setViewingRoutine(null)}
          onEdit={() => { setEditingRoutine(viewingRoutine); setViewingRoutine(null); setShowForm(true); }}
        />
      )}
    </div>
  );
}
