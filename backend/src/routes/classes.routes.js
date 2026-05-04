const express = require('express');
const { Op } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner', 'trainer', 'receptionist'));

// GET /api/classes
router.get('/', async (req, res) => {
  try {
    const { ClassSchedule, ClassBooking, Instructor, Member } = req.db;
    const where = {};
    if (req.query.plan_type) where.plan_type = req.query.plan_type;
    if (req.query.active !== undefined) where.active = req.query.active === 'true';
    if (req.query.instructor_id) where.instructor_id = req.query.instructor_id;

    if (req.query.week_start) {
      const fromDate = req.query.week_start;
      const toDate = new Date(fromDate);
      toDate.setDate(toDate.getDate() + 6);
      const toStr = toDate.toISOString().split('T')[0];

      where[Op.or] = [
        {
          day_of_week: { [Op.ne]: null },
          [Op.or]: [
            { valid_from: null },
            { valid_from: { [Op.lte]: toStr }, valid_until: { [Op.gte]: fromDate } },
          ],
        },
        { specific_date: { [Op.between]: [fromDate, toStr] } },
      ];
    }

    const classes = await ClassSchedule.findAll({
      where: tenantWhere(req, where),
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
        {
          model: ClassBooking,
          where: { status: { [Op.ne]: 'cancelled' } },
          required: false,
          include: [{ model: Member, attributes: ['id', 'first_name', 'last_name'] }],
        },
      ],
      order: [['day_of_week', 'ASC'], ['start_time', 'ASC']],
    });

    const result = classes.map(c => {
      const json = c.toJSON();
      json.bookingCount = json.ClassBookings?.length || 0;
      return json;
    });

    res.json(result);
  } catch (err) {
    console.error('Classes list error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/classes/bookings/today
router.get('/bookings/today', async (req, res) => {
  try {
    const { ClassBooking, ClassSchedule, Instructor, Member } = req.db;
    const today = new Date().toISOString().split('T')[0];
    const where = { booking_date: today };

    if (req.query.since) {
      where.booked_at = { [Op.gt]: new Date(req.query.since) };
    }

    const bookings = await ClassBooking.findAll({
      where: tenantWhere(req, where),
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name', 'photo_url'] },
        {
          model: ClassSchedule,
          attributes: ['id', 'title', 'plan_type', 'start_time', 'end_time'],
          include: [{ model: Instructor, attributes: ['id', 'name'] }],
        },
      ],
      order: [['booked_at', 'DESC']],
    });

    res.json(bookings);
  } catch (err) {
    console.error('Bookings today error:', err);
    res.status(500).json({ error: 'Error al cargar reservas' });
  }
});

// GET /api/classes/:id
router.get('/:id', async (req, res) => {
  try {
    const { ClassSchedule, ClassBooking, Instructor, Member } = req.db;
    const cls = await ClassSchedule.findByPk(req.params.id, {
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
        {
          model: ClassBooking,
          include: [{ model: Member, attributes: ['id', 'first_name', 'last_name', 'photo_url'] }],
        },
      ],
    });
    if (!cls) return res.status(404).json({ error: 'Clase no encontrada' });
    if (cls.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Clase no encontrada' });
    res.json(cls);
  } catch (err) {
    console.error('Class detail error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/classes
router.post('/', async (req, res) => {
  try {
    const { ClassSchedule } = req.db;
    const cls = await ClassSchedule.create(injectTenantId(req, req.body));
    res.status(201).json(cls);
  } catch (err) {
    console.error('Class create error:', err);
    res.status(500).json({ error: 'Error al crear la clase' });
  }
});

// POST /api/classes/bulk
router.post('/bulk', async (req, res) => {
  try {
    const { ClassSchedule } = req.db;
    const { classes } = req.body;
    if (!Array.isArray(classes) || classes.length === 0) {
      return res.status(400).json({ error: 'Se requiere un array de clases' });
    }
    const classesWithTenant = classes.map(c => injectTenantId(req, c));
    const created = await ClassSchedule.bulkCreate(classesWithTenant);
    res.status(201).json(created);
  } catch (err) {
    console.error('Bulk class create error:', err);
    res.status(500).json({ error: 'Error al crear las clases' });
  }
});

// PUT /api/classes/:id
router.put('/:id', async (req, res) => {
  try {
    const { ClassSchedule } = req.db;
    const cls = await ClassSchedule.findByPk(req.params.id);
    if (!cls) return res.status(404).json({ error: 'Clase no encontrada' });
    if (cls.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Clase no encontrada' });
    await cls.update(req.body);
    res.json(cls);
  } catch (err) {
    console.error('Class update error:', err);
    res.status(500).json({ error: 'Error al actualizar la clase' });
  }
});

// DELETE /api/classes/:id
router.delete('/:id', async (req, res) => {
  try {
    const { ClassSchedule } = req.db;
    const cls = await ClassSchedule.findByPk(req.params.id);
    if (!cls) return res.status(404).json({ error: 'Clase no encontrada' });
    if (cls.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Clase no encontrada' });
    cls.active = false;
    await cls.save();
    res.json({ message: 'Clase desactivada' });
  } catch (err) {
    console.error('Class delete error:', err);
    res.status(500).json({ error: 'Error al eliminar la clase' });
  }
});

module.exports = router;
