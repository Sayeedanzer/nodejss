export default {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('course_payments', 'coupon_id', {
      type: Sequelize.INTEGER,
      allowNull: true, // coupon is optional
      references: {
        model: 'coupons', // refers to coupons table
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('course_payments', 'coupon_id');
  },
};
