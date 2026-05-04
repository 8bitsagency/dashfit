import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Users, Dumbbell, ChevronRight } from 'lucide-react';

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const planTypeColors = {
  calistenia: 'bg-green-100 text-green-700',
  gap: 'bg-pink-100 text-pink-700',
  kids: 'bg-blue-100 text-blue-700',
  fullpower: 'bg-red-100 text-red-700',
  colonia: 'bg-teal-100 text-teal-700',
  personalizado: 'bg-purple-100 text-purple-700',
};

function formatGs(amount) {
  if (amount == null) return '0 Gs';
  return new Intl.NumberFormat('es-PY').format(amount) + ' Gs';
}

function formatDuration(days) {
  if (days === 1) return '1 día';
  if (days === 7) return '1 semana';
  if (days === 14) return '2 semanas';
  if (days === 30) return '1 mes';
  if (days === 60) return '2 meses';
  if (days === 90) return '3 meses';
  if (days === 180) return '6 meses';
  if (days === 365) return '1 año';
  return `${days} días`;
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  return timeStr.slice(0, 5);
}

// Palette generation (mirrors TenantContext)
function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function applyTenantColor(hex) {
  const [h, s] = hexToHsl(hex);
  const palette = {
    50: hslToHex(h, Math.min(s + 10, 100), 97),
    100: hslToHex(h, Math.min(s + 5, 100), 93),
    200: hslToHex(h, s, 85),
    300: hslToHex(h, s, 73),
    400: hslToHex(h, s, 60),
    500: hslToHex(h, s, 45),
    600: hslToHex(h, s, 37),
    700: hslToHex(h, s, 30),
    800: hslToHex(h, s, 23),
    900: hslToHex(h, s, 17),
  };
  const root = document.documentElement;
  Object.entries(palette).forEach(([shade, color]) => {
    root.style.setProperty(`--color-primary-${shade}`, color);
  });
}

