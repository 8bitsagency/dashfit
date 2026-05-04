import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, CreditCard, Shield, Calendar,
  Dumbbell, Package, BarChart3, Building2,
  ChevronDown, ChevronUp, Menu, X,
  MessageCircle, Mail, ArrowRight, Check,
  Zap, Star
} from 'lucide-react';

const NAV_LINKS = [
  { label: 'Funcionalidades', href: 'features' },
  { label: 'Demo', href: 'demo' },
  { label: 'Precios', href: 'pricing' },
  { label: 'Testimonios', href: 'testimonials' },
  { label: 'FAQ', href: 'faq' },
  { label: 'Contacto', href: 'contact' },
];

const FEATURES = [
  { icon: Users, title: 'Gestión de Miembros', desc: 'Registro completo, fotos, estado de membresía, historial de pagos y asistencia en un solo lugar.' },
  { icon: CreditCard, title: 'Cobros y Pagos', desc: 'Control de cuotas, vencimientos, recibos digitales y reportes de morosidad automáticos.' },
  { icon: Shield, title: 'Control de Acceso', desc: 'Integración con lectores biométricos y molinetes para validar membresías en tiempo real.' },
  { icon: Calendar, title: 'Clases y Horarios', desc: 'Programa clases grupales, gestiona cupos, reservas online y asistencia de alumnos.' },
  { icon: Dumbbell, title: 'Rutinas Personalizadas', desc: 'Crea rutinas con ejercicios, series, repeticiones y seguimiento de progreso por alumno.' },
  { icon: Package, title: 'Inventario y POS', desc: 'Gestiona productos, stock, ventas en mostrador y controla tu punto de venta integrado.' },
  { icon: BarChart3, title: 'Reportes Financieros', desc: 'Dashboard con ingresos, egresos, cierres de caja diarios y métricas clave del negocio.' },
  { icon: Building2, title: 'Multi-Gimnasio', desc: 'Administra múltiples sucursales desde una sola cuenta con datos separados por sede.' },
];

const PRICING = [
  {
    name: 'Básico',
    price: '350.000',
    period: '/mes',
    desc: 'Ideal para gimnasios pequeños',
    features: ['Hasta 100 miembros', 'Gestión de pagos', 'Control de acceso', 'Reportes básicos', 'Soporte por email'],
    highlight: false,
  },
  {
    name: 'Pro',
    price: '650.000',
    period: '/mes',
    desc: 'Para gimnasios en crecimiento',
    features: ['Miembros ilimitados', 'Clases y horarios', 'Rutinas personalizadas', 'Inventario y POS', 'Reportes avanzados', 'Portal de miembros', 'Soporte prioritario'],
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: 'Consultar',
    period: '',
    desc: 'Para cadenas y franquicias',
    features: ['Todo de Pro', 'Multi-gimnasio', 'API personalizada', 'Integraciones custom', 'Soporte dedicado 24/7', 'Capacitación presencial', 'SLA garantizado'],
    highlight: false,
  },
];

const TESTIMONIALS = [
  { name: 'Carlos Mendoza', gym: 'PowerFit Asunción', quote: 'Desde que implementamos DashFit, redujimos un 80% el tiempo administrativo. Ahora me enfoco en hacer crecer mi gimnasio.', initials: 'CM' },
  { name: 'María Giménez', gym: 'Studio G - Encarnación', quote: 'El portal de miembros cambió todo. Mis alumnos reservan clases desde el celular y yo tengo control total del aforo.', initials: 'MG' },
  { name: 'Roberto Acosta', gym: 'Iron Gym CDE', quote: 'El sistema de cobros y el control de acceso biométrico eliminaron los problemas de morosidad. Recuperamos la inversión en 2 meses.', initials: 'RA' },
];

const FAQS = [
  { q: '¿Qué incluye el plan Básico?', a: 'El plan Básico incluye gestión completa de miembros, control de pagos y cuotas, control de acceso biométrico, reportes básicos de ingresos y soporte por email. Es ideal para gimnasios de hasta 100 miembros activos.' },
  { q: '¿Cómo empiezo a usar DashFit?', a: 'Es muy simple: completá el formulario de contacto o escribinos por WhatsApp. Te creamos una cuenta de prueba gratuita por 14 días con todos los datos de tu gimnasio cargados para que lo pruebes sin compromiso.' },
  { q: '¿Necesito instalar algo en mis computadoras?', a: 'No. DashFit es 100% web y funciona desde cualquier navegador moderno (Chrome, Firefox, Safari). Solo necesitás conexión a internet. También funciona perfectamente desde celulares y tablets.' },
  { q: '¿Mis datos están seguros?', a: 'Absolutamente. Usamos encriptación de extremo a extremo, servidores dedicados con backups automáticos diarios, y cumplimos con las mejores prácticas de seguridad de la industria.' },
  { q: '¿Puedo migrar mis datos desde otro sistema?', a: 'Sí. Nuestro equipo te ayuda a migrar toda tu base de miembros, historial de pagos y planes desde cualquier sistema anterior, incluyendo planillas Excel o sistemas como GYM-PLUS.' },
  { q: '¿Qué pasa si necesito ayuda o soporte?', a: 'Todos los planes incluyen soporte técnico. El plan Básico tiene soporte por email, Pro incluye soporte prioritario por WhatsApp, y Enterprise cuenta con un ejecutivo dedicado y soporte 24/7.' },
];

