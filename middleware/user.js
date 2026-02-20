import jwt from 'jsonwebtoken';

import db from '../config/db.js';

export const verifyTokenUser = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token missing' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await db.query(`SELECT id, name, status FROM users WHERE id = ? LIMIT 1`, [decoded.id]);

    const user = rows[0];

    if (!user || user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: user
          ? `Access denied. Student ${user.name} is not active.`
          : 'User not found.',
      });
    }

    req.user = user;
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};



export const parseUserToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    } catch {
      req.user = null; // token invalid
    }
  } else {
    req.user = null; // token missing
  }
  next();
};
