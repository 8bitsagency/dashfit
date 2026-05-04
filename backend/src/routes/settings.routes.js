const express = require('express');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');

const router = express.Router();

// GET /api/settings/landing
router.get('/landing', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Tenant } = req.db;
    const tenant = await Tenant.findByPk(req.tenantId, {
      attributes: ['id', 'landing_tagline', 'landing_description', 'hero_image_url', 'hero_cta_text', 'slug'],
    });
    if (!tenant) return res.status(404).json({ error: 'Tenant no encontrado' });
    res.json(tenant);
  } catch (err) {
    console.error('Settings landing GET error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /api/settings/landing
router.put('/landing', auth, tenantContext, allowRoles('owner'), async (req, res) => {
  try {
    const { Tenant } = req.db;
    const { landing_tagline, landing_description, hero_cta_text } = req.body;
    const tenant = await Tenant.findByPk(req.tenantId);
    if (!tenant) return res.status(404).json({ error: 'Tenant no encontrado' });
    await tenant.update({ landing_tagline, landing_description, hero_cta_text });
    res.json(tenant);
  } catch (err) {
    console.error('Settings landing PUT error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
