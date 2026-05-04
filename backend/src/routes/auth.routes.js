const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Tenant } = require('../models');
const { auth } = require('../middleware/auth');
const redis = require('../config/redis');
const tenantDbManager = require('../services/TenantDbManager');

const router = express.Router();

// GET /api/auth/tenants — public list of active tenants (no auth)
router.get('/tenants', async (req, res) => {
  try {
    const tenants = await Tenant.findAll({
      where: { active: true },
      attributes: ['id', 'name', 'slug', 'logo_url', 'primary_color', 'secondary_color'],
      order: [['name', 'ASC']],
    });
    res.json(tenants);
  } catch (err) {
    console.error('Tenants list error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password, tenant_id } = req.body;

    let user;
    if (!tenant_id) {
      // No tenant_id → only superadmin can login without tenant
      user = await User.findOne({ where: { username, role: 'superadmin', active: true } });
    } else {
      // Look up tenant to determine which DB to query
      const tenant = await Tenant.findByPk(tenant_id);
      if (!tenant) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      if (tenant.db_name) {
        // Tenant has separate DB — look up user there
        const tenantDb = await tenantDbManager.getModels(tenant);
        user = await tenantDb.User.findOne({ where: { username, active: true } });
      } else {
        // Backward compat: user in main DB
        user = await User.findOne({ where: { username, tenant_id, active: true } });
      }
    }

    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const payload = { id: user.id, username: user.username, role: user.role, tenant_id: user.tenant_id || tenant_id };

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRATION || '15m',
    });

    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRATION || '7d',
    });

    // Store refresh token in Redis
    await redis.set(`refresh:${user.id}`, refreshToken, 'EX', 7 * 24 * 60 * 60);

    // Get tenant info if user belongs to a tenant
    let tenant = null;
    const tenantId = user.tenant_id || tenant_id;
    if (tenantId) {
      tenant = await Tenant.findByPk(tenantId, {
        attributes: ['id', 'name', 'slug', 'logo_url', 'primary_color', 'secondary_color'],
      });
    }

    res.json({
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role, tenant_id: tenantId },
      tenant,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token requerido' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const stored = await redis.get(`refresh:${decoded.id}`);

    if (stored !== refreshToken) {
      return res.status(401).json({ error: 'Refresh token inválido' });
    }

    const payload = { id: decoded.id, username: decoded.username, role: decoded.role, tenant_id: decoded.tenant_id };
    const newAccessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRATION || '15m',
    });

    res.json({ accessToken: newAccessToken });
  } catch (err) {
    return res.status(401).json({ error: 'Refresh token inválido' });
  }
});

// POST /api/auth/logout
router.post('/logout', auth, async (req, res) => {
  await redis.del(`refresh:${req.user.id}`);
  res.json({ message: 'Sesión cerrada' });
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    // Resolve which DB to query
    let db;
    if (req.user.tenant_id) {
      const tenant = await Tenant.findByPk(req.user.tenant_id);
      if (tenant && tenant.db_name) {
        db = await tenantDbManager.getModels(tenant);
      } else {
        db = require('../models');
      }
    } else {
      db = require('../models');
    }

    const user = await db.User.findByPk(req.user.id, {
      attributes: ['id', 'username', 'full_name', 'role', 'tenant_id'],
    });

    let tenant = null;
    if (req.user.tenant_id) {
      tenant = await Tenant.findByPk(req.user.tenant_id, {
        attributes: ['id', 'name', 'slug', 'logo_url', 'primary_color', 'secondary_color'],
      });
    }

    res.json({ ...user.toJSON(), tenant });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
