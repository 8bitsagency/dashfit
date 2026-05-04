module.exports = (sequelize, DataTypes) => {
  const Plan = sequelize.define('Plan', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    duration_days: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    price: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    promo_price: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    promo_label: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    show_on_landing: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'plans',
    timestamps: true,
    underscored: true,
  });

  Plan.associate = (models) => {
    Plan.belongsTo(models.Tenant, { foreignKey: 'tenant_id' });
    Plan.hasMany(models.Subscription, { foreignKey: 'plan_id' });
  };

  return Plan;
};
