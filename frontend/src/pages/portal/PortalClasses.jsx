import { useState, useEffect } from 'react';
import { Clock, MapPin, Users, Check } from 'lucide-react';
import WeekStrip from '../../components/portal/WeekStrip';
import memberApi from '../../api/memberClient';

export default function PortalClasses() {
  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(null);

  const fetchClasses = () => {
    setLoading(true);
    // Get Monday of the week containing selectedDate (parse as local date)
    const [y, m, day] = selectedDate.split('-').map(Number);
    const d = new Date(y, m - 1, day);
    const dayOfWeek = d.getDay();
    const monday = new Date(d);
    monday.setDate(d.getDate() - ((dayOfWeek + 6) % 7));
    const weekStart = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;

    memberApi.get(`/member-portal/classes?week_start=${weekStart}`)
      .then(({ data }) => setClasses(data))
      .catch(() => setClasses([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchClasses();
  }, [selectedDate]);

  const handleBook = async (classId) => {
    setBookingLoading(classId);
    try {
      await memberApi.post('/member-portal/bookings', {
        class_schedule_id: classId,
        booking_date: selectedDate,
      });
      fetchClasses();
    } catch (err) {
      alert(err.response?.data?.error || 'Error al reservar');
    } finally {
      setBookingLoading(null);
    }
  };

  const handleCancel = async (bookingId) => {
    setBookingLoading(bookingId);
    try {
      await memberApi.delete(`/member-portal/bookings/${bookingId}`);
      fetchClasses();
    } catch (err) {
      alert(err.response?.data?.error || 'Error al cancelar');
    } finally {
      setBookingLoading(null);
    }
  };

  // Filter classes for selected day
  // Use local date parsing to avoid timezone shift
  const [sy, sm, sd] = selectedDate.split('-').map(Number);
  const selectedDayOfWeek = new Date(sy, sm - 1, sd).getDay();
  const dayClasses = classes.filter(c =>
    c.day_of_week === selectedDayOfWeek ||
    c.specific_date === selectedDate
  );

  const planTypeColors = {
    calistenia: 'bg-primary-500/20 text-primary-400',
    gap: 'bg-pink-500/20 text-pink-400',
    kids: 'bg-blue-500/20 text-blue-400',
    fullpower: 'bg-red-500/20 text-red-400',
    colonia: 'bg-teal-500/20 text-teal-400',
    personalizado: 'bg-purple-500/20 text-purple-400',
  };

  return (
    <div className="px-5 pt-6">
      <h1 className="text-xl font-bold mb-1">Clases</h1>
      <div className="h-1 w-12 bg-blue-500 rounded mb-4" />

      <WeekStrip selectedDate={selectedDate} onSelect={setSelectedDate} />

      {loading ? (
        <div className="text-center text-gray-500 py-12">Cargando clases...</div>
      ) : dayClasses.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">No hay clases programadas para este día</p>
        </div>
      ) : (
        <div className="space-y-3 mt-4">
          {dayClasses.map((cls) => {
            const spotsLeft = cls.max_capacity - cls.bookingCount;
            const isFull = spotsLeft <= 0;
            const myBooking = cls.myBooking;
            const isBooked = myBooking && myBooking.status === 'booked';
            const colorClass = planTypeColors[cls.plan_type] || 'bg-gray-700/30 text-gray-400';

            return (
              <div key={cls.id} className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${colorClass}`}>
                      {cls.plan_type}
                    </span>
                    <h3 className="font-semibold mt-1">{cls.title}</h3>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-gray-400 text-sm">
                      <Clock size={14} />
                      <span>{cls.start_time?.slice(0, 5)} - {cls.end_time?.slice(0, 5)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                  <span>{cls.Instructor?.name}</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} />
                    {cls.location}
                  </span>
                  <span className={`flex items-center gap-1 ${isFull ? 'text-red-400' : spotsLeft <= 3 ? 'text-yellow-400' : ''}`}>
                    <Users size={12} />
                    {spotsLeft} cupos
                  </span>
                </div>

                {isBooked ? (
                  <button
                    onClick={() => handleCancel(myBooking.id)}
                    disabled={bookingLoading === myBooking.id}
                    className="w-full flex items-center justify-center gap-2 bg-primary-900/30 border border-primary-700 text-primary-400 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    <Check size={16} />
                    {bookingLoading === myBooking.id ? 'Cancelando...' : 'Reservado - Toca para cancelar'}
                  </button>
                ) : isFull ? (
                  <div className="w-full text-center bg-gray-800 text-gray-500 py-2.5 rounded-xl text-sm font-semibold">
                    Clase llena
                  </div>
                ) : (
                  <button
                    onClick={() => handleBook(cls.id)}
                    disabled={bookingLoading === cls.id}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white py-2.5 rounded-xl text-sm font-bold transition-colors"
                  >
                    {bookingLoading === cls.id ? 'Reservando...' : 'Reservar'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
