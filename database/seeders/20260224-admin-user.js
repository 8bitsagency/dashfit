const bcrypt = require('bcryptjs');

module.exports = {
  up: async (queryInterface) => {
    const hash = await bcrypt.hash('admin123', 10);
    await queryInterface.bulkInsert('users', [
      {
        username: 'admin',
        password_hash: hash,
        full_name: 'Administrador',
        role: 'admin',
        active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        username: 'karen',
        password_hash: await bcrypt.hash('karen123', 10),
        full_name: 'Karen Gonzalez',
        role: 'receptionist',
        active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('users', null, {});
  },
};
