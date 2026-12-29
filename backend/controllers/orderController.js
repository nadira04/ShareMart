
const crypto = require("crypto");

const mongoose = require("mongoose");
const Order = require("../models/order");
const Product = require("../models/product");
const EmailOtp = require("../models/emailOtp");

const DELIVERY_CHARGE = 60;

const ALLOWED_PAYMENT_METHODS = [
    "COD",
    "SSLCOMMERZ",
    "BKASH",
    "NAGAD",
];

// COMMON ORDER CREATION FUNCTION
const createOrder = async (req, res, isDiscount) => {
    const session = await mongoose.startSession();

    try {
        const {
            productId,
            quantity,
            paymentMethod,
            customer,
            manualPayment,
        } = req.body;

        if (
            !productId ||
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return res.status(400).json({
                message: "Invalid product.",
            });
        }

        if (
            !customer?.name ||
            !customer?.email ||
            !customer?.phone ||
            !customer?.address
        ) {
            return res.status(400).json({
                message: "Please provide complete customer information.",
            });
        }

        const email = customer.email.trim().toLowerCase();
        const orderQuantity = Number(quantity);

        if (
            !Number.isInteger(orderQuantity) ||
            orderQuantity < 1 ||
            orderQuantity > 100
        ) {
            return res.status(400).json({
                message: "Invalid product quantity.",
            });
        }

        if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method.",
            });
        }

        const isManual =
            paymentMethod === "BKASH" ||
            paymentMethod === "NAGAD";

        if (
            isManual &&
            (!manualPayment?.senderNumber ||
                !manualPayment?.transactionId)
        ) {
            return res.status(400).json({
                message: "Payment number and transaction ID are required.",
            });
        }

        let otpRecord = null;

        if (isManual) {
            otpRecord = await EmailOtp.findOne({
                email,
                purpose: "checkout",
                verified: true,
                expiresAt: { $gt: new Date() },
            });

            if (!otpRecord) {
                return res.status(400).json({
                    message: "Please verify your email before placing the order.",
                });
            }
        }

        let createdOrder;

        await session.withTransaction(async () => {
            // ATOMIC STOCK RESERVATION
            const product = await Product.findOneAndUpdate(
                {
                    _id: productId,
                    status: "approved",
                    isDiscount: isDiscount ? true : { $ne: true },
                    isDeleted: { $ne: true },
                    stockQuantity: { $gte: orderQuantity },
                },
                {
                    $inc: {
                        stockQuantity: -orderQuantity,
                    },
                },
                {
                    new: true,
                    session,
                }
            );

            if (!product) {
                const exists = await Product.findOne({
                    _id: productId,
                    status: "approved",
                    isDiscount,
                    isDeleted: { $ne: true },
                }).session(session);

                if (!exists) {
                    throw new Error("PRODUCT_NOT_FOUND");
                }

                throw new Error("OUT_OF_STOCK");
            }

            if (!product.seller) {
                throw new Error("SELLER_NOT_FOUND");
            }

            const unitPrice = isDiscount
                ? product.discountPrice
                : product.price;

            if (
                !Number.isFinite(unitPrice) ||
                unitPrice <= 0
            ) {
                throw new Error("INVALID_PRODUCT_PRICE");
            }

            const subtotal = Number(
                (unitPrice * orderQuantity).toFixed(2)
            );

            const totalAmount = Number(
                (subtotal + DELIVERY_CHARGE).toFixed(2)
            );

            const orderNumber =
                "SM-" +
                Date.now() +
                "-" +
                crypto.randomBytes(3).toString("hex").toUpperCase();

            const orderData = {
                orderNumber,

                customer: {
                    user: req.user?.userId || null,
                    name: customer.name.trim(),
                    email,
                    phone: customer.phone.trim(),
                    address: customer.address.trim(),
                },

                items: [
                    {
                        product: product._id,
                        seller: product.seller,
                        productName: product.name,
                        productImage: product.image || "",
                        quantity: orderQuantity,
                        unitPrice,
                        subtotal,
                        status: "Pending",
                        stockRestored: false,
                    },
                ],

                subtotal,
                deliveryCharge: DELIVERY_CHARGE,
                totalAmount,

                paymentMethod,
                paymentStatus: "Pending",

                manualPayment: isManual
                    ? {
                        senderNumber: manualPayment.senderNumber.trim(),
                        transactionId: manualPayment.transactionId.trim(),
                        verified: false,
                    }
                    : undefined,

                overallStatus: "Pending",
            };

            const orders = await Order.create(
                [orderData],
                { session }
            );

            createdOrder = orders[0];

            if (otpRecord) {
                await EmailOtp.deleteOne(
                    {
                        _id: otpRecord._id,
                        verified: true,
                    },
                    { session }
                );
            }
        });

        return res.status(201).json({
            message: "Order placed successfully!",
            order: createdOrder,
        });

    } catch (error) {
        console.error("CREATE ORDER ERROR:", error);

        if (error.message === "PRODUCT_NOT_FOUND") {
            return res.status(404).json({
                message: "Product not found or unavailable.",
            });
        }

        if (error.message === "OUT_OF_STOCK") {
            return res.status(409).json({
                message: "Sorry! This product does not have enough stock.",
            });
        }

        if (error.message === "SELLER_NOT_FOUND") {
            return res.status(400).json({
                message: "Product seller information is missing.",
            });
        }

        if (error.message === "INVALID_PRODUCT_PRICE") {
            return res.status(400).json({
                message: "Invalid product price.",
            });
        }

        return res.status(500).json({
            message: "Failed to place order. Please try again.",
            error: error.message,
        });

    } finally {
        await session.endSession();
    }
};

