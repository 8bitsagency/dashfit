module.exports = (sequelize, DataTypes) => {
  const ClassBooking = sequelize.define('ClassBooking', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    class_schedule_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    booking_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('booked', 'attended', 'cancelled', 'no_show'),
      defaultValue: 'booked',
    },
    booked_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'class_bookings',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['member_id', 'class_schedule_id', 'booking_date'],
      },
    ],
  });

  ClassBooking.associate = (models) => {
    ClassBooking.belongsTo(models.Member, { foreignKey: 'member_id' });
    ClassBooking.belongsTo(models.ClassSchedule, { foreignKey: 'class_schedule_id' });
  };

  return ClassBooking;
};
