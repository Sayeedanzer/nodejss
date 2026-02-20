// models/courseBundleModel.js
import db from '../config/db.js';
import { getISTDateTime } from '../helpers/dateTimeFormat.js';


export const getTopBundlesByStudents = async () => {
  const [rows] = await db.query(`
    SELECT 
      c.id,
      c.name AS title,
      c.slug,
      c.overview AS description,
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
    ORDER BY total_students DESC
    LIMIT 3
  `);

  return rows;
};


export const getAllBundleCoursesModel = async (options) => {
  const {
    limit,
    offset,
    search,
    nameOrder,
    studentsOrder
  } = options;

  const filters = [`courses.is_bundle = 1`]; // ✅ Only bundle courses
  const values = [];

  if (search) {
    filters.push(`(courses.name LIKE ? OR courses.instructor_name LIKE ?)`);
    values.push(`%${search}%`, `%${search}%`);
  }

  let query = `
    SELECT 
      courses.id, 
      courses.name, 
      courses.slug, 
      courses.overview, 
      courses.duration_time,
      courses.level, 
      courses.certificate, 
      courses.amount, 
      courses.instructor_name, 
      -- courses.category,
      -- courses.sub_categories,  
      COUNT(course_enrollments.id) AS students,
      DATE_FORMAT(CONVERT_TZ(courses.created_at, '+00:00', '+00:00'), '%d-%m-%Y %r') AS created_at,
      courses.status
    FROM courses
    LEFT JOIN course_enrollments ON courses.id = course_enrollments.course_id
    WHERE courses.deleted_at IS NULL
  `;

  if (filters.length > 0) {
    query += ` AND ` + filters.join(' AND ');
  }

  query += ` GROUP BY courses.id `;

  const nameOrderDirection = (nameOrder?.toLowerCase() === 'desc') ? 'DESC' : 'ASC';
  const studentsOrderDirection = (studentsOrder?.toLowerCase() === 'asc') ? 'ASC' : 'DESC';

  query += ` ORDER BY students ${studentsOrderDirection}, courses.name ${nameOrderDirection} `;
  query += ` LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`;

  const [rows] = await db.execute(query, values);

  // Commented out sub_categories processing
  // for (const row of rows) {
  //   try {
  //     row.sub_categories = row.sub_categories ? JSON.parse(row.sub_categories) : [];
  //   } catch {
  //     row.sub_categories = [];
  //   }
  // }

  return rows;
};



export const countAllBundleCoursesModel = async (options) => {
  const { search } = options;

  const filters = [`courses.is_bundle = 1`]; // ✅ Only bundle courses
  const values = [];

  if (search) {
    filters.push(`(courses.name LIKE ? OR courses.instructor_name LIKE ?)`);
    values.push(`%${search}%`, `%${search}%`);
  }

  let query = `SELECT COUNT(*) as total FROM courses WHERE deleted_at IS NULL`;

  if (filters.length > 0) {
    query += ` AND ` + filters.join(' AND ');
  }

  const [result] = await db.execute(query, values);
  return result[0].total;
};




