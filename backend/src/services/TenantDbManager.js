const { Sequelize } = require('sequelize');
const { Client } = require('pg');
const { registerModels } = require('./tenantModels');

/**
 * Manages per-tenant database connections.
 * - Caches Sequelize instances by tenant ID
 * - Creates new PostgreSQL databases for new tenants
 * - Registers and syncs models on each connection
 */
class TenantDbManager {
  constructor() {
    // Cache: tenantId → { sequelize, db (models) }
    this.connections = new Map();
    // Main DB connection (for Barz Academy and tenant lookup)
    this.mainDb = null;
  }

  /**
   * Set the main DB reference (from models/index.js)
   */
  setMainDb(db) {
    this.mainDb = db;
  }

  /**
   * Get models for a tenant. Returns { Model1, Model2, ..., sequelize }
   * - If tenant has no db_name → returns main DB models
   * - If tenant has db_name → returns/creates dedicated connection
   */
  async getModels(tenant) {
    // No separate DB → use main DB (backward compat)
    if (!tenant.db_name) {
      return this.mainDb;
    }

    // Check cache
    if (this.connections.has(tenant.id)) {
      return this.connections.get(tenant.id);
    }

    // Create new connection
    const db = await this._createConnection(tenant);
    this.connections.set(tenant.id, db);
    return db;
  }

  /**
   * Create a new PostgreSQL database
   */
  async createDatabase(dbName) {
    const pgUser = process.env.POSTGRES_USER || 'dashfit';
    const pgPass = process.env.POSTGRES_PASSWORD || 'dashfit_secret_2026';
    const pgHost = process.env.DB_HOST || 'postgres';
    const pgPort = process.env.DB_PORT || 5432;

    // Connect to default 'postgres' database to run CREATE DATABASE
    const client = new Client({
      host: pgHost,
      port: pgPort,
      user: pgUser,
      password: pgPass,
      database: 'postgres',
    });

    try {
      await client.connect();

      // Check if database already exists
      const res = await client.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [dbName]
      );

      if (res.rows.length === 0) {
        // Database names can't be parameterized, sanitize manually
        const safeName = dbName.replace(/[^a-zA-Z0-9_]/g, '');
        await client.query(`CREATE DATABASE "${safeName}" OWNER "${pgUser}"`);
        console.log(`Created database: ${safeName}`);
      } else {
        console.log(`Database ${dbName} already exists`);
      }
    } finally {
      await client.end();
    }
  }

  /**
   * Create a Sequelize connection to a tenant's database and register models
   */
  async _createConnection(tenant) {
    const pgUser = process.env.POSTGRES_USER || 'dashfit';
    const pgPass = process.env.POSTGRES_PASSWORD || 'dashfit_secret_2026';
    const pgHost = tenant.db_host || process.env.DB_HOST || 'postgres';
    const pgPort = process.env.DB_PORT || 5432;

    const dbUrl = `postgresql://${pgUser}:${pgPass}@${pgHost}:${pgPort}/${tenant.db_name}`;

    const sequelize = new Sequelize(dbUrl, {
      dialect: 'postgres',
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
    });

    await sequelize.authenticate();
    console.log(`Connected to tenant DB: ${tenant.db_name} (tenant: ${tenant.name})`);

    const db = registerModels(sequelize);
    return db;
  }

  /**
   * Sync all models in a tenant's database (create tables)
   */
  async syncDatabase(tenant) {
    const db = await this.getModels(tenant);
    await db.sequelize.sync({ alter: true });
    console.log(`Synced models for tenant DB: ${tenant.db_name}`);
    return db;
  }

  /**
   * Initialize all tenant connections on startup
   */
  async initAll() {
    if (!this.mainDb) {
      throw new Error('Main DB not set. Call setMainDb() first.');
    }

    const tenants = await this.mainDb.Tenant.findAll({
      where: { active: true },
    });

    for (const tenant of tenants) {
      if (tenant.db_name) {
        try {
          await this.syncDatabase(tenant);
        } catch (err) {
          console.error(`Failed to connect to tenant DB ${tenant.db_name}:`, err.message);
        }
      }
    }

    console.log(`TenantDbManager initialized (${this.connections.size} tenant DBs)`);
  }

  /**
   * Close all connections
   */
  async closeAll() {
    for (const [tenantId, db] of this.connections) {
      try {
        await db.sequelize.close();
      } catch (err) {
        console.error(`Error closing tenant DB (id=${tenantId}):`, err.message);
      }
    }
    this.connections.clear();
  }
}

// Singleton
const tenantDbManager = new TenantDbManager();

module.exports = tenantDbManager;
