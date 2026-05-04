import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import api from '../../api/client';

export default function TenantList() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTenants = () => {
    setLoading(true);
    api.get('/admin/tenants')
      .then(({ data }) => setTenants(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(fetchTenants, []);

  const handleDeactivate = async (id) => {
    if (!confirm('Desactivar este tenant?')) return;
    await api.delete(`/admin/tenants/${id}`);
    fetchTenants();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Tenants (Gimnasios)</h2>
        <Link
          to="/admin/tenants/setup"
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium"
        >
          <Plus size={16} /> Nuevo Gimnasio
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Cargando...</p>
      ) : tenants.length === 0 ? (
        <p className="text-gray-500">No hay tenants creados.</p>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 text-left">
              <tr>
                <th className="px-6 py-3 font-medium">Nombre</th>
                <th className="px-6 py-3 font-medium">Slug</th>
                <th className="px-6 py-3 font-medium">Color</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                <th className="px-6 py-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tenants.map(t => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">
                    <div className="flex items-center gap-3">
                      {t.logo_url ? (
                        <img src={t.logo_url} alt="" className="w-16 h-16 rounded object-cover" />
                      ) : (
                        <div
                          className="w-8 h-8 rounded flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: t.primary_color }}
                        >
                          {t.name[0]}
                        </div>
                      )}
                      {t.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{t.slug}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded" style={{ backgroundColor: t.primary_color }} />
                      <span className="text-gray-500 text-xs">{t.primary_color}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${t.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {t.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Link to={`/admin/tenants/${t.id}`} className="text-gray-400 hover:text-blue-500">
                        <Edit2 size={16} />
                      </Link>
                      {t.active && (
                        <button onClick={() => handleDeactivate(t.id)} className="text-gray-400 hover:text-red-500">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
