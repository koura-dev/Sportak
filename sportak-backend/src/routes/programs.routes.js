'use strict';

const express = require('express');
const { query, transaction } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid, str, toInt } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

async function loadProgram(programId) {
  const { rows } = await query('SELECT * FROM programs WHERE id = $1', [programId]);
  const program = rows[0];
  if (!program) return null;

  const days = await query(
    'SELECT * FROM workout_days WHERE program_id = $1 ORDER BY day_order, created_at',
    [programId]
  );
  const dayIds = days.rows.map((d) => d.id);

  let exercises = { rows: [] };
  if (dayIds.length) {
    exercises = await query(
      `SELECT pe.*, e.name, e.muscle_group, e.equipment
         FROM program_exercises pe
         JOIN exercises e ON e.id = pe.exercise_id
        WHERE pe.workout_day_id = ANY($1::uuid[])
        ORDER BY pe.order_index, pe.created_at`,
      [dayIds]
    );
  }

  const byDay = new Map(dayIds.map((id) => [id, []]));
  for (const row of exercises.rows) byDay.get(row.workout_day_id).push(serialize.exerciseRow(row));

  return serialize.program(
    program,
    days.rows.map((d) => ({
      id: d.id,
      dayKey: d.day_key,
      name: d.name,
      workoutTitle: d.workout_title,
      dayOrder: d.day_order,
      exercises: byDay.get(d.id) || [],
    }))
  );
}

async function programForUser(programId, user) {
  const { rows } = await query('SELECT * FROM programs WHERE id = $1', [programId]);
  const program = rows[0];
  if (!program) throw notFound('البرنامج مش موجود');
  if (program.captain_id !== user.id && program.trainee_id !== user.id) throw forbidden();
  return program;
}

/** GET /api/programs?traineeId= — the captain's programs, or the trainee's own. */
router.get('/programs',
  requireAuth,
  asyncHandler(async (req, res) => {
    const values = [];
    let sql = 'SELECT * FROM programs WHERE ';

    if (req.user.role === 'captain') {
      values.push(req.user.id);
      sql += `captain_id = $1`;
      if (req.query.traineeId) {
        assertUuid(req.query.traineeId, 'معرّف المتدرب');
        values.push(req.query.traineeId);
        sql += ` AND trainee_id = $${values.length}`;
      }
      if (req.query.templates === 'true') sql += ' AND is_template = true';
    } else {
      values.push(req.user.id);
      sql += `trainee_id = $1 AND active`;
    }

    sql += ' ORDER BY created_at DESC';
    const { rows } = await query(sql, values);
    const programs = await Promise.all(rows.map((r) => loadProgram(r.id)));
    res.json({ programs });
  })
);

/** GET /api/programs/:id */
router.get('/programs/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    await programForUser(req.params.id, req.user);
    res.json({ program: await loadProgram(req.params.id) });
  })
);

/** POST /api/programs — captain builds a program (optionally for one trainee). */
router.post('/programs',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = str(body, 'name', { max: 160, label: 'اسم البرنامج' });
    const traineeId = body.traineeId ? assertUuid(body.traineeId, 'معرّف المتدرب') : null;

    const program = await transaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO programs (captain_id, trainee_id, name, description, is_template)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [req.user.id, traineeId, name, body.description || '', Boolean(body.isTemplate)]
      );

      const days = Array.isArray(body.days) ? body.days : [];
      for (const [index, day] of days.entries()) {
        await client.query(
          `INSERT INTO workout_days (program_id, day_key, name, workout_title, day_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            inserted.rows[0].id,
            day.dayKey || `day-${index + 1}`,
            day.name || `اليوم ${index + 1}`,
            day.workoutTitle || '',
            index,
          ]
        );
      }

      return inserted.rows[0];
    });

    if (traineeId) {
      await query(
        `INSERT INTO notifications (user_id, title, body, type) VALUES ($1, 'برنامج جديد', $2, 'info')`,
        [traineeId, `الكابتن ضافلك برنامج: ${name}`]
      );
    }

    res.status(201).json({ program: await loadProgram(program.id) });
  })
);

/** PATCH /api/programs/:id — rename, reassign or archive. */
router.patch('/programs/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    const program = await programForUser(req.params.id, req.user);
    if (program.captain_id !== req.user.id) throw forbidden();

    const body = req.body || {};
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.name !== undefined) set('name', str(body, 'name', { max: 160, label: 'اسم البرنامج' }));
    if (body.description !== undefined) set('description', body.description || '');
    if (body.traineeId !== undefined) set('trainee_id', body.traineeId ? assertUuid(body.traineeId) : null);
    if (body.isTemplate !== undefined) set('is_template', Boolean(body.isTemplate));
    if (body.active !== undefined) set('active', Boolean(body.active));

    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(req.params.id);
    await query(`UPDATE programs SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
    res.json({ program: await loadProgram(req.params.id) });
  })
);

