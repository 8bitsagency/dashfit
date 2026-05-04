module.exports = (sequelize, DataTypes) => {
  const Tenant = sequelize.define('Tenant', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    logo_url: {
      type: DataTypes.STRING(500),
    },
    primary_color: {
      type: DataTypes.STRING(7),
      defaultValue: '#22c55e',
    },
    secondary_color: {
      type: DataTypes.STRING(7),
      defaultValue: '#16a34a',
    },
    address: {
      type: DataTypes.TEXT,
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    email: {
      type: DataTypes.STRING(100),
    },
    hero_image_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    landing_tagline: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    landing_description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    hero_cta_text: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    db_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    db_host: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: 'postgres',
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'tenants',
    timestamps: true,
    underscored: true,
  });

  Tenant.associate = (models) => {
    Tenant.hasMany(models.User, { foreignKey: 'tenant_id' });
    Tenant.hasMany(models.Member, { foreignKey: 'tenant_id' });
    Tenant.hasMany(models.Plan, { foreignKey: 'tenant_id' });
    Tenant.hasMany(models.Instructor, { foreignKey: 'tenant_id' });
  };

  return Tenant;
};
