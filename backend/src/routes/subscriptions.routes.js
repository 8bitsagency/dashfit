const express = require('express');
const { Op } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner', 'receptionist'));

// GET /api/subscriptions (with filters)
router.get('/', async (req, res) => {
  try {
    const { Subscription, Member, Plan } = req.db;
    const { member_id, status, expiring_days } = req.query;
    const where = {};

    if (member_id) where.member_id = member_id;
    if (status) where.status = status;

    // Filter by upcoming expirations
    if (expiring_days) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + parseInt(expiring_days));
      where.end_date = { [Op.between]: [new Date().toISOString().split('T')[0], futureDate.toISOString().split('T')[0]] };
      where.status = 'active';
    }

    const subscriptions = await Subscription.findAll({
      where: tenantWhere(req, where),
      include: [
        { model: Member, attributes: ['id', 'code', 'first_name', 'last_name', 'cell_phone'] },
        { model: Plan, attributes: ['id', 'name', 'duration_days', 'price'] },
      ],
      order: [['end_date', 'ASC']],
    });

    res.json(subscriptions);
  } catch (err) {
    console.error('Error listing subscriptions:', err);
    res.status(500).json({ error: 'Error al listar suscripciones' });
  }
});

// POST /api/subscriptions
router.post('/', async (req, res) => {
  try {
    const { Subscription, Member, Plan } = req.db;
    const { member_id, plan_id, start_date } = req.body;

    const plan = await Plan.findByPk(plan_id);
    if (!plan) return res.status(404).json({ error: 'Plan no encontrado' });
    if (plan.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Plan no encontrado' });

    const start = new Date(start_date);
    const end = new Date(start);
    end.setDate(end.getDate() + plan.duration_days);

    // Deactivate any current active subscription
    await Subscription.update(
      { status: 'expired' },
      { where: tenantWhere(req, { member_id, status: 'active' }) }
    );

    const subscription = await Subscription.create(injectTenantId(req, {
      member_id,
      plan_id,
      start_date: start.toISOString().split('T')[0],
      end_date: end.toISOString().split('T')[0],
      status: 'active',
    }));

    // Activate the member
    await Member.update({ status: 'active' }, { where: tenantWhere(req, { id: member_id }) });

    const result = await Subscription.findByPk(subscription.id, {
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        { model: Plan },
      ],
    });

    res.status(201).json(result);
  } catch (err) {
    console.error('Error creating subscription:', err);
    res.status(500).json({ error: 'Error al crear suscripción' });
  }
});

// PUT /api/subscriptions/:id/cancel
router.put('/:id/cancel', async (req, res) => {
  try {
    const { Subscription } = req.db;
    const sub = await Subscription.findByPk(req.params.id);
    if (!sub) return res.status(404).json({ error: 'Suscripción no encontrada' });
    if (sub.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Suscripción no encontrada' });

    await sub.update({ status: 'cancelled' });
    res.json({ message: 'Suscripción cancelada' });
  } catch (err) {
    res.status(500).json({ error: 'Error al cancelar suscripción' });
  }
});

module.exports = router;
