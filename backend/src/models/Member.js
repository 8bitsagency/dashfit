module.exports = (sequelize, DataTypes) => {
  const Member = sequelize.define('Member', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING(20),
      unique: true,
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    gender: {
      type: DataTypes.ENUM('M', 'F', 'other'),
    },
    birth_date: {
      type: DataTypes.DATEONLY,
    },
    cedula: {
      type: DataTypes.STRING(20),
    },
    ruc: {
      type: DataTypes.STRING(20),
    },
    razon_social: {
      type: DataTypes.STRING(150),
    },
    email: {
      type: DataTypes.STRING(100),
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    cell_phone: {
      type: DataTypes.STRING(20),
    },
    address: {
      type: DataTypes.TEXT,
    },
    workplace: {
      type: DataTypes.STRING(150),
    },
    work_phone: {
      type: DataTypes.STRING(20),
    },
    photo_url: {
      type: DataTypes.STRING(500),
    },
    instructor_id: {
      type: DataTypes.INTEGER,
    },
    training_group: {
      type: DataTypes.INTEGER,
    },
    weight_kg: {
      type: DataTypes.DECIMAL(5, 2),
    },
    height_cm: {
      type: DataTypes.DECIMAL(5, 2),
    },
    entry_time_start: {
      type: DataTypes.TIME,
    },
    entry_time_end: {
      type: DataTypes.TIME,
    },
    parking: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    enrollment_date: {
      type: DataTypes.DATEONLY,
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'suspended'),
      defaultValue: 'active',
    },
    notes: {
      type: DataTypes.TEXT,
    },
    rfid_card: {
      type: DataTypes.STRING(50),
    },
    fingerprint_id: {
      type: DataTypes.STRING(50),
    },
    pin_hash: {
      type: DataTypes.STRING(255),
    },
    tenant_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'tenants', key: 'id' },
    },
  }, {
    tableName: 'members',
    timestamps: true,
    underscored: true,
  });

  Member.associate = (models) => {
    Member.belongsTo(models.Tenant, { foreignKey: 'tenant_id' });
    Member.hasMany(models.Subscription, { foreignKey: 'member_id' });
    Member.hasMany(models.Payment, { foreignKey: 'member_id' });
    Member.hasMany(models.AccessLog, { foreignKey: 'member_id' });
    Member.hasMany(models.Sale, { foreignKey: 'member_id' });
    Member.hasMany(models.ClassBooking, { foreignKey: 'member_id' });
    Member.hasMany(models.WorkoutRoutine, { foreignKey: 'member_id' });
    Member.hasMany(models.WorkoutLog, { foreignKey: 'member_id' });
    Member.belongsTo(models.Instructor, { foreignKey: 'instructor_id' });
  };

  return Member;
};