// DISCOUNT PRODUCT ORDER
const createDiscountOrder = async (req, res) => {
    return createOrder(req, res, true);
};

// NORMAL PRODUCT ORDER
const createProductOrder = async (req, res) => {
    return createOrder(req, res, false);
};

// CUSTOMER ORDER HISTORY
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            "customer.user": req.user.userId,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Order history fetched successfully.",
            totalOrders: orders.length,
            orders,
        });

    } catch (error) {
        console.error("Get My Orders Error:", error);

        return res.status(500).json({
            message: "Failed to fetch order history.",
        });
    }
};

// CUSTOMER CANCEL ORDER
const cancelMyOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID.",
            });
        }

        let cancelledOrder;

        await session.withTransaction(async () => {
            const order = await Order.findOne({
                _id: orderId,
                "customer.user": req.user.userId,
            }).session(session);

            if (!order) {
                throw new Error("ORDER_NOT_FOUND");
            }

            if (order.overallStatus === "Cancelled") {
                throw new Error("ALREADY_CANCELLED");
            }

            // Paid orders need a separate refund process.
            if (order.paymentStatus === "Paid") {
                throw new Error("REFUND_REQUIRED");
            }

            if (order.overallStatus !== "Pending") {
                throw new Error("CANNOT_CANCEL");
            }

            for (const item of order.items) {
                if (item.status === "Cancelled") {
                    continue;
                }

                if (item.stockRestored) {
                    continue;
                }

                // Restore stock exactly once.
                const updated = await Order.updateOne(
                    {
                        _id: order._id,
                        items: {
                            $elemMatch: {
                                _id: item._id,
                                stockRestored: false,
                            },
                        },
                    },
                    {
                        $set: {
                            "items.$.stockRestored": true,
                            "items.$.status": "Cancelled",
                        },
                    },
                    { session }
                );

                if (updated.modifiedCount !== 1) {
                    throw new Error("STOCK_RESTORE_CONFLICT");
                }
                item.stockRestored = true;
                item.status = "Cancelled";
                await Product.updateOne(
                    { _id: item.product },
                    {
                        $inc: {
                            stockQuantity: item.quantity,
                        },
                    },
                    { session }
                );
            }

            order.overallStatus = "Cancelled";
            order.markModified("items");

            await order.save({ session });

            cancelledOrder = order;
        });

        return res.status(200).json({
            message: "Order cancelled and stock restored successfully.",
            order: cancelledOrder,
        });

    } catch (error) {
        console.error("CANCEL ORDER ERROR:", error);

        const errors = {
            ORDER_NOT_FOUND: [404, "Order not found."],
            ALREADY_CANCELLED: [400, "Order is already cancelled."],
            REFUND_REQUIRED: [400, "Paid orders require a refund process before cancellation."],
            CANNOT_CANCEL: [400, "Only pending orders can be cancelled."],
            STOCK_RESTORE_CONFLICT: [409, "Stock restoration conflict. Please try again."],
        };

        const result = errors[error.message];

        if (result) {
            return res.status(result[0]).json({
                message: result[1],
            });
        }

        return res.status(500).json({
            message: "Failed to cancel order.",
        });

    } finally {
        await session.endSession();
    }
};
// =====================================
// SELLER: CUSTOMER ORDERS
// =====================================
const getSellerOrders = async (req, res) => {
    try {
        const sellerId = new mongoose.Types.ObjectId(req.user.userId);

        const orders = await Order.find({
            "items.seller": sellerId,
        }).sort({ createdAt: -1 }).lean();

        // Seller শুধু নিজের product-এর order items দেখতে পারবে
        const sellerOrders = orders.map((order) => ({
            ...order,
            items: order.items.filter(
                (item) => String(item.seller) === String(sellerId)
            ),
        }));

        return res.status(200).json({
            totalOrders: sellerOrders.length,
            orders: sellerOrders,
        });

    } catch (error) {
        console.error("SELLER ORDERS ERROR:", error);

        return res.status(500).json({
            message: "Failed to load customer orders.",
        });
    }
};


