const express = require('express');
const { Op, fn, col } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner', 'receptionist'));

// GET /api/expenses
router.get('/', async (req, res) => {
  try {
    const { Expense, User } = req.db;
    const { start_date, end_date, category, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const where = {};

    if (category) where.category = category;
    if (start_date && end_date) {
      where.date = { [Op.between]: [start_date, end_date] };
    }

    const { rows, count } = await Expense.findAndCountAll({
      where: tenantWhere(req, where),
      include: [{ model: User, attributes: ['id', 'full_name'] }],
      order: [['date', 'DESC'], ['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      expenses: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (err) {
    console.error('Error listing expenses:', err);
    res.status(500).json({ error: 'Error al listar gastos' });
  }
});

// GET /api/expenses/categories
router.get('/categories', async (req, res) => {
  try {
    const { Expense } = req.db;
    const categories = await Expense.findAll({
      attributes: [[fn('DISTINCT', col('category')), 'category']],
      where: tenantWhere(req, {}),
      raw: true,
    });
    const defaults = ['Sueldos', 'Insumos', 'Librería', 'Mantenimiento', 'Servicios', 'Otros'];
    const existing = categories.map(c => c.category);
    const all = [...new Set([...defaults, ...existing])].sort();
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: 'Error al listar categorías' });
  }
});

// POST /api/expenses
router.post('/', async (req, res) => {
  try {
    const { Expense } = req.db;
    const expense = await Expense.create(injectTenantId(req, {
      ...req.body,
      user_id: req.user.id,
    }));
    res.status(201).json(expense);
  } catch (err) {
    console.error('Error creating expense:', err);
    res.status(500).json({ error: 'Error al registrar gasto' });
  }
});

// PUT /api/expenses/:id
router.put('/:id', async (req, res) => {
  try {
    const { Expense } = req.db;
    const expense = await Expense.findByPk(req.params.id);
    if (!expense) return res.status(404).json({ error: 'Gasto no encontrado' });
    if (expense.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Gasto no encontrado' });
    await expense.update(req.body);
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar gasto' });
  }
});

// DELETE /api/expenses/:id
router.delete('/:id', async (req, res) => {
  try {
    const { Expense } = req.db;
    const expense = await Expense.findByPk(req.params.id);
    if (!expense) return res.status(404).json({ error: 'Gasto no encontrado' });
    if (expense.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Gasto no encontrado' });
    await expense.destroy();
    res.json({ message: 'Gasto eliminado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar gasto' });
  }
});

module.exports = router;
