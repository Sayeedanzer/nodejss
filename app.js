import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import './helpers/dateTimeFormat.js';

import userRoutes from './routes/userRoutes.js';
import CourseRoutes from './routes/CourseRoutes.js';
import contactRoutes from './routes/ContactRoutes.js'
import adminRoutes from './routes/adminRoutes.js';
import blogsRoutes from './routes/blogsRoutes.js';
import commentsRoutes from './routes/commentsRoutes.js';
import coursesBundles from './routes/courseBundle.js';
import payments from './routes/paymentRoutes.js';
import email from './routes/emailRoutes.js';
import services from './routes/servicesRoutes.js';
import courseBatches from './routes/courseBatches.js';
import instructorRoutes from './routes/instructorRoutes.js';

import logApiCalls from './middleware/logApiCalls.js';
import logger from './helpers/logger.js';


import { ensureUploadFolders } from './helpers/uploadingFolders.js';
import helmet from 'helmet';
import staticRoutes from './helpers/staticRoutes.js';
import { allowedOrigins } from './config/allowedOrigins.js';

import { adminJs, adminRouter } from './admin.js';

//cronjobs
import { nextEmiDueReminderToStudents } from './helpers/cronJob.js';
import { razorpayWebhook } from './controllers/paymentController.js';
import sequelize from './config/sequelize.js';


dotenv.config();
const app = express();

app.set('trust proxy', 1);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // 👈 or use frontend origin
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);


app.use((req, res, next) => {
  if (req.path.startsWith('/admin')) {
    return next();
  }

  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      } else {
        return callback(new Error('CORS policy: This origin is not allowed.'), false);
      }
    },
    credentials: true,
  })(req, res, next);
});




const limiter = rateLimit({
  windowMs: 30 * 1000,  // 30 seconds
  max: 1000,             
  standardHeaders: true,
  legacyHeaders: false,
   trustProxy: false,
  handler: (req, res) => {
    return res.status(429).json({     
      status: 429,
      error: 'Too many requests. Please wait and try again.'
    });
  }
});

app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json' }), razorpayWebhook);


ensureUploadFolders()
app.use(limiter);
app.use(express.json());
app.use(logApiCalls);


if (adminJs && adminRouter) {
  app.use(adminJs.options.rootPath, adminRouter);
  app.use(adminJs.options.rootPath, express.static('node_modules/adminjs'));
}


app.use('/api/user', userRoutes);
app.use('/api/courses', CourseRoutes);
app.use('/api/contact', contactRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/blogs", blogsRoutes);
app.use("/api/comments", commentsRoutes);
app.use("/api/coursesBundles", coursesBundles);
app.use("/api/payments", payments);
app.use("/api/email", email);
app.use("/api/services", services);
app.use('/api/batches', courseBatches);
app.use('/api/instructor', instructorRoutes);


nextEmiDueReminderToStudents();


app.use('/', staticRoutes);

const PORT = process.env.PORT || 5000;

sequelize.authenticate()
  .then(() => {
    logger.info('✅ DB connected');
    app.listen(PORT, "0.0.0.0", () => {
      logger.info(`🚀 Server running at PORT ${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ DB connection failed:', err);
  });
