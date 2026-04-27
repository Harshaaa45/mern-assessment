const express = require('express');
const router = express.Router();
const multer = require('multer');
const { uploadCourses, getCourses, searchCourses } = require('../controllers/courseController');
const { protect } = require('../middleware/authMiddleware');

// Multer config for CSV upload
const upload = multer({ dest: 'uploads/' });

router.post('/upload', protect, upload.single('file'), uploadCourses);
router.get('/', protect, getCourses);
router.get('/search', protect, searchCourses);

module.exports = router;