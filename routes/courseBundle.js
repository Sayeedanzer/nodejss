// routes/courseBundleRoutes.js
import express from 'express';
import { fetchTopBundles, getFilteredBundles } from '../controllers/courseBundleController.js';

const router = express.Router();

router.get('/top-3', fetchTopBundles);

router.get('/bundle-page-courses', getFilteredBundles);

export default router;
