
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { addFullCourseData, clearAdminOtp, counInstructorsByRoleModel, countAllCoursesModel, countContactMessages, countCoursePayments, countPaymentsModel, countUsersByRoleModel, createAdmin, deleteCarouselById, deleteCourseById, deleteUserOrInstructorById, findAdminByEmail, getAdminByEmail, getAdminOtpDetails, getAdminResetTokenDetails, getAllCoursesModel, getContactMessages, getCourseDataById, getCourseEMIsByAdmin, getCoursePayments, getDashboardStats, getInstructorsWithPaginationModel, getPaymentsModel, getPendingInstructors, getStudentEnrollmentsByAdmin, getStudentInfoByAdmin, getUsersByRoleWithPaginationModel, insertCarousel, storeAdminResetToken, updateAdminDetailsById, updateAdminOtp, updateAdminPasswordWithForgot, updateCarouselById, updateCourseDetailsById } from '../services/adminModel.js';
import { handleServerError } from '../helpers/handleWithErrors.js';
import db from '../config/db.js';
import { getBaseUrl } from '../config/getBaseUrl.js';
import moment from 'moment-timezone';
import { getISTDateTime } from '../helpers/dateTimeFormat.js';
import { sendInstructorApprovalMail, sendOtpMail } from '../config/mailer.js';
import crypto from 'crypto';
import { deleteUploadedFile } from '../helpers/uploadingFolders.js';
// import { Parser } from 'json2csv';
import ExcelJS from 'exceljs';
import Images from '../modelSchemas/images.js';
import CourseCategory from '../modelSchemas/course_categories.js';
import Course from '../modelSchemas/courses.js';
import Coupon from '../modelSchemas/coupons.js';




export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const data = await createAdmin({
      name,
      email,
      password: hashedPassword,
    });

    // Generate JWT token using user id or email
    const token = jwt.sign(
      { id: data.insertId, email },
      process.env.JWT_SECRET_ADMIN,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      success: true,
      message: 'Registered successfully',
      userId: data.insertId,
      token, // send token here
      data
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};


// export const login = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     const admin = await findAdminByEmail(email);
//     if (!admin) {
//       return res.status(404).json({
//         success: false,
//         message: 'Admin not found'
//       });
//     }

//     const match = await bcrypt.compare(password, admin.password);
//     if (!match) {
//       return res.status(401).json({
//         success: false,
//         message: 'Invalid password'
//       });
//     }

//     const token = jwt.sign(
//       { id: admin.id, email: admin.email },
//         process.env.JWT_SECRET_ADMIN,
//       { expiresIn: process.env.JWT_EXPIRES_IN }
//     );

//     const adminData = {
//       id: admin.id,
//       name: admin.name || '',
//       email: admin.email || '',
//     };

//     return res.status(200).json({
//       success: true,
//       token,
//       admin: adminData
//     });

