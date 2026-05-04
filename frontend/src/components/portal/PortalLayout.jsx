import { Outlet } from 'react-router-dom';
import PortalBottomNav from './PortalBottomNav';

export default function PortalLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <main className="flex-1 overflow-auto pb-20 max-w-lg mx-auto w-full">
        <Outlet />
      </main>
      <PortalBottomNav />
    </div>
  );
}
