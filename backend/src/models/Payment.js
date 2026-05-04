module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define('Payment', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    subscription_id: {
      type: DataTypes.INTEGER,
    },
    amount: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    payment_method: {
      type: DataTypes.ENUM('cash', 'card', 'transfer'),
      defaultValue: 'cash',
    },
    payment_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    receipt_number: {
      type: DataTypes.STRING(50),
    },
    invoice_number: {
      type: DataTypes.STRING(50),
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    notes: {
      type: DataTypes.TEXT,
    },
    voided: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    voided_at: {
      type: DataTypes.DATE,
    },
    voided_by: {
      type: DataTypes.INTEGER,
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'payments',
    timestamps: true,
    underscored: true,
  });

  Payment.associate = (models) => {
    Payment.belongsTo(models.Member, { foreignKey: 'member_id' });
    Payment.belongsTo(models.Subscription, { foreignKey: 'subscription_id' });
    Payment.belongsTo(models.User, { foreignKey: 'user_id' });
  };

  return Payment;
};
