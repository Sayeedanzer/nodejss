import BatchSession from './batch_sessions.js';
import Blog from './blogs.js';
import Comment from './comments.js';
import CourseBatch from './course_batches.js';
import CourseCurriculum from './course_curriculums.js';
import CourseEmi from './course_emis.js';
import CourseEnrollment from './course_enrollments.js';
import CourseOverview from './course_overview.js';
import CoursePayment from './course_payments.js';
import CourseReview from './course_reviews.js';
import Course from './courses.js';
import Instructor from './instructors.js';
import StudentsFeedback from './students_feedback.js';
import User from './users.js';
import HomepageCarousel from './homepage_carousels.js'
import OurServices from './our_services.js';
import Admin from './admin.js';
import ContactMessage from './contact_messages.js';
import CollaborationPartner from './collaboration_partners.js';
import CourseCategory from './course_categories.js';
import HomepageCourseReview from './homepage_course_reviews.js';
import Images from './images.js';
import Accreditation from './Accreditation.js';
import Bulletin from './bulletins.js'
import Coupon from './coupons.js';
import CouponUsage from './CouponUsage.js';



BatchSession.belongsTo(CourseBatch, { foreignKey: 'batch_id' });
BatchSession.belongsTo(Instructor, { foreignKey: 'instructor_id' });

Blog.belongsTo(Instructor, { foreignKey: "instructor_id" });

// Comment belongs to Course
Comment.belongsTo(Course, {
  foreignKey: "course_id",
  onDelete: "SET NULL",     // If course is deleted, keep the comment but nullify course_id
  onUpdate: "CASCADE",
});

// Comment belongs to Batch
Comment.belongsTo(CourseBatch, {
  foreignKey: "batch_id",
  onDelete: "SET NULL",     // If batch is deleted, keep the comment but nullify batch_id
  onUpdate: "CASCADE",
});

// Comment belongs to User
Comment.belongsTo(User, {
  foreignKey: "user_id",
  onDelete: "CASCADE",      // ✅ If user is deleted, delete the comment
  onUpdate: "CASCADE",
});

// Comment belongs to Blog
Comment.belongsTo(Blog, {
  foreignKey: "blog_id",
  onDelete: "SET NULL",     // If blog is deleted, keep the comment but nullify blog_id
  onUpdate: "CASCADE",
});


// Associations
Course.belongsTo(Instructor, {
  foreignKey: "instructor_id",
  as: "instructor",
  onDelete: "SET NULL",
  onUpdate: "CASCADE",
});

Instructor.hasMany(Course, {
  foreignKey: "instructor_id",
  as: "courses",
});

Course.hasMany(CourseBatch, {
  foreignKey: "course_id",
  as: "batches",
  onDelete: "CASCADE",
});

Instructor.hasMany(CourseBatch, {
  foreignKey: "instructor_id",
  as: "batches",
  onDelete: "SET NULL",
});

CourseBatch.belongsTo(Course, {
  foreignKey: "course_id",
  as: "course",
});

CourseBatch.belongsTo(Instructor, {
  foreignKey: "instructor_id",
  as: "instructor",
});


CourseCurriculum.belongsTo(Course, {
  foreignKey: "course_id",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});



CourseEmi.belongsTo(User, { foreignKey: "user_id", onDelete: "CASCADE" });
CourseEmi.belongsTo(Course, { foreignKey: "course_id", onDelete: "CASCADE" });
CourseEmi.belongsTo(CourseBatch, { foreignKey: "batch_id", onDelete: "SET NULL" });
CourseEmi.belongsTo(CoursePayment, { foreignKey: "payment_id", onDelete: "SET NULL" });

CourseEnrollment.belongsTo(User, {
  foreignKey: "user_id",
  onDelete: "CASCADE",
});

CourseEnrollment.belongsTo(Course, {
  foreignKey: "course_id",
  onDelete: "CASCADE",
});

CourseEnrollment.belongsTo(CourseBatch, {
  foreignKey: "batch_id",
  onDelete: "SET NULL",
});

CourseOverview.belongsTo(Course, {
  foreignKey: "course_id",
  onDelete: "CASCADE",
});


CoursePayment.belongsTo(User, {
  foreignKey: "user_id",
  onDelete: "CASCADE", // If user is deleted, delete payment
});

CoursePayment.belongsTo(Course, {
  foreignKey: "course_id",
  onDelete: "CASCADE", // If course is deleted, delete payment
});

CoursePayment.belongsTo(CourseBatch, {
  foreignKey: "batch_id",
  onDelete: "SET NULL", // If batch is deleted, keep payment but nullify batch
});




CourseReview.belongsTo(User, {
  foreignKey: "user_id",
  onDelete: "CASCADE", // Delete review if user is deleted
});

CourseReview.belongsTo(Course, {
  foreignKey: "course_id",
  onDelete: "CASCADE", // Delete review if course is deleted
});


StudentsFeedback.belongsTo(User, { foreignKey: "user_id" });





///coupons usage

// Associations
CouponUsage.belongsTo(User, { foreignKey: "user_id", onDelete: "CASCADE" });
CouponUsage.belongsTo(Course, { foreignKey: "course_id", onDelete: "CASCADE" });
// CouponUsage.belongsTo(CourseBatch, { foreignKey: "batch_id", onDelete: "SET NULL" });
CouponUsage.belongsTo(Coupon, { foreignKey: "coupon_id", onDelete: "CASCADE" });

export {
  User,
  Admin, // ✅ only if you have admin.js model, otherwise remove this line
  Blog,
  Comment,
  Course,
  CourseBatch,
  BatchSession,
  CourseCurriculum,
  CourseEmi,
  CourseEnrollment,
  CourseOverview,
  CoursePayment,
  CourseReview,
  Instructor,
  StudentsFeedback,
  HomepageCarousel,
  OurServices,
  ContactMessage,
  CollaborationPartner,
  CourseCategory,
  HomepageCourseReview,
  Images,
  Accreditation,
  Bulletin,
  Coupon,
  CouponUsage
};
