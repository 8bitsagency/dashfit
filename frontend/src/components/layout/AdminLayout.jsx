import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Building2, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-primary-400">DashFit</h1>
            <span className="text-xs bg-primary-600 px-2 py-1 rounded">Super Admin</span>
          </div>
          <div className="flex items-center gap-6">
            <NavLink
              to="/admin"
              end
              className={({ isActive }) =>
                `flex items-center gap-2 text-sm ${isActive ? 'text-primary-400' : 'text-gray-300 hover:text-white'}`
              }
            >
              <Building2 size={16} />
              Tenants
            </NavLink>
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <span>{user?.full_name}</span>
              <button onClick={handleLogout} className="text-gray-400 hover:text-red-400">
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