export default function LandingPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/public/gym/${slug}`)
      .then(r => { if (!r.ok) throw new Error('not found'); return r.json(); })
      .then(d => {
        setData(d);
        if (d.tenant?.primary_color) applyTenantColor(d.tenant.primary_color);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-pulse text-gray-400 text-lg">Cargando...</div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
        <Dumbbell size={48} className="text-gray-300" />
        <h1 className="text-2xl font-bold text-gray-700">Gimnasio no encontrado</h1>
        <p className="text-gray-500">La página que buscas no existe.</p>
      </div>
    );
  }

  const { tenant, plans, classes } = data;

  // Group classes by day
  const classesByDay = {};
  classes.forEach(c => {
    if (!classesByDay[c.day_of_week]) classesByDay[c.day_of_week] = [];
    classesByDay[c.day_of_week].push(c);
  });
  const daysWithClasses = Object.keys(classesByDay).map(Number).sort();

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            {tenant.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.name} className="h-10" />
            ) : (
              <Dumbbell size={28} className="text-primary-600" />
            )}
            <span className="font-bold text-lg text-gray-900 hidden sm:block">{tenant.name}</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            {plans.length > 0 && (
              <button onClick={() => scrollTo('planes')} className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Planes</button>
            )}
            {daysWithClasses.length > 0 && (
              <button onClick={() => scrollTo('horarios')} className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Horarios</button>
            )}
            <button onClick={() => scrollTo('contacto')} className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Contacto</button>
          </div>
          <button onClick={() => scrollTo('acceso')} className="bg-primary-600 text-white px-5 py-2 rounded-full text-sm font-semibold hover:bg-primary-700 transition-colors">
            Acceder
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section
        id="inicio"
        className="relative overflow-hidden"
        style={tenant.hero_image_url ? {
          backgroundImage: `linear-gradient(to right, rgba(0,0,0,0.7), rgba(0,0,0,0.3)), url(${tenant.hero_image_url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        } : undefined}
      >
        <div className={`${tenant.hero_image_url ? '' : 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'} min-h-[500px] sm:min-h-[600px] flex items-center`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
            {tenant.logo_url && (
              <img src={tenant.logo_url} alt="" className="h-16 sm:h-20 mb-6" />
            )}
            {tenant.landing_tagline && (
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-4 max-w-2xl leading-tight">
                {tenant.landing_tagline}
              </h1>
            )}
            {tenant.landing_description && (
              <p className="text-lg sm:text-xl text-gray-300 max-w-xl mb-8">
                {tenant.landing_description}
              </p>
            )}
            {tenant.hero_cta_text && (
              <button
                onClick={() => scrollTo('planes')}
                className="bg-primary-600 text-white px-8 py-4 rounded-full text-lg font-bold hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/30"
              >
                {tenant.hero_cta_text}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Plans */}
      {plans.length > 0 && (
        <section id="planes" className="py-16 sm:py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl sm:text-4xl font-black text-center mb-3">
              Elige tu plan y <span className="text-primary-600">entrena ya</span>
            </h2>
            <p className="text-gray-500 text-center mb-12 max-w-2xl mx-auto">
              Encontrá el plan que mejor se adapte a tus objetivos
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {plans.map((plan, i) => (
                <div
                  key={plan.id}
                  className={`relative bg-white rounded-2xl shadow-lg border-2 p-8 flex flex-col transition-transform hover:scale-[1.02] ${
                    i === 0 ? 'border-primary-400' : 'border-gray-100'
                  }`}
                >
                  {i === 0 && (
                    <div className="absolute -top-4 left-6 bg-primary-600 text-white text-xs font-bold px-4 py-1.5 rounded-full">
                      Más popular
                    </div>
                  )}
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h3>
                  <p className="text-sm text-gray-500 mb-4">{formatDuration(plan.duration_days)}</p>

                  {plan.promo_label && (
                    <span className="inline-block bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-3 w-fit">
                      {plan.promo_label}
                    </span>
                  )}

                  <div className="mb-4">
                    {plan.promo_price != null ? (
                      <>
                        <p className="text-sm text-gray-400 line-through">{formatGs(plan.price)}</p>
                        <p className="text-3xl font-black text-primary-600">{formatGs(plan.promo_price)}</p>
                      </>
                    ) : (
                      <p className="text-3xl font-black text-primary-600">{formatGs(plan.price)}</p>
                    )}
                  </div>

                  {plan.description && (
                    <p className="text-sm text-gray-600 mb-6 flex-1">{plan.description}</p>
                  )}

                  <Link
                    to={`/app/login?tenant=${slug}`}
                    className="block text-center bg-primary-600 text-white py-3 rounded-xl font-semibold hover:bg-primary-700 transition-colors mt-auto"
                  >
                    Inscribirme
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Classes Schedule */}
      {daysWithClasses.length > 0 && (
        <section id="horarios" className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl sm:text-4xl font-black text-center mb-3">
              Conoce nuestras <span className="text-primary-600">clases</span>
            </h2>
            <p className="text-gray-500 text-center mb-12 max-w-2xl mx-auto">
              Horario semanal de clases grupales
            </p>
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-6" style={{ minWidth: `${daysWithClasses.length * 240}px` }}>
                {daysWithClasses.map(day => (
                  <div key={day} className="flex-1 min-w-[220px]">
                    <h3 className="font-bold text-lg text-gray-900 mb-4 text-center bg-gray-100 rounded-xl py-2">
                      {DAYS[day]}
                    </h3>
                    <div className="space-y-3">
                      {classesByDay[day].map(cls => (
                        <div key={cls.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-semibold text-gray-900 text-sm">{cls.title}</h4>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${planTypeColors[cls.plan_type] || 'bg-gray-100 text-gray-600'}`}>
                              {cls.plan_type}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {formatTime(cls.start_time)} - {formatTime(cls.end_time)}
                            </span>
                            {cls.max_capacity && (
                              <span className="flex items-center gap-1">
                                <Users size={12} />
                                {cls.max_capacity}
                              </span>
                            )}
                          </div>
                          {cls.Instructor && (
                            <p className="text-xs text-primary-600 font-medium mt-2">{cls.Instructor.name}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Contact / About */}
      <section id="contacto" className="py-16 sm:py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-black text-center mb-12">
            Encuéntranos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {tenant.address && (
              <div className="flex flex-col items-center text-center bg-white rounded-2xl p-8 shadow-sm">
                <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center mb-4">
                  <MapPin size={24} className="text-primary-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Dirección</h3>
                <p className="text-gray-600 text-sm">{tenant.address}</p>
              </div>
            )}
            {tenant.phone && (
              <div className="flex flex-col items-center text-center bg-white rounded-2xl p-8 shadow-sm">
                <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center mb-4">
                  <Phone size={24} className="text-primary-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Teléfono</h3>
                <p className="text-gray-600 text-sm">{tenant.phone}</p>
              </div>
            )}
            {tenant.email && (
              <div className="flex flex-col items-center text-center bg-white rounded-2xl p-8 shadow-sm">
                <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center mb-4">
                  <Mail size={24} className="text-primary-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Email</h3>
                <p className="text-gray-600 text-sm">{tenant.email}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer / Access */}
      <footer id="acceso" className="bg-gray-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black text-white text-center mb-3">Accede a tu cuenta</h2>
          <p className="text-gray-400 text-center mb-10">Selecciona tu tipo de acceso</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
            <Link
              to={`/app/login?tenant=${slug}`}
              className="flex items-center justify-center gap-2 bg-primary-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-primary-700 transition-colors"
            >
              Soy Alumno <ChevronRight size={20} />
            </Link>
            <Link
              to={`/login?tenant=${slug}`}
              className="flex items-center justify-center gap-2 bg-gray-700 text-white py-4 rounded-xl font-bold text-lg hover:bg-gray-600 transition-colors"
            >
              Soy Entrenador <ChevronRight size={20} />
            </Link>
            <Link
              to={`/login?tenant=${slug}`}
              className="flex items-center justify-center gap-2 bg-gray-800 text-white py-4 rounded-xl font-bold text-lg hover:bg-gray-700 transition-colors border border-gray-600"
            >
              Soy Propietario <ChevronRight size={20} />
            </Link>
          </div>
          <div className="mt-12 text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              {tenant.logo_url ? (
                <img src={tenant.logo_url} alt="" className="h-8 opacity-50" />
              ) : (
                <Dumbbell size={20} className="text-gray-600" />
              )}
              <span className="text-gray-500 font-semibold">{tenant.name}</span>
            </div>
            <p className="text-gray-600 text-xs">Powered by DashFit</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
