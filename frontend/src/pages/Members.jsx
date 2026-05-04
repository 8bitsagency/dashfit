import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Edit, UserX, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import api from '../api/client';
import MemberForm from '../components/members/MemberForm';
import MemberDetail from '../components/members/MemberDetail';

export default function Members() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [viewingMember, setViewingMember] = useState(null);

  const fetchMembers = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15 };
    if (search) params.search = search;
    if (status) params.status = status;

    api.get('/members', { params })
      .then(({ data }) => {
        setMembers(data.members);
        setTotalPages(data.totalPages);
        setTotal(data.total);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, search, status]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchMembers();
  };

  const handleCreate = () => {
    setEditingMember(null);
    setShowForm(true);
  };

  const handleEdit = (member) => {
    setEditingMember(member);
    setShowForm(true);
  };

  const handleView = async (member) => {
    try {
      const { data } = await api.get(`/members/${member.id}`);
      setViewingMember(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeactivate = async (member) => {
    if (!window.confirm(`¿Desactivar a ${member.first_name} ${member.last_name}?`)) return;
    try {
      await api.delete(`/members/${member.id}`);
      fetchMembers();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    setEditingMember(null);
    fetchMembers();
  };

  const statusBadge = (s) => {
    const styles = {
      active: 'bg-primary-100 text-primary-700',
      inactive: 'bg-gray-100 text-gray-600',
      suspended: 'bg-red-100 text-red-700',
    };
    const labels = { active: 'Activo', inactive: 'Inactivo', suspended: 'Suspendido' };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[s] || ''}`}>
        {labels[s] || s}
      </span>
    );
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Miembros</h1>
          <p className="text-gray-500">{total} registrados</p>
        </div>
        <button onClick={handleCreate}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 self-start sm:self-auto">
          <Plus size={18} />
          Nuevo Miembro
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm mb-6 flex gap-4 items-center flex-wrap">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar por nombre, cédula o código..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            />
          </div>
          <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700">
            Buscar
          </button>
        </form>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 outline-none"
        >
          <option value="">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="suspended">Suspendidos</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Código</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Nombre</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Cédula</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Celular</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Estado</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">Cargando...</td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">No se encontraron miembros</td></tr>
            ) : (
              members.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-mono">{m.code || m.id}</td>
                  <td className="px-6 py-4 text-sm font-medium">{m.first_name} {m.last_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{m.cedula || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{m.cell_phone || m.phone || '-'}</td>
                  <td className="px-6 py-4">{statusBadge(m.status)}</td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button onClick={() => handleView(m)} title="Ver detalle"
                        className="text-gray-500 hover:text-primary-600 p-1"><Eye size={16} /></button>
                      <button onClick={() => handleEdit(m)} title="Editar"
                        className="text-gray-500 hover:text-blue-600 p-1"><Edit size={16} /></button>
                      <button onClick={() => handleDeactivate(m)} title="Desactivar"
                        className="text-gray-500 hover:text-red-600 p-1"><UserX size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-3 border-t">
            <p className="text-sm text-gray-500">Página {page} de {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-30"><ChevronLeft size={20} /></button>
              <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-30"><ChevronRight size={20} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Member Form Modal */}
      {showForm && (
        <MemberForm
          member={editingMember}
          onClose={() => { setShowForm(false); setEditingMember(null); }}
          onSaved={handleSaved}
        />
      )}

      {/* Member Detail Modal */}
      {viewingMember && (
        <MemberDetail
          member={viewingMember}
          onClose={() => setViewingMember(null)}
          onEdit={() => { setEditingMember(viewingMember); setViewingMember(null); setShowForm(true); }}
        />
      )}
    </div>
  );
}
