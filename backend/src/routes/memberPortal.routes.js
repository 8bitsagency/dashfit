const express = require('express');
const { Op } = require('sequelize');
const { memberAuth } = require('../middleware/memberAuth');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(memberAuth);

// GET /api/member-portal/profile
router.get('/profile', async (req, res) => {
  try {
    const { Member, Subscription, Plan, Instructor } = req.db;
    const member = await Member.findByPk(req.member.id, {
      attributes: { exclude: ['pin_hash'] },
      include: [
        {
          model: Subscription,
          where: { status: 'active' },
          required: false,
          limit: 1,
          order: [['end_date', 'DESC']],
          include: [{ model: Plan }],
        },
        { model: Instructor },
      ],
    });
    if (member && member.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Miembro no encontrado' });
    res.json(member);
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/subscription
router.get('/subscription', async (req, res) => {
  try {
    const { Subscription, Plan } = req.db;
    const sub = await Subscription.findOne({
      where: tenantWhere(req, { member_id: req.member.id, status: 'active' }),
      order: [['end_date', 'DESC']],
      include: [{ model: Plan }],
    });

    if (!sub) {
      return res.json(null);
    }

    const today = new Date();
    const endDate = new Date(sub.end_date);
    const daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
    const startDate = new Date(sub.start_date);
    const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const progressPct = totalDays > 0 ? Math.round(((totalDays - daysRemaining) / totalDays) * 100) : 0;

    res.json({
      ...sub.toJSON(),
      daysRemaining: Math.max(0, daysRemaining),
      totalDays,
      progressPct: Math.min(100, Math.max(0, progressPct)),
    });
  } catch (err) {
    console.error('Subscription error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/payments
router.get('/payments', async (req, res) => {
  try {
    const { Payment, Subscription, Plan } = req.db;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const { count, rows } = await Payment.findAndCountAll({
      where: tenantWhere(req, { member_id: req.member.id, voided: false }),
      order: [['payment_date', 'DESC']],
      limit,
      offset: (page - 1) * limit,
      include: [{ model: Subscription, include: [{ model: Plan }] }],
    });

    res.json({ payments: rows, total: count, page, totalPages: Math.ceil(count / limit) });
  } catch (err) {
    console.error('Payments error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/classes
router.get('/classes', async (req, res) => {
  try {
    const { ClassSchedule, ClassBooking, Instructor } = req.db;
    const weekStart = req.query.week_start;
    let fromDate, toDate;

    if (weekStart) {
      fromDate = new Date(weekStart);
      toDate = new Date(fromDate);
      toDate.setDate(toDate.getDate() + 6);
    } else {
      const today = new Date();
      const dayOfWeek = today.getDay();
      fromDate = new Date(today);
      fromDate.setDate(today.getDate() - dayOfWeek + 1);
      toDate = new Date(fromDate);
      toDate.setDate(fromDate.getDate() + 6);
    }

    const fromStr = fromDate.toISOString().split('T')[0];
    const toStr = toDate.toISOString().split('T')[0];

    const classes = await ClassSchedule.findAll({
      where: tenantWhere(req, {
        active: true,
        [Op.or]: [
          {
            day_of_week: { [Op.ne]: null },
            [Op.or]: [
              { valid_from: null },
              {
                valid_from: { [Op.lte]: toStr },
                valid_until: { [Op.gte]: fromStr },
              },
            ],
          },
          {
            specific_date: { [Op.between]: [fromStr, toStr] },
          },
        ],
      }),
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
        {
          model: ClassBooking,
          where: {
            booking_date: { [Op.between]: [fromStr, toStr] },
            status: { [Op.ne]: 'cancelled' },
          },
          required: false,
        },
      ],
      order: [['start_time', 'ASC']],
    });

    const result = classes.map(c => {
      const json = c.toJSON();
      json.bookingCount = json.ClassBookings?.length || 0;
      json.myBooking = json.ClassBookings?.find(b => b.member_id === req.member.id) || null;
      delete json.ClassBookings;
      return json;
    });

    res.json(result);
  } catch (err) {
    console.error('Classes error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/member-portal/bookings
router.post('/bookings', async (req, res) => {
  try {
    const { Subscription, ClassSchedule, ClassBooking } = req.db;
    const { class_schedule_id, booking_date } = req.body;

    const activeSub = await Subscription.findOne({
      where: tenantWhere(req, { member_id: req.member.id, status: 'active' }),
    });
    if (!activeSub) {
      return res.status(400).json({ error: 'No tienes una suscripción activa' });
    }

    const classSchedule = await ClassSchedule.findByPk(class_schedule_id);
    if (!classSchedule || !classSchedule.active) {
      return res.status(404).json({ error: 'Clase no encontrada' });
    }
    if (classSchedule.tenant_id !== req.tenantId) {
      return res.status(404).json({ error: 'Clase no encontrada' });
    }

    const currentBookings = await ClassBooking.count({
      where: {
        class_schedule_id,
        booking_date,
        status: { [Op.ne]: 'cancelled' },
      },
    });
    if (currentBookings >= classSchedule.max_capacity) {
      return res.status(400).json({ error: 'Clase llena, no hay cupos disponibles' });
    }

    const existing = await ClassBooking.findOne({
      where: {
        member_id: req.member.id,
        class_schedule_id,
        booking_date,
        status: { [Op.ne]: 'cancelled' },
      },
    });
    if (existing) {
      return res.status(400).json({ error: 'Ya tienes una reserva para esta clase' });
    }

    const booking = await ClassBooking.create(injectTenantId(req, {
      member_id: req.member.id,
      class_schedule_id,
      booking_date,
    }));

    res.status(201).json(booking);
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// DELETE /api/member-portal/bookings/:id
router.delete('/bookings/:id', async (req, res) => {
  try {
    const { ClassBooking } = req.db;
    const booking = await ClassBooking.findOne({
      where: tenantWhere(req, { id: req.params.id, member_id: req.member.id }),
    });

    if (!booking) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }

    if (booking.status !== 'booked') {
      return res.status(400).json({ error: 'Solo se pueden cancelar reservas pendientes' });
    }

    booking.status = 'cancelled';
    await booking.save();
    res.json({ message: 'Reserva cancelada' });
  } catch (err) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/bookings
router.get('/bookings', async (req, res) => {
  try {
    const { ClassBooking, ClassSchedule, Instructor } = req.db;
    const bookings = await ClassBooking.findAll({
      where: tenantWhere(req, { member_id: req.member.id }),
      order: [['booking_date', 'DESC']],
      limit: 50,
      include: [{
        model: ClassSchedule,
        include: [{ model: Instructor, attributes: ['id', 'name'] }],
      }],
    });
    res.json(bookings);
  } catch (err) {
    console.error('Bookings error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/routines
router.get('/routines', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise, Instructor } = req.db;
    const routines = await WorkoutRoutine.findAll({
      where: tenantWhere(req, { member_id: req.member.id, active: true }),
      order: [['order', 'ASC']],
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
        { model: WorkoutExercise, attributes: ['id'] },
      ],
    });

    const result = routines.map(r => {
      const json = r.toJSON();
      json.exerciseCount = json.WorkoutExercises?.length || 0;
      delete json.WorkoutExercises;
      return json;
    });

    res.json(result);
  } catch (err) {
    console.error('Routines error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/routines/:id
router.get('/routines/:id', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise, Instructor } = req.db;
    const routine = await WorkoutRoutine.findOne({
      where: tenantWhere(req, { id: req.params.id, member_id: req.member.id }),
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
        { model: WorkoutExercise, order: [['order', 'ASC']] },
      ],
      order: [[WorkoutExercise, 'order', 'ASC']],
    });

    if (!routine) {
      return res.status(404).json({ error: 'Rutina no encontrada' });
    }

    res.json(routine);
  } catch (err) {
    console.error('Routine detail error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/member-portal/workout-log
router.post('/workout-log', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutLog } = req.db;
    const { routine_id, duration_minutes, notes } = req.body;

    const routine = await WorkoutRoutine.findOne({
      where: tenantWhere(req, { id: routine_id, member_id: req.member.id }),
    });
    if (!routine) {
      return res.status(404).json({ error: 'Rutina no encontrada' });
    }

    const log = await WorkoutLog.create(injectTenantId(req, {
      member_id: req.member.id,
      routine_id,
      duration_minutes,
      notes,
    }));

    res.status(201).json(log);
  } catch (err) {
    console.error('Workout log error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/workout-log
router.get('/workout-log', async (req, res) => {
  try {
    const { WorkoutLog, WorkoutRoutine } = req.db;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const { count, rows } = await WorkoutLog.findAndCountAll({
      where: tenantWhere(req, { member_id: req.member.id }),
      order: [['completed_at', 'DESC']],
      limit,
      offset: (page - 1) * limit,
      include: [{ model: WorkoutRoutine, attributes: ['id', 'name', 'order'] }],
    });

    res.json({ logs: rows, total: count, page, totalPages: Math.ceil(count / limit) });
  } catch (err) {
    console.error('Workout log error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/stats
router.get('/stats', async (req, res) => {
  try {
    const { WorkoutLog, ClassBooking } = req.db;
    const memberId = req.member.id;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const totalWorkouts = await WorkoutLog.count({
      where: tenantWhere(req, { member_id: memberId }),
    });

    const monthWorkouts = await WorkoutLog.count({
      where: tenantWhere(req, { member_id: memberId, completed_at: { [Op.gte]: monthStart } }),
    });

    const totalClasses = await ClassBooking.count({
      where: tenantWhere(req, { member_id: memberId, status: 'attended' }),
    });

    const monthClasses = await ClassBooking.count({
      where: tenantWhere(req, {
        member_id: memberId,
        status: 'attended',
        booking_date: { [Op.gte]: monthStart.toISOString().split('T')[0] },
      }),
    });

    const recentLogs = await WorkoutLog.findAll({
      where: tenantWhere(req, { member_id: memberId }),
      order: [['completed_at', 'DESC']],
      limit: 100,
      attributes: ['completed_at'],
    });
    const recentBookings = await ClassBooking.findAll({
      where: tenantWhere(req, { member_id: memberId, status: 'attended' }),
      order: [['booking_date', 'DESC']],
      limit: 100,
      attributes: ['booking_date'],
    });

    const activityDates = new Set();
    recentLogs.forEach(l => {
      activityDates.add(new Date(l.completed_at).toISOString().split('T')[0]);
    });
    recentBookings.forEach(b => {
      activityDates.add(b.booking_date);
    });

    let streak = 0;
    const checkWeek = new Date(now);
    checkWeek.setDate(checkWeek.getDate() - checkWeek.getDay() + 1);
    for (let i = 0; i < 52; i++) {
      const weekStart = new Date(checkWeek);
      weekStart.setDate(weekStart.getDate() - (i * 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const hasActivity = [...activityDates].some(d => {
        const date = new Date(d);
        return date >= weekStart && date <= weekEnd;
      });

      if (hasActivity) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    res.json({
      totalSessions: totalWorkouts + totalClasses,
      monthSessions: monthWorkouts + monthClasses,
      totalWorkouts,
      totalClasses,
      monthWorkouts,
      monthClasses,
      streak,
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/member-portal/attendance
router.get('/attendance', async (req, res) => {
  try {
    const { AccessLog } = req.db;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;

    const { count, rows } = await AccessLog.findAndCountAll({
      where: tenantWhere(req, { member_id: req.member.id }),
      order: [['entry_time', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    res.json({ logs: rows, total: count, page, totalPages: Math.ceil(count / limit) });
  } catch (err) {
    console.error('Attendance error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
