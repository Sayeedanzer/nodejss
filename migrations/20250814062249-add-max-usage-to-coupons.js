export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn("coupons", "max_usage", {
    type: Sequelize.INTEGER,
    allowNull: false,
    defaultValue: 50,
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn("coupons", "max_usage");
}
