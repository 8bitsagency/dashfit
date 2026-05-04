module.exports = (sequelize, DataTypes) => {
  const Sale = sequelize.define('Sale', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    total: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    payment_method: {
      type: DataTypes.ENUM('cash', 'card', 'transfer'),
      defaultValue: 'cash',
    },
    invoice_number: {
      type: DataTypes.STRING(50),
    },
    client_name: {
      type: DataTypes.STRING(150),
    },
    client_ruc: {
      type: DataTypes.STRING(20),
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'sales',
    timestamps: true,
    underscored: true,
  });

  Sale.associate = (models) => {
    Sale.belongsTo(models.Member, { foreignKey: 'member_id' });
    Sale.belongsTo(models.User, { foreignKey: 'user_id' });
    Sale.hasMany(models.SaleItem, { foreignKey: 'sale_id' });
  };

  return Sale;
};
