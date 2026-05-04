module.exports = (sequelize, DataTypes) => {
  const ClassSchedule = sequelize.define('ClassSchedule', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    plan_type: {
      type: DataTypes.ENUM('calistenia', 'gap', 'kids', 'fullpower', 'colonia', 'personalizado'),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    instructor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    day_of_week: {
      type: DataTypes.INTEGER, // 0=Domingo..6=Sábado
    },
    specific_date: {
      type: DataTypes.DATEONLY,
    },
    start_time: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    end_time: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    max_capacity: {
      type: DataTypes.INTEGER,
      defaultValue: 20,
    },
    location: {
      type: DataTypes.STRING(100),
      defaultValue: 'Barz Academy',
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    notes: {
      type: DataTypes.TEXT,
    },
    valid_from: {
      type: DataTypes.DATEONLY,
    },
    valid_until: {
      type: DataTypes.DATEONLY,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'class_schedules',
    timestamps: true,
    underscored: true,
  });

  ClassSchedule.associate = (models) => {
    ClassSchedule.belongsTo(models.Instructor, { foreignKey: 'instructor_id' });
    ClassSchedule.hasMany(models.ClassBooking, { foreignKey: 'class_schedule_id' });
  };

  return ClassSchedule;
};