// =====================================
// SELLER: UPDATE OWN ORDER ITEM STATUS
// =====================================
const updateSellerOrderItemStatus = async (req, res) => {
    try {
        const { orderId, itemId } = req.params;
        const { status } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(orderId) ||
            !mongoose.Types.ObjectId.isValid(itemId)
        ) {
            return res.status(400).json({
                message: "Invalid order or item ID.",
            });
        }

        const allowedStatuses = [
            "Processing",
            "Shipped",
            "Delivered",
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status.",
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            items: {
                $elemMatch: {
                    _id: itemId,
                    seller: req.user.userId,
                },
            },
        });

        if (!order) {
            return res.status(404).json({
                message: "Order item not found or you do not own this product.",
            });
        }

        const item = order.items.id(itemId);

        if (!item) {
            return res.status(404).json({
                message: "Order item not found.",
            });
        }

        // Cancelled item আর update করা যাবে না
        if (item.status === "Cancelled") {
            return res.status(400).json({
                message: "Cancelled order items cannot be updated.",
            });
        }
        // Online/manual payment must be confirmed before processing
        if (
            order.paymentMethod !== "COD" &&
            order.paymentStatus !== "Paid"
        ) {
            return res.status(400).json({
                message: "Payment must be confirmed before processing this order.",
            });
        }
        // Status সামনে এগোবে, পেছনে যাবে না
        const statusOrder = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
        ];

        const currentIndex = statusOrder.indexOf(item.status);
        const newIndex = statusOrder.indexOf(status);

        if (newIndex < currentIndex) {
            return res.status(400).json({
                message: "You cannot move an order to a previous status.",
            });
        }

        item.status = status;

        // COD PAYMENT STATUS UPDATE
        if (order.paymentMethod === "COD") {
            const allItemsCompleted = order.items.every(
                (orderItem) =>
                    orderItem.status === "Delivered" ||
                    orderItem.status === "Cancelled"
            );

            const hasDeliveredItem = order.items.some(
                (orderItem) => orderItem.status === "Delivered"
            );

            if (allItemsCompleted && hasDeliveredItem) {
                order.paymentStatus = "Paid";
            }
        }

        // পুরো order-এর overall status calculate
        const itemStatuses = order.items.map((orderItem) => orderItem.status);

        if (itemStatuses.every((value) => value === "Cancelled")) {
            order.overallStatus = "Cancelled";
        } else if (itemStatuses.every((value) => value === "Delivered" || value === "Cancelled")) {
            order.overallStatus = itemStatuses.includes("Cancelled")
                ? "Partially Completed"
                : "Delivered";
        } else if (itemStatuses.every((value) => value === "Pending")) {
            order.overallStatus = "Pending";
        } else if (itemStatuses.every((value) => value === "Pending" || value === "Processing")) {
            order.overallStatus = "Processing";
        } else {
            order.overallStatus = "Partially Completed";
        }

        await order.save();

        return res.status(200).json({
            message: "Order status updated successfully.",
            order,
        });

    } catch (error) {
        console.error("UPDATE SELLER ORDER ERROR:", error);

        return res.status(500).json({
            message: "Failed to update order status.",
        });
    }
};


