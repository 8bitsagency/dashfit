const express = require('express');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();

// GET /api/instructors
router.get('/', auth, tenantContext, async (req, res) => {
  try {
    const { Instructor } = req.db;
    const instructors = await Instructor.findAll({
      where: tenantWhere(req, { active: true }),
      order: [['name', 'ASC']],
    });
    res.json(instructors);
  } catch (err) {
    res.status(500).json({ error: 'Error al listar instructores' });
  }
});

// POST /api/instructors
router.post('/', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Instructor } = req.db;
    const instructor = await Instructor.create(injectTenantId(req, req.body));
    res.status(201).json(instructor);
  } catch (err) {
    res.status(500).json({ error: 'Error al crear instructor' });
  }
});

// PUT /api/instructors/:id
router.put('/:id', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Instructor } = req.db;
    const instructor = await Instructor.findByPk(req.params.id);
    if (!instructor) return res.status(404).json({ error: 'Instructor no encontrado' });
    if (instructor.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Instructor no encontrado' });
    await instructor.update(req.body);
    res.json(instructor);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar instructor' });
  }
});

module.exports = router;
