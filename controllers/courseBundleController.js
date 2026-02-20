// controllers/courseBundleController.js
import db from '../config/db.js';
import { getBaseUrl } from '../config/getBaseUrl.js';
import { handleServerError } from '../helpers/handleWithErrors.js';
import { addFullBundleCourseData, countAllBundleCoursesModel, getAllBundleCoursesModel, getBundleCourseDataById, getTopBundlesByStudents, updateBundleCourseDetailsById } from '../services/courseBundleModel.js';

export const fetchTopBundles = async (req, res) => {
  try {
    const bundles = await getTopBundlesByStudents();
    return res.status(200).json({
      success: true,
      bundles: bundles
    });
  } catch (err) {
    return handleServerError(res, err)
  }
};


export const getFilteredBundles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6;
    const offset = (page - 1) * limit;

    // Get paginated bundles
    const [courses] = await db.query(`
      SELECT 
        c.id AS bundle_course_id,
        c.name AS title,
        c.slug,
        c.overview,
        c.amount AS original_price,
        c.price AS bundle_price,
        (c.amount - c.price) AS savings,
        ROUND(AVG(r.rating), 1) AS average_rating,
        COUNT(DISTINCT e.id) AS total_students,
        c.duration_time AS duration,
        c.image,
        i.name AS instructor_name
      FROM courses c
      LEFT JOIN course_reviews r ON c.id = r.course_id
      LEFT JOIN course_enrollments e ON c.id = e.course_id
      LEFT JOIN instructors i ON c.instructor_id = i.id
      WHERE c.is_bundle = 1 AND c.status = 'Published'
      GROUP BY c.id
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    // Count total bundles
    const [[{ total }]] = await db.query(`
      SELECT COUNT(*) AS total 
      FROM courses 
      WHERE is_bundle = 1 AND status = 'Published'
    `);

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      bundles: courses,
      settings: {
        success: 1,
        message: "Bundles fetched successfully.",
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




export const getBundleAllCoursesController = async (req, res) => {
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
    const courses = await getAllBundleCoursesModel({
      limit: rowsPerPage,
      offset,
      search,
      nameOrder,
      studentsOrder
    });

    const totalCourses = await countAllBundleCoursesModel({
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

export const getStudentsByBundleCourseId = async (req, res) => {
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


export const addBundleFullCourse = async (req, res) => {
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
      amount: Number(amount),
      instructor_id: Number(instructor_id),
      instructor_name,
      price: Number(price),
      is_upcoming: Number(is_upcoming),
      start_date,
      instructorBadge,
      is_installments: Number(is_installments),
      image: ''
    };

    if (uploadedImage) {
      const baseUrl = getBaseUrl(req);
      course.image = `${baseUrl}/uploads/courses/${uploadedImage.filename}`;
    } else {
      course.image = 'https://www.rmquest.in/wp-content/uploads/2020/03/communication.jpg';
    }

    const insertedCourse = await addFullBundleCourseData(course, overviewDetails, curriculums);

    return res.status(201).json({
      success: true,
      message: 'Bundle Course added successfully with curriculum and overview.',
      courseId: insertedCourse.id,
      data: insertedCourse
    });
  } catch (err) {
    return handleServerError(res, err);
  }
};



export const getFullBundleCourseById = async (req, res) => {
  try {
    const courseId = req.params.id;
    const data = await getBundleCourseDataById(courseId);

    if (!data) {
      return res.status(404).json({ 
        success: false, 
        message: 'Bundle Course not found' 
      });
    }

    return res.status(200).json({ 
      success: true, 
      data 
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};




export const updateBundleCourseDetails = async (req, res) => {
  try {
    const courseId = req.params.id;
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
      // category = 0,          // ❌ Removed
      // sub_categories = [],   // ❌ Removed
      is_upcoming = 0,
      start_date = null,
      instructorBadge = '',
      is_installments = 0,
      overviewDetails = {},
      curriculums = [],
      image = ''
    } = req.body;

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
      // category: Number(category) || 0,
      // sub_categories: Array.isArray(sub_categories) ? sub_categories : [],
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
      updatedCourse.image = ''; // Will be skipped
    }

    const result = await updateBundleCourseDetailsById(
      courseId,
      updatedCourse,
      overviewDetails,
      curriculums
    );

    if (!result || result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Bundle Course not found or not updated'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Bundle Course updated successfully'
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};
