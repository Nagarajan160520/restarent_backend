const Order = require('../models/Order');
const Product = require('../models/Product');
const Expense = require('../models/Expense');
const User = require('../models/User');

// @desc    Get dashboard statistics
// @route   GET /api/dashboard/stats
// @access  Private/Admin
const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Monthly stats
    const monthlyOrders = await Order.find({
      createdAt: { $gte: startOfMonth },
      status: 'completed',
    });

    const monthlyRevenue = monthlyOrders.reduce(
      (sum, order) => sum + order.totalPrice,
      0
    );

    const monthlyExpenses = await Expense.aggregate([
      {
        $match: {
          date: { $gte: startOfMonth },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
        },
      },
    ]);

    const monthlyProfit = monthlyRevenue - (monthlyExpenses[0]?.total || 0);

    // Yearly stats
    const yearlyOrders = await Order.find({
      createdAt: { $gte: startOfYear },
      status: 'completed',
    });

    const yearlyRevenue = yearlyOrders.reduce(
      (sum, order) => sum + order.totalPrice,
      0
    );

    const yearlyExpenses = await Expense.aggregate([
      {
        $match: {
          date: { $gte: startOfYear },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
        },
      },
    ]);

    const yearlyProfit = yearlyRevenue - (yearlyExpenses[0]?.total || 0);

    // Counts
    const totalProducts = await Product.countDocuments();
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });

    // Recent orders
    const recentOrders = await Order.find()
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Top products
    const topProducts = await Order.aggregate([
      { $unwind: '$orderItems' },
      {
        $group: {
          _id: '$orderItems.product',
          name: { $first: '$orderItems.name' },
          totalSold: { $sum: '$orderItems.quantity' },
          revenue: { $sum: { $multiply: ['$orderItems.price', '$orderItems.quantity'] } },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
    ]);

    res.json({
      monthly: {
        revenue: monthlyRevenue,
        expenses: monthlyExpenses[0]?.total || 0,
        profit: monthlyProfit,
        orders: monthlyOrders.length,
      },
      yearly: {
        revenue: yearlyRevenue,
        expenses: yearlyExpenses[0]?.total || 0,
        profit: yearlyProfit,
        orders: yearlyOrders.length,
      },
      totals: {
        products: totalProducts,
        users: totalUsers,
        orders: totalOrders,
        pendingOrders,
      },
      recentOrders,
      topProducts,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly report
// @route   GET /api/dashboard/monthly-report
// @access  Private/Admin
const getMonthlyReport = async (req, res) => {
  try {
    const { year, month } = req.query;
    
    if (!year || !month) {
      return res.status(400).json({ message: 'Please provide year and month' });
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    // Orders in the month
    const orders = await Order.find({
      createdAt: { $gte: startDate, $lte: endDate },
    }).populate('user', 'name email');

    const completedOrders = orders.filter(o => o.status === 'completed');
    const pendingOrders = orders.filter(o => o.status === 'pending');
    const cancelledOrders = orders.filter(o => o.status === 'cancelled');

    const revenue = completedOrders.reduce((sum, order) => sum + order.totalPrice, 0);

    // Expenses in the month
    const expenses = await Expense.find({
      date: { $gte: startDate, $lte: endDate },
    });

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const profit = revenue - totalExpenses;

    // Daily breakdown
    const dailyStats = {};
    for (let d = 1; d <= endDate.getDate(); d++) {
      const dayStart = new Date(year, month - 1, d);
      const dayEnd = new Date(year, month - 1, d + 1);
      
      const dayOrders = orders.filter(o => 
        o.createdAt >= dayStart && o.createdAt < dayEnd
      );
      
      const dayRevenue = dayOrders
        .filter(o => o.status === 'completed')
        .reduce((sum, o) => sum + o.totalPrice, 0);
      
      const dayExpenses = expenses.filter(e => 
        e.date >= dayStart && e.date < dayEnd
      ).reduce((sum, e) => sum + e.amount, 0);

      dailyStats[d] = {
        orders: dayOrders.length,
        revenue: dayRevenue,
        expenses: dayExpenses,
        profit: dayRevenue - dayExpenses,
      };
    }

    res.json({
      month: parseInt(month),
      year: parseInt(year),
      summary: {
        totalOrders: orders.length,
        completedOrders: completedOrders.length,
        pendingOrders: pendingOrders.length,
        cancelledOrders: cancelledOrders.length,
        revenue,
        expenses: totalExpenses,
        profit,
      },
      dailyStats,
      orders,
      expenses,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get yearly report
// @route   GET /api/dashboard/yearly-report
// @access  Private/Admin
const getYearlyReport = async (req, res) => {
  try {
    const { year } = req.query;
    
    if (!year) {
      return res.status(400).json({ message: 'Please provide year' });
    }

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);

    const monthlyStats = [];

    for (let month = 0; month < 12; month++) {
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);

      const orders = await Order.find({
        createdAt: { $gte: monthStart, $lte: monthEnd },
        status: 'completed',
      });

      const revenue = orders.reduce((sum, order) => sum + order.totalPrice, 0);

      const expenses = await Expense.aggregate([
        {
          $match: {
            date: { $gte: monthStart, $lte: monthEnd },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
          },
        },
      ]);

      const totalExpenses = expenses[0]?.total || 0;

      monthlyStats.push({
        month: month + 1,
        monthName: new Date(year, month).toLocaleString('default', { month: 'long' }),
        orders: orders.length,
        revenue,
        expenses: totalExpenses,
        profit: revenue - totalExpenses,
      });
    }

    res.json({
      year: parseInt(year),
      monthlyStats,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getMonthlyReport,
  getYearlyReport,
};