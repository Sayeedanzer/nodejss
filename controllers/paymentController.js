// paymentController.js
import db from '../config/db.js';
import { sendPaymentConfirmation } from '../config/mailer.js';
import razorpay from '../config/razorpay.js';
import { getISTDateTime } from '../helpers/dateTimeFormat.js';
import { handleServerError } from '../helpers/handleWithErrors.js';
import logger from '../helpers/logger.js';
import { enrollUserInCourse, getPaymentDetailsByOrderId, insertPayment, updatePaymentStatus } from '../services/paymentModel.js';
import moment from 'moment-timezone';
import crypto from 'crypto';
import CouponUsage from '../modelSchemas/CouponUsage.js';
import Coupon from '../modelSchemas/coupons.js';
// import logger from '../helpers/logger.js';
import { Op, Sequelize } from "sequelize";
import Course from '../modelSchemas/courses.js';


export const getBatchesOnThisCourse = async (req, res) => {
  const courseId = Number(req.params.course_id);
  const userId = req.user?.id || 0;

  try {
    const [rows] = await db.query(
      `SELECT 
         cb.id AS batch_id,
         cb.batch_name,
         DATE_FORMAT(cb.start_date, '%Y-%m-%d') AS start_date,
         TIME_FORMAT(cb.start_time, '%h:%i %p') AS start_time,
         TIME_FORMAT(cb.end_time, '%h:%i %p') AS end_time,
         IF(ce.id IS NOT NULL, 'Already paid', 'Available') AS batch_status
       FROM course_batches cb
       LEFT JOIN course_enrollments ce
         ON ce.course_id = cb.course_id
         AND ce.batch_id = cb.id
         AND ce.user_id = ?
       WHERE cb.course_id = ?
         AND cb.status = 'active'
         AND DATE(cb.start_date) >= CURDATE()
       ORDER BY cb.start_date ASC`,
      [userId, courseId]
    );

    // Group by month using plain JS Date
    const grouped = {};

    rows.forEach(batch => {
      const date = new Date(batch.start_date);
      const monthYear = date.toLocaleString('en-IN', {
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Kolkata'
      });

      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }

      grouped[monthYear].push(batch);
    });

    const [[course]] = await db.query(
      `SELECT is_installments FROM courses WHERE id = ? LIMIT 1`,
      [courseId]
    );

    const is_emi = course?.is_installments === 1;

    return res.json({
      success: true,
      batches: grouped,
      is_emi: is_emi
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};

export const getCoursePaymentPreview = async (req, res) => {
  const user_id = req.user?.id;
  const course_id = req.params.id;
  const { payment_method, selected_batch_id, coupon_id, coupon_code } = req.body;

  if (!course_id || !payment_method) {
    return res.status(400).json({
      success: false,
      message: "course_id (param) and payment_method (body) are required"
    });
  }

  try {
    const [courseRows] = await db.execute(
      `SELECT name, instructor_name, price, is_installments FROM courses WHERE id = ?`,
      [course_id]
    );
    const course = courseRows[0];

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    const [batchRows] = await db.execute(
      `SELECT id AS batch_id, start_date FROM course_batches WHERE id = ? LIMIT 1`,
      [selected_batch_id]
    );

    if (batchRows.length === 0) {
      return res.status(400).json({ success: false, message: "Invalid batch selected" });
    }

    const selectedBatch = batchRows[0];

    // ---------- Coupon Discount Logic ----------
    let finalPrice = parseFloat(course.price);
    let appliedCoupon = null;

    if (coupon_id) {
      appliedCoupon = await Coupon.findOne({
        where: {
          id: coupon_id,
          status: "active",
        },
        raw: true
      });

      if (appliedCoupon) {
        finalPrice = parseFloat(
          (finalPrice - (finalPrice * appliedCoupon.discount_percentage) / 100).toFixed(2)
        );
      }
    }
    // -------------------------------------------

    // ----- FULL PAYMENT -----
    if (payment_method === "full") {
      return res.status(200).json({
        success: true,
        payment_method,
        course_name: course.name,
        instructor_name: course.instructor_name,
        price: finalPrice,
        razorpay_payment_price: finalPrice,
        total_sessions: null,
        next_due_dates: [],
        total_installments: 1,
        first_installment_paid: true,
        applied_coupon: appliedCoupon,
        batch_list: [
          {
            batch_id: selectedBatch.batch_id,
            start_date: new Date(selectedBatch.start_date).toLocaleString("en-CA", {
              timeZone: "Asia/Kolkata"
            }).split(',')[0]
          }
        ]
      });
    }

    // ----- EMI PAYMENT -----
    if (payment_method === "2emis" || payment_method === "3emis") {
      if (!course.is_installments) {
        return res.status(400).json({
          success: false,
          message: "Installments not available for this course"
        });
      }

      // Get curriculum session count
      const [[{ session_count }]] = await db.execute(
        `SELECT COUNT(*) as session_count FROM course_curriculums WHERE course_id = ?`,
        [course_id]
      );

      const installment_count = payment_method === "3emis" ? 3 : 2;
      const installment_amount = parseFloat((finalPrice / installment_count).toFixed(2));

      // ✅ Fallback to minimum of 1 day if session_count is 0
      let sessionInterval = Math.floor(session_count / installment_count);
      if (sessionInterval < 1) sessionInterval = 1;

      const startDate = new Date(selectedBatch.start_date);
      const due_dates = [];

      for (let i = 1; i < installment_count; i++) {
        const due = new Date(startDate);
        due.setDate(due.getDate() + (i * sessionInterval));
        due_dates.push(
          due.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
        );
      }

      return res.status(200).json({
        success: true,
        payment_method,
        course_name: course.name,
        instructor_name: course.instructor_name,
        price: finalPrice,
        installment_amount,
        total_installments: installment_count,
        next_due_dates: due_dates,
        total_sessions: session_count,
        razorpay_payment_price: installment_amount,
        first_installment_paid: true,
        applied_coupon: appliedCoupon,
        batch_list: [
          {
            batch_id: selectedBatch.batch_id,
            start_date: new Date(selectedBatch.start_date).toLocaleString("en-CA", {
              timeZone: "Asia/Kolkata"
            })
          }
        ]
      });
    }



  } catch (error) {
    return handleServerError(res, error);
  }
};



export const createOrder = async (req, res) => {
  try {
    const nowIstTimeDate = getISTDateTime();
    const { course_id, amount, payment_method, batch_id, coupon_id } = req.body;
    const user_id = req.user.id;

      // console.log("line 100", req.user.id);
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: `receipt_${nowIstTimeDate}`,
    });
    // console.log('Create Order Params:', { user_id, course_id, amount, orderId: order.id });

    // await insertPayment({ user_id, course_id, razorpay_order_id: order.id, amount, batch_id });
    await insertPayment({ user_id, course_id, razorpay_order_id: order.id, amount, batch_id, payment_method, coupon_id });


    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      payment_method,
      coupon_id: coupon_id || null
    });

  } catch (error) {
    // console.log("line 242", error)
        return handleServerError(res, error)
  }
};


