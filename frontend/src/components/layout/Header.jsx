import { useLocation } from 'react-router-dom';
import { Bell, Calendar, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const pageNames = {
  '/dashboard': 'Dashboard',
  '/members': 'Miembros',
  '/payments': 'Pagos',
  '/access': 'Control de Acceso',
  '/inventory': 'Inventario',
  '/reports': 'Reportes',
  '/settings': 'Configuración',
  '/plans': 'Planes',
};

export default function Header({ onMenuToggle }) {
  const { user } = useAuth();
  const location = useLocation();

  const pageName = pageNames[location.pathname] || 'DashFit';
  const today = new Date().toLocaleDateString('es-PY', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="bg-white border-b px-4 md:px-6 py-4 flex items-center justify-between mb-6 -mx-4 md:-mx-6 -mt-4 md:-mt-6 rounded-none">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="md:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Menu size={22} />
        </button>
        <div>
          <h2 className="text-lg md:text-xl font-bold text-gray-800">{pageName}</h2>
          <div className="hidden sm:flex items-center gap-2 text-sm text-gray-400 mt-1">
            <Calendar size={14} />
            <span className="capitalize">{today}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <div className="hidden sm:block text-right">
          <p className="text-sm font-medium text-gray-700">{user?.full_name}</p>
          <p className="text-xs text-gray-400">
            {user?.role === 'admin' ? 'Administrador' : 'Recepcionista'}
          </p>
        </div>
      </div>
    </header>
  );
}
