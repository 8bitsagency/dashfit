const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(process.env[dbConfig.use_env_variable], {
  dialect: dbConfig.dialect,
  logging: dbConfig.logging,
  dialectOptions: dbConfig.dialectOptions || {},
});

const db = {};

// Import models
db.Tenant = require('./Tenant')(sequelize, Sequelize.DataTypes);
db.User = require('./User')(sequelize, Sequelize.DataTypes);
db.Member = require('./Member')(sequelize, Sequelize.DataTypes);
db.Plan = require('./Plan')(sequelize, Sequelize.DataTypes);
db.Subscription = require('./Subscription')(sequelize, Sequelize.DataTypes);
db.Payment = require('./Payment')(sequelize, Sequelize.DataTypes);
db.AccessLog = require('./AccessLog')(sequelize, Sequelize.DataTypes);
db.Product = require('./Product')(sequelize, Sequelize.DataTypes);
db.Sale = require('./Sale')(sequelize, Sequelize.DataTypes);
db.SaleItem = require('./SaleItem')(sequelize, Sequelize.DataTypes);
db.Expense = require('./Expense')(sequelize, Sequelize.DataTypes);
db.Instructor = require('./Instructor')(sequelize, Sequelize.DataTypes);
db.ClassSchedule = require('./ClassSchedule')(sequelize, Sequelize.DataTypes);
db.ClassBooking = require('./ClassBooking')(sequelize, Sequelize.DataTypes);
db.WorkoutRoutine = require('./WorkoutRoutine')(sequelize, Sequelize.DataTypes);
db.WorkoutExercise = require('./WorkoutExercise')(sequelize, Sequelize.DataTypes);
db.WorkoutLog = require('./WorkoutLog')(sequelize, Sequelize.DataTypes);

// Define associations
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
