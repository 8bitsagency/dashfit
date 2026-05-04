import { NavLink } from 'react-router-dom';
import { Home, CalendarDays, Dumbbell, User } from 'lucide-react';

export default function PortalBottomNav() {
  const linkClass = ({ isActive }) =>
    `flex flex-col items-center gap-1 text-xs transition-colors ${
      isActive ? 'text-primary-400' : 'text-gray-500'
    }`;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 safe-area-pb z-50">
      <div className="max-w-lg mx-auto flex justify-around py-2 px-4">
        <NavLink to="/app" end className={linkClass}>
          <Home size={22} />
          <span>Inicio</span>
        </NavLink>

        <NavLink to="/app/routines" className={linkClass}>
          <Dumbbell size={22} />
          <span>Rutina</span>
        </NavLink>

        <NavLink to="/app/classes" className={linkClass}>
          <CalendarDays size={22} />
          <span>Clases</span>
        </NavLink>

        <NavLink to="/app/account" className={linkClass}>
          <User size={22} />
          <span>Cuenta</span>
        </NavLink>
      </div>
    </nav>
  );
}
