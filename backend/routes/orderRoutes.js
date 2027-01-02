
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
    moneybagPaymentReturn,
    createSecondHandOrder,
    acceptSecondHandOrder,
    rejectSecondHandOrder,
    markSecondHandPaymentPaid,
} = require("../controllers/orderController");

const {
    authMiddleware,
    optionalAuthMiddleware,
} = require("../middleware/authMiddleware");


router.get("/moneybag/return", moneybagPaymentReturn);

router.post(
    "/",
    optionalAuthMiddleware,
    createDiscountOrder
);


router.post(
    "/product",
    optionalAuthMiddleware,
    createProductOrder
);


router.get(
    "/my-orders",
    authMiddleware,
    getMyOrders
);


router.get(
    "/seller-orders",
    authMiddleware,
    getSellerOrders
);


router.get(
    "/seller-analytics",
    authMiddleware,
    getSellerAnalytics
);


router.patch(
    "/:orderId/items/:itemId/status",
    authMiddleware,
    updateSellerOrderItemStatus
);


router.patch(
    "/:orderId/cancel",
    authMiddleware,
    cancelMyOrder
);


router.patch(
    "/:orderId/verify-manual-payment",
    authMiddleware,
    verifyManualPayment
);


router.post(
    "/second-hand",
    authMiddleware,
    createSecondHandOrder
);


router.patch(
    "/:orderId/second-hand/accept",
    authMiddleware,
    acceptSecondHandOrder
);


router.patch(
    "/:orderId/second-hand/reject",
    authMiddleware,
    rejectSecondHandOrder
);

router.patch(
    "/:orderId/second-hand/payment-paid",
    authMiddleware,
    markSecondHandPaymentPaid
);

module.exports = router;
