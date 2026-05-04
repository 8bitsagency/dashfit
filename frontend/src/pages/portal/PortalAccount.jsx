import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, User, Lock, ChevronRight, LogOut } from 'lucide-react';
import { useMemberAuth } from '../../context/MemberAuthContext';
import memberApi from '../../api/memberClient';

export default function PortalAccount() {
  const { member, logout } = useMemberAuth();
  const [showPinForm, setShowPinForm] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');
  const [pinLoading, setPinLoading] = useState(false);

  const name = `${member?.first_name || ''} ${member?.last_name || ''}`.trim();
  const code = member?.code || '-';
  const planName = member?.Subscriptions?.[0]?.Plan?.name || member?.subscription?.Plan?.name || 'Sin plan activo';

  const handleChangePin = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinSuccess('');
    setPinLoading(true);
    try {
      await memberApi.put('/auth/member-pin', { currentPin, newPin });
      setPinSuccess('PIN actualizado correctamente');
      setCurrentPin('');
      setNewPin('');
      setTimeout(() => setShowPinForm(false), 2000);
    } catch (err) {
      setPinError(err.response?.data?.error || 'Error al cambiar PIN');
    } finally {
      setPinLoading(false);
    }
  };

  return (
    <div className="px-5 pt-8 pb-8">
      {/* Profile header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{name}</h1>
        <p className="text-sm text-gray-400">Matrícula {code} &middot; {planName}</p>
      </div>

      {/* Profile photo */}
      {member?.photo_url && (
        <div className="mb-6 flex justify-center">
          <img
            src={member.photo_url}
            alt={name}
            className="w-24 h-24 rounded-full object-cover border-2 border-primary-500"
          />
        </div>
      )}

      {/* Instructor note */}
      {member?.Instructor && (
        <div className="bg-gray-900 rounded-2xl p-4 mb-6 border border-gray-800">
          <p className="text-xs text-gray-500 mb-1">Tu instructor</p>
          <p className="text-sm text-gray-300">{member.Instructor.name}</p>
        </div>
      )}

      {/* Menu items */}
      <div className="space-y-1 mb-6">
        <Link
          to="/app/payments"
          className="flex items-center justify-between bg-gray-900 rounded-xl px-4 py-4 hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-3">
            <CreditCard size={18} className="text-gray-400" />
            <span className="text-sm">Datos de pago</span>
          </div>
          <ChevronRight size={18} className="text-gray-600" />
        </Link>

        <button
          onClick={() => {}}
          className="w-full flex items-center justify-between bg-gray-900 rounded-xl px-4 py-4 hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-3">
            <User size={18} className="text-gray-400" />
            <span className="text-sm">Datos personales</span>
          </div>
          <ChevronRight size={18} className="text-gray-600" />
        </button>

        <button
          onClick={() => { setShowPinForm(!showPinForm); setPinError(''); setPinSuccess(''); }}
          className="w-full flex items-center justify-between bg-gray-900 rounded-xl px-4 py-4 hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Lock size={18} className="text-gray-400" />
            <span className="text-sm">Cambiar PIN</span>
          </div>
          <ChevronRight size={18} className="text-gray-600" />
        </button>
      </div>

      {/* PIN change form */}
      {showPinForm && (
        <form onSubmit={handleChangePin} className="bg-gray-900 rounded-2xl p-4 mb-6 space-y-3 border border-gray-800">
          {pinError && <p className="text-xs text-red-400">{pinError}</p>}
          {pinSuccess && <p className="text-xs text-primary-400">{pinSuccess}</p>}
          <input
            type="password"
            inputMode="numeric"
            placeholder="PIN actual"
            value={currentPin}
            onChange={e => setCurrentPin(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-primary-500"
            required
          />
          <input
            type="password"
            inputMode="numeric"
            placeholder="Nuevo PIN (mín. 4 dígitos)"
            value={newPin}
            onChange={e => setNewPin(e.target.value)}
            minLength={4}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-primary-500"
            required
          />
          <button
            type="submit"
            disabled={pinLoading}
            className="w-full bg-primary-600 hover:bg-primary-500 disabled:bg-primary-800 text-white font-bold py-2.5 rounded-xl text-sm transition-colors"
          >
            {pinLoading ? 'Actualizando...' : 'Actualizar PIN'}
          </button>
        </form>
      )}

      {/* Logout */}
      <button
        onClick={logout}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-400 transition-colors"
      >
        <LogOut size={16} />
        Salir de la aplicación
      </button>

      <p className="text-center text-xs text-gray-700 mt-8">DashFit v1.0</p>
    </div>
  );
}
