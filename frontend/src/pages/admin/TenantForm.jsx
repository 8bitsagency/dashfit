import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import api from '../../api/client';

export default function TenantForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: '', slug: '', primary_color: '#22c55e', secondary_color: '#16a34a',
    address: '', phone: '', email: '', active: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [logoFile, setLogoFile] = useState(null);

  useEffect(() => {
    if (isEdit) {
      api.get('/admin/tenants').then(({ data }) => {
        const tenant = data.find(t => t.id === parseInt(id));
        if (tenant) setForm(tenant);
      });
    }
  }, [id]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSlugify = () => {
    if (!form.slug && form.name) {
      setForm(f => ({
        ...f,
        slug: f.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let tenantId = id;
      if (isEdit) {
        await api.put(`/admin/tenants/${id}`, form);
      } else {
        const { data } = await api.post('/admin/tenants', form);
        tenantId = data.id;
      }

      // Upload logo if selected
      if (logoFile && tenantId) {
        const formData = new FormData();
        formData.append('logo', logoFile);
        await api.post(`/admin/tenants/${tenantId}/logo`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/admin')} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold text-gray-800">
          {isEdit ? 'Editar Tenant' : 'Nuevo Tenant'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 max-w-2xl space-y-5">
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
            <input
              name="name" value={form.name} onChange={handleChange} onBlur={handleSlugify}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slug (URL)</label>
            <input
              name="slug" value={form.slug} onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              pattern="[a-z0-9-]+" title="Solo letras minúsculas, números y guiones"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Color primario</label>
            <div className="flex items-center gap-2">
              <input type="color" name="primary_color" value={form.primary_color} onChange={handleChange} className="w-10 h-10 rounded cursor-pointer" />
              <input name="primary_color" value={form.primary_color} onChange={handleChange} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Color secundario</label>
            <div className="flex items-center gap-2">
              <input type="color" name="secondary_color" value={form.secondary_color} onChange={handleChange} className="w-10 h-10 rounded cursor-pointer" />
              <input name="secondary_color" value={form.secondary_color} onChange={handleChange} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
          <div className="flex items-center gap-4">
            {form.logo_url && (
              <img src={form.logo_url} alt="Logo" className="h-20 rounded" />
            )}
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg cursor-pointer hover:bg-gray-200 text-sm">
              <Upload size={16} />
              {logoFile ? logoFile.name : 'Subir logo'}
              <input type="file" accept="image/*" onChange={e => setLogoFile(e.target.files[0])} className="hidden" />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
            <input name="address" value={form.address || ''} onChange={handleChange} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
            <input name="phone" value={form.phone || ''} onChange={handleChange} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input name="email" value={form.email || ''} onChange={handleChange} type="email" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
        </div>

        {isEdit && (
          <div className="flex items-center gap-2">
            <input type="checkbox" name="active" checked={form.active} onChange={handleChange} className="w-4 h-4 text-primary-600" />
            <label className="text-sm text-gray-700">Activo</label>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={() => navigate('/admin')} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 text-sm font-medium"
          >
            {loading ? 'Guardando...' : (isEdit ? 'Actualizar' : 'Crear Tenant')}
          </button>
        </div>
      </form>
    </div>
  );
}
