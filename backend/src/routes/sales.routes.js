const express = require('express');
const { Op } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner', 'receptionist'));

// GET /api/sales
router.get('/', async (req, res) => {
  try {
    const { Sale, SaleItem, Product, Member, User } = req.db;
    const { start_date, end_date, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const where = {};

    if (start_date && end_date) {
      where.created_at = { [Op.between]: [new Date(start_date), new Date(end_date + 'T23:59:59')] };
    }

    const { rows, count } = await Sale.findAndCountAll({
      where: tenantWhere(req, where),
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        { model: User, attributes: ['id', 'full_name'] },
        { model: SaleItem, include: [{ model: Product, attributes: ['id', 'name'] }] },
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      sales: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (err) {
    console.error('Error listing sales:', err);
    res.status(500).json({ error: 'Error al listar ventas' });
  }
});

// POST /api/sales
router.post('/', async (req, res) => {
  const { Sale, SaleItem, Product, Member } = req.db;
  const t = await req.db.sequelize.transaction();
  try {
    const { member_id, items, payment_method, invoice_number, client_name, client_ruc } = req.body;

    if (!items || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ error: 'Debe incluir al menos un producto' });
    }

    let total = 0;
    const saleItems = [];

    for (const item of items) {
      const product = await Product.findByPk(item.product_id, { transaction: t });
      if (!product) {
        await t.rollback();
        return res.status(404).json({ error: `Producto ${item.product_id} no encontrado` });
      }
      if (product.tenant_id !== req.tenantId) {
        await t.rollback();
        return res.status(404).json({ error: `Producto ${item.product_id} no encontrado` });
      }
      if (product.stock < item.quantity) {
        await t.rollback();
        return res.status(400).json({ error: `Stock insuficiente de ${product.name}` });
      }

      const subtotal = parseInt(product.sale_price) * item.quantity;
      total += subtotal;

      saleItems.push({
        product_id: product.id,
        quantity: item.quantity,
        unit_price: product.sale_price,
        subtotal,
      });

      await product.update({ stock: product.stock - item.quantity }, { transaction: t });
    }

    const sale = await Sale.create(injectTenantId(req, {
      member_id: member_id || null,
      user_id: req.user.id,
      total,
      payment_method: payment_method || 'cash',
      invoice_number: invoice_number || null,
      client_name: client_name || null,
      client_ruc: client_ruc || null,
    }), { transaction: t });

    for (const item of saleItems) {
      await SaleItem.create({ ...item, sale_id: sale.id }, { transaction: t });
    }

    await t.commit();

    const result = await Sale.findByPk(sale.id, {
      include: [
        { model: SaleItem, include: [{ model: Product, attributes: ['id', 'name'] }] },
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
      ],
    });

    res.status(201).json(result);
  } catch (err) {
    await t.rollback();
    console.error('Error creating sale:', err);
    res.status(500).json({ error: 'Error al procesar venta' });
  }
});

module.exports = router;
