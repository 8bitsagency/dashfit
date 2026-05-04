module.exports = (sequelize, DataTypes) => {
  const WorkoutLog = sequelize.define('WorkoutLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    routine_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
    },
    notes: {
      type: DataTypes.TEXT,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'workout_logs',
    timestamps: true,
    underscored: true,
  });

  WorkoutLog.associate = (models) => {
    WorkoutLog.belongsTo(models.Member, { foreignKey: 'member_id' });
    WorkoutLog.belongsTo(models.WorkoutRoutine, { foreignKey: 'routine_id' });
  };

  return WorkoutLog;
};
