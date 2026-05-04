const express = require('express');
const { Op } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();

// GET /api/members
router.get('/', auth, tenantContext, async (req, res) => {
  try {
    const { Member, Instructor } = req.db;
    const { search, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (status) where.status = status;
    if (search) {
      where[Op.or] = [
        { first_name: { [Op.iLike]: `%${search}%` } },
        { last_name: { [Op.iLike]: `%${search}%` } },
        { cedula: { [Op.iLike]: `%${search}%` } },
        { code: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { rows, count } = await Member.findAndCountAll({
      where: tenantWhere(req, where),
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
      ],
      order: [['last_name', 'ASC'], ['first_name', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      members: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (err) {
    console.error('Error listing members:', err);
    res.status(500).json({ error: 'Error al listar miembros' });
  }
});

// GET /api/members/:id
router.get('/:id', auth, tenantContext, async (req, res) => {
  try {
    const { Member, Instructor, Subscription, Plan } = req.db;
    const member = await Member.findByPk(req.params.id, {
      include: [
        { model: Instructor, attributes: ['id', 'name'] },
        {
          model: Subscription,
          include: [{ model: Plan }],
          order: [['created_at', 'DESC']],
        },
      ],
    });
    if (!member) return res.status(404).json({ error: 'Miembro no encontrado' });
    if (member.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Miembro no encontrado' });
    res.json(member);
  } catch (err) {
    console.error('Error getting member:', err);
    res.status(500).json({ error: 'Error al obtener miembro' });
  }
});

// POST /api/members
router.post('/', auth, tenantContext, allowRoles('owner', 'receptionist'), async (req, res) => {
  try {
    const { Member } = req.db;
    const member = await Member.create(injectTenantId(req, req.body));
    res.status(201).json(member);
  } catch (err) {
    console.error('Error creating member:', err);
    res.status(500).json({ error: 'Error al crear miembro' });
  }
});

// PUT /api/members/:id
router.put('/:id', auth, tenantContext, allowRoles('owner', 'receptionist'), async (req, res) => {
  try {
    const { Member } = req.db;
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ error: 'Miembro no encontrado' });
    if (member.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Miembro no encontrado' });

    await member.update(req.body);
    res.json(member);
  } catch (err) {
    console.error('Error updating member:', err);
    res.status(500).json({ error: 'Error al actualizar miembro' });
  }
});

// DELETE /api/members/:id (soft delete - set inactive)
router.delete('/:id', auth, tenantContext, allowRoles('owner', 'receptionist'), async (req, res) => {
  try {
    const { Member } = req.db;
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ error: 'Miembro no encontrado' });
    if (member.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Miembro no encontrado' });

    await member.update({ status: 'inactive' });
    res.json({ message: 'Miembro desactivado' });
  } catch (err) {
    console.error('Error deleting member:', err);
    res.status(500).json({ error: 'Error al desactivar miembro' });
  }
});

module.exports = router;
