const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Tenant, User } = require('../models');
const { auth, allowRoles } = require('../middleware/auth');
const tenantDbManager = require('../services/TenantDbManager');

const router = express.Router();
router.use(auth, allowRoles('superadmin'));

// Multer for tenant logos
const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../uploads/tenants');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `tenant-${req.params.id}-${Date.now()}${ext}`);
  },
});
const uploadLogo = multer({
  storage: logoStorage,
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    cb(null, allowed.includes(file.mimetype));
  },
  limits: { fileSize: 2 * 1024 * 1024 },
});

// GET /api/admin/tenants
router.get('/tenants', async (req, res) => {
  try {
    const tenants = await Tenant.findAll({ order: [['created_at', 'DESC']] });
    res.json(tenants);
  } catch (err) {
    console.error('List tenants error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/admin/tenants
router.post('/tenants', async (req, res) => {
  try {
    const { name, slug, primary_color, secondary_color, address, phone, email } = req.body;
    if (!name || !slug) {
      return res.status(400).json({ error: 'Nombre y slug son requeridos' });
    }
    const existing = await Tenant.findOne({ where: { slug } });
    if (existing) {
      return res.status(400).json({ error: 'Ya existe un tenant con ese slug' });
    }
    const tenant = await Tenant.create({ name, slug, primary_color, secondary_color, address, phone, email });
    res.status(201).json(tenant);
  } catch (err) {
    console.error('Create tenant error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /api/admin/tenants/:id
router.put('/tenants/:id', async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant no encontrado' });

    const { name, slug, primary_color, secondary_color, address, phone, email, active } = req.body;
    await tenant.update({ name, slug, primary_color, secondary_color, address, phone, email, active });
    res.json(tenant);
  } catch (err) {
    console.error('Update tenant error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// DELETE /api/admin/tenants/:id (soft delete)
router.delete('/tenants/:id', async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant no encontrado' });
    await tenant.update({ active: false });
    res.json({ message: 'Tenant desactivado' });
  } catch (err) {
    console.error('Delete tenant error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/admin/tenants/:id/logo
router.post('/tenants/:id/logo', uploadLogo.single('logo'), async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant no encontrado' });
    if (!req.file) return res.status(400).json({ error: 'No se proporcionó un logo' });

    const url = `/uploads/tenants/${req.file.filename}`;
    await tenant.update({ logo_url: url });
    res.json({ logo_url: url });
  } catch (err) {
    console.error('Upload logo error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/admin/tenants/:id/users — create user for a tenant
router.post('/tenants/:id/users', async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) return res.status(404).json({ error: 'Tenant no encontrado' });

    const { username, password, full_name, role } = req.body;
    if (!username || !password || !full_name || !role) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    if (!['owner', 'trainer', 'receptionist'].includes(role)) {
      return res.status(400).json({ error: 'Rol inválido' });
    }

    // Resolve DB for this tenant
    let db;
    if (tenant.db_name) {
      db = await tenantDbManager.getModels(tenant);
    } else {
      db = require('../models');
    }

    const existing = await db.User.findOne({ where: { username } });
    if (existing) {
      return res.status(400).json({ error: 'Ya existe un usuario con ese nombre en este tenant' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await db.User.create({ username, password_hash, full_name, role, tenant_id: tenant.id });

    res.status(201).json({
      id: user.id, username: user.username, full_name: user.full_name, role: user.role, tenant_id: tenant.id,
    });
  } catch (err) {
    console.error('Create tenant user error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// POST /api/admin/tenants/setup — Full wizard
// ==========================================
router.post('/tenants/setup', async (req, res) => {
  try {
    const { tenant: tenantData, owner, staff = [], plans = [] } = req.body;

    // Validate required fields
    if (!tenantData?.name || !tenantData?.slug) {
      return res.status(400).json({ error: 'Nombre y slug del gimnasio son requeridos' });
    }
    if (!owner?.username || !owner?.password || !owner?.full_name) {
      return res.status(400).json({ error: 'Datos del propietario son requeridos (username, password, full_name)' });
    }

    // Check slug uniqueness
    const existingTenant = await Tenant.findOne({ where: { slug: tenantData.slug } });
    if (existingTenant) {
      return res.status(400).json({ error: 'Ya existe un gimnasio con ese slug' });
    }

    // 1. Generate DB name and create tenant in main DB
    const dbName = `dashfit_${tenantData.slug.replace(/-/g, '_')}`;

    const tenant = await Tenant.create({
      name: tenantData.name,
      slug: tenantData.slug,
      primary_color: tenantData.primary_color || '#22c55e',
      secondary_color: tenantData.secondary_color || '#16a34a',
      address: tenantData.address || null,
      phone: tenantData.phone || null,
      email: tenantData.email || null,
      db_name: dbName,
      db_host: 'postgres',
      active: true,
    });

    // 2. Create the PostgreSQL database
    await tenantDbManager.createDatabase(dbName);

    // 3. Get connection and sync models
    const tenantDb = await tenantDbManager.syncDatabase(tenant);

    // 3b. Create a matching tenant record in the tenant's own DB (for FK constraints)
    await tenantDb.Tenant.create({
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      primary_color: tenant.primary_color,
      secondary_color: tenant.secondary_color,
      address: tenant.address,
      phone: tenant.phone,
      email: tenant.email,
      db_name: dbName,
      db_host: 'postgres',
      active: true,
    });

    // 4. Create owner user in tenant DB
    const ownerHash = await bcrypt.hash(owner.password, 10);
    const ownerUser = await tenantDb.User.create({
      username: owner.username,
      password_hash: ownerHash,
      full_name: owner.full_name,
      role: 'owner',
      tenant_id: tenant.id,
      email: owner.email || null,
      cedula: owner.cedula || null,
      phone: owner.phone || null,
      active: true,
    });

    // 5. Create staff in tenant DB
    const createdStaff = [];
    for (const s of staff) {
      if (!s.username || !s.password || !s.full_name || !s.role) continue;
      if (!['trainer', 'receptionist'].includes(s.role)) continue;

      const hash = await bcrypt.hash(s.password, 10);
      const user = await tenantDb.User.create({
        username: s.username,
        password_hash: hash,
        full_name: s.full_name,
        role: s.role,
        tenant_id: tenant.id,
        email: s.email || null,
        cedula: s.cedula || null,
        phone: s.phone || null,
        active: true,
      });

      // If trainer, create instructor profile
      if (s.role === 'trainer') {
        await tenantDb.Instructor.create({
          name: s.full_name,
          specialization: s.specialization || null,
          commission_pct: 0,
          user_id: user.id,
          tenant_id: tenant.id,
          active: true,
        });
      }

      createdStaff.push({
        id: user.id, username: user.username, full_name: user.full_name, role: user.role,
      });
    }

    // 6. Create plans in tenant DB
    const createdPlans = [];
    for (const p of plans) {
      if (!p.name || !p.price || !p.duration_days) continue;

      const plan = await tenantDb.Plan.create({
        name: p.name,
        price: parseInt(p.price),
        duration_days: parseInt(p.duration_days),
        description: p.description || null,
        tenant_id: tenant.id,
        active: true,
      });
      createdPlans.push(plan);
    }

    res.status(201).json({
      tenant,
      owner: {
        id: ownerUser.id,
        username: ownerUser.username,
        full_name: ownerUser.full_name,
        role: 'owner',
      },
      staff: createdStaff,
      plans: createdPlans,
      database: dbName,
    });
  } catch (err) {
    console.error('Setup wizard error:', err);
    res.status(500).json({ error: 'Error al crear gimnasio: ' + err.message });
  }
});

module.exports = router;
