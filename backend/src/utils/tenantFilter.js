function tenantWhere(req, extra = {}) {
  return { tenant_id: req.tenantId, ...extra };
}

function injectTenantId(req, data) {
  return { ...data, tenant_id: req.tenantId };
}

module.exports = { tenantWhere, injectTenantId };