export const verifyPayment = async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    payment_method,
    coupon_id,
  } = req.body;

  const user_id = req.user.id;

  try {
    const nowIstTimeDate = getISTDateTime();

    // 1. Get payment details first
    const payment = await getPaymentDetailsByOrderId(razorpay_order_id);

    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }

    const { id: payment_id, course_id, amount, batch_id } = payment;

    // 2. Check if already enrolled (possibly via webhook)
    const [enrollmentRows] = await db.execute(
      `SELECT id FROM course_enrollments WHERE user_id = ? AND batch_id = ? AND course_id = ?`,
      [user_id, batch_id, course_id]
    );

    if (enrollmentRows.length > 0) {
      return res.status(200).json({
        success: true,
        message: "User already enrolled in course — likely via Razorpay webhook.",
      });
    }

    // 3. Update payment as paid
    await updatePaymentStatus({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    // 4. Enroll user
    await enrollUserInCourse({
      user_id,
      course_id,
      payment_method,
      batch_id,
    });

    // 5. Send email
    const [[user]] = await db.execute(`SELECT name, email FROM users WHERE id = ? LIMIT 1`, [user_id]);
    const [[course]] = await db.execute(`SELECT name, price FROM courses WHERE id = ? LIMIT 1`, [course_id]);

    if (payment_method === "full") {
      await sendPaymentConfirmation(user.email, user.name, course.name, amount);
    }

    // 6. If EMI, create schedule
  if (payment_method === "2emis" || payment_method === "3emis") {
    let finalCoursePrice = course.price;

    if (coupon_id) {
      const coupon = await Coupon.findOne({
        where: { id: coupon_id },
        attributes: ["discount_percentage"],
        raw: true,
      });
      if (coupon) {
        const discount = (finalCoursePrice * parseFloat(coupon.discount_percentage)) / 100;
        finalCoursePrice = finalCoursePrice - discount; // keep as float
      }
    }

    const maxInstallments = payment_method === "3emis" ? 3 : 2;
    const installmentAmount = parseFloat((finalCoursePrice / maxInstallments).toFixed(2));

      const [batches] = await db.execute(`SELECT start_date FROM course_batches WHERE id = ? LIMIT 1`, [batch_id]);

    if (batches.length === 0) {
      return res.status(400).json({ success: false, message: "Batch not found for course" });
    }

    const [[{ session_count }]] = await db.execute(
      `SELECT COUNT(*) as session_count FROM course_curriculums WHERE course_id = ?`,
      [course_id]
    );

    const interval = Math.floor(session_count / maxInstallments);
    const batchStart = moment.tz(batches[0].start_date, "Asia/Kolkata");

    for (let i = 0; i < maxInstallments; i++) {
      const due = batchStart.clone().add(i * interval, "days").format("YYYY-MM-DD HH:mm:ss");

      await db.execute(
        `INSERT INTO course_emis 
        (user_id, course_id, batch_id, payment_id, installment_amount, due_date, paid, paid_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id,
          course_id,
          batch_id,
          payment_id,
          installmentAmount,
          due,
          i === 0 ? 1 : 0,
          i === 0 ? nowIstTimeDate : null,
          nowIstTimeDate,
          nowIstTimeDate,
        ]
      );
    }

      await sendPaymentConfirmation(user.email, user.name, course.name, finalCoursePrice);
  }

    return res.status(200).json({
      success: true,
      message: "Payment verified and course access granted.",
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


export const razorpayWebhook = async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const receivedSignature = req.headers['x-razorpay-signature'];

  // console.log("📥 Received Razorpay Webhook Signature:", receivedSignature);

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(req.body)
    .digest('hex');

  // console.log("🔐 Expected Signature:", expectedSignature);

  if (receivedSignature !== expectedSignature) {
    // console.warn("❌ Invalid Razorpay signature");
    return res.status(400).json({ success: false, message: 'Invalid signature' });
  }

  let payload = {};
  try {
    payload = JSON.parse(req.body.toString());
  } catch (err) {
    console.error("❌ JSON Parse Error:", err);
    return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
  }

  console.log("📦 Webhook Payload:", JSON.stringify(payload, null, 2));

  try {
    if (payload.event !== 'payment.captured') {
      // console.log("ℹ️ Ignored event type:", payload.event);
      return res.status(200).json({ status: 'ignored' });
    }

    const paymentEntity = payload.payload.payment.entity;
    const razorpay_order_id = paymentEntity.order_id;
    const razorpay_payment_id = paymentEntity.id;
    const now = getISTDateTime();

    // console.log("✅ Captured Payment ID:", razorpay_payment_id);
    // console.log("🧾 Order ID:", razorpay_order_id);

    // ✅ Step 1: Check if it's a subsequent EMI payment
    const [[emiPayment]] = await db.query(
      `SELECT * FROM course_emis WHERE razorpay_order_id = ?`,
      [razorpay_order_id]
    );

    if (emiPayment) {
      console.log("💸 EMI installment found. Updating record...");

      await db.query(
        `UPDATE course_emis SET paid = 1, paid_at = ?, updated_at = ?, razorpay_payment_id = ?, razorpay_signature = ? WHERE id = ?`,
        [now, now, razorpay_payment_id, receivedSignature, emiPayment.id]
      );

      const [[user]] = await db.query(`SELECT name, email FROM users WHERE id = ? LIMIT 1`, [emiPayment.user_id]);
      const [[course]] = await db.query(`SELECT name FROM courses WHERE id = ? LIMIT 1`, [emiPayment.course_id]);

      await sendPaymentConfirmation(user.email, user.name, `${course.name} (EMI Installment)`, paymentEntity.amount / 100);

      // console.log("✅ EMI payment updated and confirmation sent.");
      return res.status(200).json({ success: true, message: "EMI installment recorded" });
    }

    // ✅ Step 2: Check course_payments for initial/full payment
    const [[mainPayment]] = await db.query(
      `SELECT * FROM course_payments WHERE razorpay_order_id = ?`,
      [razorpay_order_id]
    );

    if (!mainPayment) {
      // console.warn("⚠️ Order ID not found in course_payments or course_emis:", razorpay_order_id);
      return res.status(404).json({ success: false, message: "Order ID not found" });
    }

    const payment_method = mainPayment.payment_method || 'full';

    // console.log("🏷️ Payment Method (from DB):", payment_method);

    await db.query(
      `UPDATE course_payments SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'paid', updated_at = ? WHERE id = ?`,
      [razorpay_payment_id, receivedSignature, now, mainPayment.id]
    );

    // console.log("📦 course_payments table updated for full/first EMI.");

    await enrollUserInCourse({
      user_id: mainPayment.user_id,
      course_id: mainPayment.course_id,
      payment_method,
      batch_id: mainPayment.batch_id,
    });

    const [[user]] = await db.query(`SELECT name, email FROM users WHERE id = ? LIMIT 1`, [mainPayment.user_id]);
    const [[course]] = await db.query(`SELECT name, price FROM courses WHERE id = ? LIMIT 1`, [mainPayment.course_id]);

    if (payment_method === "2emis" || payment_method === "3emis") {
        let finalCoursePrice = course.price;

        // ✅ Apply coupon discount for EMIs only
        if (mainPayment.coupon_id) {
            const coupon = await Coupon.findOne({
                where: { id: mainPayment.coupon_id, status: "active" },
                attributes: ["discount_percentage"],
                raw: true,
            });
            if (coupon) {
                const discount = (finalCoursePrice * parseFloat(coupon.discount_percentage)) / 100;
                finalCoursePrice = finalCoursePrice - discount; // keep float
            }
        }

        const maxInstallments = payment_method === "3emis" ? 3 : 2;
        const installmentAmount = parseFloat((finalCoursePrice / maxInstallments).toFixed(2));

        // ✅ Generate EMI schedule if not exists
        const [existingEmis] = await db.query(`SELECT id FROM course_emis WHERE payment_id = ?`, [mainPayment.id]);

        if (existingEmis.length === 0) {
            const [batches] = await db.query(`SELECT start_date FROM course_batches WHERE id = ? LIMIT 1`, [mainPayment.batch_id]);
            const [[{ session_count }]] = await db.query(
                `SELECT COUNT(*) as session_count FROM course_curriculums WHERE course_id = ?`,
                [mainPayment.course_id]
            );

            const interval = Math.floor(session_count / maxInstallments);
            const batchStart = moment.tz(batches[0].start_date, "Asia/Kolkata");

            for (let i = 0; i < maxInstallments; i++) {
                const due = batchStart.clone().add(i * interval, "days").format("YYYY-MM-DD HH:mm:ss");
                
                await db.execute(
                    `INSERT INTO course_emis 
                    (user_id, course_id, batch_id, payment_id, installment_amount, due_date, paid, paid_at, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        mainPayment.user_id,
                        mainPayment.course_id,
                        mainPayment.batch_id,
                        mainPayment.id,
                        installmentAmount,
                        due,
                        i === 0 ? 1 : 0,
                        i === 0 ? now : null,
                        now,
                        now,
                    ]
                );
            }

        console.log("✅ EMI schedule inserted in course_emis.");
      } else {
        console.log("ℹ️ EMI schedule already exists. Skipping insert.");
        }

        await sendPaymentConfirmation(user.email, user.name, course.name, finalCoursePrice);
    } else {
        // Full payment → use already stored amount
        await sendPaymentConfirmation(user.email, user.name, course.name, mainPayment.amount);
    }

    // console.log("✅ Payment handled successfully.");
    return res.status(200).json({ success: true, message: "Payment recorded and processed" });

  } catch (err) {
    // console.error("❌ Webhook internal error:", err);
    return res.status(500).json({ success: false, message: 'Webhook internal error' });
  }
};



