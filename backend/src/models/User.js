module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    full_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('superadmin', 'owner', 'trainer', 'receptionist'),
      defaultValue: 'receptionist',
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    email: {
      type: DataTypes.STRING(100),
    },
    cedula: {
      type: DataTypes.STRING(20),
    },
    hire_date: {
      type: DataTypes.DATEONLY,
    },
    salary: {
      type: DataTypes.BIGINT,
      defaultValue: 0,
    },
    work_schedule: {
      type: DataTypes.TEXT,
    },
    notes: {
      type: DataTypes.TEXT,
    },
  }, {
    tableName: 'users',
    timestamps: true,
    underscored: true,
  });

  User.associate = (models) => {
    User.belongsTo(models.Tenant, { foreignKey: 'tenant_id' });
    User.hasMany(models.Payment, { foreignKey: 'user_id' });
    User.hasMany(models.Sale, { foreignKey: 'user_id' });
    User.hasMany(models.Expense, { foreignKey: 'user_id' });
    User.hasOne(models.Instructor, { foreignKey: 'user_id', as: 'InstructorProfile' });
  };

  return User;
};
