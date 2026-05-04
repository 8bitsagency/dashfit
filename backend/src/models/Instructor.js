module.exports = (sequelize, DataTypes) => {
  const Instructor = sequelize.define('Instructor', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    specialization: {
      type: DataTypes.STRING(100),
    },
    commission_pct: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      unique: true,
      references: { model: 'users', key: 'id' },
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'instructors',
    timestamps: true,
    underscored: true,
  });

  Instructor.associate = (models) => {
    Instructor.belongsTo(models.Tenant, { foreignKey: 'tenant_id' });
    Instructor.belongsTo(models.User, { foreignKey: 'user_id', as: 'User' });
    Instructor.hasMany(models.Member, { foreignKey: 'instructor_id' });
    Instructor.hasMany(models.ClassSchedule, { foreignKey: 'instructor_id' });
    Instructor.hasMany(models.WorkoutRoutine, { foreignKey: 'instructor_id' });
  };

  return Instructor;
};