export const createNextEmiOrder = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { emi_id, amount } = req.body;

    if (!emi_id) {
      return res.status(400).json({ success: false, message: "emi_id is required" });
    }

    // 🔍 1️⃣ Find that EMI for this user
    const [[emi]] = await db.query(
      `SELECT id, installment_amount, payment_id, paid 
       FROM course_emis
       WHERE id = ? AND user_id = ?`,
      [emi_id, user_id]
    );

    if (!emi) {
      return res.status(404).json({ success: false, message: "EMI not found" });
    }

    if (emi.paid) {
      return res.status(400).json({ success: false, message: "This EMI is already paid" });
    }

    // ✅ 2️⃣ Create Razorpay order for this EMI
    const order = await razorpay.orders.create({
      amount: Math.round(emi.installment_amount * 100),
      currency: 'INR',
      receipt: `emi_receipt_${Date.now()}`
    });

    await db.query(
      `UPDATE course_emis SET razorpay_order_id = ? WHERE id = ?`,
      [order.id, emi.id]
    );

    return res.status(201).json({
      success: true,
      orderId: order.id,
      emi_id: emi.id,
      payment_id: emi.payment_id,
      amount: order.amount,
      currency: order.currency
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


// export const verifyNextEmiPayment = async (req, res) => {
//   const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
//   const user_id = req.user.id;

//   try {
//     // 🔒 Validate incoming fields
//     if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing payment verification details"
//       });
//     }

//     const [[emi]] = await db.query(
//       `SELECT id FROM course_emis WHERE razorpay_order_id = ? AND user_id = ?`,
//       [razorpay_order_id, user_id]
//     );

//     if (!emi) {
//       return res.status(400).json({ success: false, message: "Invalid EMI order" });
//     }

//     await db.query(
//       `UPDATE course_emis 
//        SET paid = 1,
//            paid_at = ?,
//            updated_at = ?,
//            razorpay_payment_id = ?,
//            razorpay_signature = ?
//        WHERE id = ?`,
//       [getISTDateTime(), getISTDateTime(), razorpay_payment_id, razorpay_signature, emi.id]
//     );

//     return res.status(200).json({
//       success: true,
//       message: "EMI payment verified and updated"
//     });

//   } catch (err) {
//     return handleServerError(res, err);
//   }
// };


export const verifyNextEmiPayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const user_id = req.user.id;

  try {
    // 🔒 Validate incoming fields
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing payment verification details"
      });
    }

    // 🧾 Fetch EMI record
    const [[emi]] = await db.query(
      `SELECT id, paid FROM course_emis WHERE razorpay_order_id = ? AND user_id = ?`,
      [razorpay_order_id, user_id]
    );

    if (!emi) {
      return res.status(400).json({ success: false, message: "Invalid EMI order" });
    }

    if (emi.paid) {
      return res.status(200).json({
        success: true,
        alreadyPaid: true,
        message: "This EMI installment is already paid"
      });
    }

    // ✅ Update as paid
    await db.query(
      `UPDATE course_emis 
       SET paid = 1,
           paid_at = ?,
           updated_at = ?,
           razorpay_payment_id = ?,
           razorpay_signature = ?
       WHERE id = ?`,
      [getISTDateTime(), getISTDateTime(), razorpay_payment_id, razorpay_signature, emi.id]
    );

    return res.status(200).json({
      success: true,
      message: "EMI payment verified and updated"
    });

  } catch (err) {
    return handleServerError(res, err);
  }
};