// =====================================
// SELLER: SALES ANALYTICS
// =====================================
const getSellerAnalytics = async (req, res) => {
    try {
        const sellerId = new mongoose.Types.ObjectId(req.user.userId);



        const sales = await Order.aggregate([
            { $unwind: "$items" },
            {
                $match: {
                    "items.seller": sellerId,
                    "items.status": { $ne: "Cancelled" },
                    $or: [
                        {
                            paymentMethod: {
                                $in: ["SSLCOMMERZ", "BKASH", "NAGAD"],
                            },
                            paymentStatus: "Paid",
                        },
                        {
                            paymentMethod: "COD",
                            "items.status": "Delivered",
                        },
                    ],
                },
            },
            {
                $facet: {
                    summary: [
                        {
                            $group: {
                                _id: null,
                                totalSales: { $sum: "$items.subtotal" },
                                totalItemsSold: { $sum: "$items.quantity" },
                                totalOrders: { $addToSet: "$_id" },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                totalSales: 1,
                                totalItemsSold: 1,
                                totalOrders: { $size: "$totalOrders" },
                            },
                        },
                    ],

                    monthly: [
                        {
                            $group: {
                                _id: {
                                    year: {
                                        $year: {
                                            date: "$createdAt",
                                            timezone: "Asia/Dhaka",
                                        },
                                    },
                                    month: {
                                        $month: {
                                            date: "$createdAt",
                                            timezone: "Asia/Dhaka",
                                        },
                                    },
                                },
                                revenue: { $sum: "$items.subtotal" },
                                orders: { $addToSet: "$_id" },
                            },
                        },
                        {
                            $project: {
                                year: "$_id.year",
                                month: "$_id.month",
                                revenue: 1,
                                totalOrders: { $size: "$orders" },
                                _id: 0,
                            },
                        },
                        { $sort: { year: 1, month: 1 } },
                    ],

                    yearly: [
                        {
                            $group: {
                                _id: {
                                    $year: {
                                        date: "$createdAt",
                                        timezone: "Asia/Dhaka",
                                    },
                                },
                                revenue: { $sum: "$items.subtotal" },
                                orders: { $addToSet: "$_id" },
                            },
                        },
                        {
                            $project: {
                                year: "$_id",
                                revenue: 1,
                                totalOrders: { $size: "$orders" },
                                _id: 0,
                            },
                        },
                        { $sort: { year: 1 } },
                    ],
                },
            },
        ]);

        const result = sales[0] || {};

        return res.status(200).json({
            summary: result.summary?.[0] || {
                totalSales: 0,
                totalItemsSold: 0,
                totalOrders: 0,
            },
            monthly: result.monthly || [],
            yearly: result.yearly || [],
        });

    } catch (error) {
        console.error("SELLER ANALYTICS ERROR:", error);

        return res.status(500).json({
            message: "Failed to load sales analytics.",
        });
    }
};
// =====================================
// SELLER: VERIFY MANUAL PAYMENT
// =====================================
const verifyManualPayment = async (req, res) => {
    try {
        const { orderId } = req.params;
        const sellerId = req.user.userId;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID.",
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            items: {
                $elemMatch: {
                    seller: sellerId,
                },
            },
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found or not your order.",
            });
        }

        if (!["BKASH", "NAGAD"].includes(order.paymentMethod)) {
            return res.status(400).json({
                message: "This order does not use manual payment.",
            });
        }

        // Do not let one seller verify a payment
        // belonging to a multi-seller order.
        const activeItems = order.items.filter(
            (item) => item.status !== "Cancelled"
        );

        const allItemsBelongToSeller = activeItems.every(
            (item) => String(item.seller) === String(sellerId)
        );

        if (!allItemsBelongToSeller) {
            return res.status(403).json({
                message: "This order contains products from another seller.",
            });
        }

        if (!order.manualPayment?.transactionId) {
            return res.status(400).json({
                message: "Transaction information not found.",
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(400).json({
                message: "Payment is already verified.",
            });
        }

        if (order.paymentStatus !== "Pending") {
            return res.status(400).json({
                message: "This payment cannot be verified.",
            });
        }

        /*
          IMPORTANT:
          Seller must first check the transaction in their
          bKash/Nagad account and confirm the received amount.
          Only then should this endpoint be called.
        */

        order.manualPayment.verified = true;
        order.paymentStatus = "Paid";

        await order.save();

        return res.status(200).json({
            message: "Payment verified successfully.",
            order,
        });

    } catch (error) {
        console.error("SELLER PAYMENT VERIFICATION ERROR:", error);

        return res.status(500).json({
            message: "Failed to verify payment.",
        });
    }
};
module.exports = {
    createDiscountOrder,
    createProductOrder,
    getMyOrders,
    cancelMyOrder,

    getSellerOrders,
    updateSellerOrderItemStatus,
    getSellerAnalytics,

    verifyManualPayment,
};