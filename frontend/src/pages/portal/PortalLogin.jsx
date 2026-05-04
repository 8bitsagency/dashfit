import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMemberAuth } from '../../context/MemberAuthContext';
import { useTenant } from '../../context/TenantContext';
import api from '../../api/client';

export default function PortalLogin() {
  const [cedula, setCedula] = useState('');
  const [pin, setPin] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useMemberAuth();
  const { tenant, setTenant } = useTenant();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    api.get('/auth/tenants')
      .then(({ data }) => {
        setTenants(data);
        if (data.length === 1) {
          setTenantId(String(data[0].id));
          setTenant(data[0]);
        } else {
          const preSlug = searchParams.get('tenant');
          if (preSlug) {
            const match = data.find(t => t.slug === preSlug);
            if (match) {
              setTenantId(String(match.id));
              setTenant(match);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const selectedTenant = tenants.find(t => String(t.id) === tenantId);

  useEffect(() => {
    if (selectedTenant) setTenant(selectedTenant);
  }, [selectedTenant]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(cedula, pin, tenantId);
      navigate('/app');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          {selectedTenant?.logo_url ? (
            <img src={selectedTenant.logo_url} alt={selectedTenant.name} className="h-24 mx-auto mb-2" />
          ) : (
            <h1 className="text-4xl font-bold text-primary-400">DashFit</h1>
          )}
          <p className="text-gray-500 text-sm mt-2">
            {selectedTenant?.name || 'Portal del Alumno'} - Portal del Alumno
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-300 text-sm px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          {tenants.length > 1 && (
            <div>
              <label className="block text-xs text-gray-400 uppercase tracking-wide mb-2">Gimnasio</label>
              <select
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500 transition-colors"
                required
              >
                <option value="">Seleccione un gimnasio</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-2">Cédula</label>
            <input
              type="text"
              inputMode="numeric"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              placeholder="Ej: 4319706"
              className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-primary-500 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-2">PIN</label>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              maxLength={8}
              className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-primary-500 transition-colors"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 hover:bg-primary-500 disabled:bg-primary-800 text-white font-bold py-3 rounded-xl transition-colors"
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-600 mt-8">
          Tu PIN es los últimos 4 dígitos de tu cédula.
          <br />
          Si tienes problemas, contacta a recepción.
        </p>
      </div>
    </div>
  );
}
