import { useState, useEffect } from 'react';
import { Save, Upload, ExternalLink, Eye, EyeOff, Tag, Loader2 } from 'lucide-react';
import api from '../api/client';
import { useTenant } from '../context/TenantContext';
import { formatGs } from '../utils/format';

export default function Settings() {
  const { tenant } = useTenant();

  // Landing settings
  const [landing, setLanding] = useState({ landing_tagline: '', landing_description: '', hero_image_url: '', hero_cta_text: '', slug: '' });
  const [savingLanding, setSavingLanding] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);

  // Plans for landing config
  const [plans, setPlans] = useState([]);
  const [savingPlanId, setSavingPlanId] = useState(null);

  useEffect(() => {
    api.get('/settings/landing')
      .then(({ data }) => setLanding({
        landing_tagline: data.landing_tagline || '',
        landing_description: data.landing_description || '',
        hero_image_url: data.hero_image_url || '',
        hero_cta_text: data.hero_cta_text || '',
        slug: data.slug || tenant?.slug || '',
      }))
      .catch(console.error);

    api.get('/plans/all')
      .then(({ data }) => setPlans(data))
      .catch(console.error);
  }, []);

  const handleSaveLanding = async () => {
    setSavingLanding(true);
    try {
      await api.put('/settings/landing', {
        landing_tagline: landing.landing_tagline || null,
        landing_description: landing.landing_description || null,
        hero_cta_text: landing.hero_cta_text || null,
      });
    } catch (err) {
      alert(err.response?.data?.error || 'Error al guardar');
    } finally {
      setSavingLanding(false);
    }
  };

  const handleHeroUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const formData = new FormData();
      formData.append('hero', file);
      const { data } = await api.post('/uploads/hero', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLanding(prev => ({ ...prev, hero_image_url: data.url }));
    } catch (err) {
      alert(err.response?.data?.error || 'Error al subir imagen');
    } finally {
      setUploadingHero(false);
    }
  };

  const handlePlanToggle = async (plan, field, value) => {
    setSavingPlanId(plan.id);
    try {
      await api.put(`/plans/${plan.id}`, { [field]: value });
      setPlans(prev => prev.map(p => p.id === plan.id ? { ...p, [field]: value } : p));
    } catch (err) {
      console.error(err);
    } finally {
      setSavingPlanId(null);
    }
  };

  const handlePlanPromo = async (plan, promoPrice, promoLabel) => {
    setSavingPlanId(plan.id);
    try {
      await api.put(`/plans/${plan.id}`, {
        promo_price: promoPrice ? parseInt(promoPrice) : null,
        promo_label: promoLabel || null,
      });
      setPlans(prev => prev.map(p => p.id === plan.id ? { ...p, promo_price: promoPrice ? parseInt(promoPrice) : null, promo_label: promoLabel || null } : p));
    } catch (err) {
      console.error(err);
    } finally {
      setSavingPlanId(null);
    }
  };

  const slug = landing.slug || tenant?.slug;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">Configuración</h1>

      {/* Landing Page Settings */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-gray-800">Página de Landing</h2>
          {slug && (
            <a
              href={`/gym/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              <ExternalLink size={16} /> Ver mi landing
            </a>
          )}
        </div>

        {/* Hero Image */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Imagen Hero</label>
          {landing.hero_image_url && (
            <div className="mb-3 rounded-xl overflow-hidden border border-gray-200" style={{ maxHeight: '200px' }}>
              <img src={landing.hero_image_url} alt="Hero" className="w-full h-48 object-cover" />
            </div>
          )}
          <label className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg cursor-pointer hover:bg-gray-200 text-sm">
            {uploadingHero ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {uploadingHero ? 'Subiendo...' : 'Subir imagen'}
            <input type="file" accept="image/*" onChange={handleHeroUpload} className="hidden" disabled={uploadingHero} />
          </label>
          <p className="text-xs text-gray-400 mt-1">Recomendado: 1920x600px, JPG o PNG, máx 10MB</p>
        </div>

        {/* Tagline */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Frase principal (tagline)</label>
          <input
            value={landing.landing_tagline}
            onChange={e => setLanding(prev => ({ ...prev, landing_tagline: e.target.value }))}
            maxLength={200}
            placeholder="Ej: Tu mejor versión empieza aquí"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
          />
          <p className="text-xs text-gray-400 mt-1">{landing.landing_tagline.length}/200 caracteres</p>
        </div>

        {/* Description */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
          <textarea
            value={landing.landing_description}
            onChange={e => setLanding(prev => ({ ...prev, landing_description: e.target.value }))}
            rows={3}
            placeholder="Breve descripción de tu gimnasio..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
          />
        </div>

        {/* CTA Button Text */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Texto del botón principal</label>
          <input
            value={landing.hero_cta_text}
            onChange={e => setLanding(prev => ({ ...prev, hero_cta_text: e.target.value }))}
            maxLength={100}
            placeholder="Ej: Ver Planes, Inscribite ya (dejar vacío para ocultar)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
          />
          <p className="text-xs text-gray-400 mt-1">Si lo dejás vacío, el botón no se muestra en la landing</p>
        </div>

        <button
          onClick={handleSaveLanding}
          disabled={savingLanding}
          className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Save size={18} /> {savingLanding ? 'Guardando...' : 'Guardar'}
        </button>
      </div>

      {/* Plans on Landing */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-6">Planes en la Landing</h2>
        {plans.length === 0 ? (
          <p className="text-gray-400 text-center py-4">No hay planes creados.</p>
        ) : (
          <div className="space-y-4">
            {plans.filter(p => p.active).map(plan => (
              <div key={plan.id} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">{plan.name}</h3>
                    <p className="text-sm text-gray-500">{formatGs(plan.price)} - {plan.duration_days} días</p>
                  </div>
                  <button
                    onClick={() => handlePlanToggle(plan, 'show_on_landing', !plan.show_on_landing)}
                    disabled={savingPlanId === plan.id}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      plan.show_on_landing
                        ? 'bg-primary-100 text-primary-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {plan.show_on_landing ? <Eye size={16} /> : <EyeOff size={16} />}
                    {plan.show_on_landing ? 'Visible' : 'Oculto'}
                  </button>
                </div>
                {plan.show_on_landing && (
                  <div className="flex gap-3 pt-3 border-t border-gray-100">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1">Precio promo (Gs)</label>
                      <input
                        type="number"
                        defaultValue={plan.promo_price || ''}
                        placeholder="Opcional"
                        onBlur={e => handlePlanPromo(plan, e.target.value, plan.promo_label)}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1">Etiqueta promo</label>
                      <input
                        type="text"
                        defaultValue={plan.promo_label || ''}
                        placeholder="Ej: 50% OFF"
                        onBlur={e => handlePlanPromo(plan, plan.promo_price, e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