export async function addFullBundleCourseData(courseData, overviewDetails, curriculums) {
  const {
    name, slug, overview, duration_time,
    level, certificate = 1, amount = 0, is_installments = 1,
    instructor_id, instructor_name,
    price = 0, image,
    is_upcoming = 0, start_date = null,
    total_slots = 0, enrolled = 0,
    instructorBadge = '', max_installments = 0,
    is_bundle = 1
  } = courseData;

  const nowIstTimeDate = getISTDateTime();

  const [existing] = await db.query(
    `SELECT id FROM courses WHERE slug = ? LIMIT 1`,
    [slug]
  );

  if (existing.length > 0) {
    const error = new Error('Course slug already exists.');
    error.status = 409;
    throw error;
  }

  const [courseResult] = await db.query(
    `INSERT INTO courses (
      name, slug, overview, duration_time,
      level, certificate, amount, is_installments,
      instructor_id, instructor_name, price, image,
      is_upcoming, start_date, total_slots, enrolled,
      instructorBadge, max_installments, is_bundle, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name, slug, overview, duration_time,
      level, certificate, amount, is_installments,
      instructor_id, instructor_name, price, image,
      is_upcoming, start_date, total_slots, enrolled,
      instructorBadge, max_installments, is_bundle, nowIstTimeDate
    ]
  );

  const courseId = courseResult.insertId;

  await db.query(
    `INSERT INTO course_overview (
      course_id, long_overview, learning_outcomes, requirements, faqs, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      courseId,
      overviewDetails.long_overview,
      JSON.stringify(overviewDetails.learning_outcomes || []),
      JSON.stringify(overviewDetails.requirements || []),
      JSON.stringify(overviewDetails.faqs || []),
      nowIstTimeDate
    ]
  );

  for (const curriculum of curriculums) {
    await db.query(
      `INSERT INTO course_curriculums (
        course_id, title, sequence, description, duration, content_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        curriculum.title,
        curriculum.sequence || 1,
        curriculum.description || '',
        curriculum.duration || '00:00:00',
        curriculum.content_url || null,
        nowIstTimeDate
      ]
    );
  }

  return {
    id: courseId,
    name,
    instructor_name,
    price
  };
}





export const getBundleCourseDataById = async (courseId) => {
  // 1. Get course info
  const [courseRows] = await db.query(
    `SELECT name, slug, overview, duration_time, level, amount, instructor_id, instructor_name, price, image, is_upcoming, start_date, instructorBadge, is_installments 
     FROM courses 
     WHERE id = ?`,
    [courseId]
  );

  if (courseRows.length === 0) return null;

  const course = courseRows[0];

  // ❌ Category lookup and mapping removed
  // const categoryName = courseRows[0]?.category;
  // const [catRows] = await db.query(
  //   `SELECT id FROM course_categories WHERE category = ?`,
  //   [categoryName]
  // );
  // const categoryId = catRows[0]?.id;

  // 2. Get overview
  const [overviewRows] = await db.query(
    `SELECT long_overview, learning_outcomes, requirements, faqs 
     FROM course_overview 
     WHERE course_id = ?`,
    [courseId]
  );

  // 3. Get curriculums
  const [curriculumRows] = await db.query(
    `SELECT title, sequence, description, duration, content_url 
     FROM course_curriculums 
     WHERE course_id = ? 
     ORDER BY sequence ASC`,
    [courseId]
  );

  return {
    course: {
      name: course.name,
      slug: course.slug,
      overview: course.overview,
      duration_time: course.duration_time,
      level: course.level,
      amount: course.amount,
      instructor_id: course.instructor_id,
      instructor_name: course.instructor_name,
      price: course.price,
      // category: course.category,
      // category_id: categoryId,
      image: course.image,
      // sub_categories: JSON.parse(course.sub_categories || '[]'),
      is_upcoming: course.is_upcoming,
      start_date: course.start_date,
      instructorBadge: course.instructorBadge,
      is_installments: course.is_installments,
    },
    overviewDetails: overviewRows[0]
      ? {
          long_overview: overviewRows[0].long_overview,
          learning_outcomes: JSON.parse(overviewRows[0].learning_outcomes || '[]'),
          requirements: JSON.parse(overviewRows[0].requirements || '[]'),
          faqs: JSON.parse(overviewRows[0].faqs || '[]'),
        }
      : {},
    curriculums: curriculumRows,
  };
};





export const updateBundleCourseDetailsById = async (courseId, course, overviewDetails, curriculums) => {
  const now = getISTDateTime();

  // ❌ Remove category validation and name lookup
  // const categoryId = Number(course.category);
  // const [categoryRows] = await db.query(
  //   `SELECT category FROM course_categories WHERE id = ${categoryId}`
  // );
  // if (categoryRows.length === 0) {
  //   throw new Error("Invalid category ID");
  // }
  // const categoryName = categoryRows[0].category;

  // ✅ Build dynamic fields & values
  const fields = [
    "name = ?",
    "slug = ?",
    "overview = ?",
    "duration_time = ?",
    "level = ?",
    "amount = ?",
    "instructor_id = ?",
    "instructor_name = ?",
    "price = ?",
    // "category = ?",          // ❌ Removed
    // "sub_categories = ?",    // ❌ Removed
    "is_upcoming = ?",
    "start_date = ?",
    "instructorBadge = ?",
    "is_installments = ?",
    "updated_at = ?"
  ];

  const values = [
    course.name,
    course.slug,
    course.overview,
    course.duration_time,
    course.level,
    course.amount,
    course.instructor_id,
    course.instructor_name,
    course.price,
    // categoryName,
    // JSON.stringify(course.sub_categories),
    Number(course.is_upcoming) || 0,
    course.start_date || null,
    course.instructorBadge,
    Number(course.is_installments) || 0,
    now
  ];

  // ✅ Only include image if provided
  if (course.image) {
    fields.splice(10, 0, "image = ?");
    values.splice(10, 0, course.image);
  }

  values.push(courseId);

  const [courseResult] = await db.query(
    `UPDATE courses SET ${fields.join(", ")} WHERE id = ?`,
    values
  );

  // ✅ Update overview
  await db.query(
    `UPDATE course_overview SET 
      long_overview = ?, 
      learning_outcomes = ?, 
      requirements = ?, 
      faqs = ?, 
      updated_at = ?
     WHERE course_id = ?`,
    [
      overviewDetails.long_overview,
      JSON.stringify(overviewDetails.learning_outcomes),
      JSON.stringify(overviewDetails.requirements),
      JSON.stringify(overviewDetails.faqs),
      now,
      courseId
    ]
  );

  // ✅ Replace curriculums
  await db.query(`DELETE FROM course_curriculums WHERE course_id = ?`, [courseId]);

  for (const curriculum of curriculums) {
    await db.query(
      `INSERT INTO course_curriculums (
        course_id, title, sequence, description, duration, content_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        curriculum.title,
        curriculum.sequence,
        curriculum.description,
        curriculum.duration,
        curriculum.content_url || '',
        now
      ]
    );
  }

  return courseResult;
};
