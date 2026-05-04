import { X, Edit, Calendar, Phone, Mail, MapPin, CreditCard } from 'lucide-react';
import { formatDate, formatGs } from '../../utils/format';

export default function MemberDetail({ member, onClose, onEdit }) {
  const activeSubscription = member.Subscriptions?.find(s => s.status === 'active');

  const daysRemaining = activeSubscription
    ? Math.ceil((new Date(activeSubscription.end_date) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto py-8">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              {member.first_name} {member.last_name}
            </h2>
            <p className="text-sm text-gray-400">Código: {member.code || member.id}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onEdit}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors text-blue-600" title="Editar">
              <Edit size={18} />
            </button>
            <button onClick={onClose}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Subscription Status */}
          <div className={`p-4 rounded-lg ${activeSubscription ? 'bg-primary-50 border border-primary-200' : 'bg-red-50 border border-red-200'}`}>
            {activeSubscription ? (
              <div>
                <p className="font-semibold text-primary-700">
                  Plan: {activeSubscription.Plan?.name}
                </p>
                <p className="text-sm text-primary-600">
                  Vence: {formatDate(activeSubscription.end_date)}
                  {daysRemaining !== null && (
                    <span className={`ml-2 font-medium ${daysRemaining <= 5 ? 'text-orange-600' : ''}`}>
                      ({daysRemaining} días restantes)
                    </span>
                  )}
                </p>
                <p className="text-sm text-primary-600">
                  Cuota: {formatGs(activeSubscription.Plan?.price)}
                </p>
              </div>
            ) : (
              <p className="font-semibold text-red-700">Sin membresía activa</p>
            )}
          </div>

          {/* Personal Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <InfoRow label="Cédula" value={member.cedula} />
            <InfoRow label="RUC" value={member.ruc} />
            <InfoRow label="Razón Social" value={member.razon_social} />
            <InfoRow label="Género" value={member.gender === 'M' ? 'Masculino' : member.gender === 'F' ? 'Femenino' : member.gender} />
            <InfoRow label="Nacimiento" value={formatDate(member.birth_date)} icon={<Calendar size={14} />} />
            <InfoRow label="Inscripción" value={formatDate(member.enrollment_date)} icon={<Calendar size={14} />} />
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Contacto</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <InfoRow label="Celular" value={member.cell_phone} icon={<Phone size={14} />} />
              <InfoRow label="Teléfono" value={member.phone} icon={<Phone size={14} />} />
              <InfoRow label="Email" value={member.email} icon={<Mail size={14} />} />
              <InfoRow label="Dirección" value={member.address} icon={<MapPin size={14} />} />
            </div>
          </div>

          {/* Training */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Entrenamiento</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <InfoRow label="Instructor" value={member.Instructor?.name} />
              <InfoRow label="Grupo" value={member.training_group} />
              <InfoRow label="Peso" value={member.weight_kg ? `${member.weight_kg} kg` : null} />
              <InfoRow label="Estatura" value={member.height_cm ? `${member.height_cm} cm` : null} />
              <InfoRow label="Horario" value={member.entry_time_start && member.entry_time_end ? `${member.entry_time_start} - ${member.entry_time_end}` : null} />
              <InfoRow label="Estacionamiento" value={member.parking ? 'Sí' : 'No'} />
            </div>
          </div>

          {/* Notes */}
          {member.notes && (
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Observaciones</h3>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{member.notes}</p>
            </div>
          )}

          {/* Payment History */}
          {member.Subscriptions?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Historial de Membresías
              </h3>
              <div className="space-y-2">
                {member.Subscriptions.map(sub => (
                  <div key={sub.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-sm bg-gray-50 px-3 py-2 rounded-lg gap-1 sm:gap-0">
                    <div className="flex items-center gap-2">
                      <CreditCard size={14} className="text-gray-400" />
                      <span>{sub.Plan?.name}</span>
                    </div>
                    <div className="flex items-center gap-4 text-gray-500">
                      <span className="text-xs sm:text-sm">{formatDate(sub.start_date)} - {formatDate(sub.end_date)}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                        sub.status === 'active' ? 'bg-primary-100 text-primary-700' :
                        sub.status === 'expired' ? 'bg-gray-100 text-gray-600' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {sub.status === 'active' ? 'Activa' : sub.status === 'expired' ? 'Vencida' : 'Cancelada'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, icon }) {
  return (
    <div>
      <span className="text-gray-400">{label}:</span>
      <span className="ml-2 text-gray-700 inline-flex items-center gap-1">
        {icon}
        {value || <span className="text-gray-300">-</span>}
      </span>
    </div>
  );
}
