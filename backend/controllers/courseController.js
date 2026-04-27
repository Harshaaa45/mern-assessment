const Course = require('../models/Course');
const csv = require('csv-parser');
const fs = require('fs');
const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT
});

// @route POST /api/courses/upload
const uploadCourses = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a CSV file' });
    }

    const courses = [];

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (row) => {
        courses.push({
          course_id: row.course_id,
          title: row.title,
          description: row.description,
          category: row.category,
          instructor: row.instructor,
          duration: row.duration
        });
      })
      .on('end', async () => {
        // Insert into MongoDB
        await Course.insertMany(courses, { ordered: false });

        // Clear cache after upload
        await redis.del('all_courses');

        // Delete temp file
        fs.unlinkSync(req.file.path);

        res.status(201).json({
          message: `${courses.length} courses uploaded successfully`
        });
      });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/courses
const getCourses = async (req, res) => {
  try {
    // Check Redis cache first
    const cachedCourses = await redis.get('all_courses');

    if (cachedCourses) {
      console.log('Serving from Redis cache');
      return res.json({
        source: 'cache',
        courses: JSON.parse(cachedCourses)
      });
    }

    // If not in cache, fetch from MongoDB
    const courses = await Course.find();

    // Store in Redis with 1 hour expiry
    await redis.setex('all_courses', 3600, JSON.stringify(courses));

    console.log('Serving from MongoDB');
    res.json({
      source: 'database',
      courses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/courses/search?q=keyword
const searchCourses = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const cacheKey = `search_${q}`;

    // Check Redis cache
    const cachedResults = await redis.get(cacheKey);
    if (cachedResults) {
      console.log('Search served from cache');
      return res.json({
        source: 'cache',
        courses: JSON.parse(cachedResults)
      });
    }

    // Search MongoDB
    const courses = await Course.find({
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { instructor: { $regex: q, $options: 'i' } }
      ]
    });

    // Cache search results for 30 minutes
    await redis.setex(cacheKey, 1800, JSON.stringify(courses));

    res.json({
      source: 'database',
      courses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { uploadCourses, getCourses, searchCourses };