export const getAvailableCoupons = async (req, res) => {
  try {
    const userId = req.user.id; // From auth middleware
    const courseId = req.params.courseId;
    // Fetch all coupons that are active and within date range
    const coupons = await Coupon.findAll({
      where: {
        status: "active",
        coupon_type: "public",
        start_date: { [Op.lte]: new Date() },
        end_date: { [Op.gte]: new Date() }
      },
      raw: true
    });

    const filteredCoupons = [];

    for (const coupon of coupons) {
      // Count total usage
      const totalUsage = await CouponUsage.count({
        where: { coupon_id: coupon.id }
      });

      // Skip if exceeded max usage
      if (totalUsage >= coupon.max_usage) continue;

      // Check if current user already used
      const userUsed = await CouponUsage.findOne({
        where: { coupon_id: coupon.id, user_id: userId }
      });

      if (userUsed) continue;

      // Fetch course price
      const course = await Course.findOne({
        where: { id: courseId },
        attributes: ["price"],
        raw: true
      });

      let course_actual_price = null;
      let course_discount_price = null;

      if (course) {
        course_actual_price = course.price;
        course_discount_price = parseFloat(
          (course.price - (course.price * coupon.discount_percentage) / 100).toFixed(2)
        );
      }

      filteredCoupons.push({
        ...coupon,
        course_actual_price,
        course_discount_price
      });
    }

    return res.status(200).json({
      success: true,
      message: "Available coupons are",
      data: filteredCoupons
    });
  } catch (error) {
    handleServerError(res, error);
  }
};



