require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./models');

async function seed() {
  await db.sequelize.authenticate();
  console.log('Connected. Seeding data...');

  // ========== TENANT ==========
  const [barz] = await db.Tenant.findOrCreate({
    where: { slug: 'barz-academy' },
    defaults: {
      name: 'Barz Academy',
      primary_color: '#22c55e',
      secondary_color: '#16a34a',
      address: 'Asunción, Paraguay',
      phone: '0981-000-000',
    },
  });
  const T = barz.id; // tenant_id shortcut
  console.log(`Tenant seeded: ${barz.name} (id: ${T})`);

  // ========== USERS ==========
  const superHash = await bcrypt.hash('super123', 10);
  const passwordHash = await bcrypt.hash('admin123', 10);
  const karenHash = await bcrypt.hash('karen123', 10);
  const fabiolaHash = await bcrypt.hash('fabiola123', 10);
  const diegoHash = await bcrypt.hash('diego123', 10);
  const mathiasHash = await bcrypt.hash('mathias123', 10);
  const pabloHash = await bcrypt.hash('pablo123', 10);
  const victorHash = await bcrypt.hash('victor123', 10);

  // Super admin (no tenant)
  await db.User.findOrCreate({
    where: { username: 'superadmin', role: 'superadmin' },
    defaults: { full_name: 'DashFit Admin', password_hash: superHash, role: 'superadmin', tenant_id: null, active: true },
  });

  await db.User.findOrCreate({
    where: { username: 'admin', tenant_id: T },
    defaults: { full_name: 'Roger Monnin', password_hash: passwordHash, role: 'owner', tenant_id: T, active: true, hire_date: '2024-06-01' },
  });
  await db.User.update({ role: 'owner', tenant_id: T }, { where: { username: 'admin' } });

  const [karenUser] = await db.User.findOrCreate({
    where: { username: 'karen', tenant_id: T },
    defaults: { full_name: 'Karen Gonzalez', password_hash: karenHash, role: 'receptionist', tenant_id: T, active: true, hire_date: '2025-01-01', salary: 1145800, work_schedule: 'Turno mañana: Lunes a Viernes 07:00-13:00' },
  });

  const [fabiolaUser] = await db.User.findOrCreate({
    where: { username: 'fabiola', tenant_id: T },
    defaults: { full_name: 'Fabiola Gonzalez', password_hash: fabiolaHash, role: 'receptionist', tenant_id: T, active: true, hire_date: '2025-01-01', salary: 1145800, work_schedule: 'Turno tarde: Lunes a Viernes 13:00-20:00' },
  });

  const [diegoUser] = await db.User.findOrCreate({
    where: { username: 'diego', tenant_id: T },
    defaults: { full_name: 'Diego Otazu', password_hash: diegoHash, role: 'trainer', tenant_id: T, active: true, hire_date: '2024-06-01', work_schedule: 'Lunes a Viernes 08:00-12:00, 16:00-20:00' },
  });

  const [mathiasUser] = await db.User.findOrCreate({
    where: { username: 'mathias', tenant_id: T },
    defaults: { full_name: 'Mathias Irala', password_hash: mathiasHash, role: 'trainer', tenant_id: T, active: true, hire_date: '2024-08-01', work_schedule: 'Lunes a Viernes 08:00-12:00, 16:00-20:00' },
  });

  const [pabloUser] = await db.User.findOrCreate({
    where: { username: 'pablo', tenant_id: T },
    defaults: { full_name: 'Pablo Cordoba', password_hash: pabloHash, role: 'trainer', tenant_id: T, active: true, hire_date: '2024-09-01', work_schedule: 'Lunes a Viernes 07:00-11:00, 16:00-17:00' },
  });

  const [victorUser] = await db.User.findOrCreate({
    where: { username: 'victor', tenant_id: T },
    defaults: { full_name: 'Victor Gonzalez', password_hash: victorHash, role: 'trainer', tenant_id: T, active: true, hire_date: '2025-01-01', work_schedule: 'Lunes a Viernes 17:00-20:00, Sábado 09:00-11:00' },
  });

  // Remove old instructor1 user if it exists
  await db.User.destroy({ where: { username: 'instructor1', tenant_id: T } });

  console.log('Users seeded (6 employees)');

  // ========== INSTRUCTORS ==========
  const instructors = await Promise.all([
    db.Instructor.findOrCreate({ where: { name: 'Diego Otazu', tenant_id: T }, defaults: { specialization: 'Personalizado', commission_pct: 10, tenant_id: T } }),
    db.Instructor.findOrCreate({ where: { name: 'Mathias Irala', tenant_id: T }, defaults: { specialization: 'Personalizado', commission_pct: 10, tenant_id: T } }),
    db.Instructor.findOrCreate({ where: { name: 'Pablo Cordoba', tenant_id: T }, defaults: { specialization: 'Calistenia / Cuadrilla', commission_pct: 8, tenant_id: T } }),
    db.Instructor.findOrCreate({ where: { name: 'Victor Gonzalez', tenant_id: T }, defaults: { specialization: 'Calistenia', commission_pct: 8, tenant_id: T } }),
  ]);
  // Link instructors to their user accounts
  await instructors[0][0].update({ user_id: diegoUser.id });
  await instructors[1][0].update({ user_id: mathiasUser.id });
  await instructors[2][0].update({ user_id: pabloUser.id });
  await instructors[3][0].update({ user_id: victorUser.id });
  console.log('Instructors seeded and linked to users');

  // ========== PLANS ==========
  const plans = {};
  const planData = [
    { name: 'Calistenia Medio', duration_days: 30, price: 250000, description: 'Plan mensual calistenia medio' },
    { name: 'Calistenia Mujeres', duration_days: 30, price: 300000, description: 'Plan mensual calistenia mujeres' },
    { name: 'Calistenia Hombres Medio', duration_days: 30, price: 300000, description: 'Plan mensual calistenia hombres medio' },
    { name: 'Calistenia Hombres', duration_days: 30, price: 350000, description: 'Plan mensual calistenia hombres completo' },
    { name: 'Barz Kids 200', duration_days: 30, price: 200000, description: 'Barz Kids - 2 días por semana' },
    { name: 'Barz Kids 250', duration_days: 30, price: 250000, description: 'Barz Kids - 3 días por semana' },
    { name: 'Barz Kids 300', duration_days: 30, price: 300000, description: 'Barz Kids - todos los días' },
    { name: 'Personalizado Diego', duration_days: 30, price: 450000, description: 'Entrenamiento personalizado con Diego' },
    { name: 'Personalizado Mathi', duration_days: 30, price: 500000, description: 'Entrenamiento personalizado con Mathias' },
    { name: 'Cali + GAP', duration_days: 30, price: 350000, description: 'Calistenia + GAP combinado' },
    { name: 'GAP 3x Semana', duration_days: 30, price: 150000, description: 'GAP 3 veces por semana' },
    { name: 'Full Power', duration_days: 30, price: 300000, description: 'Full Power entrenamiento intensivo' },
    { name: 'Clase por Día Cuadrilla', duration_days: 1, price: 30000, description: 'Clase individual cuadrilla' },
    { name: 'Clase por Día Personalizado', duration_days: 1, price: 40000, description: 'Clase individual personalizada' },
    { name: 'Clase por Día Barz Kids', duration_days: 1, price: 35000, description: 'Clase individual Barz Kids' },
    { name: 'Colonia de Vacaciones', duration_days: 30, price: 350000, description: 'Colonia de vacaciones' },
  ];

  for (const p of planData) {
    const [plan] = await db.Plan.findOrCreate({ where: { name: p.name, tenant_id: T }, defaults: { ...p, tenant_id: T } });
    plans[p.name] = plan;
  }
  console.log('Plans seeded');

  // ========== MEMBERS ==========
  const memberData = [
    // Adultos Calistenia
    { first_name: 'Adriana', last_name: 'Peralta', gender: 'F', cedula: '4319706', cell_phone: '0981-555-001', status: 'active' },
    { first_name: 'Carlos', last_name: 'Ramirez', gender: 'M', cedula: '5123456', cell_phone: '0981-555-002', status: 'active' },
    { first_name: 'Maria', last_name: 'Lopez', gender: 'F', cedula: '3987654', cell_phone: '0981-555-003', status: 'active' },
    { first_name: 'Roberto', last_name: 'Fernandez', gender: 'M', cedula: '4567890', cell_phone: '0981-555-004', status: 'active' },
    { first_name: 'Laura', last_name: 'Martinez', gender: 'F', cedula: '5678901', cell_phone: '0981-555-005', status: 'active' },
    { first_name: 'Diego', last_name: 'Gonzalez', gender: 'M', cedula: '6789012', cell_phone: '0981-555-006', status: 'active' },
    { first_name: 'Ana', last_name: 'Rodriguez', gender: 'F', cedula: '7890123', cell_phone: '0981-555-007', status: 'active' },
    { first_name: 'Jorge', last_name: 'Benitez', gender: 'M', cedula: '8901234', cell_phone: '0981-555-008', status: 'active' },
    { first_name: 'Patricia', last_name: 'Villalba', gender: 'F', cedula: '9012345', cell_phone: '0981-555-009', status: 'active' },
    { first_name: 'Miguel', last_name: 'Cardozo', gender: 'M', cedula: '1234567', cell_phone: '0981-555-010', status: 'active' },
    { first_name: 'Claudia', last_name: 'Acosta', gender: 'F', cedula: '2345678', cell_phone: '0981-555-011', status: 'active' },
    { first_name: 'Fernando', last_name: 'Ortiz', gender: 'M', cedula: '3456789', cell_phone: '0981-555-012', status: 'active' },
    { first_name: 'Silvia', last_name: 'Duarte', gender: 'F', cedula: '4567891', cell_phone: '0981-555-013', status: 'active' },
    { first_name: 'Eduardo', last_name: 'Mendoza', gender: 'M', cedula: '5678902', cell_phone: '0981-555-014', status: 'active' },
    { first_name: 'Lucia', last_name: 'Gimenez', gender: 'F', cedula: '6789013', cell_phone: '0981-555-015', status: 'active' },
    { first_name: 'Marcos', last_name: 'Riveros', gender: 'M', cedula: '7890124', cell_phone: '0981-555-016', status: 'active' },
    { first_name: 'Carolina', last_name: 'Espinola', gender: 'F', cedula: '8901235', cell_phone: '0981-555-017', status: 'active' },
    { first_name: 'Gabriel', last_name: 'Romero', gender: 'M', cedula: '9012346', cell_phone: '0981-555-018', status: 'active' },
    { first_name: 'Natalia', last_name: 'Cabrera', gender: 'F', cedula: '1234568', cell_phone: '0981-555-019', status: 'active' },
    { first_name: 'Alejandro', last_name: 'Vera', gender: 'M', cedula: '2345679', cell_phone: '0981-555-020', status: 'active' },
    // Personalizados
    { first_name: 'Ricardo', last_name: 'Sosa', gender: 'M', cedula: '3456791', cell_phone: '0981-555-021', status: 'active' },
    { first_name: 'Valeria', last_name: 'Candia', gender: 'F', cedula: '4567892', cell_phone: '0981-555-022', status: 'active' },
    { first_name: 'Sebastian', last_name: 'Aquino', gender: 'M', cedula: '5678903', cell_phone: '0981-555-023', status: 'active' },
    { first_name: 'Camila', last_name: 'Lezcano', gender: 'F', cedula: '6789014', cell_phone: '0981-555-024', status: 'active' },
    // Barz Kids (nombres reales del Excel)
    { first_name: 'Francisco', last_name: 'Maltez', gender: 'M', cell_phone: '0981-815-416', status: 'active' },
    { first_name: 'Augusto', last_name: 'Torres', gender: 'M', cell_phone: '0981-505-389', status: 'active' },
    { first_name: 'Joaquin', last_name: 'Gutierrez', gender: 'M', cell_phone: '0972-042-86', status: 'active' },
    { first_name: 'Maria Paz', last_name: 'Gutierrez', gender: 'F', cell_phone: '0972-042-86', status: 'active' },
    { first_name: 'Facundo', last_name: 'Alvarez', gender: 'M', cell_phone: '0971-851-919', status: 'active' },
    { first_name: 'Lucas', last_name: 'Rotela', gender: 'M', cell_phone: '0982-773-219', status: 'active' },
    { first_name: 'Manuel', last_name: 'Espeche', gender: 'M', cell_phone: '0985-609-187', status: 'active' },
    { first_name: 'Alma Luna', last_name: 'Diaz', gender: 'F', cell_phone: '0986-329-410', status: 'active' },
    { first_name: 'Valentina', last_name: 'Gonzalez', gender: 'F', cell_phone: '0976-565-683', status: 'active' },
    { first_name: 'Gonzalo', last_name: 'Frutos', gender: 'M', cell_phone: '0992-243-306', status: 'active' },
    // GAP / Otros
    { first_name: 'Andrea', last_name: 'Morel', gender: 'F', cedula: '7890125', cell_phone: '0981-555-035', status: 'active' },
    { first_name: 'Sofia', last_name: 'Sanchez', gender: 'F', cedula: '8901236', cell_phone: '0981-555-036', status: 'active' },
    // Inactivos
    { first_name: 'Pedro', last_name: 'Nuñez', gender: 'M', cedula: '9012347', cell_phone: '0981-555-037', status: 'inactive' },
    { first_name: 'Rosa', last_name: 'Medina', gender: 'F', cedula: '1234569', cell_phone: '0981-555-038', status: 'inactive' },
    { first_name: 'Luis', last_name: 'Caceres', gender: 'M', cedula: '2345680', cell_phone: '0981-555-039', status: 'inactive' },
    { first_name: 'Marta', last_name: 'Franco', gender: 'F', cedula: '3456792', cell_phone: '0981-555-040', status: 'inactive' },
  ];

  const members = [];
  for (let i = 0; i < memberData.length; i++) {
    const [m] = await db.Member.findOrCreate({
      where: { first_name: memberData[i].first_name, last_name: memberData[i].last_name, tenant_id: T },
      defaults: {
        ...memberData[i],
        code: String(i + 1).padStart(4, '0'),
        enrollment_date: '2025-06-01',
        instructor_id: instructors[i % 4][0].id,
        tenant_id: T,
      },
    });
    members.push(m);
  }
  console.log(`${members.length} members seeded`);

  // ========== SUBSCRIPTIONS ==========
  const activePlanAssignments = [
    // Calistenia plans
    { memberIdx: 0, planName: 'Calistenia Mujeres' }, { memberIdx: 1, planName: 'Calistenia Hombres' },
    { memberIdx: 2, planName: 'Calistenia Mujeres' }, { memberIdx: 3, planName: 'Calistenia Hombres Medio' },
    { memberIdx: 4, planName: 'Calistenia Mujeres' }, { memberIdx: 5, planName: 'Calistenia Hombres' },
    { memberIdx: 6, planName: 'Calistenia Mujeres' }, { memberIdx: 7, planName: 'Calistenia Hombres Medio' },
    { memberIdx: 8, planName: 'Calistenia Mujeres' }, { memberIdx: 9, planName: 'Calistenia Hombres' },
    { memberIdx: 10, planName: 'Calistenia Mujeres' }, { memberIdx: 11, planName: 'Calistenia Medio' },
    { memberIdx: 12, planName: 'Calistenia Mujeres' }, { memberIdx: 13, planName: 'Calistenia Hombres Medio' },
    { memberIdx: 14, planName: 'Calistenia Mujeres' }, { memberIdx: 15, planName: 'Calistenia Hombres' },
    { memberIdx: 16, planName: 'Cali + GAP' }, { memberIdx: 17, planName: 'Calistenia Hombres' },
    { memberIdx: 18, planName: 'Full Power' }, { memberIdx: 19, planName: 'Calistenia Hombres Medio' },
    // Personalizados
    { memberIdx: 20, planName: 'Personalizado Diego' }, { memberIdx: 21, planName: 'Personalizado Mathi' },
    { memberIdx: 22, planName: 'Personalizado Diego' }, { memberIdx: 23, planName: 'Personalizado Mathi' },
    // Barz Kids
    { memberIdx: 24, planName: 'Barz Kids 300' }, { memberIdx: 25, planName: 'Barz Kids 250' },
    { memberIdx: 26, planName: 'Barz Kids 250' }, { memberIdx: 27, planName: 'Barz Kids 200' },
    { memberIdx: 28, planName: 'Barz Kids 300' }, { memberIdx: 29, planName: 'Barz Kids 200' },
    { memberIdx: 30, planName: 'Barz Kids 250' }, { memberIdx: 31, planName: 'Barz Kids 200' },
    { memberIdx: 32, planName: 'Barz Kids 300' }, { memberIdx: 33, planName: 'Barz Kids 250' },
    // GAP
    { memberIdx: 34, planName: 'GAP 3x Semana' }, { memberIdx: 35, planName: 'Cali + GAP' },
  ];

  const user1 = fabiolaUser;  // Fabiola's shift payments
  const user2 = karenUser;    // Karen's shift payments

  for (const a of activePlanAssignments) {
    const plan = plans[a.planName];
    if (!plan || !members[a.memberIdx]) continue;

    const startDate = new Date('2026-01-05');
    startDate.setDate(startDate.getDate() + Math.floor(Math.random() * 10));
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.duration_days);

    await db.Subscription.findOrCreate({
      where: { member_id: members[a.memberIdx].id, status: 'active' },
      defaults: {
        member_id: members[a.memberIdx].id,
        plan_id: plan.id,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
        tenant_id: T,
      },
    });
  }

  // Some expiring VERY soon (2-3 days) for dashboard alerts
  for (let i = 0; i < 5; i++) {
    const m = members[i];
    const plan = plans['Calistenia Mujeres'] || plans['Calistenia Hombres'];
    await db.Subscription.update({ status: 'expired' }, { where: { member_id: m.id } });
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (i + 1));
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 30);
    await db.Subscription.create({
      member_id: m.id, plan_id: plan.id,
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
      status: 'active',
      tenant_id: T,
    });
  }
  console.log('Subscriptions seeded');

  // ========== PAYMENTS (based on real daily data from Excel) ==========
  const dailyData = [
    { date: '2026-01-05', karen: 4076000, fabiola: 5003000 },
    { date: '2026-01-06', karen: 2983000, fabiola: 1061000 },
    { date: '2026-01-07', karen: 1128000, fabiola: 766000 },
    { date: '2026-01-08', karen: 970000, fabiola: 1264000 },
    { date: '2026-01-09', karen: 1508000, fabiola: 549000 },
    { date: '2026-01-10', karen: 751000, fabiola: 1666000 },
    { date: '2026-01-12', karen: 1051000, fabiola: 3573000 },
    { date: '2026-01-13', karen: 1642000, fabiola: 1125000 },
    { date: '2026-01-14', karen: 1304000, fabiola: 930000 },
    { date: '2026-01-15', karen: 1900000, fabiola: 553000 },
    { date: '2026-01-16', karen: 1720000, fabiola: 730000 },
    { date: '2026-01-17', karen: 487000, fabiola: 1220000 },
    { date: '2026-01-19', karen: 1820000, fabiola: 580000 },
    { date: '2026-01-20', karen: 1500000, fabiola: 740000 },
    { date: '2026-01-21', karen: 1350000, fabiola: 940000 },
    { date: '2026-01-22', karen: 780000, fabiola: 1510000 },
    { date: '2026-01-23', karen: 320000, fabiola: 630000 },
    { date: '2026-01-24', karen: 540000, fabiola: 890000 },
    { date: '2026-01-26', karen: 670000, fabiola: 516000 },
    { date: '2026-01-27', karen: 420000, fabiola: 232000 },
    { date: '2026-01-28', karen: 350000, fabiola: 305000 },
    { date: '2026-01-29', karen: 190000, fabiola: 462000 },
    { date: '2026-01-30', karen: 580000, fabiola: 1570000 },
  ];

  const methods = ['cash', 'card', 'transfer'];
  const planPrices = [250000, 300000, 350000, 450000, 500000, 200000, 30000, 35000, 40000, 150000];
  let invoiceNum = 3271;

  for (const day of dailyData) {
    // Karen's payments
    let remaining = day.karen;
    while (remaining > 0) {
      const amount = planPrices[Math.floor(Math.random() * planPrices.length)];
      const pay = Math.min(amount, remaining);
      const member = members[Math.floor(Math.random() * (members.length - 4))];
      await db.Payment.create({
        member_id: member.id,
        amount: pay,
        payment_method: methods[Math.floor(Math.random() * 3)],
        payment_date: day.date,
        invoice_number: `000-000-${String(invoiceNum++).padStart(7, '0')}`,
        user_id: user2.id,
        tenant_id: T,
      });
      remaining -= pay;
    }

    // Fabiola's payments
    remaining = day.fabiola;
    while (remaining > 0) {
      const amount = planPrices[Math.floor(Math.random() * planPrices.length)];
      const pay = Math.min(amount, remaining);
      const member = members[Math.floor(Math.random() * (members.length - 4))];
      await db.Payment.create({
        member_id: member.id,
        amount: pay,
        payment_method: methods[Math.floor(Math.random() * 3)],
        payment_date: day.date,
        invoice_number: `000-000-${String(invoiceNum++).padStart(7, '0')}`,
        user_id: user1.id,
        tenant_id: T,
      });
      remaining -= pay;
    }
  }
  console.log('Payments seeded');

  // ========== EXPENSES (from EGRESOS sheet) ==========
  const expenseData = [
    { category: 'Librería', description: 'Servicio de impresión', date: '2026-01-06', amount: 18000 },
    { category: 'Librería', description: 'Compra en librería', date: '2026-01-06', amount: 50000 },
    { category: 'Insumos', description: 'Compra de magnesio', date: '2026-01-07', amount: 160000 },
    { category: 'Insumos', description: 'Compra en supermercado', date: '2026-01-12', amount: 41900 },
    { category: 'Insumos', description: 'Compra en Illusion', date: '2026-01-15', amount: 507000 },
    { category: 'Librería', description: 'Impresión de talonarios', date: '2026-01-16', amount: 230000 },
    { category: 'Librería', description: 'Compra en librería', date: '2026-01-21', amount: 40000 },
    { category: 'Insumos', description: 'Compra en BDP', date: '2026-01-08', amount: 369928 },
    { category: 'Insumos', description: 'Compra en BDP', date: '2026-01-16', amount: 566600 },
    { category: 'Insumos', description: 'Compra en VARSA', date: '2026-01-21', amount: 208000 },
    { category: 'Insumos', description: 'Compra de insumos', date: '2026-01-26', amount: 208800 },
    { category: 'Insumos', description: 'Compra en BDP', date: '2026-01-30', amount: 566600 },
    { category: 'Insumos', description: 'Compra de insumos', date: '2026-01-30', amount: 24500 },
    { category: 'Sueldos', description: 'Pago de sueldo - Fabiola Gonzalez', date: '2026-01-09', amount: 1145800 },
    { category: 'Sueldos', description: 'Pago de sueldo - Victor Gonzalez', date: '2026-01-09', amount: 401440 },
    { category: 'Sueldos', description: 'Adelanto de sueldo - Pablo Cordoba', date: '2026-01-14', amount: 200000 },
    { category: 'Sueldos', description: 'Pago faltante de sueldo - Mathias', date: '2026-01-16', amount: 20000 },
    { category: 'Sueldos', description: 'Adelanto de sueldo - Mathias Irala', date: '2026-01-21', amount: 300000 },
    { category: 'Sueldos', description: 'Diferencia de sueldo Pablo Cordoba', date: '2026-01-21', amount: 360000 },
    { category: 'Otros', description: 'Delivery - magnesio', date: '2026-01-22', amount: 25000 },
    { category: 'Sueldos', description: 'Adelanto de sueldo - Pablo Cordoba', date: '2026-01-26', amount: 100000 },
    { category: 'Otros', description: 'Pago de Bolt', date: '2026-01-26', amount: 25000 },
    { category: 'Sueldos', description: 'Adelanto de sueldo - Victor Gonzalez', date: '2026-01-30', amount: 250000 },
    { category: 'Sueldos', description: 'Adelanto de sueldo - Pablo Cordoba', date: '2026-01-30', amount: 100000 },
    { category: 'Sueldos', description: 'Adelanto de sueldo - Diego Otazu', date: '2026-01-30', amount: 900000 },
    { category: 'Otros', description: 'Retiro Roger Monnin', date: '2026-01-30', amount: 1000000 },
  ];

  for (const e of expenseData) {
    await db.Expense.findOrCreate({
      where: { description: e.description, date: e.date, tenant_id: T },
      defaults: { ...e, user_id: user1.id, tenant_id: T },
    });
  }
  console.log('Expenses seeded');

  // ========== PRODUCTS (cantina) ==========
  const productData = [
    { code: 'BEB001', name: 'Agua mineral 500ml', category: 'Bebidas', purchase_price: 2000, sale_price: 5000, stock: 48, min_stock: 10 },
    { code: 'BEB002', name: 'Gatorade 500ml', category: 'Bebidas', purchase_price: 5000, sale_price: 10000, stock: 24, min_stock: 6 },
    { code: 'BEB003', name: 'Jugo natural', category: 'Bebidas', purchase_price: 3000, sale_price: 7000, stock: 12, min_stock: 5 },
    { code: 'SUP001', name: 'Proteína whey (sachet)', category: 'Suplementos', purchase_price: 15000, sale_price: 25000, stock: 20, min_stock: 5 },
    { code: 'SUP002', name: 'Creatina (sachet)', category: 'Suplementos', purchase_price: 10000, sale_price: 18000, stock: 15, min_stock: 5 },
    { code: 'SUP003', name: 'Barrita proteica', category: 'Suplementos', purchase_price: 8000, sale_price: 15000, stock: 30, min_stock: 10 },
    { code: 'SNK001', name: 'Banana', category: 'Snacks', purchase_price: 2000, sale_price: 4000, stock: 20, min_stock: 5 },
    { code: 'SNK002', name: 'Mix de frutos secos', category: 'Snacks', purchase_price: 5000, sale_price: 10000, stock: 15, min_stock: 5 },
    { code: 'ROP001', name: 'Remera Barz Academy', category: 'Ropa', purchase_price: 40000, sale_price: 75000, stock: 8, min_stock: 3 },
    { code: 'ACC001', name: 'Magnesio en polvo', category: 'Accesorios', purchase_price: 25000, sale_price: 40000, stock: 3, min_stock: 5 },
    { code: 'ACC002', name: 'Calleras de cuero', category: 'Accesorios', purchase_price: 30000, sale_price: 55000, stock: 6, min_stock: 2 },
    { code: 'BEB004', name: 'Energizante', category: 'Bebidas', purchase_price: 6000, sale_price: 12000, stock: 18, min_stock: 6 },
  ];

  for (const p of productData) {
    await db.Product.findOrCreate({ where: { code: p.code, tenant_id: T }, defaults: { ...p, tenant_id: T } });
  }
  console.log('Products seeded');

  // ========== MEMBER PINs ==========
  const allMembers = await db.Member.findAll({ where: { tenant_id: T } });
  for (const m of allMembers) {
    if (!m.pin_hash) {
      const pin = m.cedula ? m.cedula.slice(-4) : '1234';
      m.pin_hash = await bcrypt.hash(pin, 10);
      await m.save();
    }
  }
  console.log('Member PINs seeded (last 4 digits of cedula, or 1234)');

  // ========== CLASS SCHEDULES ==========
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const validFrom = monday.toISOString().split('T')[0];
  const validUntil = sunday.toISOString().split('T')[0];

  const instructorRecords = await db.Instructor.findAll({ where: { tenant_id: T } });
  const pabloId = instructorRecords.find(i => i.name.includes('Pablo'))?.id || instructorRecords[0].id;
  const victorId = instructorRecords.find(i => i.name.includes('Victor'))?.id || instructorRecords[1]?.id || pabloId;
  const diegoId = instructorRecords.find(i => i.name.includes('Diego'))?.id || instructorRecords[0].id;

  const classData = [
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Mañana', instructor_id: pabloId, day_of_week: 1, start_time: '07:00', end_time: '08:00', max_capacity: 15 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Mañana', instructor_id: pabloId, day_of_week: 2, start_time: '07:00', end_time: '08:00', max_capacity: 15 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Mañana', instructor_id: pabloId, day_of_week: 3, start_time: '07:00', end_time: '08:00', max_capacity: 15 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Mañana', instructor_id: pabloId, day_of_week: 4, start_time: '07:00', end_time: '08:00', max_capacity: 15 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Mañana', instructor_id: pabloId, day_of_week: 5, start_time: '07:00', end_time: '08:00', max_capacity: 15 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Tarde', instructor_id: victorId, day_of_week: 1, start_time: '18:00', end_time: '19:00', max_capacity: 20 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Tarde', instructor_id: victorId, day_of_week: 2, start_time: '18:00', end_time: '19:00', max_capacity: 20 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Tarde', instructor_id: victorId, day_of_week: 3, start_time: '18:00', end_time: '19:00', max_capacity: 20 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Tarde', instructor_id: victorId, day_of_week: 4, start_time: '18:00', end_time: '19:00', max_capacity: 20 },
    { plan_type: 'calistenia', title: 'Calistenia Cuadrilla - Tarde', instructor_id: victorId, day_of_week: 5, start_time: '18:00', end_time: '19:00', max_capacity: 20 },
    { plan_type: 'gap', title: 'GAP - Glúteos, Abdomen, Piernas', instructor_id: victorId, day_of_week: 2, start_time: '17:00', end_time: '18:00', max_capacity: 15 },
    { plan_type: 'gap', title: 'GAP - Glúteos, Abdomen, Piernas', instructor_id: victorId, day_of_week: 4, start_time: '17:00', end_time: '18:00', max_capacity: 15 },
    { plan_type: 'gap', title: 'GAP - Glúteos, Abdomen, Piernas', instructor_id: victorId, day_of_week: 6, start_time: '09:00', end_time: '10:00', max_capacity: 15 },
    { plan_type: 'kids', title: 'Barz Kids', instructor_id: pabloId, day_of_week: 1, start_time: '16:00', end_time: '17:00', max_capacity: 15 },
    { plan_type: 'kids', title: 'Barz Kids', instructor_id: pabloId, day_of_week: 3, start_time: '16:00', end_time: '17:00', max_capacity: 15 },
    { plan_type: 'kids', title: 'Barz Kids', instructor_id: pabloId, day_of_week: 5, start_time: '16:00', end_time: '17:00', max_capacity: 15 },
    { plan_type: 'fullpower', title: 'Full Power - Intensivo', instructor_id: victorId, day_of_week: 2, start_time: '19:00', end_time: '20:00', max_capacity: 12 },
    { plan_type: 'fullpower', title: 'Full Power - Intensivo', instructor_id: victorId, day_of_week: 4, start_time: '19:00', end_time: '20:00', max_capacity: 12 },
  ];

  for (const c of classData) {
    await db.ClassSchedule.findOrCreate({
      where: { title: c.title, day_of_week: c.day_of_week, start_time: c.start_time, valid_from: validFrom, tenant_id: T },
      defaults: { ...c, valid_from: validFrom, valid_until: validUntil, tenant_id: T },
    });
  }
  console.log('Class schedules seeded');

  // ========== WORKOUT ROUTINES (for Personalizado members) ==========
  const personalizadoMembers = await db.Member.findAll({
    where: { tenant_id: T },
    include: [{
      model: db.Subscription,
      where: { status: 'active' },
      include: [{ model: db.Plan }],
    }],
  });
  const persoMembers = personalizadoMembers.filter(m =>
    m.Subscriptions?.some(s => s.Plan?.name?.toLowerCase().includes('personalizado'))
  );

  for (const m of persoMembers.slice(0, 4)) {
    const instructorId = m.instructor_id || diegoId;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const routinesData = [
      {
        name: 'Pectorales, Tríceps',
        order: 1,
        exercises: [
          { name: 'Fondos en paralelas', technique: 'Fatiga excéntrica', sets: 4, reps_min: 8, reps_max: 12, rest_seconds: 90, order: 1 },
          { name: 'Flexiones diamante', technique: 'Pico de contracción', sets: 3, reps_min: 10, reps_max: 15, rest_seconds: 60, order: 2 },
          { name: 'Flexiones arquero', technique: 'Fatiga excéntrica', sets: 3, reps_min: 6, reps_max: 10, rest_seconds: 90, order: 3 },
          { name: 'Fondos en banco', sets: 3, reps_min: 12, reps_max: 15, rest_seconds: 60, order: 4 },
          { name: 'Flexiones pike', technique: 'Isométrico', sets: 3, reps_min: 8, reps_max: 12, rest_seconds: 60, order: 5 },
        ],
      },
      {
        name: 'Dorsal, Bíceps',
        order: 2,
        exercises: [
          { name: 'Dominadas pronadas', technique: 'Fatiga excéntrica', sets: 4, reps_min: 6, reps_max: 10, rest_seconds: 120, order: 1 },
          { name: 'Dominadas supinas', technique: 'Pico de contracción', sets: 3, reps_min: 8, reps_max: 12, rest_seconds: 90, order: 2 },
          { name: 'Remo invertido', sets: 3, reps_min: 10, reps_max: 15, rest_seconds: 60, order: 3 },
          { name: 'Curl en barra fija', technique: 'Pico de contracción', sets: 3, reps_min: 8, reps_max: 12, rest_seconds: 60, order: 4 },
          { name: 'Australian pull-ups', sets: 3, reps_min: 12, reps_max: 15, rest_seconds: 60, order: 5 },
        ],
      },
      {
        name: 'Piernas',
        order: 3,
        exercises: [
          { name: 'Sentadilla pistol (asistida)', technique: 'Fatiga excéntrica', sets: 4, reps_min: 6, reps_max: 8, rest_seconds: 120, order: 1 },
          { name: 'Zancadas búlgaras', technique: 'Pico de contracción', sets: 3, reps_min: 10, reps_max: 12, rest_seconds: 90, order: 2 },
          { name: 'Step-ups en cajón', sets: 3, reps_min: 12, reps_max: 15, rest_seconds: 60, order: 3 },
          { name: 'Nordic curl', technique: 'Fatiga excéntrica', sets: 3, reps_min: 5, reps_max: 8, rest_seconds: 90, order: 4 },
          { name: 'Elevación de gemelos', sets: 4, reps_min: 15, reps_max: 20, rest_seconds: 45, order: 5 },
        ],
      },
      {
        name: 'Hombro, Core',
        order: 4,
        exercises: [
          { name: 'Handstand push-ups (pared)', technique: 'Fatiga excéntrica', sets: 4, reps_min: 5, reps_max: 8, rest_seconds: 120, order: 1 },
          { name: 'Pike push-ups elevados', technique: 'Pico de contracción', sets: 3, reps_min: 8, reps_max: 12, rest_seconds: 90, order: 2 },
          { name: 'L-sit en paralelas', technique: 'Isométrico', sets: 4, reps_min: 15, reps_max: 30, rest_seconds: 60, order: 3, technique_notes: 'Mantener 15-30 segundos' },
          { name: 'Dragon flag (progresión)', technique: 'Fatiga excéntrica', sets: 3, reps_min: 5, reps_max: 8, rest_seconds: 90, order: 4 },
          { name: 'Hollow body hold', technique: 'Isométrico', sets: 3, reps_min: 20, reps_max: 40, rest_seconds: 60, order: 5, technique_notes: 'Mantener 20-40 segundos' },
        ],
      },
    ];

    for (const r of routinesData) {
      const [routine, created] = await db.WorkoutRoutine.findOrCreate({
        where: { member_id: m.id, name: r.name },
        defaults: {
          member_id: m.id,
          instructor_id: instructorId,
          name: r.name,
          order: r.order,
          expires_at: expiresAt.toISOString().split('T')[0],
          tenant_id: T,
        },
      });

      if (created) {
        for (const ex of r.exercises) {
          await db.WorkoutExercise.create({ ...ex, routine_id: routine.id, tenant_id: T });
        }
      }
    }

    // Add some workout logs
    for (let d = 1; d <= 8; d++) {
      const logDate = new Date();
      logDate.setDate(logDate.getDate() - (d * 2));
      const routineIndex = (d - 1) % routinesData.length;
      const routineRecord = await db.WorkoutRoutine.findOne({
        where: { member_id: m.id, name: routinesData[routineIndex].name },
      });
      if (routineRecord) {
        await db.WorkoutLog.findOrCreate({
          where: { member_id: m.id, routine_id: routineRecord.id, completed_at: logDate },
          defaults: {
            member_id: m.id,
            routine_id: routineRecord.id,
            completed_at: logDate,
            duration_minutes: 45 + Math.floor(Math.random() * 30),
            tenant_id: T,
          },
        });
      }
    }
  }
  console.log('Workout routines and logs seeded');

  console.log('\n=== SEED COMPLETE ===');
  console.log('Tenant: Barz Academy');
  console.log('Super Admin: superadmin / super123');
  console.log('Owner: admin / admin123 (Roger Monnin)');
  console.log('Recepcionistas: karen / karen123, fabiola / fabiola123');
  console.log('Entrenadores: diego / diego123, mathias / mathias123, pablo / pablo123, victor / victor123');
  console.log('\nPortal del Alumno:');
  console.log('- PINs: últimos 4 dígitos de cédula (ej: cédula 4319706 -> PIN 9706)');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
