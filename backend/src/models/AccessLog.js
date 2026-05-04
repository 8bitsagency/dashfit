module.exports = (sequelize, DataTypes) => {
  const AccessLog = sequelize.define('AccessLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    member_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    entry_time: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    exit_time: {
      type: DataTypes.DATE,
    },
    access_method: {
      type: DataTypes.ENUM('fingerprint', 'rfid', 'manual'),
      defaultValue: 'fingerprint',
    },
    device_id: {
      type: DataTypes.STRING(50),
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'access_logs',
    timestamps: true,
    underscored: true,
  });

  AccessLog.associate = (models) => {
    AccessLog.belongsTo(models.Member, { foreignKey: 'member_id' });
  };

  return AccessLog;
};
