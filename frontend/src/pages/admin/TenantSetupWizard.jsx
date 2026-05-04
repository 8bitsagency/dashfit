import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, Building2, UserCog, Users, ClipboardList, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';

const STEPS = [
  { icon: Building2, label: 'Gimnasio' },
  { icon: UserCog, label: 'Propietario' },
  { icon: Users, label: 'Personal' },
  { icon: ClipboardList, label: 'Planes' },
  { icon: CheckCircle2, label: 'Confirmar' },
];

const DEFAULT_PLANS = [
  { name: 'Musculación', price: 150000, duration_days: 30, description: 'Acceso a sala de musculación' },
  { name: 'Funcional', price: 200000, duration_days: 30, description: 'Clases de entrenamiento funcional' },
  { name: 'Full (Musculación + Funcional)', price: 250000, duration_days: 30, description: 'Acceso completo' },
];

function InputField({ label, required, ...props }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
        required={required}
        {...props}
      />
    </div>
  );
}

export default function TenantSetupWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Step 1: Gym data
  const [tenant, setTenant] = useState({
    name: '', slug: '', primary_color: '#22c55e', secondary_color: '#16a34a',
    address: '', phone: '', email: '',
  });

  // Step 2: Owner
  const [owner, setOwner] = useState({
    username: '', password: '', full_name: '', email: '', cedula: '', phone: '',
  });

  // Step 3: Staff
  const [staff, setStaff] = useState([]);

  // Step 4: Plans
  const [plans, setPlans] = useState([]);

  const handleTenantChange = (e) => {
    const { name, value } = e.target;
    setTenant(t => ({ ...t, [name]: value }));
  };

  const handleSlugify = () => {
    if (!tenant.slug && tenant.name) {
      setTenant(t => ({
        ...t,
        slug: t.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      }));
    }
  };

  const handleOwnerChange = (e) => {
    const { name, value } = e.target;
    setOwner(o => ({ ...o, [name]: value }));
  };

  const addStaff = () => {
    setStaff(s => [...s, { username: '', password: '', full_name: '', role: 'receptionist', cedula: '', phone: '' }]);
  };

  const updateStaff = (idx, field, value) => {
    setStaff(s => s.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const removeStaff = (idx) => {
    setStaff(s => s.filter((_, i) => i !== idx));
  };

  const addPlan = () => {
    setPlans(p => [...p, { name: '', price: '', duration_days: 30, description: '' }]);
  };

  const updatePlan = (idx, field, value) => {
    setPlans(p => p.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const removePlan = (idx) => {
    setPlans(p => p.filter((_, i) => i !== idx));
  };

  const loadDefaultPlans = () => {
    setPlans(DEFAULT_PLANS.map(p => ({ ...p })));
  };

  const canNext = () => {
    if (step === 0) return tenant.name && tenant.slug;
    if (step === 1) return owner.username && owner.password && owner.full_name;
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/admin/tenants/setup', {
        tenant,
        owner,
        staff: staff.filter(s => s.username && s.full_name && s.password),
        plans: plans.filter(p => p.name && p.price && p.duration_days),
      });
      setResult(data);
      setStep(5); // success step
    } catch (err) {
      setError(err.response?.data?.error || 'Error al crear gimnasio');
    } finally {
      setLoading(false);
    }
  };

  const formatGs = (n) => {
    if (!n) return 'Gs. 0';
    return 'Gs. ' + parseInt(n).toLocaleString('es-PY');
  };

  // Success screen
  if (step === 5 && result) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="text-green-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gimnasio Creado</h2>
          <p className="text-gray-500 mb-6">El gimnasio <strong>{result.tenant.name}</strong> fue creado exitosamente.</p>

          <div className="bg-gray-50 rounded-lg p-5 text-left mb-6 space-y-4">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Base de Datos</p>
              <p className="text-sm font-mono text-gray-800">{result.database}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Propietario</p>
              <p className="text-sm text-gray-800">
                <strong>{result.owner.full_name}</strong> — usuario: <code className="bg-gray-200 px-1 rounded">{result.owner.username}</code>
              </p>
            </div>
            {result.staff.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Personal ({result.staff.length})</p>
                {result.staff.map(s => (
                  <p key={s.id} className="text-sm text-gray-800">
                    {s.full_name} ({s.role}) — <code className="bg-gray-200 px-1 rounded">{s.username}</code>
                  </p>
                ))}
              </div>
            )}
            {result.plans.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Planes ({result.plans.length})</p>
                {result.plans.map(p => (
                  <p key={p.id} className="text-sm text-gray-800">
                    {p.name} — {formatGs(p.price)} / {p.duration_days} días
                  </p>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => navigate('/admin')}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium"
          >
            Volver a Tenants
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/admin')} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold text-gray-800">Nuevo Gimnasio</h2>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const isActive = i === step;
          const isDone = i < step;
          return (
            <div key={i} className="flex items-center flex-1">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium w-full
                ${isActive ? 'bg-primary-50 text-primary-700 border border-primary-200' :
                  isDone ? 'bg-green-50 text-green-700' : 'text-gray-400'}`}>
                <Icon size={16} />
                <span className="hidden sm:inline">{s.label}</span>
                {isDone && <Check size={14} className="ml-auto" />}
              </div>
              {i < STEPS.length - 1 && <div className={`w-4 h-0.5 mx-1 ${isDone ? 'bg-green-300' : 'bg-gray-200'}`} />}
            </div>
          );
        })}
      </div>

      {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">{error}</div>}

      <div className="bg-white rounded-xl shadow p-6">
        {/* Step 0: Gym data */}
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Datos del Gimnasio</h3>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Nombre" name="name" value={tenant.name} onChange={handleTenantChange} onBlur={handleSlugify} required />
              <InputField label="Slug (URL)" name="slug" value={tenant.slug} onChange={handleTenantChange}
                pattern="[a-z0-9-]+" title="Solo letras minúsculas, números y guiones" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color primario</label>
                <div className="flex items-center gap-2">
                  <input type="color" name="primary_color" value={tenant.primary_color} onChange={handleTenantChange} className="w-10 h-10 rounded cursor-pointer" />
                  <input name="primary_color" value={tenant.primary_color} onChange={handleTenantChange}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color secundario</label>
                <div className="flex items-center gap-2">
                  <input type="color" name="secondary_color" value={tenant.secondary_color} onChange={handleTenantChange} className="w-10 h-10 rounded cursor-pointer" />
                  <input name="secondary_color" value={tenant.secondary_color} onChange={handleTenantChange}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Dirección" name="address" value={tenant.address} onChange={handleTenantChange} />
              <InputField label="Teléfono" name="phone" value={tenant.phone} onChange={handleTenantChange} />
            </div>
            <InputField label="Email" name="email" value={tenant.email} onChange={handleTenantChange} type="email" />
          </div>
        )}

        {/* Step 1: Owner */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Propietario / Administrador</h3>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Nombre completo" name="full_name" value={owner.full_name} onChange={handleOwnerChange} required />
              <InputField label="Cédula" name="cedula" value={owner.cedula} onChange={handleOwnerChange} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Usuario" name="username" value={owner.username} onChange={handleOwnerChange} required />
              <InputField label="Contraseña" name="password" value={owner.password} onChange={handleOwnerChange} type="password" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Email" name="email" value={owner.email} onChange={handleOwnerChange} type="email" />
              <InputField label="Teléfono" name="phone" value={owner.phone} onChange={handleOwnerChange} />
            </div>
          </div>
        )}

        {/* Step 2: Staff */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Personal</h3>
              <button onClick={addStaff} className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium">
                <Plus size={16} /> Agregar
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-2">Agregue recepcionistas y entrenadores. Puede saltar este paso.</p>

            {staff.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Users size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">Sin personal agregado</p>
              </div>
            ) : (
              <div className="space-y-4">
                {staff.map((s, i) => (
                  <div key={i} className="border border-gray-200 rounded-lg p-4 relative">
                    <button onClick={() => removeStaff(i)} className="absolute top-3 right-3 text-gray-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <InputField label="Nombre completo" value={s.full_name} onChange={e => updateStaff(i, 'full_name', e.target.value)} required />
                      <InputField label="Usuario" value={s.username} onChange={e => updateStaff(i, 'username', e.target.value)} required />
                      <InputField label="Contraseña" value={s.password} onChange={e => updateStaff(i, 'password', e.target.value)} type="password" required />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                        <select value={s.role} onChange={e => updateStaff(i, 'role', e.target.value)}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none">
                          <option value="receptionist">Recepcionista</option>
                          <option value="trainer">Entrenador</option>
                        </select>
                      </div>
                      <InputField label="Cédula" value={s.cedula} onChange={e => updateStaff(i, 'cedula', e.target.value)} />
                      <InputField label="Teléfono" value={s.phone || ''} onChange={e => updateStaff(i, 'phone', e.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Plans */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Planes</h3>
              <div className="flex items-center gap-2">
                {plans.length === 0 && (
                  <button onClick={loadDefaultPlans} className="text-sm text-gray-500 hover:text-gray-700 font-medium">
                    Cargar predeterminados
                  </button>
                )}
                <button onClick={addPlan} className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium">
                  <Plus size={16} /> Agregar
                </button>
              </div>
            </div>

            {plans.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <ClipboardList size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">Sin planes agregados</p>
                <button onClick={loadDefaultPlans} className="mt-2 text-sm text-primary-600 hover:text-primary-700 font-medium">
                  Cargar planes predeterminados
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {plans.map((p, i) => (
                  <div key={i} className="border border-gray-200 rounded-lg p-4 relative">
                    <button onClick={() => removePlan(i)} className="absolute top-3 right-3 text-gray-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <InputField label="Nombre" value={p.name} onChange={e => updatePlan(i, 'name', e.target.value)} required />
                      <InputField label="Precio (Gs)" value={p.price} onChange={e => updatePlan(i, 'price', e.target.value)} type="number" required />
                      <InputField label="Duración (días)" value={p.duration_days} onChange={e => updatePlan(i, 'duration_days', e.target.value)} type="number" required />
                    </div>
                    <InputField label="Descripción" value={p.description} onChange={e => updatePlan(i, 'description', e.target.value)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Summary */}
        {step === 4 && (
          <div className="space-y-5">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Resumen</h3>

            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Gimnasio</p>
              <p className="font-medium text-gray-800">{tenant.name}</p>
              <p className="text-sm text-gray-500">slug: {tenant.slug} | {tenant.email || 'Sin email'}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: tenant.primary_color }} />
                <span className="text-xs text-gray-500">{tenant.primary_color}</span>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Propietario</p>
              <p className="font-medium text-gray-800">{owner.full_name}</p>
              <p className="text-sm text-gray-500">usuario: {owner.username} | {owner.email || 'Sin email'}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Personal ({staff.filter(s => s.username && s.full_name).length})</p>
              {staff.filter(s => s.username && s.full_name).length === 0 ? (
                <p className="text-sm text-gray-400">Sin personal</p>
              ) : staff.filter(s => s.username && s.full_name).map((s, i) => (
                <p key={i} className="text-sm text-gray-800">
                  {s.full_name} — <span className="text-gray-500">{s.role === 'trainer' ? 'Entrenador' : 'Recepcionista'}</span> (usuario: {s.username})
                </p>
              ))}
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Planes ({plans.filter(p => p.name && p.price).length})</p>
              {plans.filter(p => p.name && p.price).length === 0 ? (
                <p className="text-sm text-gray-400">Sin planes</p>
              ) : plans.filter(p => p.name && p.price).map((p, i) => (
                <p key={i} className="text-sm text-gray-800">
                  {p.name} — {formatGs(p.price)} / {p.duration_days} días
                </p>
              ))}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                Se creará una base de datos independiente <code className="bg-blue-100 px-1 rounded">dashfit_{tenant.slug.replace(/-/g, '_')}</code> para este gimnasio.
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between items-center mt-8 pt-4 border-t">
          <button
            onClick={() => setStep(s => s - 1)}
            disabled={step === 0}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 disabled:opacity-30"
          >
            <ArrowLeft size={16} /> Anterior
          </button>

          {step < 4 ? (
            <button
              onClick={() => { setError(''); setStep(s => s + 1); }}
              disabled={!canNext()}
              className="flex items-center gap-1 bg-primary-600 text-white px-5 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 text-sm font-medium"
            >
              Siguiente <ArrowRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-1 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
            >
              {loading ? 'Creando...' : 'Crear Gimnasio'}
              {!loading && <CheckCircle2 size={16} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
