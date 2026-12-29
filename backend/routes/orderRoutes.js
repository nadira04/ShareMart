const express = require("express");
const router = express.Router();

const {
    createDiscountOrder,
    createProductOrder,
    getMyOrders,
    cancelMyOrder,
    getSellerOrders,
    updateSellerOrderItemStatus,
    getSellerAnalytics,
    verifyManualPayment,
} = require("../controllers/orderController");

const {
    authMiddleware,
    optionalAuthMiddleware,
} = require("../middleware/authMiddleware");

// Discount Product Order
router.post(
    "/",
    optionalAuthMiddleware,
    createDiscountOrder
);

// Normal Product Order
router.post(
    "/product",
    optionalAuthMiddleware,
    createProductOrder
);

// Customer Order History
router.get(
    "/my-orders",
    authMiddleware,
    getMyOrders
);

// Seller Customer Orders
router.get(
    "/seller-orders",
    authMiddleware,
    getSellerOrders
);

// Seller Sales Analytics
router.get(
    "/seller-analytics",
    authMiddleware,
    getSellerAnalytics
);

// Seller Update Own Order Item Status
router.patch(
    "/:orderId/items/:itemId/status",
    authMiddleware,
    updateSellerOrderItemStatus
);

// Customer Cancel Order
router.patch(
    "/:orderId/cancel",
    authMiddleware,
    cancelMyOrder
);
// Seller Verify Manual Payment
router.patch(
    "/:orderId/verify-manual-payment",
    authMiddleware,
    verifyManualPayment
);
module.exports = router;