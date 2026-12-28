
const express = require("express");
const router = express.Router();

const {
    createDiscountOrder,
    getMyOrders,
} = require("../controllers/orderController");

const {
    authMiddleware,
    optionalAuthMiddleware,
} = require("../middleware/authMiddleware");

router.post("/", optionalAuthMiddleware, createDiscountOrder);

router.get("/my-orders", authMiddleware, getMyOrders);

module.exports = router;
