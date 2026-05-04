const express = require('express');
const { Op, fn, col } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner'));

// GET /api/reports/monthly?year=2026&month=1
router.get('/monthly', async (req, res) => {
  try {
    const { Payment, Expense, User } = req.db;
    const { year, month } = req.query;
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const totalIncome = await Payment.sum('amount', {
      where: {
        tenant_id: req.tenantId,
        payment_date: { [Op.between]: [startDate, endDate] },
        voided: false,
      },
    }) || 0;

    const totalExpenses = await Expense.sum('amount', {
      where: {
        tenant_id: req.tenantId,
        date: { [Op.between]: [startDate, endDate] },
      },
    }) || 0;

    const dailyIncome = await Payment.findAll({
      attributes: [
        ['payment_date', 'date'],
        [fn('SUM', col('amount')), 'total'],
      ],
      where: {
        tenant_id: req.tenantId,
        payment_date: { [Op.between]: [startDate, endDate] },
        voided: false,
      },
      group: ['payment_date'],
      order: [['payment_date', 'ASC']],
      raw: true,
    });

    const expensesByCategory = await Expense.findAll({
      attributes: [
        'category',
        [fn('SUM', col('amount')), 'total'],
      ],
      where: {
        tenant_id: req.tenantId,
        date: { [Op.between]: [startDate, endDate] },
      },
      group: ['category'],
      raw: true,
    });

    const incomeByUser = await Payment.findAll({
      attributes: [
        'user_id',
        [fn('SUM', col('Payment.amount')), 'total'],
      ],
      where: {
        tenant_id: req.tenantId,
        payment_date: { [Op.between]: [startDate, endDate] },
        voided: false,
      },
      include: [{ model: User, attributes: ['full_name'] }],
      group: ['user_id', 'User.id'],
      raw: true,
    });

    res.json({
      period: { year: parseInt(year), month: parseInt(month) },
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      dailyIncome,
      expensesByCategory,
      incomeByUser,
    });
  } catch (err) {
    console.error('Error generating report:', err);
    res.status(500).json({ error: 'Error al generar reporte' });
  }
});

module.exports = router;
