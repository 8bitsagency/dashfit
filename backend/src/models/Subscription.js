module.exports = (sequelize, DataTypes) => {
  const Subscription = sequelize.define('Subscription', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    plan_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    start_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    end_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('active', 'expired', 'cancelled'),
      defaultValue: 'active',
    },
    auto_renew: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'subscriptions',
    timestamps: true,
    underscored: true,
  });

  Subscription.associate = (models) => {
    Subscription.belongsTo(models.Member, { foreignKey: 'member_id' });
    Subscription.belongsTo(models.Plan, { foreignKey: 'plan_id' });
    Subscription.hasMany(models.Payment, { foreignKey: 'subscription_id' });
  };

  return Subscription;
};