//   } catch (err) {
//     return handleServerError(res, err);
//   }
// };


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await findAdminByEmail(email);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    const dbPassword = admin.password;
    let isPasswordValid = false;

    // Step 1: Determine if hashed or plain
    const isHashed = dbPassword.startsWith('$2');

    if (isHashed) {
      // Hashed password
      isPasswordValid = await bcrypt.compare(password, dbPassword);
    } else {
      // Plain text fallback
      isPasswordValid = password === dbPassword;

      // ✅ Auto-convert to hashed password and update DB
      if (isPasswordValid) {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query(`UPDATE admin SET password = ? WHERE id = ?`, [hashedPassword, admin.id]);
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password',
      });
    }

    // Step 2: Create token
    const token = jwt.sign(
      { id: admin.id, email: admin.email },
      process.env.JWT_SECRET_ADMIN,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    // Step 3: Send response
    const adminData = {
      id: admin.id,
      name: admin.name || '',
      email: admin.email || '',
    };

    return res.status(200).json({
      success: true,
      token,
      admin: adminData,
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getAdminProfile = async (req, res) => {
  try {
    const adminId = req.admin.id; // Comes from token middleware

    const [rows] = await db.query(
      `SELECT name, email, phone, bio, image FROM admin WHERE id = ? LIMIT 1`,
      [adminId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      admin: rows[0],
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};



export const updateAdmin = async (req, res) => {
  try {
    const adminId = req.admin.id;
    const adminData = req.body;
    const uploadedImage = req.file;
    // console.log("Uploaded file:", uploadedImage);

    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      adminData.image = `${baseUrl}/uploads/admin/${uploadedImage.filename}`;
    } else if (adminData.image) {
      adminData.image = adminData.image;
    } else {
      adminData.image = ''; // Optional: fallback if both are missing
    }
    const result = await updateAdminDetailsById(adminId, adminData);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Admin not found." });
    }


    return res.status(200).json({
      success: true,
      message: "Admin details updated successfully.",
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

export const changeAdminPassword = async (req, res) => {
  try {
    const adminId = req.admin.id;
    const { old_password, new_password, confirm_password } = req.body;

    if (!old_password || !new_password || !confirm_password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation do not match",
      });
    }

    const [rows] = await db.query(
      `SELECT password FROM admin WHERE id = ?`,
      [adminId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    const passwordMatch = await bcrypt.compare(old_password, rows[0].password);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Old password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);

    await db.query(
      `UPDATE admin SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [hashedPassword, adminId]
    );

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getAdminDashboardSummary = async (req, res) => {
  try {
    const now = moment().tz('Asia/Kolkata');

    // FULL last month: e.g. June 1 → June 30
    const startOfLastMonth = now.clone().subtract(1, 'month').startOf('month');
    const endOfLastMonth = now.clone().subtract(1, 'month').endOf('month');

    // FULL month before last: e.g. May 1 → May 31
    const startOfMonthBeforeLast = now.clone().subtract(2, 'month').startOf('month');
    const endOfMonthBeforeLast = now.clone().subtract(2, 'month').endOf('month');

    const stats = await getDashboardStats(
      startOfLastMonth.toDate(),
      endOfLastMonth.toDate(),
      startOfMonthBeforeLast.toDate(),
      endOfMonthBeforeLast.toDate()
    );

    return res.status(200).json({
      success: true,
      data: stats
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getUsersByRoleWithPagination = async (req, res) => {
  const { search = '' } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const role = "student"; // fixed role
    const users = await getUsersByRoleWithPaginationModel(role, limit, offset, search);
    const total = await countUsersByRoleModel(role, search);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      users: users,
      settings: {
        success: 1,
        message: "Users fetched successfully.",
        status: 200,
        count: total,
        page: page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

// all instructors
export const getAllInstructors = async (req, res) => {
  const { search = '' } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const role = "instructor"; // fixed role
    const instructors = await getInstructorsWithPaginationModel(role, limit, offset, search);
    const total = await counInstructorsByRoleModel(role, search);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      instructors: instructors,
      settings: {
        success: 1,
        message: "Users fetched successfully.",
        status: 200,
        count: total,
        page: page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

// single instructor in admin
// export const getInstructorDetailsByAdmin = async (req, res) => {
//   const instructor_id = req.params.id;

//   try {
//     const [instructorRows] = await db.execute(
//       `SELECT id, name, email, image, bio,
//               DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%d-%m-%Y') AS joined_date
//        FROM instructors 
//        WHERE id = ?`,
//       [instructor_id]
//     );

//     const instructor = instructorRows[0];
//     if (!instructor) {
//       return res.status(404).json({
//         success: false,
//         message: "Instructor not found"
//       });
//     }

//     const [courses] = await db.execute(
//       `SELECT id, name, status, 
//       DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%d-%m-%Y') AS created_at,
//       DATE_FORMAT(CONVERT_TZ(updated_at, '+00:00', '+05:30'), '%d-%m-%Y') AS updated_at
//        FROM courses 
//        WHERE instructor_id = ?`,
//       [instructor_id]
//     );

//     const courseIds = courses.map(course => course.id);

//     let totalStudents = 0;
//     if (courseIds.length > 0) {
//       const [studentCountRows] = await db.execute(
//         `SELECT COUNT(*) AS total_students 
//          FROM course_enrollments 
//          WHERE course_id IN (${courseIds.map(() => '?').join(',')})`,
//         courseIds
//       );
//       totalStudents = studentCountRows[0]?.total_students || 0;
//     }

//     let avgRating = 0;
//     if (courseIds.length > 0) {
//       const [ratingRows] = await db.execute(
//         `SELECT ROUND(AVG(rating), 1) AS avg_rating 
//          FROM course_reviews 
//          WHERE course_id IN (${courseIds.map(() => '?').join(',')})`,
//         courseIds
//       );
//       avgRating = ratingRows[0]?.avg_rating || 0;
//     }

//     const courseDetails = await Promise.all(
//       courses.map(async (course) => {
//         const [enrollmentRows] = await db.execute(
//           `SELECT COUNT(*) AS students 
//           FROM course_enrollments 
//           WHERE course_id = ?`,
//           [course.id]
//         );
//         const [ratingRow] = await db.execute(
//           `SELECT ROUND(AVG(rating), 1) AS ratings 
//           FROM course_reviews 
//           WHERE course_id = ?`,
//           [course.id]
//         );

//         const [batchRows] = await db.execute(
//           `SELECT id AS batch_id, course_batch_status_for_instructor 
//           FROM course_batches 
//           WHERE course_id = ? AND instructor_id = ?`,
//           [course.id, instructor_id]
//         );

//         return {
//           course_id: course.id,
//           name: course.name,
//           created_at: course.created_at,
//           updated_at: course?.updated_at,
//           students: enrollmentRows[0]?.students || 0,
//           ratings: ratingRow[0]?.ratings || 0,
//           status: course.status,
//           batches: batchRows.map(b => ({
//             batch_id: b.batch_id,
//             instructor_status_for_course: b.course_batch_status_for_instructor
//           }))
//         };
//       })
//     );

//     const latestCourse = [...courses].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

//     // 7. Prepare final response
//     return res.status(200).json({
//       success: true,
//       message: "Instructor details fetched successfully",
//       instructor: {
//         name: instructor.name,
//         image: instructor.image,
//         email: instructor.email,
//         bio: instructor.bio,
//         joined_date: instructor.joined_date,
//         avg_rating: avgRating,
//         total_courses: courses.length,
//         total_students: totalStudents,
//         course_name: latestCourse?.name || null,
//       },
//       course_details: courseDetails
//     });

//   } catch (err) {
//     return handleServerError(res, err);
//   }
// };


export const getInstructorDetailsByAdmin = async (req, res) => {
  const instructor_id = req.params.id;

  try {
    // 1. Get instructor
    const [instructorRows] = await db.execute(
      `SELECT id, name, email, image, bio, status,
              DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%d-%m-%Y') AS joined_date
       FROM instructors 
       WHERE id = ?`,
      [instructor_id]
    );

    const instructor = instructorRows[0];
    if (!instructor) {
      return res.status(404).json({
        success: false,
        message: "Instructor not found"
      });
    }

    // 2. Get batches assigned to this instructor
    const [batchRows] = await db.execute(
      `SELECT cb.*, 
              DATE_FORMAT(CONVERT_TZ(cb.created_at, '+00:00', '+05:30'), '%d-%m-%Y') AS created_at_fmt,
              DATE_FORMAT(CONVERT_TZ(cb.updated_at, '+00:00', '+05:30'), '%d-%m-%Y') AS updated_at_fmt,
              c.name AS course_name, c.status AS course_status, c.created_at AS course_created_at, c.updated_at AS course_updated_at
       FROM course_batches cb
       JOIN courses c ON cb.course_id = c.id
       WHERE cb.instructor_id = ?`,
      [instructor_id]
    );

    if (batchRows.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Instructor has no assigned batches",
        instructor: {
          instructor_id: instructor?.id,
          name: instructor.name,
          image: instructor.image,
          email: instructor.email,
          bio: instructor.bio,
          joined_date: instructor.joined_date,
          avg_rating: 0,
          total_courses: 0,
          total_students: 0,
          course_name: null
        },
        course_details: []
      });
    }

    let totalStudents = 0;
    let totalRatingSum = 0;
    let totalRatingCount = 0;

    const courseDetails = [];

    for (const batch of batchRows) {
      // Get students for this course
      const [studentRows] = await db.execute(
        `SELECT COUNT(*) AS students 
         FROM course_enrollments 
         WHERE course_id = ?`,
        [batch.course_id]
      );

      const students = studentRows[0]?.students || 0;
      totalStudents += students;

      // Get ratings for this course
      const [ratingRows] = await db.execute(
        `SELECT ROUND(AVG(rating), 1) AS rating, COUNT(*) AS count 
         FROM course_reviews 
         WHERE course_id = ?`,
        [batch.course_id]
      );

      const rating = ratingRows[0]?.rating || 0;
      const ratingCount = ratingRows[0]?.count || 0;

      totalRatingSum += rating * ratingCount;
      totalRatingCount += ratingCount;

      courseDetails.push({
        course_id: batch.course_id,
        name: batch.course_name,
        created_at: batch.course_created_at,
        updated_at: batch.course_updated_at,
        students,
        ratings: rating,
        status: batch.course_status,
        batch_id: batch.id,
        batch_name: batch.batch_name,
        instructor_status_for_course: batch.course_batch_status_for_instructor
      });
    }

    const avgRating = totalRatingCount > 0 ? +(totalRatingSum / totalRatingCount).toFixed(1) : 0;

    // Get latest course name based on created_at
    const latestCourse = courseDetails.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    )[0];

    return res.status(200).json({
      success: true,
      message: "Instructor details fetched successfully",
      instructor: {
        instructor_id: instructor?.id,
        name: instructor.name,
        image: instructor.image,
        email: instructor.email,
        bio: instructor.bio,
        joined_date: instructor.joined_date,
        avg_rating: avgRating,
        total_courses: courseDetails.length,
        total_students: totalStudents,
        course_name: latestCourse?.name || null
      },
      course_details: courseDetails
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};

export const deleteInstructorCompletelyById = async (req, res) => {
  const instructorId = req.params.instructor_id;

  if (!instructorId || isNaN(instructorId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing instructor_id parameter.",
    });
  }

  let conn;

  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    // Step 1: Check if instructor exists
    const [[instructor]] = await conn.query(
      `SELECT id, name, email FROM instructors WHERE id = ? LIMIT 1`,
      [instructorId]
    );

    if (!instructor) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({
        success: false,
        message: "Instructor not found.",
      });
    }

    // Step 2: Check for related records
    const [[{ blogCount }]] = await conn.query(
      `SELECT COUNT(*) AS blogCount FROM blogs WHERE instructor_id = ?`,
      [instructorId]
    );
    const [[{ courseCount }]] = await conn.query(
      `SELECT COUNT(*) AS courseCount FROM courses WHERE instructor_id = ?`,
      [instructorId]
    );
    const [[{ batchCount }]] = await conn.query(
      `SELECT COUNT(*) AS batchCount FROM course_batches WHERE instructor_id = ?`,
      [instructorId]
    );
    const [[{ sessionCount }]] = await conn.query(
      `SELECT COUNT(*) AS sessionCount FROM batch_sessions WHERE instructor_id = ?`,
      [instructorId]
    );

    // If any related records found, stop deletion
    if (blogCount > 0 || courseCount > 0 || batchCount > 0 || sessionCount > 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({
        success: false,
        message: `Cannot delete instructor ${instructor.name}. They are linked with one or more records.`,
        data: {
          instructor_id: instructor.id,
          name: instructor.name,
          related_records_found: {
            blogs: blogCount,
            courses: courseCount,
            course_batches: batchCount,
            batch_sessions: sessionCount,
          }
        }
      });
    }

    // Step 3: No links found — delete instructor
    await conn.query(`DELETE FROM instructors WHERE id = ?`, [instructorId]);

    await conn.commit();
    conn.release();

    return res.status(200).json({
      success: true,
      message: "Instructor deleted successfully.",
      data: {
        deleted_instructor_id: instructor.id,
        deleted_instructor_name: instructor.name,
        deleted_instructor_email: instructor.email
      }
    });

  } catch (error) {
    if (conn) {
      await conn.rollback();
      conn.release();
    }
    return handleServerError(res, error);
  }
};

export const toggleInstructorStatusById = async (req, res) => {
  const instructorId = req.params.instructor_id;

  if (!instructorId || isNaN(instructorId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing instructor_id parameter.",
    });
  }

  try {
    // Step 1: Check if instructor exists
    const [[instructor]] = await db.query(
      `SELECT id, name, status FROM instructors WHERE id = ? LIMIT 1`,
      [instructorId]
    );

    if (!instructor) {
      return res.status(404).json({
        success: false,
        message: "Instructor not found.",
      });
    }

    // Step 2: Toggle status
    const newStatus = instructor.status === 'active' ? 'inactive' : 'active';

    // Step 3: Update status in DB
    await db.query(
      `UPDATE instructors SET status = ? WHERE id = ?`,
      [newStatus, instructorId]
    );

    // Step 4: Return response
    return res.status(200).json({
      success: true,
      message: `Instructor ${instructor.name} has been ${newStatus === 'active' ? 'activated' : 'deactivated'}.`,
      data: {
        instructor_id: instructor.id,
        name: instructor.name,
        updated_status: newStatus
      }
    });

  } catch (error) {
    return handleServerError(res, error);
  }
};


export const deleteUserByRoleAndId = async (req, res) => {
  const { role, id } = req.params;

  if (!role || !id) {
    return res.status(400).json({
      success: false,
      message: 'Role and ID are required',
    });
  }

  try {
    const result = await deleteUserOrInstructorById(role, id);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: `No ${role} found with ID ${id}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `${role} deleted successfully`,
    });
  } catch (err) {
    return handleServerError(res, err)
  }
};

export const getRequestInstructors = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const searchQuery = `%${req.query.search || ''}%`;

    const { total, instructors } = await getPendingInstructors(searchQuery, limit, offset);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      instructors,
      settings: {
        success: 1,
        message: "Users fetched successfully.",
        status: 200,
        count: total,
        page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

export const updateInstructorStatus = async (req, res) => {
  try {
    const instructorId = req.params.id;
    const { status } = req.body;

    // Allowed ENUM values from DB
    const validStatuses = ["pending", "active", "inactive"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be one of: 'pending', 'active', or 'inactive'.",
      });
    }

    // Check if instructor exists
    const [existing] = await db.query(
      `SELECT id, name, email FROM instructors WHERE id = ? LIMIT 1`,
      [instructorId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Instructor not found.",
      });
    }

    // Update status
    await db.query(
      `UPDATE instructors 
       SET status = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [status, instructorId]
    );

    if (status === "active") {
      const { email, name } = existing[0];
      sendInstructorApprovalMail(email, name);
    }

    return res.status(200).json({
      success: true,
      message: `Instructor status changed to '${status}'.`,
      instructorId: parseInt(instructorId),
      status
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


export const updateInstructorCourseBatchStatus = async (req, res) => {
  const { instructor_id, course_id, batch_id, status } = req.body;

  if (!instructor_id || !course_id || !batch_id || !status) {
    return res.status(400).json({
      success: false,
      message: "instructor_id, course_id, batch_id, and status are required",
    });
  }

  try {
    // Check if batch exists
    const [rows] = await db.execute(
      `SELECT id FROM course_batches 
       WHERE id = ? AND course_id = ? AND instructor_id = ?`,
      [batch_id, course_id, instructor_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Batch not found for this instructor and course",
      });
    }

    // Update instructor status
    await db.execute(
      `UPDATE course_batches 
       SET course_batch_status_for_instructor = ? 
       WHERE id = ? AND course_id = ? AND instructor_id = ?`,
      [status, batch_id, course_id, instructor_id]
    );

    return res.status(200).json({
      success: true,
      message: "Instructor course batch status updated successfully",
      data: { instructor_id, course_id, batch_id, status }
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


export const getAllCoursesController = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    nameOrder = 'asc',
    studentsOrder = 'desc'
  } = req.query;

  const currentPage = parseInt(page) || 1;
  const rowsPerPage = parseInt(limit) || 10;
  const offset = (currentPage - 1) * rowsPerPage;

  try {
    const courses = await getAllCoursesModel({
      limit: rowsPerPage,
      offset,
      search,
      nameOrder,
      studentsOrder
    });

    const totalCourses = await countAllCoursesModel({
      search
    });

    const totalPages = Math.ceil(totalCourses / rowsPerPage);

    return res.status(200).json({
      success: true,
      courses,
      settings: {
        success: 1,
        message: "Data found successfully.",
        status: 200,
        count: totalCourses,
        page: currentPage,
        rows_per_page: rowsPerPage,
        next_page: currentPage < totalPages,
        prev_page: currentPage > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};



export const addFullCourse = async (req, res) => {
  try {
    const uploadedImage = req.file;

    const {
      name = '',
      slug = '',
      overview = '',
      duration_time = '',
      level = 'Beginner',
      amount = 0,
      instructor_id = 0,
      instructor_name = '',
      price = 0,
      category = 0,
      sub_categories = [],
      is_upcoming = 0,
      start_date = null,
      instructorBadge = '',
      is_installments = 0,
      overviewDetails = {},
      curriculums = []
    } = req.body;

    const course = {
      name,
      slug,
      overview,
      duration_time,
      level,
      amount: Number(amount) || 0,
      instructor_id: Number(instructor_id) || 0,
      instructor_name,
      price: Number(price) || 0,
      category: Number(category) || 0,
      sub_categories: Array.isArray(sub_categories) ? sub_categories : [],
      is_upcoming: Number(is_upcoming) || 0,
      start_date,
      instructorBadge,
      is_installments: Number(is_installments) || 0,
      image: ''
    };

    // console.log("✔️ Final course object:", course);

    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      course.image = `${baseUrl}/uploads/courses/${uploadedImage.filename}`;
    } else {
      course.image = "https://www.rmquest.in/wp-content/uploads/2020/03/communication.jpg";
    }

    const insertedCourse = await addFullCourseData(
      course,
      overviewDetails,
      curriculums
    );

    return res.status(201).json({
      success: true,
      message: 'Course added successfully with curriculum and overview.',
      courseId: insertedCourse.id,
      data: insertedCourse
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};



export const getStudentsByCourseId = async (req, res) => {
  const { courseId } = req.params;

  // Get page & limit from query (with defaults)
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    // ✅ Fetch paginated students
    const [students] = await db.execute(
      `SELECT 
        u.id AS student_id,
        u.name AS student_name,
        u.email,
        u.phone,
        DATE_FORMAT(CONVERT_TZ(u.created_at, '+00:00', '+00:00'), '%d-%m-%Y %r') AS joined_date
      FROM course_enrollments ce
      JOIN users u ON u.id = ce.user_id
      WHERE ce.course_id = ? AND ce.isItUserPaid = 1
      GROUP BY u.id
      ORDER BY joined_date DESC
      LIMIT ${limit} OFFSET ${offset}`,
      [courseId]
    );


    // ✅ Count total students
    const [[{ total }]] = await db.execute(
      `SELECT COUNT(DISTINCT u.id) AS total
       FROM course_enrollments ce
       JOIN users u ON u.id = ce.user_id
       WHERE ce.course_id = ? AND ce.isItUserPaid = 1`,
      [courseId]
    );

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      students,
      settings: {
        success: 1,
        message: "Students fetched successfully.",
        status: 200,
        count: total,
        page: page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};



export const getFullCourseById = async (req, res) => {
  try {
    const courseId = req.params.id;
    const data = await getCourseDataById(courseId);

    if (!data) {
      return res.status(404).json({ 
        success: false, 
        message: 'Course not found' 
      });
    }

    return res.status(200).json({ 
      success: true, 
      data 
    });
  } catch (error) {
    return handleServerError(res, error); // ✅ consistent error handling
  }
};



export const updateCourseDetails = async (req, res) => {
  try {
    const courseId = req.params.id;
    const uploadedImage = req.file;

    // ✅ Destructure directly for flat body
    const {
      name = '',
      slug = '',
      overview = '',
      duration_time = '',
      level = 'Beginner',
      amount = 0,
      instructor_id = 0,
      instructor_name = '',
      price = 0,
      category = 0,
      sub_categories = [],
      is_upcoming = 0,
      start_date = null,
      instructorBadge = '',
      is_installments = 0,
      overviewDetails = {},
      curriculums = [],
      image = ''
    } = req.body;

    // console.log("body", req.body);

    // ✅ Build safe updated course object
    const updatedCourse = {
      name,
      slug,
      overview,
      duration_time,
      level,
      amount: Number(amount) || 0,
      instructor_id: Number(instructor_id) || 0,
      instructor_name,
      price: Number(price) || 0,
      category: Number(category) || 0,
      sub_categories: Array.isArray(sub_categories) ? sub_categories : [],
      is_upcoming: Number(is_upcoming) || 0,
      start_date: start_date || null,
      instructorBadge,
      is_installments: Number(is_installments) || 0,
      image: ''
    };

    // ✅ Attach uploaded image if present or fallback to incoming one
    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      updatedCourse.image = `${baseUrl}/uploads/courses/${uploadedImage.filename}`;
    } else if (image) {
      updatedCourse.image = image;
    } else {
      updatedCourse.image = ''; // Keep empty — your DB SQL should skip update if empty
    }

    // ✅ Call update
    const result = await updateCourseDetailsById(
      courseId,
      updatedCourse,
      overviewDetails,
      curriculums
    );

    if (!result || result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not updated'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Course updated successfully'
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


export const deleteCourse = async (req, res) => {
  const courseId = req.params.id;

  try {
    const result = await deleteCourseById(courseId);

    if (result.blocked) {
      return res.status(400).json({
        success: false,
        message: 'Course cannot be deleted. Related records exist.',
        details: {
          payments: result.payments_count,
          enrollments: result.enrollments_count,
          batches: result.batches_count,
          emis: result.emis_count
        }
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Course deleted successfully'
    });

  } catch (err) {

     if (err.code === "ER_ROW_IS_REFERENCED_2" || err.errno === 1451) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete this record because it is linked to other data.",
    });
  }

  // Handle duplicate entry (optional)
  if (err.code === "ER_DUP_ENTRY" || err.errno === 1062) {
    return res.status(400).json({
      success: false,
      message: "Duplicate entry. This record already exists.",
    });
  }
    return handleServerError(res, err);
  }
};



export const getAllReviewsByCourseId = async (req, res) => {
  const courseId = req.params.course_id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  if (!courseId || isNaN(courseId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing course_id parameter.",
    });
  }

  try {
    // 1. Get total reviews count
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM course_reviews WHERE course_id = ?`,
      [courseId]
    );

    const totalPages = Math.ceil(total / limit);

    // 2. Get paginated reviews
    const [reviews] = await db.query(
      `
      SELECT 
        cr.id AS review_id,
        cr.user_id,
        u.name AS user_name,
        cr.course_id,
        cr.rating,
        cr.review,
        DATE_FORMAT(cr.created_at, '%d-%m-%Y %r') AS created_at
      FROM course_reviews cr
      LEFT JOIN users u ON cr.user_id = u.id
      WHERE cr.course_id = ?
      ORDER BY cr.created_at DESC
      LIMIT ? OFFSET ?
      `,
      [courseId, limit, offset]
    );

    return res.status(200).json({
      success: true,
      message: `Reviews fetched successfully for course_id ${courseId}.`,
      data: reviews,
      settings: {
        status: 200,
        count: total,
        page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });

  } catch (error) {
    return handleServerError(res, error);
  }
};



export const deleteCourseReviewById = async (req, res) => {
  const reviewId = req.params.review_id;

  if (!reviewId || isNaN(reviewId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing review_id parameter.",
    });
  }

  try {
    // Step 1: Check if review exists
    const [[review]] = await db.query(
      `SELECT id, course_id, user_id FROM course_reviews WHERE id = ? LIMIT 1`,
      [reviewId]
    );

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    // Step 2: Delete the review
    await db.query(`DELETE FROM course_reviews WHERE id = ?`, [reviewId]);

    return res.status(200).json({
      success: true,
      message: `Review deleted successfully.`,
      data: {
        review_id: review.id,
        course_id: review.course_id,
        user_id: review.user_id
      }
    });

  } catch (error) {
    return handleServerError(res, error);
  }
};

// instructors names   // categories and sub category
export const getInstructorsNamesForDropDownList = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, name FROM instructors WHERE instructors.status = "active"`
    );

    return res.status(200).json({
      success: true,
      message: "Instructors names fetched successfully.",
      instructors: rows
    });
  } catch (err) {
    return handleServerError(res, err);
  }
}

export const getAllCategories = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, category FROM course_categories`
    );

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully.",
      categories: rows
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};


// 2. Get sub-categories by category ID
export const getSubCategoriesByCategoryId = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.execute(
      `SELECT sub_categories FROM course_categories WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found."
      });
    }

    const subCategories = JSON.parse(rows[0].sub_categories || '[]');

    return res.status(200).json({
      success: true,
      message: "Sub-categories fetched successfully.",
      category_id: parseInt(id),
      sub_categories: subCategories
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};



// home page carousels
// Add new carousel
export const addCarousel = async (req, res) => {
  try {
    const uploadedImage = req.file;
    const { title, subtitle, link_url, is_active } = req.body;

    if (!title || !link_url) {
      return res.status(400).json({ success: false, message: "Title and link URL are required." });
    }

    let image = '';
    if (uploadedImage) {
      const folder = 'carousels';
      const baseUrl = getBaseUrl(req);
      image= `${baseUrl}/uploads/${folder}/${uploadedImage.filename}`;
    } else {
      return res.status(400).json({ success: false, message: "Image is required." });
    }

    await insertCarousel({
      title,
      subtitle,
      image,
      link_url,
      is_active: is_active ? 1 : 0,
    });

    return res.status(201).json({ success: true, message: "Carousel added successfully" });
  } catch (err) {
    return handleServerError(res, err);
  }
};

// Update carousel
export const updateCarousel = async (req, res) => {
  const { id } = req.params;
  const uploadedImage = req.file;
  const {
    title,
    subtitle,
    link_url,
    is_active
  } = req.body;
  
  try {
    let image;
    // console.log("line 895",uploadedImage)
    if (uploadedImage) {
      const folder = 'carousel';
      const baseUrl = getBaseUrl(req);
      image = `${baseUrl}/uploads/${folder}/${uploadedImage.filename}`;

      const [[existing]] = await db.query(
        `SELECT image FROM homepage_carousels WHERE id = ? LIMIT 1`,
        [id]
      );

      const oldImage = existing?.image;
      if (oldImage) {
        try {
          deleteUploadedFile(oldImage, 'carousel');
        } catch (err) {
          console.warn('Failed to delete old image:', err.message);
        }
      }
    } else if (req.body.image) {
          image = req.body.image;
    } else {
      const [[existing]] = await db.query(`SELECT image FROM homepage_carousels WHERE id = ? LIMIT 1`, [id]);
      image = existing?.image || null;
    }


   const [result] = await updateCarouselById(id, {
      title,
      subtitle,
      image,
      link_url,
      is_active: Number(is_active), // ✅ Fixed here
    });
    // console.log(result);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Carousel not found." });
    }

    return res.status(200).json({ success: true, message: "Carousel updated successfully." });
  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getSingleCarousel = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `SELECT * FROM homepage_carousels WHERE id = ? LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Carousel not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getAllCarousels = async (req, res) => {
  try {
    const currentPage = parseInt(req.query.page) || 1;
    const rowsPerPage = parseInt(req.query.limit) || 10;
    const offset = (currentPage - 1) * rowsPerPage;
    const isActiveFilter = req.query.is_active;

    let query = `SELECT * FROM homepage_carousels`;
    let countQuery = `SELECT COUNT(*) as total FROM homepage_carousels`;
    const params = [];

    if (isActiveFilter !== undefined) {
      query += ` WHERE is_active = ?`;
      countQuery += ` WHERE is_active = ?`;
      params.push(Number(isActiveFilter));
    }

    query += ` ORDER BY updated_at DESC LIMIT ? OFFSET ?`;
    params.push(rowsPerPage, offset);

    const [data] = await db.query(query, params);
    const [countResult] = await db.query(
      countQuery,
      isActiveFilter !== undefined ? [Number(isActiveFilter)] : []
    );

    const totalCourses = countResult[0].total;
    const totalPages = Math.ceil(totalCourses / rowsPerPage);

    return res.status(200).json({
      success: true,
      data,
      settings: {
        success: 1,
        message: "Data found successfully.",
        status: 200,
        count: totalCourses,
        page: currentPage,
        rows_per_page: rowsPerPage,
        next_page: currentPage < totalPages,
        prev_page: currentPage > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};


// Delete carousel
export const deleteCarousel = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await deleteCarouselById(id);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Carousel not found." });
    }

    return res.status(200).json({ success: true, message: "Carousel deleted successfully." });
  } catch (err) {
    return handleServerError(res, err);
  }
};



// payments
export const getCoursePaymentsController = async (req, res) => {
  const { search = '', status = '' } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const payments = await getCoursePayments(limit, offset, search, status);
    const total = await countCoursePayments(search, status);

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      data: payments,
      settings: {
        success: 1,
        message: "Data found successfully.",
        status: 200,
        count: total,
        page: page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

// export const downloadAllPayments = async (req, res) => {
//   try {
//     const fullPaymentsQuery = `
//       SELECT 
//         cp.id AS id,
//         cp.razorpay_order_id,
//         cp.razorpay_payment_id,
//         cp.razorpay_signature,
//         cp.amount,
//         cp.currency,
//         cp.status,
//         cp.created_at,

//         u.id AS user_id,
//         u.name AS user_name,
//         u.email AS user_email,

//         c.id AS course_id,
//         c.name AS course_name,

//         NULL AS emi_id,
//         NULL AS installment_amount,
//         NULL AS due_date,
//         NULL AS paid,
//         NULL AS paid_at,

//         'full' AS payment_type
//       FROM course_payments cp
//       JOIN users u ON cp.user_id = u.id
//       JOIN courses c ON cp.course_id = c.id
//       JOIN course_enrollments ce ON ce.user_id = cp.user_id AND ce.course_id = cp.course_id
//       WHERE 
//         cp.status = 'paid'
//         AND cp.razorpay_order_id IS NOT NULL
//         AND cp.razorpay_payment_id IS NOT NULL
//         AND cp.razorpay_signature IS NOT NULL
//         AND ce.payment_method = 'full'
//     `;

//     const emisQuery = `
//       SELECT 
//         emis.id AS id,
//         NULL AS razorpay_order_id,
//         emis.razorpay_payment_id,
//         emis.razorpay_signature,
//         emis.installment_amount AS amount,
//         'INR' AS currency,
//         'paid' AS status,
//         emis.paid_at AS created_at,

//         u.id AS user_id,
//         u.name AS user_name,
//         u.email AS user_email,

//         c.id AS course_id,
//         c.name AS course_name,

//         emis.id AS emi_id,
//         emis.installment_amount,
//         emis.due_date,
//         emis.paid,
//         emis.paid_at,

//         'emi' AS payment_type
//       FROM course_emis emis
//       JOIN users u ON emis.user_id = u.id
//       JOIN courses c ON emis.course_id = c.id
//       JOIN course_enrollments ce ON emis.user_id = ce.user_id AND emis.course_id = ce.course_id
//       WHERE emis.paid = 1
//         AND emis.razorpay_payment_id IS NOT NULL
//         AND emis.razorpay_signature IS NOT NULL
//         AND emis.razorpay_order_id IS NOT NULL
//         AND ce.payment_method IN ('2emis', '3emis')
//     `;

//     const unionQuery = `
//       ${fullPaymentsQuery}
//       UNION ALL
//       ${emisQuery}
//       ORDER BY created_at DESC
//     `;

//     const [rows] = await db.query(unionQuery);

//     if (rows.length === 0) {
//       return res.status(404).json({ success: false, message: "No successful payments found." });
//     }

//     const workbook = new ExcelJS.Workbook();
//     const worksheet = workbook.addWorksheet('Successful Payments');

//     // Updated column headers including payment_type
//     const headers = [
//       'id', 'razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature',
//       'amount', 'currency', 'status', 'created_at',
//       'user_id', 'user_name', 'user_email',
//       'course_id', 'course_name',
//       'emi_id', 'installment_amount', 'due_date', 'paid', 'paid_at',
//       'payment_type'
//     ];

//     worksheet.columns = headers.map((key) => ({
//       header: key,
//       key: key,
//       width: 20,
//     }));

//     rows.forEach((row) => {
//       worksheet.addRow(row);
//     });

//     res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
//     res.setHeader('Content-Disposition', `attachment; filename=successful_payments_${Date.now()}.xlsx`);
//     await workbook.xlsx.write(res);
//     res.end();

//   } catch (err) {
//     return handleServerError(res, err);
//   }
// };


export const downloadAllPayments = async (req, res) => {
  try {
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({ success: false, message: "Please provide 'from' and 'to' dates." });
    }

    const fullPaymentsQuery = `
      SELECT 
        cp.id AS id,
        cp.razorpay_order_id,
        cp.razorpay_payment_id,
        cp.razorpay_signature,
        cp.amount,
        cp.currency,
        cp.status,
        cp.created_at,

        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,

        c.id AS course_id,
        c.name AS course_name,

        NULL AS emi_id,
        NULL AS installment_amount,
        NULL AS due_date,
        NULL AS paid,
        NULL AS paid_at,
        ce.enrollment_date AS enrollment_date,

        'full' AS payment_type
      FROM course_payments cp
      JOIN users u ON cp.user_id = u.id
      JOIN courses c ON cp.course_id = c.id
      JOIN course_enrollments ce 
        ON ce.user_id = cp.user_id AND ce.course_id = cp.course_id
      WHERE 
        cp.status = 'paid'
        AND cp.razorpay_order_id IS NOT NULL
        AND cp.razorpay_payment_id IS NOT NULL
        AND cp.razorpay_signature IS NOT NULL
        AND ce.payment_method = 'full'
        AND DATE(ce.enrollment_date) BETWEEN ? AND ?
    `;

    const emisQuery = `
      SELECT 
        emis.id AS id,
        NULL AS razorpay_order_id,
        emis.razorpay_payment_id,
        emis.razorpay_signature,
        emis.installment_amount AS amount,
        'INR' AS currency,
        'paid' AS status,
        emis.paid_at AS created_at,

        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,

        c.id AS course_id,
        c.name AS course_name,

        emis.id AS emi_id,
        emis.installment_amount,
        emis.due_date,
        emis.paid,
        emis.paid_at,
        ce.enrollment_date AS enrollment_date,

        'emi' AS payment_type
      FROM course_emis emis
      JOIN users u ON emis.user_id = u.id
      JOIN courses c ON emis.course_id = c.id
      JOIN course_enrollments ce 
        ON emis.user_id = ce.user_id AND emis.course_id = ce.course_id
      WHERE emis.paid = 1
        AND emis.razorpay_payment_id IS NOT NULL
        AND emis.razorpay_signature IS NOT NULL
        AND emis.razorpay_order_id IS NOT NULL
        AND ce.payment_method IN ('2emis', '3emis')
        AND DATE(ce.enrollment_date) BETWEEN ? AND ?
    `;

    const unionQuery = `
      (${fullPaymentsQuery})
      UNION ALL
      (${emisQuery})
      ORDER BY created_at DESC
    `;

    const [rows] = await db.query(unionQuery, [from, to, from, to]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "No successful payments found in this date range." });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Successful Payments');

    const headers = [
      'id', 'razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature',
      'amount', 'currency', 'status', 'created_at',
      'user_id', 'user_name', 'user_email',
      'course_id', 'course_name',
      'emi_id', 'installment_amount', 'due_date', 'paid', 'paid_at',
      'enrollment_date', 'payment_type'
    ];

    worksheet.columns = headers.map((key) => ({
      header: key,
      key: key,
      width: 20,
    }));

    rows.forEach((row) => {
      worksheet.addRow(row);
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=successful_payments_${Date.now()}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();

  } catch (err) {
    return handleServerError(res, err);
  }
};





export const uploadingAnImage = (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }
  const folder = req.uploadFolder || 'users'; // fallback to users
  const imageUrl = `${getBaseUrl(req)}/uploads/${folder}/${req.file.filename}`;

  return res.status(200).json({
    success: true,
    message: 'Image uploaded successfully',
    imageUrl
  });
};

////// contact details 
export const getContactMessagesController = async (req, res) => {
  const { search = '' } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const messages = await getContactMessages(limit, offset, search);
    const total = await countContactMessages(search);

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getStudentDetailsByAdmin = async (req, res) => {
  const user_id = req.params.id;

  try {
    const student = await getStudentInfoByAdmin(user_id);

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const enrollments = await getStudentEnrollmentsByAdmin(user_id);
    let totalSpent = 0;
    const courseDetails = [];

    for (const enroll of enrollments) {
      const course_id = enroll.course_id;
      const batch_id = enroll.batch_id;
      const student_status = enroll.student_status;

      const [curriculums] = await db.execute(
        `SELECT id FROM course_curriculums WHERE course_id = ?`,
        [course_id]
      );
      const totalLessons = curriculums.length;

      // ✅ Get batch start & end + session end time
      const [[batchInfo]] = await db.execute(
        `SELECT start_date, end_date, end_time FROM course_batches WHERE id = ?`,
        [batch_id]
      );

      const batchStartDate = batchInfo.start_date;
      const batchEndDate = batchInfo.end_date;
      const sessionEndTime = batchInfo.end_time;

      // ✅ Get current IST
      const nowIST = moment().tz('Asia/Kolkata');

      const start = moment.tz(batchStartDate, 'Asia/Kolkata').startOf('day');
      const end = moment.tz(batchEndDate, 'Asia/Kolkata').endOf('day');

      let completedLessons = 0;

      if (nowIST.isAfter(start)) {
        const totalDays = end.diff(start, 'days') + 1;
        let daysElapsed = nowIST.clone().startOf('day').diff(start, 'days');

        // If today’s session has ended, count today too
        const [h, m, s] = sessionEndTime.split(':').map(Number);
        const todaySessionEnd = nowIST.clone().set({ hour: h, minute: m, second: s });

        if (nowIST.isAfter(todaySessionEnd)) {
          daysElapsed += 1;
        }

        daysElapsed = Math.max(0, Math.min(daysElapsed, totalDays));
        completedLessons = Math.min(daysElapsed, totalLessons);
      }

      const progressPercent = totalLessons > 0
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0;

      // ✅ EMIs etc.
      const emis = await getCourseEMIsByAdmin(user_id, course_id);
      const nextEmi = emis.find(e => e.paid === 0);
      const unpaidCount = emis.filter(e => e.paid === 0).length;
      const paidSum = emis.reduce((sum, emi) => sum + (emi.paid ? parseFloat(emi.installment_amount) : 0), 0);
      totalSpent += paidSum;

      courseDetails.push({
        course_id,
        batch_id,
        user_id: student?.id,
        student_status,
        course_name: enroll.name,
        instructor: enroll.instructor_name,
        level: enroll.level,
        duration: enroll.duration_time,
        image: enroll.image,
        enrolled_at: enroll.enrolled_at,
        progress: {
          percent: progressPercent,
          completed: completedLessons,
          total: totalLessons
        },
        emi_details: {
          total_emis: emis.length,
          emis,
          next_due: nextEmi ? nextEmi.due_date : null,
          unpaid_emis: unpaidCount
        }
      });
    }


    return res.status(200).json({
      success: true,
      message: "Student and course details fetched successfully",
      student_details: student,
      course_details: {
        total_courses: enrollments.length,
        completed_courses: courseDetails.filter(c => c.progress.percent === 100).length,
        total_spent: parseFloat(totalSpent.toFixed(2)),
        courses: courseDetails
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};

export const deleteUserCompletelyById = async (req, res) => {
  const userId = req.params.user_id;

  if (!userId || isNaN(userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing user_id parameter.",
    });
  }

  let conn;

  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    // Step 1: Check if user exists
    const [[user]] = await conn.query(
      `SELECT id, name, email FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );

    if (!user) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Step 2: Check if user is in students_feedback
    const [[{ feedbacks }]] = await conn.query(
      `SELECT COUNT(*) AS feedbacks FROM students_feedback WHERE user_id = ?`,
      [userId]
    );

    if (feedbacks > 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({
        success: false,
        message: `${user.name} is added in students_feedback (e.g., featured on homepage) and cannot be deleted.`,
        featured: true
      });
    }

    // Step 3: Count other linked records
    const [[{ enrollments }]] = await conn.query(
      `SELECT COUNT(*) AS enrollments FROM course_enrollments WHERE user_id = ?`,
      [userId]
    );
    const [[{ payments }]] = await conn.query(
      `SELECT COUNT(*) AS payments FROM course_payments WHERE user_id = ?`,
      [userId]
    );
    const [[{ emis }]] = await conn.query(
      `SELECT COUNT(*) AS emis FROM course_emis WHERE user_id = ?`,
      [userId]
    );
    const [[{ reviews }]] = await conn.query(
      `SELECT COUNT(*) AS reviews FROM course_reviews WHERE user_id = ?`,
      [userId]
    );
    const [[{ comments }]] = await conn.query(
      `SELECT COUNT(*) AS comments FROM comments WHERE user_id = ?`,
      [userId]
    );

    // Step 4: Delete related data
    if (enrollments > 0) {
      await conn.query(`DELETE FROM course_enrollments WHERE user_id = ?`, [userId]);
    }

    if (payments > 0) {
      await conn.query(`DELETE FROM course_payments WHERE user_id = ?`, [userId]);
    }

    if (emis > 0) {
      await conn.query(`DELETE FROM course_emis WHERE user_id = ?`, [userId]);
    }

    if (reviews > 0) {
      await conn.query(`DELETE FROM course_reviews WHERE user_id = ?`, [userId]);
    }

    if (comments > 0) {
      await conn.query(`DELETE FROM comments WHERE user_id = ?`, [userId]);
    }

    // Step 5: Delete the user
    await conn.query(`DELETE FROM users WHERE id = ?`, [userId]);

    await conn.commit();
    conn.release();

    return res.status(200).json({
      success: true,
      message: "User and related data deleted successfully.",
      data: {
        deleted_user_id: userId,
        deleted_user_name: user.name,
        deleted_user_email: user.email,
        related_records_deleted: {
          course_reviews: reviews,
          comments,
          course_enrollments: enrollments,
          course_payments: payments,
          course_emis: emis,
        }
      },
    });

  } catch (err) {
    if (conn) {
      await conn.rollback();
      conn.release();
    }

    // Handle MySQL foreign key constraint error
  if (err.code === "ER_ROW_IS_REFERENCED_2" || err.errno === 1451) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete this record because it is linked to other data.",
    });
  }

  // Handle duplicate entry (optional)
  if (err.code === "ER_DUP_ENTRY" || err.errno === 1062) {
    return res.status(400).json({
      success: false,
      message: "Duplicate entry. This record already exists.",
    });
  }
    return handleServerError(res, err);
  }
};


export const toggleUserStatusById = async (req, res) => {
  const userId = req.params.user_id;

  if (!userId || isNaN(userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or missing user_id parameter.",
    });
  }

  try {
    // Step 1: Check if user exists
    const [[user]] = await db.query(
      `SELECT id, name, status FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Step 2: Toggle status
    const newStatus = user.status === 'active' ? 'inactive' : 'active';

    // Step 3: Update status in DB
    await db.query(
      `UPDATE users SET status = ? WHERE id = ?`,
      [newStatus, userId]
    );

    // Step 4: Return response
    return res.status(200).json({
      success: true,
      message: `User ${user.name} has been ${newStatus === 'active' ? 'activated' : 'deactivated'}.`,
      data: {
        user_id: user.id,
        name: user.name,
        updated_status: newStatus
      }
    });

  } catch (error) {
    return handleServerError(res, error);
  }
};


// forgot password
export const sendOtpToAdminEmail = async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({
        error: "Email is required.",
        message: "Email is required."
      });
    }

    const admin = await getAdminByEmail(email);
    if (!admin) {
      return res.status(404).json({
        error: "Admin not found.",
        message: "Admin not found."
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const now = new Date();

    await updateAdminOtp(admin.id, otp, now);
    await sendOtpMail(email, otp);

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully."
    });

  } catch (error) {
    return handleServerError(res, error);
  }
};

export const verifyAdminOtp = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({
      error: "Email and OTP are required.",
      message: "Email and OTP are required."
    });
  }

  try {
    const admin = await getAdminOtpDetails(email);
    if (!admin) {
      return res.status(404).json({
        error: "Admin not found.",
        message: "Admin not found."
      });
    }

    if (admin.otp !== otp) {
      return res.status(400).json({
        error: "Invalid OTP.",
        message: "Invalid OTP."
      });
    }

    const now = new Date();
    const created = new Date(admin.otp_created_at);
    const diffMinutes = (now - created) / (1000 * 60);

    if (diffMinutes > 10) {
      return res.status(410).json({
        error: "OTP expired.",
        message: "OTP expired."
      });
    }

    await clearAdminOtp(admin.id);

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetCreatedAt = new Date();
    await storeAdminResetToken(admin.id, resetToken, resetCreatedAt);

    return res.status(200).json({
      success: true,
      message: "OTP verified.",
      reset_token: resetToken
    });

  } catch (error) {
    return handleServerError(res, error);
  }
};

export const resetAdminPassword = async (req, res) => {
  try {
    const { email, reset_token, new_password } = req.body;

    if (!email || !reset_token || !new_password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required."
      });
    }

    const admin = await getAdminResetTokenDetails(email);

    if (!admin || admin.reset_token !== reset_token) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired token."
      });
    }

    const diffMinutes = (new Date() - new Date(admin.reset_token_created_at)) / (1000 * 60);
    if (diffMinutes > 15) {
      return res.status(410).json({
        success: false,
        message: "Reset token expired."
      });
    }

    const hashed = await bcrypt.hash(new_password, 10);
    await updateAdminPasswordWithForgot(admin.id, hashed);

    return res.status(200).json({
      success: true,
      message: "Password updated successfully."
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};



export const updateStudentBatchStatus = async (req, res) => {
  const { user_id, course_id, batch_id, status } = req.body;

  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status value' });
  }

  try {
    const [result] = await db.execute(
      `UPDATE course_enrollments 
       SET course_batch_status_for_student = ? 
       WHERE user_id = ? AND course_id = ? AND batch_id = ?`,
      [status, user_id, course_id, batch_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Enrollment not found or no change' });
    }

    return res.status(200).json({
      success: true,
      message: `Course batch status for student updated to '${status}'`
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};

export const createColloborationPartner = async (req, res) => {
  try {
    const { name, website_url } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }

    let imageUrl = null;
    const uploadedImage = req.file;

    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      imageUrl = `${baseUrl}/uploads/collaboration/${uploadedImage.filename}`;
    }

    await db.query(
      `INSERT INTO collaboration_partners (name, website_url, image) VALUES (?, ?, ?)`,
      [name, website_url, imageUrl]
    );

    return res.status(201).json({
      success: true,
      message: "Collaboration partner created successfully"
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};




export const getColloborationPartner = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, website_url, image, created_at FROM collaboration_partners WHERE deleted_at IS NULL ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      partners: rows
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};



export const getSinleColloborationPartner = async (req, res) => {
  try {
    const { collaborationId } = req.params;

    if (!collaborationId) {
      return res.status(400).json({ success: false, message: "ID is required" });
    }

    const [rows] = await db.query(
      `SELECT id, name, website_url, image, created_at FROM collaboration_partners WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
      [collaborationId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    return res.status(200).json({
      success: true,
      partner: rows[0]
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


export const updateToCollabarationPartner = async (req, res) => {
  try {
    const { name, website_url } = req.body;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ success: false, message: "ID is required" });
    }

    // Get existing partner
    const [check] = await db.query(
      `SELECT id, image FROM collaboration_partners WHERE id = ? LIMIT 1`,
      [id]
    );

    if (check.length === 0) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    let imageUrl = null;
    const uploadedImage = req.file;

    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      imageUrl = `${baseUrl}/uploads/collaboration/${uploadedImage.filename}`;

      // ✅ Delete old image if it exists
      const oldImageUrl = check[0].image;
      if (oldImageUrl) {
        deleteUploadedFile(oldImageUrl, 'collaboration');
      }
    }

    await db.query(
      `UPDATE collaboration_partners 
       SET name = ?, website_url = ?, image = COALESCE(?, image), updated_at = NOW() 
       WHERE id = ?`,
      [name, website_url, imageUrl, id]
    );

    return res.status(200).json({
      success: true,
      message: "Collaboration partner updated successfully"
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};



export const deleteCollaborationPartner = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ success: false, message: "ID is required" });
    }

    const [check] = await db.query(
      `SELECT id FROM collaboration_partners WHERE id = ? LIMIT 1`,
      [id]
    );

    if (check.length === 0) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    await db.query(
      `DELETE FROM collaboration_partners WHERE id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Collaboration partner deleted permanently"
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};




export const uploadImageToUrl = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: 0, message: 'No image uploaded' });
    }
    let imageUrl = null;
    const uploadedImage = req.file;
    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      imageUrl = `https://api.skillzmap.co.in/uploads/images/${uploadedImage.filename}`;
    }
    const newImage = await Images.create({ image: imageUrl });

    return res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      data: newImage,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};



export const getAllCourseCategories = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const offset = (page - 1) * limit;

    const { count: total, rows: categories } = await CourseCategory.findAndCountAll({
      offset,
      limit,
      order: [['id', 'ASC']],
    });

    const totalPages = Math.ceil(total / limit);

    const formatted = categories.map((cat) => ({
      id: cat.id,
      category: cat.category,
      sub_categories: JSON.parse(cat.sub_categories),
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
      settings: {
        success: 1,
        message: "Course categories fetched successfully.",
        status: 200,
        count: total,
        page: page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};






export const addCourseCategory = async (req, res) => {
  const { category, sub_categories } = req.body;

  if (!category) {
    return res.status(400).json({ 
      success: false, 
      message: 'Category is required.' 
    });
  }

  try {
    const newCategory = await CourseCategory.create({
      category,
      sub_categories: sub_categories ? JSON.stringify(sub_categories) : JSON.stringify([])
    });

    return res.status(201).json({ 
      success: true, 
      message: 'Category created successfully.', 
      data: {
        id: newCategory.id,
        category: newCategory.category,
        sub_categories: JSON.parse(newCategory.sub_categories)
      }
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

export const getSingleCourseCategory = async (req, res) => {
  const categoryId = req.params.id;

  try {
    const category = await CourseCategory.findByPk(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Course category not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: category.id,
        category: category.category,
        sub_categories: JSON.parse(category.sub_categories),
      },
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};



export const updateCourseCategory = async (req, res) => {
  const {id, category, sub_categories } = req.body;

  try {
    const existing = await CourseCategory.findByPk(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    existing.category = category || existing.category;
    existing.sub_categories = sub_categories ? JSON.stringify(sub_categories) : existing.sub_categories;

    await existing.save();

    return res.status(200).json({ 
      success: true, 
      message: 'Category updated.', 
      data: existing 
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};




export const deleteCourseCategory = async (req, res) => {
  const { id } = req.params;

  try {
    const category = await CourseCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const courseUsingCategory = await Course.findOne({
      where: { category: category.category }
    });

    if (courseUsingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete. One or more courses are using this category.'
      });
    }

    await CourseCategory.destroy({ where: { id } });

    return res.status(200).json({ success: true, message: 'Category deleted successfully.' });

  } catch (error) {
    return handleServerError(res, error);
  }
};


export const getAllCouponsByAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows } = await Coupon.findAndCountAll({
      order: [["created_at", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      raw: true,
    });

    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      data: rows,
      settings: {
        success: 1,
        message: "Coupons fetched successfully.",
        status: 200,
        count: count,
        page: parseInt(page),
        rows_per_page: parseInt(limit),
        next_page: parseInt(page) < totalPages,
        prev_page: parseInt(page) > 1,
      },
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};



export const createCouponbyadmin = async (req, res) => {
  try {
    const { name, code, discount_percentage, start_date, end_date, max_usage, coupon_type = "public" } = req.body;

    if (!name || !code || !discount_percentage || !start_date || !end_date || !max_usage) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Check for duplicate coupon code
    const existing = await Coupon.findOne({ where: { code } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Coupon code already exists",
      });
    }

    const coupon = await Coupon.create({
      name,
      code,
      discount_percentage,
      start_date,
      end_date,
      max_usage,
      coupon_type: coupon_type
    });

    return res.status(201).json({
      success: true,
      data: coupon,
      message: "Coupon created successfully",
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};





export const deleteCouponByAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await Coupon.findByPk(id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    await coupon.destroy();

    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};



export const getFullPaymentsStudentsWithPaginationByAdmin = async (req, res) => {
  const { search = '' } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const paymentMethod = "full";
    const users = await getPaymentsModel(paymentMethod, limit, offset, search);
    const total = await countPaymentsModel(paymentMethod, search);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      users, // Match `getUsersByRoleWithPagination` key
      settings: {
        success: 1,
        message: "Full payments fetched successfully.",
        status: 200,
        count: total,
        page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};




export const getEmisPaymentsStudentsWithPaginationByAdmin = async (req, res) => {
  const { search = '' } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const paymentMethodLike = "%emis%";
    const users = await getPaymentsModel(paymentMethodLike, limit, offset, search, true);
    const total = await countPaymentsModel(paymentMethodLike, search, true);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      users, // Match `getUsersByRoleWithPagination` key
      settings: {
        success: 1,
        message: "EMI payments fetched successfully.",
        status: 200,
        count: total,
        page,
        rows_per_page: limit,
        next_page: page < totalPages,
        prev_page: page > 1
      }
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};
