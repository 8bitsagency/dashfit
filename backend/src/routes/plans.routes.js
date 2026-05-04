const express = require('express');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();

// GET /api/plans
router.get('/', auth, tenantContext, async (req, res) => {
  try {
    const { Plan } = req.db;
    const plans = await Plan.findAll({
      where: tenantWhere(req, { active: true }),
      order: [['price', 'ASC']],
    });
    res.json(plans);
  } catch (err) {
    console.error('Error listing plans:', err);
    res.status(500).json({ error: 'Error al listar planes' });
  }
});

// GET /api/plans/all (including inactive, admin only)
router.get('/all', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Plan } = req.db;
    const plans = await Plan.findAll({
      where: tenantWhere(req, {}),
      order: [['price', 'ASC']],
    });
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: 'Error al listar planes' });
  }
});

// POST /api/plans
router.post('/', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Plan } = req.db;
    const plan = await Plan.create(injectTenantId(req, req.body));
    res.status(201).json(plan);
  } catch (err) {
    console.error('Error creating plan:', err);
    res.status(500).json({ error: 'Error al crear plan' });
  }
});

// PUT /api/plans/:id
router.put('/:id', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Plan } = req.db;
    const plan = await Plan.findByPk(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan no encontrado' });
    if (plan.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Plan no encontrado' });

    await plan.update(req.body);
    res.json(plan);
  } catch (err) {
    console.error('Error updating plan:', err);
    res.status(500).json({ error: 'Error al actualizar plan' });
  }
});

// DELETE /api/plans/:id (soft delete)
router.delete('/:id', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Plan } = req.db;
    const plan = await Plan.findByPk(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan no encontrado' });
    if (plan.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Plan no encontrado' });

    await plan.update({ active: false });
    res.json({ message: 'Plan desactivado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al desactivar plan' });
  }
});

module.exports = router;
