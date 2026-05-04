const DAY_NAMES = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export default function WeekStrip({ selectedDate, onSelect }) {
  // Get Monday of the current week
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }

  const selected = selectedDate ? new Date(selectedDate) : today;

  return (
    <div className="flex gap-2 overflow-x-auto py-3 px-1 no-scrollbar">
      {days.map((d) => {
        const isSelected = d.toDateString() === selected.toDateString();
        const isToday = d.toDateString() === today.toDateString();
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

        return (
          <button
            key={dateStr}
            onClick={() => onSelect(dateStr)}
            className={`flex flex-col items-center min-w-[48px] py-2 px-2 rounded-xl transition-colors ${
              isSelected
                ? 'bg-blue-600 text-white'
                : isToday
                  ? 'bg-gray-800 text-blue-400'
                  : 'bg-gray-900 text-gray-400 hover:bg-gray-800'
            }`}
          >
            <span className="text-[10px] uppercase">{DAY_NAMES[d.getDay()]}</span>
            <span className="text-lg font-bold">{d.getDate()}</span>
          </button>
        );
      })}
    </div>
  );
}
