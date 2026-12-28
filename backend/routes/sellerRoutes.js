
const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  getSellerOrders,
} = require("../controllers/sellerController");

router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("seller"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Seller Dashboard",
      user: req.user,
    });
  }
);

// Get seller's own orders
router.get(
  "/my-orders",
  authMiddleware,
  roleMiddleware("seller"),
  getSellerOrders
);

module.exports = router;
