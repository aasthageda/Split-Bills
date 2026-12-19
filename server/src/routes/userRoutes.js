const express = require('express');
const { listUsers } = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', listUsers);

module.exports = router;
