const { DataTypes } = require('sequelize');

/**
 * Register all DashFit models on a given Sequelize instance.
 * Returns an object with all models + sequelize reference.
 * Used for both main DB and per-tenant DBs.
 */
function registerModels(sequelize) {
  const db = {};

  // Import model factory functions
  db.Tenant = require('../models/Tenant')(sequelize, DataTypes);
  db.User = require('../models/User')(sequelize, DataTypes);
  db.Member = require('../models/Member')(sequelize, DataTypes);
  db.Plan = require('../models/Plan')(sequelize, DataTypes);
  db.Subscription = require('../models/Subscription')(sequelize, DataTypes);
  db.Payment = require('../models/Payment')(sequelize, DataTypes);
  db.AccessLog = require('../models/AccessLog')(sequelize, DataTypes);
  db.Product = require('../models/Product')(sequelize, DataTypes);
  db.Sale = require('../models/Sale')(sequelize, DataTypes);
  db.SaleItem = require('../models/SaleItem')(sequelize, DataTypes);
  db.Expense = require('../models/Expense')(sequelize, DataTypes);
  db.Instructor = require('../models/Instructor')(sequelize, DataTypes);
  db.ClassSchedule = require('../models/ClassSchedule')(sequelize, DataTypes);
  db.ClassBooking = require('../models/ClassBooking')(sequelize, DataTypes);
  db.WorkoutRoutine = require('../models/WorkoutRoutine')(sequelize, DataTypes);
  db.WorkoutExercise = require('../models/WorkoutExercise')(sequelize, DataTypes);
  db.WorkoutLog = require('../models/WorkoutLog')(sequelize, DataTypes);

  // Run associations
  Object.keys(db).forEach((modelName) => {
    if (db[modelName].associate) {
      db[modelName].associate(db);
    }
  });

  db.sequelize = sequelize;

  return db;
}

module.exports = { registerModels };
