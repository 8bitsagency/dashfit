const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mainDb = require('../models');
const { memberAuth } = require('../middleware/memberAuth');
const redis = require('../config/redis');
const tenantDbManager = require('../services/TenantDbManager');

const router = express.Router();

// POST /api/auth/member-login
router.post('/member-login', async (req, res) => {
  try {
    const { cedula, pin, tenant_id } = req.body;

    if (!cedula || !pin || !tenant_id) {
      return res.status(400).json({ error: 'Cédula, PIN y gimnasio son requeridos' });
    }

    // Resolve DB for this tenant
    const tenant = await mainDb.Tenant.findByPk(tenant_id);
    if (!tenant) {
      return res.status(401).json({ error: 'Gimnasio no encontrado' });
    }

    let db;
    if (tenant.db_name) {
      db = await tenantDbManager.getModels(tenant);
    } else {
      db = mainDb;
    }

    const whereClause = { cedula, status: 'active' };
    if (!tenant.db_name) whereClause.tenant_id = tenant_id;

    const member = await db.Member.findOne({
      where: whereClause,
      include: [
        {
          model: db.Subscription,
          where: { status: 'active' },
          required: false,
          limit: 1,
          order: [['end_date', 'DESC']],
          include: [{ model: db.Plan }],
        },
        { model: db.Instructor },
      ],
    });

    if (!member) {
      return res.status(401).json({ error: 'Cédula no encontrada o miembro inactivo' });
    }

    if (!member.pin_hash) {
      return res.status(401).json({ error: 'PIN no configurado. Contacte a recepción.' });
    }

    const validPin = await bcrypt.compare(pin, member.pin_hash);
    if (!validPin) {
      return res.status(401).json({ error: 'PIN incorrecto' });
    }

    const payload = { type: 'member', memberId: member.id, tenant_id: tenant_id };

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
      expiresIn: '30d',
    });

    await redis.set(`member-refresh:${member.id}`, refreshToken, 'EX', 30 * 24 * 60 * 60);

    // Get tenant info for branding
    const tenantInfo = await mainDb.Tenant.findByPk(tenant_id, {
      attributes: ['id', 'name', 'slug', 'logo_url', 'primary_color', 'secondary_color'],
    });

    res.json({
      member: {
        id: member.id,
        code: member.code,
        first_name: member.first_name,
        last_name: member.last_name,
        photo_url: member.photo_url,
        subscription: member.Subscriptions?.[0] || null,
        instructor: member.Instructor || null,
      },
      tenant: tenantInfo,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('Member login error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/auth/member-refresh
router.post('/member-refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token requerido' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (decoded.type !== 'member') {
      return res.status(401).json({ error: 'Token inválido' });
    }

    const stored = await redis.get(`member-refresh:${decoded.memberId}`);
    if (stored !== refreshToken) {
      return res.status(401).json({ error: 'Refresh token inválido' });
    }

    const payload = { type: 'member', memberId: decoded.memberId, tenant_id: decoded.tenant_id };
    const newAccessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    res.json({ accessToken: newAccessToken });
  } catch (err) {
    return res.status(401).json({ error: 'Refresh token inválido' });
  }
});

// POST /api/auth/member-logout
router.post('/member-logout', memberAuth, async (req, res) => {
  await redis.del(`member-refresh:${req.member.id}`);
  res.json({ message: 'Sesión cerrada' });
});

// GET /api/auth/member-me
router.get('/member-me', memberAuth, async (req, res) => {
  try {
    const { Member, Subscription, Plan, Instructor } = req.db;
    const member = await Member.findByPk(req.member.id, {
      attributes: { exclude: ['pin_hash'] },
      include: [
        {
          model: Subscription,
          where: { status: 'active' },
          required: false,
          limit: 1,
          order: [['end_date', 'DESC']],
          include: [{ model: Plan }],
        },
        { model: Instructor },
      ],
    });

    if (!member) {
      return res.status(404).json({ error: 'Miembro no encontrado' });
    }

    res.json(member);
  } catch (err) {
    console.error('Member me error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /api/auth/member-pin
router.put('/member-pin', memberAuth, async (req, res) => {
  try {
    const { currentPin, newPin } = req.body;

    if (!currentPin || !newPin) {
      return res.status(400).json({ error: 'PIN actual y nuevo PIN son requeridos' });
    }

    if (newPin.length < 4) {
      return res.status(400).json({ error: 'El PIN debe tener al menos 4 caracteres' });
    }

    const { Member } = req.db;
    const member = await Member.findByPk(req.member.id);
    const validPin = await bcrypt.compare(currentPin, member.pin_hash);
    if (!validPin) {
      return res.status(401).json({ error: 'PIN actual incorrecto' });
    }

    member.pin_hash = await bcrypt.hash(newPin, 10);
    await member.save();

    res.json({ message: 'PIN actualizado correctamente' });
  } catch (err) {
    console.error('Change PIN error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
