const express = require('express');
const {
  createGroup,
  getMyGroups,
  getGroupDetails,
  addExpense,
  addSettlement,
} = require('../controllers/groupController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.post('/', createGroup);
router.get('/', getMyGroups);
router.get('/:id', getGroupDetails);
router.post('/:id/expenses', addExpense);
router.post('/:id/settlements', addSettlement);

module.exports = router;
