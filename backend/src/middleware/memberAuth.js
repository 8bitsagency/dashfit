const jwt = require('jsonwebtoken');
const mainDb = require('../models');
const tenantDbManager = require('../services/TenantDbManager');

const memberAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'member') {
      return res.status(401).json({ error: 'Token inválido para portal de miembro' });
    }
    req.member = { id: decoded.memberId, tenant_id: decoded.tenant_id };
    req.tenantId = decoded.tenant_id;

    // Resolve DB connection for this tenant
    const tenant = await mainDb.Tenant.findByPk(decoded.tenant_id);
    if (tenant && tenant.db_name) {
      req.db = await tenantDbManager.getModels(tenant);
    } else {
      req.db = mainDb;
    }

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

module.exports = { memberAuth };
