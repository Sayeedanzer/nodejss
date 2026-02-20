import jwt from 'jsonwebtoken';
import db from '../config/db.js';

export const verifyTokenInstructor = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token missing' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await db.query(`SELECT id, name, status FROM instructors WHERE id = ? LIMIT 1`, [decoded.id]);

    const instructor = rows[0];

    if (!instructor || instructor.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: instructor
          ? `Access denied. Instructor ${instructor.name} is not active.`
          : 'Instructor not found.',
      });
    }

    req.instructor = instructor;
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};