export const checkCouponsWithCouponCode = async (req, res) => {
  try {
    const userId = req.user.id; // from auth middleware
    const { code } = req.body;

    // 1. Find coupon by code (private only)
    const coupon = await Coupon.findOne({
      where: {
        code, // match provided code
        coupon_type: "private",
        status: "active",
        start_date: { [Op.lte]: new Date() },
        end_date: { [Op.gte]: new Date() }
      },
      raw: true
    });

    if (!coupon) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired coupon code"
      });
    }

    // 2. Check total usage
    const totalUsage = await CouponUsage.count({
      where: { coupon_id: coupon.id }
    });

    if (totalUsage >= coupon.max_usage) {
      return res.status(400).json({
        success: false,
        message: "Coupon usage limit reached"
      });
    }

    // 3. Check if user already used
    const userUsed = await CouponUsage.findOne({
      where: { coupon_id: coupon.id, user_id: userId }
    });

    if (userUsed) {
      return res.status(400).json({
        success: false,
        message: "You have already used this coupon"
      });
    }

    // 4. Same response shape
    return res.status(200).json({
      success: true,
      message: "Coupon is valid",
      data: [
        {
          ...coupon
        }
      ]
    });
  } catch (error) {
    handleServerError(res, error);
  }
};



// router.post('/course-payment-preview/:id', verifyTokenUser, getCoursePaymentPreview);



