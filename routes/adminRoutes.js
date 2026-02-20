import express from 'express';
import { addCarousel, addCourseCategory, addFullCourse, changeAdminPassword, createColloborationPartner, createCouponbyadmin, deleteCarousel, deleteCollaborationPartner, deleteCouponByAdmin, deleteCourse, deleteCourseCategory, deleteCourseReviewById, deleteInstructorCompletelyById, deleteUserByRoleAndId, deleteUserCompletelyById, downloadAllPayments, getAdminDashboardSummary, getAdminProfile, getAllCarousels, getAllCategories, getAllCouponsByAdmin, getAllCourseCategories, getAllCoursesController, getAllInstructors, getAllReviewsByCourseId, getColloborationPartner, getContactMessagesController, getCoursePaymentsController, getEmisPaymentsStudentsWithPaginationByAdmin, getFullCourseById, getFullPaymentsStudentsWithPaginationByAdmin, getInstructorDetailsByAdmin, getInstructorsNamesForDropDownList, getRequestInstructors, getSingleCarousel, getSingleCourseCategory, getSinleColloborationPartner, getStudentDetailsByAdmin, getStudentsByCourseId, getSubCategoriesByCategoryId, getUsersByRoleWithPagination, login, register, resetAdminPassword, sendOtpToAdminEmail, toggleInstructorStatusById, toggleUserStatusById, updateAdmin, updateCarousel, updateCourseCategory, updateCourseDetails, updateInstructorCourseBatchStatus, updateInstructorStatus, updateStudentBatchStatus, updateToCollabarationPartner, uploadImageToUrl, uploadingAnImage, verifyAdminOtp } from '../controllers/adminController.js';
import { verifyTokenAdmin } from '../middleware/admin.js';
import { addToNewBlogs, deleteBlogById, deleteCommentById, getBlogCommentsPaginated, getBlogdetails, getPaginatedBlogs, updateBlogById } from '../controllers/blogsController.js';
import { addAccreditation, addNewService, createBulletinsPoints, createSuccessStudent, deleteAccreditation, deleteBulletinsPoints, deleteServiceById, deleteSuccessStudent, fetchLatestServices, fetchServiceById, getAccreditationById, getAllAccreditations, getAllBulletinsPoints, getAllSuccessStudents, getSingleSuccessStudent, updateAccreditation, updateServiceById, updateSuccessStudent } from '../controllers/servicesController.js';
import { getUploader } from '../middleware/upload.js';
import { createStudentFeedback, deleteStudentFeedback, getAllStudentsFeedback, getAllStudentsForCreatingFeedback, getStudentFeedbackById, updateStudentFeedback } from '../services/blogsModel.js';
import { addBundleFullCourse, getBundleAllCoursesController, getFullBundleCourseById, getStudentsByBundleCourseId, updateBundleCourseDetails } from '../controllers/courseBundleController.js';
import { downloadContactMessagesByDateController } from '../services/adminModel.js';
import { multerErrorHandler } from '../middleware/multerErrorHandler.js';

const uploadImage = getUploader('courses');
const uploadImageToBlog = getUploader('blogs');
const uploadImageToServices = getUploader('services');
const uploadImageToAdmin = getUploader('admin')
const uploadImageToCarousel = getUploader('carousel');
const uploadImageToCollaboration = getUploader('collaboration');
const uploadImageToImages = getUploader('images');

const router = express.Router();


router.post("/register", register);
router.post("/login", login);
router.get('/get-admin-profile-details', verifyTokenAdmin, getAdminProfile);
router.put('/update-to-admin-details', verifyTokenAdmin, uploadImageToAdmin.single('image'), multerErrorHandler, updateAdmin);
router.put('/change-password', verifyTokenAdmin, changeAdminPassword);

router.get('/dashboard-summary-details', verifyTokenAdmin, getAdminDashboardSummary);


// showing students 
router.get('/get-all-students', verifyTokenAdmin, getUsersByRoleWithPagination);

router.get('/get-all-full-payments-students', verifyTokenAdmin, getFullPaymentsStudentsWithPaginationByAdmin);
router.get('/get-all-emis-payments-students', verifyTokenAdmin, getEmisPaymentsStudentsWithPaginationByAdmin);
router.get('/get-student-details/:id', verifyTokenAdmin, getStudentDetailsByAdmin);
router.delete('/delete-student-completely/:user_id', verifyTokenAdmin, deleteUserCompletelyById);
router.put('/toggle-user-status/:user_id', verifyTokenAdmin, toggleUserStatusById);