function Navbar({ onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleNav = (href) => {
    onNavigate(href);
    setMobileOpen(false);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-sm border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <button onClick={() => onNavigate('hero')} className="flex items-center gap-2">
            <Zap className="w-7 h-7 text-green-500" />
            <span className="text-xl font-bold text-white">DashFit</span>
          </button>

          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <button
                key={link.href}
                onClick={() => handleNav(link.href)}
                className="text-sm text-gray-300 hover:text-white transition-colors"
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="hidden md:block">
            <button
              onClick={() => navigate('/login')}
              className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Iniciar sesión
            </button>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden text-gray-300 hover:text-white"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-gray-900 border-t border-gray-800 px-4 pb-4">
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              onClick={() => handleNav(link.href)}
              className="block w-full text-left py-2 text-gray-300 hover:text-white transition-colors"
            >
              {link.label}
            </button>
          ))}
          <button
            onClick={() => navigate('/login')}
            className="mt-2 w-full bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Iniciar sesión
          </button>
        </div>
      )}
    </nav>
  );
}

function FAQItem({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-lg">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left"
      >
        <span className="font-medium text-gray-900">{faq.q}</span>
        {open ? <ChevronUp className="w-5 h-5 text-gray-400 shrink-0 ml-4" /> : <ChevronDown className="w-5 h-5 text-gray-400 shrink-0 ml-4" />}
      </button>
      {open && (
        <div className="px-6 pb-4 text-gray-600 leading-relaxed">
          {faq.a}
        </div>
      )}
    </div>
  );
}

