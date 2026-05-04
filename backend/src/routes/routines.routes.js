const express = require('express');
const { auth, allowRoles } = require('../middleware/auth');
const { tenantContext } = require('../middleware/tenant');
const { tenantWhere, injectTenantId } = require('../utils/tenantFilter');

const router = express.Router();
router.use(auth, tenantContext, allowRoles('owner', 'trainer'));

// GET /api/routines
router.get('/', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise, Member, Instructor } = req.db;
    const where = {};
    if (req.query.member_id) where.member_id = req.query.member_id;
    if (req.query.instructor_id) where.instructor_id = req.query.instructor_id;
    if (req.query.active !== undefined) where.active = req.query.active === 'true';

    const routines = await WorkoutRoutine.findAll({
      where: tenantWhere(req, where),
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        { model: Instructor, attributes: ['id', 'name'] },
        { model: WorkoutExercise, attributes: ['id'] },
      ],
      order: [['member_id', 'ASC'], ['order', 'ASC']],
    });

    const result = routines.map(r => {
      const json = r.toJSON();
      json.exerciseCount = json.WorkoutExercises?.length || 0;
      delete json.WorkoutExercises;
      return json;
    });

    res.json(result);
  } catch (err) {
    console.error('Routines list error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/routines/:id
router.get('/:id', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise, Member, Instructor } = req.db;
    const routine = await WorkoutRoutine.findByPk(req.params.id, {
      include: [
        { model: Member, attributes: ['id', 'first_name', 'last_name'] },
        { model: Instructor, attributes: ['id', 'name'] },
        { model: WorkoutExercise, order: [['order', 'ASC']] },
      ],
      order: [[WorkoutExercise, 'order', 'ASC']],
    });
    if (!routine) return res.status(404).json({ error: 'Rutina no encontrada' });
    if (routine.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Rutina no encontrada' });
    res.json(routine);
  } catch (err) {
    console.error('Routine detail error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/routines
router.post('/', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise } = req.db;
    const { exercises, ...routineData } = req.body;
    const routine = await WorkoutRoutine.create(injectTenantId(req, routineData));

    if (exercises && exercises.length > 0) {
      const exercisesWithRoutineId = exercises.map((e, i) => ({
        ...e,
        routine_id: routine.id,
        order: e.order ?? i,
      }));
      await WorkoutExercise.bulkCreate(exercisesWithRoutineId);
    }

    const full = await WorkoutRoutine.findByPk(routine.id, {
      include: [{ model: WorkoutExercise, order: [['order', 'ASC']] }],
      order: [[WorkoutExercise, 'order', 'ASC']],
    });
    res.status(201).json(full);
  } catch (err) {
    console.error('Routine create error:', err);
    res.status(500).json({ error: 'Error al crear la rutina' });
  }
});

// PUT /api/routines/:id
router.put('/:id', async (req, res) => {
  try {
    const { WorkoutRoutine } = req.db;
    const routine = await WorkoutRoutine.findByPk(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Rutina no encontrada' });
    if (routine.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Rutina no encontrada' });
    const { exercises, ...routineData } = req.body;
    await routine.update(routineData);
    res.json(routine);
  } catch (err) {
    console.error('Routine update error:', err);
    res.status(500).json({ error: 'Error al actualizar la rutina' });
  }
});

// DELETE /api/routines/:id
router.delete('/:id', async (req, res) => {
  try {
    const { WorkoutRoutine } = req.db;
    const routine = await WorkoutRoutine.findByPk(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Rutina no encontrada' });
    if (routine.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Rutina no encontrada' });
    routine.active = false;
    await routine.save();
    res.json({ message: 'Rutina desactivada' });
  } catch (err) {
    console.error('Routine delete error:', err);
    res.status(500).json({ error: 'Error al eliminar la rutina' });
  }
});

// POST /api/routines/:id/exercises
router.post('/:id/exercises', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise } = req.db;
    const routine = await WorkoutRoutine.findByPk(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Rutina no encontrada' });
    if (routine.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Rutina no encontrada' });

    const exercise = await WorkoutExercise.create({
      ...req.body,
      routine_id: routine.id,
    });
    res.status(201).json(exercise);
  } catch (err) {
    console.error('Exercise create error:', err);
    res.status(500).json({ error: 'Error al agregar ejercicio' });
  }
});

// PUT /api/routines/:id/exercises/:exerciseId
router.put('/:id/exercises/:exerciseId', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise } = req.db;
    const routine = await WorkoutRoutine.findByPk(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Rutina no encontrada' });
    if (routine.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Rutina no encontrada' });

    const exercise = await WorkoutExercise.findOne({
      where: { id: req.params.exerciseId, routine_id: req.params.id },
    });
    if (!exercise) return res.status(404).json({ error: 'Ejercicio no encontrado' });
    await exercise.update(req.body);
    res.json(exercise);
  } catch (err) {
    console.error('Exercise update error:', err);
    res.status(500).json({ error: 'Error al actualizar ejercicio' });
  }
});

// DELETE /api/routines/:id/exercises/:exerciseId
router.delete('/:id/exercises/:exerciseId', async (req, res) => {
  try {
    const { WorkoutRoutine, WorkoutExercise } = req.db;
    const routine = await WorkoutRoutine.findByPk(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Rutina no encontrada' });
    if (routine.tenant_id !== req.tenantId) return res.status(404).json({ error: 'Rutina no encontrada' });

    const exercise = await WorkoutExercise.findOne({
      where: { id: req.params.exerciseId, routine_id: req.params.id },
    });
    if (!exercise) return res.status(404).json({ error: 'Ejercicio no encontrado' });
    await exercise.destroy();
    res.json({ message: 'Ejercicio eliminado' });
  } catch (err) {
    console.error('Exercise delete error:', err);
    res.status(500).json({ error: 'Error al eliminar ejercicio' });
  }
});

module.exports = router;
