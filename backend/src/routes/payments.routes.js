const express = require('express');
const { Op, fn, col } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner', 'receptionist'));

// GET /api/payments/daily-cash — daily cash summary
router.get('/daily-cash', async (req, res) => {
  try {
    const { Payment, Sale, Expense, Member, User, SaleItem, Product } = req.db;
    const sequelize = req.db.sequelize;
    const today = new Date().toISOString().split('T')[0];
    const isOwner = req.user.role === 'owner' || req.user.role === 'superadmin';

    const paymentWhere = {
      tenant_id: req.tenantId,
      payment_date: today,
      voided: false,
    };
    const saleWhere = {
      tenant_id: req.tenantId,
      [Op.and]: sequelize.where(fn('DATE', col('created_at')), today),
    };
    const expenseWhere = {
      tenant_id: req.tenantId,
      date: today,
    };

    if (!isOwner) {
      paymentWhere.user_id = req.user.id;
      saleWhere.user_id = req.user.id;
      expenseWhere.user_id = req.user.id;
    }

    const paymentsTotal = await Payment.sum('amount', { where: paymentWhere }) || 0;
    const salesTotal = await Sale.sum('total', { where: saleWhere }) || 0;
    const expensesTotal = await Expense.sum('amount', { where: expenseWhere }) || 0;

    const recentPayments = await Payment.findAll({
      where: paymentWhere,
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        { model: User, attributes: ['id', 'full_name'] },
      ],
      order: [['created_at', 'DESC']],
      limit: 10,
    });

    const recentSales = await Sale.findAll({
      where: saleWhere,
      include: [
        { model: User, attributes: ['id', 'full_name'] },
        { model: SaleItem, include: [{ model: Product, attributes: ['id', 'name'] }] },
      ],
      order: [['created_at', 'DESC']],
      limit: 10,
    });

    const recentExpenses = await Expense.findAll({
      where: expenseWhere,
      include: [{ model: User, attributes: ['id', 'full_name'] }],
      order: [['created_at', 'DESC']],
      limit: 10,
    });

    const income = parseInt(paymentsTotal) + parseInt(salesTotal);
    const expenses = parseInt(expensesTotal);

    res.json({
      payments: parseInt(paymentsTotal),
      sales: parseInt(salesTotal),
      expenses,
      income,
      net: income - expenses,
      date: today,
      total: income,
      recentPayments,
      recentSales,
      recentExpenses,
    });
  } catch (err) {
    console.error('Daily cash error:', err);
    res.status(500).json({ error: 'Error al obtener caja diaria' });
  }
});

// GET /api/payments/daily-closing?date=2026-02-27
router.get('/daily-closing', async (req, res) => {
  try {
    const { Payment, Sale, Expense, Member, User, SaleItem, Product, Subscription, Plan } = req.db;
    const sequelize = req.db.sequelize;
    const date = req.query.date || new Date().toISOString().split('T')[0];

    const payments = await Payment.findAll({
      where: {
        tenant_id: req.tenantId,
        payment_date: date,
        voided: false,
      },
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        { model: User, attributes: ['id', 'full_name'] },
        {
          model: Subscription,
          attributes: ['id', 'plan_id'],
          include: [{ model: Plan, attributes: ['id', 'name'] }],
        },
      ],
      order: [['created_at', 'ASC']],
    });

    const sales = await Sale.findAll({
      where: {
        tenant_id: req.tenantId,
        [Op.and]: sequelize.where(fn('DATE', col('Sale.created_at')), date),
      },
      include: [
        { model: User, attributes: ['id', 'full_name'] },
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        {
          model: SaleItem,
          include: [{ model: Product, attributes: ['id', 'name'] }],
        },
      ],
      order: [['created_at', 'ASC']],
    });

    const expenses = await Expense.findAll({
      where: {
        tenant_id: req.tenantId,
        date,
      },
      include: [{ model: User, attributes: ['id', 'full_name'] }],
      order: [['created_at', 'ASC']],
    });

    const totalPayments = payments.reduce((s, p) => s + parseInt(p.amount), 0);
    const totalSales = sales.reduce((s, sale) => s + parseInt(sale.total), 0);
    const totalExpenses = expenses.reduce((s, e) => s + parseInt(e.amount), 0);

    res.json({
      date,
      payments,
      sales,
      expenses,
      summary: {
        totalPayments,
        totalSales,
        totalIncome: totalPayments + totalSales,
        totalExpenses,
        netBalance: totalPayments + totalSales - totalExpenses,
      },
    });
  } catch (err) {
    console.error('Daily closing error:', err);
    res.status(500).json({ error: 'Error al generar cierre diario' });
  }
});

// GET /api/payments
router.get('/', async (req, res) => {
  try {
    const { Payment, Member, User } = req.db;
    const { start_date, end_date, member_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const where = { voided: false };
    if (member_id) where.member_id = member_id;
    if (start_date && end_date) {
      where.payment_date = { [Op.between]: [start_date, end_date] };
    }

    const { rows, count } = await Payment.findAndCountAll({
      where: tenantWhere(req, where),
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name', 'code'] },
        { model: User, attributes: ['id', 'full_name'] },
      ],
      order: [['payment_date', 'DESC'], ['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      payments: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (err) {
    console.error('Error listing payments:', err);
    res.status(500).json({ error: 'Error al listar pagos' });
  }
});

// POST /api/payments
router.post('/', async (req, res) => {
  try {
    const { Payment } = req.db;
    const payment = await Payment.create(injectTenantId(req, {
      ...req.body,
      user_id: req.user.id,
    }));
    res.status(201).json(payment);
  } catch (err) {
    console.error('Error creating payment:', err);
    res.status(500).json({ error: 'Error al registrar pago' });
  }
});

// PUT /api/payments/:id/void
router.put('/:id/void', async (req, res) => {
  try {
    const { Payment } = req.db;
    const payment = await Payment.findByPk(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Pago no encontrado' });
    if (payment.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Pago no encontrado' });

    await payment.update({
      voided: true,
      voided_at: new Date(),
      voided_by: req.user.id,
    });
    res.json({ message: 'Pago anulado' });
  } catch (err) {
    console.error('Error voiding payment:', err);
    res.status(500).json({ error: 'Error al anular pago' });
  }
});

module.exports = router;
