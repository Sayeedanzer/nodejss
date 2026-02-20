export async function up(queryInterface, Sequelize) {
  await Promise.all([
    queryInterface.addColumn('images', 'createdAt', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    }),
    queryInterface.addColumn('images', 'updatedAt', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    }),
  ]);
}

export async function down(queryInterface) {
  await Promise.all([
    queryInterface.removeColumn('images', 'createdAt'),
    queryInterface.removeColumn('images', 'updatedAt'),
  ]);
}
