import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  DoorOpen,
  Package,
  ShoppingCart,
  BarChart3,
  Settings,
  LogOut,
  ClipboardList,
  Wallet,
  Dumbbell,
  CalendarDays,
  UserCog,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { canAccess, getRoleLabel } from '../../utils/permissions';

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', section: 'dashboard' },
  { to: '/members', icon: Users, label: 'Miembros', section: 'members' },
  { to: '/payments', icon: CreditCard, label: 'Pagos', section: 'payments' },
  { to: '/plans', icon: ClipboardList, label: 'Planes', section: 'plans' },
  { to: '/routines', icon: Dumbbell, label: 'Rutinas', section: 'routines' },
  { to: '/classes', icon: CalendarDays, label: 'Clases', section: 'classes' },
  { to: '/expenses', icon: Wallet, label: 'Gastos', section: 'expenses' },
  { to: '/staff', icon: UserCog, label: 'Personal', section: 'staff' },
  { to: '/access', icon: DoorOpen, label: 'Acceso', section: 'access' },
  { to: '/inventory', icon: Package, label: 'Inventario', section: 'inventory' },
  { to: '/sales', icon: ShoppingCart, label: 'Ventas', section: 'sales' },
  { to: '/daily-closing', icon: ClipboardCheck, label: 'Cierre del Día', section: 'daily-closing' },
  { to: '/reports', icon: BarChart3, label: 'Reportes', section: 'reports' },
  { to: '/settings', icon: Settings, label: 'Configuración', section: 'settings' },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { tenant } = useTenant();

  const visibleLinks = links.filter(link => canAccess(user?.role, link.section));

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white flex flex-col
        transform transition-transform duration-200 ease-in-out
        ${open ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
      `}
    >
      <div className="p-6 border-b border-gray-700">
        {tenant?.logo_url ? (
          <img src={tenant.logo_url} alt={tenant.name} className="h-16 max-w-full" />
        ) : (
          <h1 className="text-2xl font-bold text-primary-400">{tenant?.name || 'DashFit'}</h1>
        )}
        <p className="text-xs text-gray-400 mt-1">Sistema de Gestión</p>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        {visibleLinks.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            onClick={() => onClose?.()}
            className={({ isActive }) =>
              `flex items-center gap-3 px-6 py-3 text-sm transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white border-r-4 border-primary-400'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-sm font-bold">
            {user?.full_name?.[0] || 'U'}
          </div>
          <div>
            <p className="text-sm font-medium">{user?.full_name}</p>
            <p className="text-xs text-gray-400">{getRoleLabel(user?.role)}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-red-400 transition-colors w-full"
        >
          <LogOut size={16} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
