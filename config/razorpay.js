import Razorpay from 'razorpay';
import dotenv from 'dotenv';
import logger from '../helpers/logger.js';

dotenv.config();

// logger.info('Loaded env:', {
//   RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || 'rzp_test_qBNaVPuidAkRrk',
//   RAZORPAY_KEY_SECRET: process.env.RAZORPAY_SECRET_KEY || 'AFNOKv6u9rloNFPfZ3WlMMEN'
// });

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_qBNaVPuidAkRrk',
  key_secret: process.env.RAZORPAY_SECRET_KEY || 'AFNOKv6u9rloNFPfZ3WlMMEN'
});

export default razorpay;