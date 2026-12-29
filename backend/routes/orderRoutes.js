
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

    // Second-hand orders
    createSecondHandOrder,
    acceptSecondHandOrder,
    rejectSecondHandOrder,
    markSecondHandPaymentPaid,
} = require("../controllers/orderController");

const {
    authMiddleware,
    optionalAuthMiddleware,
} = require("../middleware/authMiddleware");

// =====================================
// EXISTING ORDER ROUTES
// =====================================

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

// =====================================
// SECOND-HAND MARKETPLACE ORDER ROUTES
// =====================================

// Buyer places a second-hand order request
router.post(
    "/second-hand",
    authMiddleware,
    createSecondHandOrder
);

// Seller accepts buyer's order request
router.patch(
    "/:orderId/second-hand/accept",
    authMiddleware,
    acceptSecondHandOrder
);

// Seller rejects buyer's order request
router.patch(
    "/:orderId/second-hand/reject",
    authMiddleware,
    rejectSecondHandOrder
);

// Seller marks direct payment as Paid
router.patch(
    "/:orderId/second-hand/payment-paid",
    authMiddleware,
    markSecondHandPaymentPaid
);

module.exports = router;
