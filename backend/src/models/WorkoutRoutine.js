module.exports = (sequelize, DataTypes) => {
  const WorkoutRoutine = sequelize.define('WorkoutRoutine', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    instructor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    expires_at: {
      type: DataTypes.DATEONLY,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'workout_routines',
    timestamps: true,
    underscored: true,
  });

  WorkoutRoutine.associate = (models) => {
    WorkoutRoutine.belongsTo(models.Member, { foreignKey: 'member_id' });
    WorkoutRoutine.belongsTo(models.Instructor, { foreignKey: 'instructor_id' });
    WorkoutRoutine.hasMany(models.WorkoutExercise, { foreignKey: 'routine_id' });
    WorkoutRoutine.hasMany(models.WorkoutLog, { foreignKey: 'routine_id' });
  };

  return WorkoutRoutine;
};
