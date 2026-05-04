const express = require('express');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();

router.use(auth, tenantContext);

// GET /api/staff
router.get('/', async (req, res) => {
  try {
    const { User, Instructor } = req.db;
    const { search, role } = req.query;
    const where = tenantWhere(req, {
      role: { [Op.in]: ['owner', 'trainer', 'receptionist'] },
    });

    if (role && ['trainer', 'receptionist'].includes(role)) {
      where.role = role;
    }

    if (search) {
      where.full_name = { [Op.iLike]: `%${search}%` };
    }

    const staff = await User.findAll({
      where,
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Instructor, as: 'InstructorProfile', required: false }],
      order: [['full_name', 'ASC']],
    });
    res.json(staff);
  } catch (err) {
    console.error('Staff list error:', err);
    res.status(500).json({ error: 'Error al listar personal' });
  }
});

// GET /api/staff/:id
router.get('/:id', async (req, res) => {
  try {
    const { User, Instructor } = req.db;
    const user = await User.findOne({
      where: tenantWhere(req, { id: req.params.id }),
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Instructor, as: 'InstructorProfile', required: false }],
    });
    if (!user) return res.status(404).json({ error: 'Empleado no encontrado' });
    res.json(user);
  } catch (err) {
    console.error('Staff get error:', err);
    res.status(500).json({ error: 'Error al obtener empleado' });
  }
});

// POST /api/staff
router.post('/', allowRoles('owner'), async (req, res) => {
  try {
    const { User, Instructor } = req.db;
    const { username, password, full_name, role, phone, email, cedula,
      hire_date, salary, work_schedule, notes, specialization, commission_pct } = req.body;

    if (!username || !password || !full_name || !role) {
      return res.status(400).json({ error: 'Campos requeridos: username, password, full_name, role' });
    }

    if (!['trainer', 'receptionist'].includes(role)) {
      return res.status(400).json({ error: 'Rol debe ser trainer o receptionist' });
    }

    const existing = await User.findOne({ where: tenantWhere(req, { username }) });
    if (existing) {
      return res.status(400).json({ error: 'El nombre de usuario ya existe' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const user = await User.create(injectTenantId(req, {
      username, password_hash, full_name, role, phone, email, cedula,
      hire_date, salary: salary || 0, work_schedule, notes, active: true,
    }));

    let instructorProfile = null;
    if (role === 'trainer') {
      instructorProfile = await Instructor.create(injectTenantId(req, {
        name: full_name,
        specialization: specialization || null,
        commission_pct: commission_pct || 0,
        user_id: user.id,
        active: true,
      }));
    }

    const result = user.toJSON();
    delete result.password_hash;
    result.InstructorProfile = instructorProfile;
    res.status(201).json(result);
  } catch (err) {
    console.error('Staff create error:', err);
    res.status(500).json({ error: 'Error al crear empleado' });
  }
});

// PUT /api/staff/:id
router.put('/:id', allowRoles('owner'), async (req, res) => {
  try {
    const { User, Instructor } = req.db;
    const user = await User.findOne({
      where: tenantWhere(req, { id: req.params.id }),
      include: [{ model: Instructor, as: 'InstructorProfile', required: false }],
    });
    if (!user) return res.status(404).json({ error: 'Empleado no encontrado' });

    const { full_name, phone, email, cedula, hire_date, salary,
      work_schedule, notes, specialization, commission_pct } = req.body;

    await user.update({
      full_name, phone, email, cedula, hire_date,
      salary: salary || 0, work_schedule, notes,
    });

    if (user.role === 'trainer' && user.InstructorProfile) {
      await user.InstructorProfile.update({
        name: full_name,
        specialization: specialization || null,
        commission_pct: commission_pct || 0,
      });
    }

    const updated = await User.findByPk(user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Instructor, as: 'InstructorProfile', required: false }],
    });
    res.json(updated);
  } catch (err) {
    console.error('Staff update error:', err);
    res.status(500).json({ error: 'Error al actualizar empleado' });
  }
});

// DELETE /api/staff/:id
router.delete('/:id', allowRoles('owner'), async (req, res) => {
  try {
    const { User, Instructor } = req.db;
    const user = await User.findOne({
      where: tenantWhere(req, { id: req.params.id }),
      include: [{ model: Instructor, as: 'InstructorProfile', required: false }],
    });
    if (!user) return res.status(404).json({ error: 'Empleado no encontrado' });
    if (user.role === 'owner') return res.status(400).json({ error: 'No se puede desactivar al propietario' });

    await user.update({ active: false });
    if (user.InstructorProfile) {
      await user.InstructorProfile.update({ active: false });
    }
    res.json({ message: 'Empleado desactivado' });
  } catch (err) {
    console.error('Staff delete error:', err);
    res.status(500).json({ error: 'Error al desactivar empleado' });
  }
});

// POST /api/staff/:id/reset-password
router.post('/:id/reset-password', allowRoles('owner'), async (req, res) => {
  try {
    const { User } = req.db;
    const user = await User.findOne({ where: tenantWhere(req, { id: req.params.id }) });
    if (!user) return res.status(404).json({ error: 'Empleado no encontrado' });

    const { new_password } = req.body;
    if (!new_password || new_password.length < 4) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres' });
    }

    const password_hash = await bcrypt.hash(new_password, 10);
    await user.update({ password_hash });
    res.json({ message: 'Contraseña actualizada' });
  } catch (err) {
    console.error('Password reset error:', err);
    res.status(500).json({ error: 'Error al cambiar contraseña' });
  }
});

module.exports = router;
