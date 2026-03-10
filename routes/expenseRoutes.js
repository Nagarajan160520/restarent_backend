const express = require('express');
const router = express.Router();
const {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
} = require('../controllers/expenseController');
const { protect, admin } = require('../middleware/auth');

router.route('/')
  .post(protect, admin, createExpense)
  .get(protect, admin, getExpenses);

router.get('/summary', protect, admin, getExpenseSummary);
router.route('/:id')
  .get(protect, admin, getExpenseById)
  .put(protect, admin, updateExpense)
  .delete(protect, admin, deleteExpense);

module.exports = router;