/** DELETE /api/programs/:id */
router.delete('/programs/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    const program = await programForUser(req.params.id, req.user);
    if (program.captain_id !== req.user.id) throw forbidden();
    await query('DELETE FROM programs WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

/** POST /api/programs/:id/days — add a training day. */
router.post('/programs/:id/days',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    const program = await programForUser(req.params.id, req.user);
    if (program.captain_id !== req.user.id) throw forbidden();

    const body = req.body || {};
    const dayKey = body.dayKey || `day-${Date.now()}`;
    const { rows } = await query(
      `INSERT INTO workout_days (program_id, day_key, name, workout_title, day_order)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        req.params.id,
        dayKey,
        body.name || 'يوم تمرين',
        body.workoutTitle || '',
        toInt(body.dayOrder, 0, { min: 0, max: 999 }),
      ]
    );
    res.status(201).json({
      day: {
        id: rows[0].id,
        dayKey: rows[0].day_key,
        name: rows[0].name,
        workoutTitle: rows[0].workout_title,
        dayOrder: rows[0].day_order,
        exercises: [],
      },
    });
  })
);

/** DELETE /api/workout-days/:id */
router.delete('/workout-days/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف اليوم');
    const { rows } = await query(
      `SELECT wd.id, p.captain_id FROM workout_days wd
         JOIN programs p ON p.id = wd.program_id WHERE wd.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) throw notFound('اليوم مش موجود');
    if (rows[0].captain_id !== req.user.id) throw forbidden();
    await query('DELETE FROM workout_days WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

/**
 * POST /api/workout-days/:id/exercises
 * Body: { exerciseId } for a library exercise, or { name, muscleGroup } to add one on the fly.
 */
router.post('/workout-days/:id/exercises',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف اليوم');
    const body = req.body || {};

    const { rows: dayRows } = await query(
      `SELECT wd.id, p.captain_id FROM workout_days wd
         JOIN programs p ON p.id = wd.program_id WHERE wd.id = $1`,
      [req.params.id]
    );
    if (!dayRows[0]) throw notFound('اليوم مش موجود');
    if (dayRows[0].captain_id !== req.user.id) throw forbidden();

    let exerciseId = body.exerciseId ? assertUuid(body.exerciseId, 'معرّف التمرين') : null;
    if (!exerciseId) {
      const name = str(body, 'name', { max: 160, label: 'اسم التمرين' });
      const created = await query(
        `INSERT INTO exercises (name, muscle_group, equipment, created_by) VALUES ($1, $2, $3, $4) RETURNING id`,
        [name, body.muscleGroup || null, body.equipment || null, req.user.id]
      );
      exerciseId = created.rows[0].id;
    }

    const orderIndex = await query(
      'SELECT COALESCE(MAX(order_index) + 1, 0)::int AS next FROM program_exercises WHERE workout_day_id = $1',
      [req.params.id]
    );

    const { rows } = await query(
      `INSERT INTO program_exercises (workout_day_id, exercise_id, sets, reps, rest_seconds, order_index)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        req.params.id,
        exerciseId,
        String(body.sets || '3'),
        Number(body.reps) || 12,
        Number(body.restSeconds) || 60,
        orderIndex.rows[0].next,
      ]
    );

    const full = await query(
      `SELECT pe.*, e.name, e.muscle_group FROM program_exercises pe
         JOIN exercises e ON e.id = pe.exercise_id WHERE pe.id = $1`,
      [rows[0].id]
    );
    res.status(201).json({ exercise: serialize.exerciseRow(full.rows[0]) });
  })
);

/** PATCH /api/program-exercises/:id — either side edits sets/reps; the trainee ticks it off. */
router.patch('/program-exercises/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف التمرين');
    const { rows } = await query(
      `SELECT pe.*, p.captain_id, p.trainee_id
         FROM program_exercises pe
         JOIN workout_days wd ON wd.id = pe.workout_day_id
         JOIN programs p ON p.id = wd.program_id
        WHERE pe.id = $1`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) throw notFound('التمرين مش موجود');
    if (row.captain_id !== req.user.id && row.trainee_id !== req.user.id) throw forbidden();

    const body = req.body || {};
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.completed !== undefined) set('completed', Boolean(body.completed));
    if (body.sets !== undefined && row.captain_id === req.user.id) set('sets', String(body.sets));
    if (body.reps !== undefined && row.captain_id === req.user.id) set('reps', Number(body.reps) || 12);
    if (body.restSeconds !== undefined && row.captain_id === req.user.id) {
      set('rest_seconds', Number(body.restSeconds) || 60);
    }
    if (body.orderIndex !== undefined && row.captain_id === req.user.id) {
      set('order_index', Number(body.orderIndex) || 0);
    }

    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(req.params.id);
    await query(`UPDATE program_exercises SET ${updates.join(', ')} WHERE id = $${values.length}`, values);

    const full = await query(
      `SELECT pe.*, e.name, e.muscle_group FROM program_exercises pe
         JOIN exercises e ON e.id = pe.exercise_id WHERE pe.id = $1`,
      [req.params.id]
    );
    res.json({ exercise: serialize.exerciseRow(full.rows[0]) });
  })
);

/** DELETE /api/program-exercises/:id */
router.delete('/program-exercises/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف التمرين');
    const { rows } = await query(
      `SELECT p.captain_id FROM program_exercises pe
         JOIN workout_days wd ON wd.id = pe.workout_day_id
         JOIN programs p ON p.id = wd.program_id
        WHERE pe.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) throw notFound('التمرين مش موجود');
    if (rows[0].captain_id !== req.user.id) throw forbidden();
    await query('DELETE FROM program_exercises WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

module.exports = router;
