const mainDb = require('../models');
const tenantDbManager = require('../services/TenantDbManager');

const tenantContext = async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin') {
      const headerTenantId = req.headers['x-tenant-id'];
      req.tenantId = headerTenantId ? parseInt(headerTenantId) : null;
    } else {
      req.tenantId = req.user.tenant_id;
    }

    // Resolve req.db (models bound to the correct database)
    if (req.tenantId) {
      const tenant = await mainDb.Tenant.findByPk(req.tenantId);
      if (!tenant) {
        return res.status(404).json({ error: 'Tenant no encontrado' });
      }
      req.db = await tenantDbManager.getModels(tenant);
    } else {
      // Superadmin without tenant context → use main DB
      req.db = mainDb;
    }

    next();
  } catch (err) {
    console.error('Tenant context error:', err);
    res.status(500).json({ error: 'Error resolviendo tenant' });
  }
};

module.exports = { tenantContext };
