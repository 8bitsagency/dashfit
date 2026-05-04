import { useState, useEffect } from 'react';
import { Plus, Edit2, X, Save, Search, Key, UserX, UserCheck } from 'lucide-react';
import api from '../api/client';
import { formatGs, formatDate } from '../utils/format';
import { getRoleLabel } from '../utils/permissions';

const emptyForm = {
  full_name: '', username: '', password: '', role: 'trainer',
  phone: '', email: '', cedula: '',
  hire_date: '', salary: '', work_schedule: '', notes: '',
  specialization: '', commission_pct: '',
};

const roleBadge = (role) => {
  const styles = {
    owner: 'bg-purple-100 text-purple-700',
    trainer: 'bg-blue-100 text-blue-700',
    receptionist: 'bg-primary-100 text-primary-700',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[role] || 'bg-gray-100 text-gray-700'}`}>
      {getRoleLabel(role)}
    </span>
  );
};

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(null); // staff id for password reset
  const [newPassword, setNewPassword] = useState('');

  const fetchStaff = () => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (filterRole) params.role = filterRole;
    api.get('/staff', { params })
      .then(({ data }) => setStaff(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(fetchStaff, []);

  const handleSearch = () => fetchStaff();

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setError('');
    setShowForm(true);
  };

  const openEdit = (s) => {
    setEditId(s.id);
    setForm({
      full_name: s.full_name || '',
      username: s.username || '',
      password: '',
      role: s.role,
      phone: s.phone || '',
      email: s.email || '',
      cedula: s.cedula || '',
      hire_date: s.hire_date || '',
      salary: s.salary ? String(parseInt(s.salary)) : '',
      work_schedule: s.work_schedule || '',
      notes: s.notes || '',
      specialization: s.InstructorProfile?.specialization || '',
      commission_pct: s.InstructorProfile?.commission_pct ? String(s.InstructorProfile.commission_pct) : '',
    });
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name,
        phone: form.phone || null,
        email: form.email || null,
        cedula: form.cedula || null,
        hire_date: form.hire_date || null,
        salary: form.salary ? parseInt(form.salary) : 0,
        work_schedule: form.work_schedule || null,
        notes: form.notes || null,
        specialization: form.specialization || null,
        commission_pct: form.commission_pct ? parseFloat(form.commission_pct) : 0,
      };

      if (editId) {
        await api.put(`/staff/${editId}`, payload);
      } else {
        await api.post('/staff', {
          ...payload,
          username: form.username,
          password: form.password,
          role: form.role,
        });
      }
      setShowForm(false);
      fetchStaff();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (s) => {
    if (s.active) {
      if (!window.confirm(`¿Desactivar a ${s.full_name}?`)) return;
      await api.delete(`/staff/${s.id}`);
    } else {
      await api.put(`/staff/${s.id}`, { ...s, active: true });
    }
    fetchStaff();
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 4) return;
    try {
      await api.post(`/staff/${showPassword}/reset-password`, { new_password: newPassword });
      setShowPassword(null);
      setNewPassword('');
    } catch (err) {
      console.error(err);
    }
  };

  const activeStaff = staff.filter(s => s.active !== false);
  const trainers = activeStaff.filter(s => s.role === 'trainer');
  const receptionists = activeStaff.filter(s => s.role === 'receptionist');

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Personal</h1>
          <p className="text-gray-500">
            {activeStaff.length} empleados &middot; {trainers.length} entrenadores &middot; {receptionists.length} recepcionistas
          </p>
        </div>
        <button onClick={openCreate}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2 self-start sm:self-auto">
          <Plus size={18} /> Nuevo Empleado
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm mb-6 flex gap-4 items-end flex-wrap">
        <div className="flex-1 min-w-0">
          <label className="block text-xs text-gray-500 mb-1">Buscar</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Nombre del empleado..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Rol</label>
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none">
            <option value="">Todos</option>
            <option value="trainer">Entrenadores</option>
            <option value="receptionist">Recepcionistas</option>
          </select>
        </div>
        <button onClick={handleSearch}
          className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700 text-sm">
          Buscar
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Nombre</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Rol</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Teléfono</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Horario</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Salario</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Ingreso</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-400">Cargando...</td></tr>
            ) : staff.length === 0 ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-400">No hay empleados registrados</td></tr>
            ) : staff.map(s => (
              <tr key={s.id} className={`hover:bg-gray-50 ${!s.active ? 'opacity-50' : ''}`}>
                <td className="px-6 py-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{s.full_name}</p>
                    <p className="text-xs text-gray-400">
                      @{s.username}
                      {s.InstructorProfile?.specialization && ` · ${s.InstructorProfile.specialization}`}
                    </p>
                  </div>
                </td>
                <td className="px-6 py-4">{roleBadge(s.role)}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{s.phone || '-'}</td>
                <td className="px-6 py-4 text-sm text-gray-500 max-w-[200px] truncate">{s.work_schedule || '-'}</td>
                <td className="px-6 py-4 text-sm text-right font-medium">
                  {s.salary && parseInt(s.salary) > 0 ? formatGs(s.salary) : '-'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">{s.hire_date ? formatDate(s.hire_date) : '-'}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {s.role !== 'owner' && (
                      <>
                        <button onClick={() => openEdit(s)} className="text-gray-400 hover:text-blue-500 p-1" title="Editar">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => { setShowPassword(s.id); setNewPassword(''); }} className="text-gray-400 hover:text-amber-500 p-1" title="Cambiar contraseña">
                          <Key size={16} />
                        </button>
                        <button onClick={() => handleToggleActive(s)} className={`p-1 ${s.active ? 'text-gray-400 hover:text-red-500' : 'text-gray-400 hover:text-green-500'}`} title={s.active ? 'Desactivar' : 'Activar'}>
                          {s.active ? <UserX size={16} /> : <UserCheck size={16} />}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl sticky top-0">
              <h2 className="text-lg font-bold">{editId ? 'Editar Empleado' : 'Nuevo Empleado'}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

              {/* Datos personales */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Datos Personales</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
                    <input value={form.full_name} onChange={(e) => setForm(f => ({ ...f, full_name: e.target.value }))} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cédula</label>
                    <input value={form.cedula} onChange={(e) => setForm(f => ({ ...f, cedula: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                    <input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                </div>
              </div>

              {/* Cuenta de sistema */}
              {editId && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Cuenta del Sistema</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Usuario</label>
                      <input value={form.username} disabled
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                      <input value={getRoleLabel(staff.find(s => s.id === editId)?.role)} disabled
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500" />
                    </div>
                  </div>
                </div>
              )}
              {!editId && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Cuenta del Sistema</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Usuario *</label>
                      <input value={form.username} onChange={(e) => setForm(f => ({ ...f, username: e.target.value }))} required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña *</label>
                      <input type="password" value={form.password} onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))} required minLength={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Rol *</label>
                      <select value={form.role} onChange={(e) => setForm(f => ({ ...f, role: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
                        <option value="trainer">Entrenador</option>
                        <option value="receptionist">Recepcionista</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Datos laborales */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Datos Laborales</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de ingreso</label>
                    <input type="date" value={form.hire_date} onChange={(e) => setForm(f => ({ ...f, hire_date: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Salario (Gs)</label>
                    <input type="number" value={form.salary} onChange={(e) => setForm(f => ({ ...f, salary: e.target.value }))} min="0"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Horario / Turno</label>
                    <input value={form.work_schedule} onChange={(e) => setForm(f => ({ ...f, work_schedule: e.target.value }))}
                      placeholder="Ej: Lunes a Viernes 08:00-17:00"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
                    <textarea value={form.notes} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none" />
                  </div>
                </div>
              </div>

              {/* Perfil instructor */}
              {(form.role === 'trainer' || (editId && staff.find(s => s.id === editId)?.role === 'trainer')) && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Perfil de Instructor</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Especialización</label>
                      <input value={form.specialization} onChange={(e) => setForm(f => ({ ...f, specialization: e.target.value }))}
                        placeholder="Ej: Personalizado, Calistenia"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Comisión %</label>
                      <input type="number" value={form.commission_pct} onChange={(e) => setForm(f => ({ ...f, commission_pct: e.target.value }))}
                        min="0" max="100" step="0.5"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" disabled={saving}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2">
                  <Save size={18} /> {saving ? 'Guardando...' : (editId ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {showPassword && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
              <h2 className="text-lg font-bold">Cambiar Contraseña</h2>
              <button onClick={() => setShowPassword(null)} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-500">
                {staff.find(s => s.id === showPassword)?.full_name}
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nueva contraseña</label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={4}
                  placeholder="Mínimo 4 caracteres"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowPassword(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button onClick={handleResetPassword} disabled={newPassword.length < 4}
                  className="px-6 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 flex items-center gap-2">
                  <Key size={16} /> Cambiar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
