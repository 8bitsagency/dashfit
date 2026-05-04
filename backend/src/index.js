require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const db = require('./models');
const tenantDbManager = require('./services/TenantDbManager');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'dashfit-api', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/members', require('./routes/members.routes'));
app.use('/api/payments', require('./routes/payments.routes'));
app.use('/api/plans', require('./routes/plans.routes'));
app.use('/api/subscriptions', require('./routes/subscriptions.routes'));
app.use('/api/instructors', require('./routes/instructors.routes'));
app.use('/api/expenses', require('./routes/expenses.routes'));
app.use('/api/products', require('./routes/products.routes'));
app.use('/api/sales', require('./routes/sales.routes'));
app.use('/api/reports', require('./routes/reports.routes'));
app.use('/api/uploads', require('./routes/uploads.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/auth', require('./routes/memberAuth.routes'));
app.use('/api/member-portal', require('./routes/memberPortal.routes'));
app.use('/api/classes', require('./routes/classes.routes'));
app.use('/api/staff', require('./routes/staff.routes'));
app.use('/api/routines', require('./routes/routines.routes'));
app.use('/api/public', require('./routes/public.routes'));
app.use('/api/settings', require('./routes/settings.routes'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// Start server
async function start() {
  try {
    await db.sequelize.authenticate();
    console.log('Database connected');

    // Sync models (dev only - use migrations in production)
    if (process.env.NODE_ENV === 'development') {
      await db.sequelize.sync({ alter: true });
      console.log('Main DB models synced');
    }

    // Initialize per-tenant database connections
    tenantDbManager.setMainDb(db);
    await tenantDbManager.initAll();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`DashFit API running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
