import { useState, useEffect, useRef } from 'react';
import { X, Save, User, Camera, Upload } from 'lucide-react';
import api from '../../api/client';
import WebcamCapture from './WebcamCapture';

const emptyMember = {
  first_name: '', last_name: '', gender: '', birth_date: '',
  cedula: '', ruc: '', razon_social: '', email: '',
  phone: '', cell_phone: '', address: '', workplace: '',
  work_phone: '', instructor_id: '', training_group: '',
  weight_kg: '', height_cm: '', entry_time_start: '',
  entry_time_end: '', parking: false, notes: '', rfid_card: '',
};

export default function MemberForm({ member, onClose, onSaved }) {
  const [form, setForm] = useState(emptyMember);
  const [instructors, setInstructors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [showWebcam, setShowWebcam] = useState(false);
  const fileInputRef = useRef(null);

  const isEditing = !!member?.id;

  useEffect(() => {
    api.get('/instructors').then(({ data }) => setInstructors(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (member) {
      setForm({
        first_name: member.first_name || '',
        last_name: member.last_name || '',
        gender: member.gender || '',
        birth_date: member.birth_date || '',
        cedula: member.cedula || '',
        ruc: member.ruc || '',
        razon_social: member.razon_social || '',
        email: member.email || '',
        phone: member.phone || '',
        cell_phone: member.cell_phone || '',
        address: member.address || '',
        workplace: member.workplace || '',
        work_phone: member.work_phone || '',
        instructor_id: member.instructor_id || '',
        training_group: member.training_group || '',
        weight_kg: member.weight_kg || '',
        height_cm: member.height_cm || '',
        entry_time_start: member.entry_time_start || '',
        entry_time_end: member.entry_time_end || '',
        parking: member.parking || false,
        notes: member.notes || '',
        rfid_card: member.rfid_card || '',
      });
      if (member.photo_url) setPhotoPreview(member.photo_url);
    }
  }, [member]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen no puede superar 5MB');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      // Upload photo first if changed
      let photo_url = member?.photo_url || null;
      if (photoFile) {
        const formData = new FormData();
        formData.append('photo', photoFile);
        const { data } = await api.post('/uploads/photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        photo_url = data.url;
      }

      // Clean empty strings to null
      const data = { photo_url };
      for (const [key, val] of Object.entries(form)) {
        data[key] = val === '' ? null : val;
      }

      if (isEditing) {
        await api.put(`/members/${member.id}`, data);
      } else {
        await api.post('/members', data);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar miembro');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm";

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto py-8">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
              <User className="text-primary-600" size={20} />
            </div>
            <h2 className="text-lg font-bold text-gray-800">
              {isEditing ? 'Editar Miembro' : 'Nuevo Miembro'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>
          )}

          {/* Photo + Name row */}
          <div className="flex flex-col sm:flex-row gap-6 mb-6">
            {/* Photo */}
            <div className="flex-shrink-0">
              <div className="w-28 h-28 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50">
                {photoPreview ? (
                  <img src={photoPreview} alt="Foto" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <User className="mx-auto text-gray-300" size={28} />
                    <p className="text-xs text-gray-400 mt-1">Sin foto</p>
                  </div>
                )}
              </div>
              <div className="flex gap-1.5 mt-2">
                <button type="button" onClick={() => setShowWebcam(true)}
                  title="Tomar foto con cámara"
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-700 rounded-lg text-xs font-medium transition-colors">
                  <Camera size={14} />
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  title="Subir archivo"
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-xs font-medium transition-colors">
                  <Upload size={14} />
                </button>
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </div>

            {/* Datos Personales */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Nombres *</label>
                <input name="first_name" value={form.first_name} onChange={handleChange} required className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Apellidos *</label>
                <input name="last_name" value={form.last_name} onChange={handleChange} required className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Género</label>
                <select name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
                  <option value="">Seleccionar</option>
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                  <option value="other">Otro</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Fecha de Nacimiento</label>
                <input type="date" name="birth_date" value={form.birth_date} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Cédula / DNI</label>
                <input name="cedula" value={form.cedula} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">RUC</label>
                <input name="ruc" value={form.ruc} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </div>

          {/* Fiscal */}
          <fieldset className="mb-6">
            <legend className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 border-b pb-2">Datos Fiscales</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Razón Social</label>
                <input name="razon_social" value={form.razon_social} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </fieldset>

          {/* Contacto */}
          <fieldset className="mb-6">
            <legend className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 border-b pb-2">Contacto</legend>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Teléfono</label>
                <input name="phone" value={form.phone} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Celular</label>
                <input name="cell_phone" value={form.cell_phone} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Tel. Laboral</label>
                <input name="work_phone" value={form.work_phone} onChange={handleChange} className={inputClass} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">Dirección</label>
                <input name="address" value={form.address} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Lugar de Trabajo</label>
                <input name="workplace" value={form.workplace} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </fieldset>

          {/* Entrenamiento */}
          <fieldset className="mb-6">
            <legend className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 border-b pb-2">Datos de Entrenamiento</legend>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Peso (kg)</label>
                <input type="number" step="0.1" name="weight_kg" value={form.weight_kg} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Estatura (cm)</label>
                <input type="number" step="0.1" name="height_cm" value={form.height_cm} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Grupo</label>
                <input type="number" name="training_group" value={form.training_group} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Instructor</label>
                <select name="instructor_id" value={form.instructor_id} onChange={handleChange} className={inputClass}>
                  <option value="">Sin asignar</option>
                  {instructors.map(i => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Hora Entrada</label>
                <input type="time" name="entry_time_start" value={form.entry_time_start} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Hora Salida</label>
                <input type="time" name="entry_time_end" value={form.entry_time_end} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Tarjeta RFID</label>
                <input name="rfid_card" value={form.rfid_card} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="parking" checked={form.parking} onChange={handleChange}
                    className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500" />
                  <span className="text-xs font-medium text-gray-700">Usa Estacionamiento</span>
                </label>
              </div>
            </div>
          </fieldset>

          {/* Observaciones */}
          <fieldset className="mb-6">
            <legend className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 border-b pb-2">Observaciones</legend>
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={2}
              placeholder="Notas adicionales..."
              className={inputClass + " resize-none"} />
          </fieldset>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center gap-2">
              <Save size={18} />
              {saving ? 'Guardando...' : (isEditing ? 'Actualizar' : 'Registrar')}
            </button>
          </div>
        </form>
      </div>

      {showWebcam && (
        <WebcamCapture
          onCapture={(file, preview) => {
            setPhotoFile(file);
            setPhotoPreview(preview);
            setShowWebcam(false);
          }}
          onClose={() => setShowWebcam(false)}
        />
      )}
    </div>
  );
}