// instructor
router.get('/get-all-instructors', verifyTokenAdmin, getAllInstructors);
router.get('/get-instructor-details/:id', verifyTokenAdmin, getInstructorDetailsByAdmin);
router.delete('/delete-instructor-completely/:instructor_id', verifyTokenAdmin, deleteInstructorCompletelyById);
router.put('/toggle-instructor-status/:instructor_id', verifyTokenAdmin, toggleInstructorStatusById);


router.delete('/deleteUser/:role/:id', verifyTokenAdmin, deleteUserByRoleAndId);


router.get('/get-request-instrutors', verifyTokenAdmin, getRequestInstructors);
router.put('/update-to-instructor-status/:id', verifyTokenAdmin, updateInstructorStatus);
// in instructor profile
router.put('/instructor-status-course-batch', verifyTokenAdmin,  updateInstructorCourseBatchStatus);


/// course
router.get('/courses',verifyTokenAdmin, getAllCoursesController);
router.post('/addFullCourse',verifyTokenAdmin, uploadImage.single('image'), multerErrorHandler, addFullCourse);
router.get('/get-students-by-course/:courseId', verifyTokenAdmin,  getStudentsByCourseId);
router.get('/get-full-course-details/:id', verifyTokenAdmin,  getFullCourseById);
router.put('/updateCourse/:id', verifyTokenAdmin, uploadImage.single('image'), multerErrorHandler,  updateCourseDetails);
router.delete('/deleteCourse/:id', verifyTokenAdmin, deleteCourse);

router.get('/get-review-by-course/:course_id', verifyTokenAdmin,  getAllReviewsByCourseId);
router.delete('/delete-review-by-course/:review_id', verifyTokenAdmin, deleteCourseReviewById);


router.get('/bundle-courses',verifyTokenAdmin, getBundleAllCoursesController);
router.post('/bundle-addFullCourse',verifyTokenAdmin, uploadImage.single('image'), multerErrorHandler, addBundleFullCourse);
router.get('/bundle-get-students-by-course/:courseId', verifyTokenAdmin,  getStudentsByBundleCourseId);
router.get('/bundle-get-full-course-details/:id', verifyTokenAdmin,  getFullBundleCourseById);
router.put('/bundle-updateCourse/:id', verifyTokenAdmin, uploadImage.single('image'), multerErrorHandler, updateBundleCourseDetails);
router.delete('/bundle-deleteCourse/:id', verifyTokenAdmin, deleteCourse);


// categories and sub categories 
router.get('/get-instructors-names', verifyTokenAdmin, getInstructorsNamesForDropDownList);
router.get("/get-categories", verifyTokenAdmin, getAllCategories);
router.get("/get-sub-categories/:id", verifyTokenAdmin, getSubCategoriesByCategoryId);

// home page for carousels
router.post("/homepage-carousel", verifyTokenAdmin, uploadImageToCarousel.single('image'), multerErrorHandler, addCarousel);
router.put("/update-homepage-carousel/:id", verifyTokenAdmin, uploadImageToCarousel.single('image'), multerErrorHandler, updateCarousel);
router.get("/get-single-carousel-details/:id",verifyTokenAdmin,  getSingleCarousel);
router.get("/get-all-carousels", verifyTokenAdmin, getAllCarousels);   
router.delete("/homepage-carousel/:id", verifyTokenAdmin, deleteCarousel);

// payments
router.get('/coursePayments', verifyTokenAdmin, getCoursePaymentsController);
router.get('/download-all-course-payments',verifyTokenAdmin, downloadAllPayments);


// blogs
router.post("/addBlogs", verifyTokenAdmin, uploadImageToBlog.single('image'), multerErrorHandler, addToNewBlogs);
router.put("/update-to-the-blog/:id", verifyTokenAdmin,uploadImageToBlog.single('image'), multerErrorHandler, updateBlogById);
router.get('/paginated-six-blogs', verifyTokenAdmin,  getPaginatedBlogs);
router.get('/get-blog-details/:id', verifyTokenAdmin,  getBlogdetails);
router.get('/get-blog-comments/:blog_id', verifyTokenAdmin,  getBlogCommentsPaginated);
router.delete('/delete-comment-to-blog/:id', verifyTokenAdmin, deleteCommentById)
router.delete("/delete-blog/:id",verifyTokenAdmin,  deleteBlogById);


