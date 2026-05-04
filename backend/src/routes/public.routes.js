const express = require('express');
const { Op } = require('sequelize');
const mainDb = require('../models');
const tenantDbManager = require('../services/TenantDbManager');

const router = express.Router();

// GET /api/public/gym/:slug — public landing page data
router.get('/gym/:slug', async (req, res) => {
  try {
    const tenant = await mainDb.Tenant.findOne({
      where: { slug: req.params.slug, active: true },
      attributes: [
        'id', 'name', 'slug', 'logo_url', 'primary_color', 'secondary_color',
        'address', 'phone', 'email',
        'hero_image_url', 'landing_tagline', 'landing_description', 'hero_cta_text',
        'db_name',
      ],
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Gimnasio no encontrado' });
    }

    // Resolve the correct DB for this tenant
    let db;
    if (tenant.db_name) {
      db = await tenantDbManager.getModels(tenant);
    } else {
      db = mainDb;
    }

    const planWhere = { active: true, show_on_landing: true };
    if (!tenant.db_name) planWhere.tenant_id = tenant.id;

    const plans = await db.Plan.findAll({
      where: planWhere,
      attributes: ['id', 'name', 'duration_days', 'price', 'description', 'promo_price', 'promo_label'],
      order: [['price', 'ASC']],
    });

    const today = new Date().toISOString().split('T')[0];
    const classWhere = {
      active: true,
      day_of_week: { [Op.ne]: null },
      [Op.or]: [
        { valid_until: null },
        { valid_until: { [Op.gte]: today } },
      ],
    };
    if (!tenant.db_name) classWhere.tenant_id = tenant.id;

    const classes = await db.ClassSchedule.findAll({
      where: classWhere,
      attributes: ['id', 'title', 'plan_type', 'day_of_week', 'start_time', 'end_time', 'max_capacity', 'location'],
      include: [{ model: db.Instructor, attributes: ['id', 'name'] }],
      order: [['day_of_week', 'ASC'], ['start_time', 'ASC']],
    });

    // Remove db_name from response
    const tenantData = tenant.toJSON();
    delete tenantData.db_name;

    res.json({ tenant: tenantData, plans, classes });
  } catch (err) {
    console.error('Public gym landing error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