export default function DashFitLanding() {
  const navigate = useNavigate();

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar onNavigate={scrollTo} />

      {/* Hero */}
      <section id="hero" className="relative bg-gradient-to-b from-gray-900 to-gray-800 pt-32 pb-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-1.5 mb-6">
            <Zap className="w-4 h-4 text-green-400" />
            <span className="text-sm text-green-400 font-medium">Plataforma #1 para gimnasios en Paraguay</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
            La plataforma todo-en-uno para{' '}
            <span className="text-green-400">gestionar tu gimnasio</span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Miembros, pagos, acceso biométrico, clases, rutinas, inventario y reportes.
            Todo integrado en una sola plataforma web, accesible desde cualquier dispositivo.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <button
              onClick={() => scrollTo('contact')}
              className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white px-8 py-3.5 rounded-lg font-semibold text-lg transition-colors"
            >
              Comenzar gratis
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => scrollTo('demo')}
              className="inline-flex items-center justify-center gap-2 border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white px-8 py-3.5 rounded-lg font-semibold text-lg transition-colors"
            >
              Ver demo
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto">
            {[
              { value: '50+', label: 'Gimnasios activos' },
              { value: '8.000+', label: 'Miembros gestionados' },
              { value: '99.9%', label: 'Uptime garantizado' },
              { value: '24/7', label: 'Soporte disponible' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold text-white">{stat.value}</div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Todo lo que necesitás para tu gimnasio
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Desde la gestión diaria hasta reportes avanzados, DashFit cubre cada aspecto de tu negocio fitness.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="p-6 rounded-xl border border-gray-100 hover:border-green-200 hover:shadow-lg transition-all group">
                <div className="w-12 h-12 rounded-lg bg-green-50 flex items-center justify-center mb-4 group-hover:bg-green-100 transition-colors">
                  <f.icon className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo / Screenshots */}
      <section id="demo" className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Conocé el dashboard en acción
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Una interfaz intuitiva diseñada para que gestiones tu gimnasio sin complicaciones.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl overflow-hidden shadow-xl">
              <div className="h-64 sm:h-80 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                <div className="text-center">
                  <BarChart3 className="w-16 h-16 text-green-400 mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">Panel de Control</p>
                  <p className="text-gray-600 text-sm mt-1">Métricas en tiempo real</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden shadow-xl">
              <div className="h-64 sm:h-80 bg-gradient-to-br from-green-900 to-gray-900 flex items-center justify-center">
                <div className="text-center">
                  <Users className="w-16 h-16 text-green-400 mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">Portal de Miembros</p>
                  <p className="text-gray-600 text-sm mt-1">App móvil para tus alumnos</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden shadow-xl">
              <div className="h-64 sm:h-80 bg-gradient-to-br from-gray-900 to-green-900 flex items-center justify-center">
                <div className="text-center">
                  <Dumbbell className="w-16 h-16 text-green-400 mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">Rutinas y Ejercicios</p>
                  <p className="text-gray-600 text-sm mt-1">Seguimiento personalizado</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden shadow-xl">
              <div className="h-64 sm:h-80 bg-gradient-to-br from-green-800 to-gray-800 flex items-center justify-center">
                <div className="text-center">
                  <CreditCard className="w-16 h-16 text-green-400 mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">Gestión de Cobros</p>
                  <p className="text-gray-600 text-sm mt-1">Pagos y facturación</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Planes simples y transparentes
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Elegí el plan que mejor se adapte a tu gimnasio. Sin contratos, cancelá cuando quieras.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {PRICING.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-8 ${
                  plan.highlight
                    ? 'bg-gray-900 text-white ring-2 ring-green-500 scale-105'
                    : 'bg-white border border-gray-200'
                }`}
              >
                {plan.highlight && (
                  <div className="inline-flex items-center gap-1 bg-green-500/20 text-green-400 text-xs font-semibold px-3 py-1 rounded-full mb-4">
                    <Star className="w-3 h-3" /> Más popular
                  </div>
                )}
                <h3 className={`text-xl font-bold mb-1 ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>
                  {plan.name}
                </h3>
                <p className={`text-sm mb-6 ${plan.highlight ? 'text-gray-400' : 'text-gray-500'}`}>
                  {plan.desc}
                </p>
                <div className="mb-6">
                  <span className={`text-4xl font-bold ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>
                    {plan.price === 'Consultar' ? '' : 'Gs '}
                    {plan.price}
                  </span>
                  <span className={`text-sm ${plan.highlight ? 'text-gray-400' : 'text-gray-500'}`}>
                    {plan.period}
                  </span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className={`w-5 h-5 shrink-0 mt-0.5 ${plan.highlight ? 'text-green-400' : 'text-green-600'}`} />
                      <span className={`text-sm ${plan.highlight ? 'text-gray-300' : 'text-gray-600'}`}>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => scrollTo('contact')}
                  className={`w-full py-3 rounded-lg font-medium transition-colors ${
                    plan.highlight
                      ? 'bg-green-600 hover:bg-green-500 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                  }`}
                >
                  {plan.price === 'Consultar' ? 'Contactar ventas' : 'Comenzar ahora'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Lo que dicen nuestros clientes
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Gimnasios de todo Paraguay ya confían en DashFit para gestionar su negocio.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-700 font-semibold text-sm">{t.initials}</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">{t.name}</div>
                    <div className="text-sm text-gray-500">{t.gym}</div>
                  </div>
                </div>
                <p className="text-gray-600 leading-relaxed italic">"{t.quote}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 px-4 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Preguntas frecuentes
            </h2>
            <p className="text-lg text-gray-500">
              Resolvé tus dudas sobre DashFit.
            </p>
          </div>
          <div className="space-y-3">
            {FAQS.map((faq) => (
              <FAQItem key={faq.q} faq={faq} />
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-20 px-4 bg-gradient-to-b from-gray-900 to-gray-950">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Comienza hoy con DashFit
          </h2>
          <p className="text-lg text-gray-400 mb-10 max-w-xl mx-auto">
            Probá gratis por 14 días. Sin tarjeta de crédito, sin compromiso.
            Contactanos y te armamos tu cuenta en minutos.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <a
              href="https://wa.me/595981000000"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white px-8 py-3.5 rounded-lg font-semibold text-lg transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              WhatsApp
            </a>
            <a
              href="mailto:info@dashfit.com.py"
              className="inline-flex items-center justify-center gap-2 border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white px-8 py-3.5 rounded-lg font-semibold text-lg transition-colors"
            >
              <Mail className="w-5 h-5" />
              info@dashfit.com.py
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 border-t border-gray-800 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <Zap className="w-6 h-6 text-green-500" />
              <span className="text-lg font-bold text-white">DashFit</span>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollTo(link.href)}
                  className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
                >
                  {link.label}
                </button>
              ))}
              <button
                onClick={() => navigate('/login')}
                className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
              >
                Iniciar sesión
              </button>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-center">
            <p className="text-sm text-gray-600">
              &copy; 2026 DashFit. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