// our sevices
router.get('/get-all-our-services', verifyTokenAdmin,  fetchLatestServices);
router.get('/get-single-service-details/:id',verifyTokenAdmin,  fetchServiceById);
router.post('/add-service', verifyTokenAdmin, uploadImageToServices.single('image'), multerErrorHandler, addNewService);
router.put("/update-to-our-service/:id", verifyTokenAdmin, uploadImageToServices.single('image'), multerErrorHandler, updateServiceById);
router.delete('/delete-service/:id', verifyTokenAdmin, deleteServiceById);


// student feedback - showing in web page home
router.get('/get-all-students-feedback', verifyTokenAdmin,  getAllStudentsFeedback);
router.get('/get-single-student-feedback/:id',verifyTokenAdmin,  getStudentFeedbackById);
router.get('/get-all-students-for-feedback', verifyTokenAdmin, getAllStudentsForCreatingFeedback)
router.post('/create-student-feedback', verifyTokenAdmin, createStudentFeedback);
router.put('/update-to-student-feedback/:id', verifyTokenAdmin, updateStudentFeedback);
router.delete('/delete-students-feedback/:id', verifyTokenAdmin, deleteStudentFeedback);

// contact details

// testing api for uploading pic
router.post("/testing-image",  verifyTokenAdmin, uploadImage.single('image'), multerErrorHandler,  uploadingAnImage);


router.get('/contactMessages', verifyTokenAdmin, getContactMessagesController);
router.get('/download-contact-messages-by-date', downloadContactMessagesByDateController);


// forgot password
router.post("/otp-for-forgot-password", sendOtpToAdminEmail);
router.post("/verify-otp", verifyAdminOtp);
router.post("/reset-password", resetAdminPassword);



router.put('/update-student-batch-status', verifyTokenAdmin, updateStudentBatchStatus);

router.get("/get-collaboration-partners", verifyTokenAdmin, getColloborationPartner);
router.post("/create-collaboration-partners", verifyTokenAdmin, uploadImageToCollaboration.single("image"), multerErrorHandler, createColloborationPartner);
router.get("/get-single-collaboration-partner/:collaborationId", verifyTokenAdmin, getSinleColloborationPartner);
router.put("/update-collaboration-partner/:id", verifyTokenAdmin, uploadImageToCollaboration.single("image"), multerErrorHandler, updateToCollabarationPartner);
router.delete("/delete-collaboration-partners/:id", verifyTokenAdmin, deleteCollaborationPartner);

//categories
router.get('/get-all-course-categories', verifyTokenAdmin, getAllCourseCategories);
router.post('/add-categoryies', verifyTokenAdmin, addCourseCategory);
router.put('/update-course-category', verifyTokenAdmin, updateCourseCategory);
router.delete('/delete-category/:id', verifyTokenAdmin, deleteCourseCategory);
router.get('/get-single-category/:id', verifyTokenAdmin, getSingleCourseCategory);


// accreditations
router.get('/get-all-accreditations', getAllAccreditations)
router.post('/create-accreditation', uploadImageToServices.single('image'), multerErrorHandler, verifyTokenAdmin, addAccreditation)
router.get('/get-single-accreditation/:id', verifyTokenAdmin, getAccreditationById);
router.put('/update-accreditation', uploadImageToServices.single('image'), multerErrorHandler, verifyTokenAdmin, updateAccreditation);
router.delete('/delete-accreditation/:id', verifyTokenAdmin, deleteAccreditation);



// bullet points
router.get('/get-all-bulletins', getAllBulletinsPoints);
router.post('/create-belletin-point', verifyTokenAdmin, createBulletinsPoints);
router.delete('/delete-bulletins/:id', verifyTokenAdmin, deleteBulletinsPoints);



// Success Students
router.get('/get-all-success-students', getAllSuccessStudents);
router.get('/get-single-success-student/:id', verifyTokenAdmin, getSingleSuccessStudent);
router.post('/create-success-student', verifyTokenAdmin, uploadImageToImages.single('image'), multerErrorHandler, createSuccessStudent);
router.put('/update-success-student-detail', verifyTokenAdmin, uploadImageToImages.single('image'), multerErrorHandler, updateSuccessStudent);
router.delete('/delete-success-student/:id', verifyTokenAdmin, deleteSuccessStudent)



// coupons
router.get("/get-all-coupons", verifyTokenAdmin, getAllCouponsByAdmin);
router.post("/create-coupon", verifyTokenAdmin, createCouponbyadmin);
router.delete("/delete-coupon/:id", verifyTokenAdmin, deleteCouponByAdmin);


// get all emis students by admin


router.post("/for-image-url", verifyTokenAdmin, uploadImageToImages.single('image'), multerErrorHandler, uploadImageToUrl);

export default router;
