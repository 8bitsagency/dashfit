module.exports = (sequelize, DataTypes) => {
  const WorkoutExercise = sequelize.define('WorkoutExercise', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    routine_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    technique: {
      type: DataTypes.STRING(100),
    },
    sets: {
      type: DataTypes.INTEGER,
    },
    reps_min: {
      type: DataTypes.INTEGER,
    },
    reps_max: {
      type: DataTypes.INTEGER,
    },
    rest_seconds: {
      type: DataTypes.INTEGER,
      defaultValue: 60,
    },
    weight_kg: {
      type: DataTypes.DECIMAL(6, 1),
    },
    technique_notes: {
      type: DataTypes.TEXT,
    },
    order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    media_url: {
      type: DataTypes.STRING(500),
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'workout_exercises',
    timestamps: true,
    underscored: true,
  });

  WorkoutExercise.associate = (models) => {
    WorkoutExercise.belongsTo(models.WorkoutRoutine, { foreignKey: 'routine_id' });
  };

  return WorkoutExercise;
};