// export const getCoursePaymentPreview = async (req, res) => {
//   const user_id = req.user?.id;
//   const course_id = req.params.id;
//   const { payment_method, selected_batch_id } = req.body;

//   if (!course_id || !payment_method) {
//     return res.status(400).json({
//       success: false,
//       message: "course_id (param) and payment_method (body) are required"
//     });
//   }

//   try {
//     const [courseRows] = await db.execute(
//       `SELECT name, instructor_name, price, is_installments FROM courses WHERE id = ?`,
//       [course_id]
//     );
//     const course = courseRows[0];

//     if (!course) {
//       return res.status(404).json({ success: false, message: "Course not found" });
//     }

//     const [batchRows] = await db.execute(
//       `SELECT id AS batch_id, start_date FROM course_batches WHERE id = ? LIMIT 1`,
//       [selected_batch_id]
//     );

//     if (batchRows.length === 0) {
//       return res.status(400).json({ success: false, message: "Invalid batch selected" });
//     }

//     const selectedBatch = batchRows[0];

//     // ----- FULL PAYMENT -----
//     if (payment_method === "full") {
//       return res.status(200).json({
//         success: true,
//         payment_method,
//         course_name: course.name,
//         instructor_name: course.instructor_name,
//         price: parseFloat(course.price),
//         razorpay_payment_price: parseFloat(course.price),
//         total_sessions: null,
//         next_due_dates: [],
//         total_installments: 1,
//         first_installment_paid: true,
//         batch_list: [
//           {
//             batch_id: selectedBatch.batch_id,
//             start_date: new Date(selectedBatch.start_date).toLocaleString("en-CA", {
//               timeZone: "Asia/Kolkata"
//             }).split(',')[0]
//           }
//         ]
//       });
//     }

//     // ----- EMI PAYMENT -----
//  // ----- EMI PAYMENT -----
//     if (payment_method === "2emis" || payment_method === "3emis") {
//       if (!course.is_installments) {
//         return res.status(400).json({
//           success: false,
//           message: "Installments not available for this course"
//         });
//       }

//       // Get curriculum session count
//       const [[{ session_count }]] = await db.execute(
//         `SELECT COUNT(*) as session_count FROM course_curriculums WHERE course_id = ?`,
//         [course_id]
//       );

//       const installment_count = payment_method === "3emis" ? 3 : 2;
//       const installment_amount = parseFloat((course.price / installment_count).toFixed(2));

//       // ✅ Fallback to minimum of 1 day if session_count is 0
//       let sessionInterval = Math.floor(session_count / installment_count);
//       if (sessionInterval < 1) sessionInterval = 1;

//       const startDate = new Date(selectedBatch.start_date);
//       const due_dates = [];

//       for (let i = 1; i < installment_count; i++) {
//         const due = new Date(startDate);
//         due.setDate(due.getDate() + (i * sessionInterval));
//         due_dates.push(
//           due.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
//         );
//       }

//       return res.status(200).json({
//         success: true,
//         payment_method,
//         course_name: course.name,
//         instructor_name: course.instructor_name,
//         price: parseFloat(course.price),
//         installment_amount,
//         total_installments: installment_count,
//         next_due_dates: due_dates,
//         total_sessions: session_count,
//         razorpay_payment_price: installment_amount,
//         first_installment_paid: true,
//         batch_list: [
//           {
//             batch_id: selectedBatch.batch_id,
//             start_date: new Date(selectedBatch.start_date).toLocaleString("en-CA", {
//               timeZone: "Asia/Kolkata"
//             })
//           }
//         ]
//       });
//     }



//   } catch (error) {
//     return handleServerError(res, error);
//   }
// };




// here based on ill write get 