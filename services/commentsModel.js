import db from '../config/db.js';
import sequelize from '../config/sequelize.js';
import { getISTDateTime } from '../helpers/dateTimeFormat.js';

export const addBlogCommentData = async ({ blog_id, user_id, comment }) => {
  const nowIstTimeDate = getISTDateTime();
  const query = `
    INSERT INTO comments (blog_id, user_id, comments, created_at)
    VALUES (?, ?, ?, ?)
  `;
  const values = [blog_id, user_id, comment, nowIstTimeDate];

  const [result] = await db.execute(query, values);
  return result;
};



export const getCommentsByBlogId = async (blogId) => {
  const [rows] = await db.query(`
    SELECT 
      c.id,
      c.comments AS comment,
      DATE_FORMAT(c.created_at, '%d %b %Y') AS date,
      u.name AS user_name,
      u.image AS user_image
    FROM comments c
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.blog_id = ?
    ORDER BY c.created_at DESC
  `, [blogId]);

  return rows;
};



//home page top course reviews
// export const getTopCourseReviews = async () => {

//     return [
//     {
//       user_id: 1,
//       user_name: "Ramesh J",
//       affiliation: "Learner at skillZmap",
//       image: "https://www.shutterstock.com/image-photo/portrait-handsome-serious-indian-man-260nw-1933952294.jpg",
//       rating: 5.0,
//       review: `I have taken the csv course from skillZmap to enhance my skills. The trainer is having good knowledge, well experienced and patient enough to teach both beginners and working group. Team is more flexible, guiding us regularly to reach the expectations set during beginning of course. Course is helpful for all who want to pursue their career in CSV.`,
//       course_name: "CSV Course"
//     },
//     {
//       user_id: 2,
//       user_name: "Rashmi HV",
//       affiliation: "Learner at skillZmap",
//       image: "https://png.pngtree.com/png-vector/20241019/ourmid/pngtree-future-innovator-linkedin-profile-of-a-21-year-old-indian-professional-png-image_14113480.png",
//       rating: 5.0,
//       review: `I particularly enjoy the structured course design and real industry based situational case study, which is the need of current hour. Also, skillZmap's team supports your career aspiration till it take a proper shape. So, if you are looking for learning computer system validation and want to grasp concept from basic to advance level.`,
//       course_name: "CSV Course"
//     },
//     {
//       user_id: 3,
//       user_name: "Shantanu Chauhan",
//       affiliation: "Learner at skillZmap",
//       image: "https://thumbs.dreamstime.com/b/indian-businessman-posing-large-office-window-city-view-portrait-confident-professional-dressed-suit-exuding-success-369673366.jpg",
//       rating: 5.0,
//       review: `I have taken the IT CSV course through skillZmap. The training was a great experience for me. Trainers have lots of experience and the way they solve every question is awesome. Though we are not pharma based, CSV is the best course for everyone.The interaction and postings in groups is very interesting. I feel great for choosing skillZmap.`,
//       course_name: "IT CSV Course"
//     },
//     {
//       user_id: 4,
//       user_name: "Sunil K",
//       affiliation: "Learner at skillZmap",
//       image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQBy7rx3p6c842TT4LWzdqLUEPBMAOjiVx8MQ&s",
//       rating: 5.0,
//       review: `Their CSV training focuses on clinical trial systems, emphasizing FDA compliance, system lifecycle management, and GAMP 5 guidelines. This course is ideal for professionals managing validation processes in FDA-regulated industries like pharmaceuticals and biotechnology. It includes detailed sessions on project management, risk assessment, and regulatory trends. It's highly recommended.`,
//       course_name: "Clinical Trial CSV"
//     },
//     {
//       user_id: 5,
//       user_name: "Himanshu Kumar",
//       affiliation: "Learner at skillZmap",
//       image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTDCckiNSPILzPJqOQaZWE4ZFNgM092lM-dMw&s",
//       rating: 5.0,
//       review: `I took CSV course with skillZmap. It was a wonderful experience attending the sessions, Trainers are great and have lots of knowledge and experience. Highly recommended students and working professionals of pharmaceutical industry.`,
//       course_name: "CSV Course"
//     },
//     {
//       user_id: 6,
//       user_name: "Murali Reddy",
//       affiliation: "Learner at skillZmap",
//       image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ7Voiwwrv6QLWdQkw-Hfgq2VC92FJkI7xaXw&s",
//       rating: 5.0,
//       review: `Great learning opportunity, excellent experienced and approachable faculty. I have completed CSA intermediate course. To enhance our advanced skills related to CSA, cybersecurity & Clinical data management @ excellent learning platform is skillZmap.`,
//       course_name: "CSA Intermediate"
//     }
//   ];

// };
export const getTopCourseReviews = async () => {
  console.log("working")
  const [reviews] = await sequelize.query(`
    SELECT 
      id AS user_id,
      user_name,
      affiliation,
      image,
      rating,
      review,
      course_name
    FROM homepage_course_reviews
    ORDER BY created_at DESC
  `);

  return reviews;
};