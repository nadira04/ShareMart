
const crypto = require("crypto");

const mongoose = require("mongoose");
const Order = require("../models/order");
const Product = require("../models/product");
const EmailOtp = require("../models/emailOtp");



const sendOrderStatusEmail = async (order, item) => {
    try {
        const response = await fetch(
            process.env.VERCEL_ORDER_EMAIL_URL,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "x-email-secret": process.env.ORDER_EMAIL_SECRET
                },

                body: JSON.stringify({
                    customerEmail: order.customer?.email,
                    customerName: order.customer?.name,
                    orderNumber: order.orderNumber,
                    productName: item.productName,
                    quantity: item.quantity,
                    status: item.status
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            console.error("VERCEL EMAIL API FAILED:", result);
            return;
        }

        console.log(
            "CUSTOMER EMAIL SENT THROUGH VERCEL:",
            result.message
        );

    } catch (error) {
        console.error(
            "VERCEL ORDER EMAIL REQUEST ERROR:",
            error.message
        );
    }
};

const DELIVERY_CHARGE = 60;

const ALLOWED_PAYMENT_METHODS = [
    "COD",
    "MONEYBAG",
    "BKASH",
    "NAGAD",
];

const restoreMoneybagOrderStock = async (orderId) => {
    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            const order = await Order.findOne({
                _id: orderId,
                paymentMethod: "MONEYBAG",
                paymentStatus: "Pending",
            }).session(session);

            if (!order) return;

            for (const item of order.items) {
                if (item.stockRestored) continue;

                await Product.updateOne(
                    { _id: item.product },
                    {
                        $inc: {
                            stockQuantity: item.quantity,
                        },
                    },
                    { session }
                );

                item.stockRestored = true;
                item.status = "Cancelled";
            }

            order.paymentStatus = "Failed";
            order.overallStatus = "Cancelled";

            order.markModified("items");

            await order.save({ session });
        });
    } finally {
        await session.endSession();
    }
};

const createOrder = async (req, res, isDiscount) => {
    const session = await mongoose.startSession();

    try {
        const {
            productId,
            quantity,
            items: requestedItems,
            paymentMethod,
            customer,
            manualPayment,
        } = req.body;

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

        const normalizedPaymentMethod = String(paymentMethod || "")
            .trim()
            .toUpperCase();

        console.log("RECEIVED PAYMENT METHOD:", paymentMethod);
        console.log("NORMALIZED PAYMENT METHOD:", normalizedPaymentMethod);

        if (!ALLOWED_PAYMENT_METHODS.includes(normalizedPaymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method.",
                receivedPaymentMethod: paymentMethod,
            });
        }


        let orderItems = [];

        if (Array.isArray(requestedItems)) {
            orderItems = requestedItems;
        } else if (productId) {
            orderItems = [
                {
                    productId,
                    quantity,
                },
            ];
        }

        if (orderItems.length === 0 || orderItems.length > 50) {
            return res.status(400).json({
                message: "Your cart must contain between 1 and 50 products.",
            });
        }


        const quantityMap = new Map();

        for (const item of orderItems) {
            if (
                !item.productId ||
                !mongoose.Types.ObjectId.isValid(item.productId)
            ) {
                return res.status(400).json({
                    message: "Invalid product in cart.",
                });
            }

            const itemQuantity = Number(item.quantity);

            if (
                !Number.isInteger(itemQuantity) ||
                itemQuantity < 1 ||
                itemQuantity > 100
            ) {
                return res.status(400).json({
                    message: "Invalid product quantity.",
                });
            }

            const id = String(item.productId);

            quantityMap.set(
                id,
                (quantityMap.get(id) || 0) + itemQuantity
            );

            if (quantityMap.get(id) > 100) {
                return res.status(400).json({
                    message: "Maximum quantity per product is 100.",
                });
            }
        }

        const isManual =
            normalizedPaymentMethod === "BKASH" ||
            normalizedPaymentMethod === "NAGAD";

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
            const savedItems = [];
            let subtotal = 0;

            for (const [id, itemQuantity] of quantityMap.entries()) {
                const product = await Product.findOneAndUpdate(
                    {
                        _id: id,
                        status: "approved",
                        isDiscount: isDiscount
                            ? true
                            : { $ne: true },
                        isDeleted: { $ne: true },
                        stockQuantity: { $gte: itemQuantity },
                    },
                    {
                        $inc: {
                            stockQuantity: -itemQuantity,
                        },
                    },
                    {
                        new: true,
                        session,
                    }
                );

                if (!product) {
                    const exists = await Product.findOne({
                        _id: id,
                        status: "approved",
                        isDiscount: isDiscount
                            ? true
                            : { $ne: true },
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

                const unitPrice = Number(
                    isDiscount
                        ? product.discountPrice
                        : product.price
                );

                if (
                    !Number.isFinite(unitPrice) ||
                    unitPrice <= 0
                ) {
                    throw new Error("INVALID_PRODUCT_PRICE");
                }

                const itemSubtotal = Number(
                    (unitPrice * itemQuantity).toFixed(2)
                );

                subtotal += itemSubtotal;

                savedItems.push({
                    product: product._id,
                    seller: product.seller,
                    productName: product.name,
                    productImage: product.image || "",
                    quantity: itemQuantity,
                    unitPrice,
                    subtotal: itemSubtotal,
                    status: "Pending",
                    stockRestored: false,
                });
            }

            subtotal = Number(subtotal.toFixed(2));

            const deliveryCharge = DELIVERY_CHARGE;

            const totalAmount = Number(
                (subtotal + deliveryCharge).toFixed(2)
            );
            if (normalizedPaymentMethod === "MONEYBAG" && totalAmount < 10) {
                throw new Error("MONEYBAG_MIN_AMOUNT");
            }
            const orderNumber =
                "SM-" +
                Date.now() +
                "-" +
                crypto.randomBytes(3).toString("hex").toUpperCase();

            const orderData = {
                orderNumber,

                orderType: isDiscount
                    ? "DISCOUNT"
                    : "REGULAR",

                customer: {
                    user: req.user?.userId || null,
                    name: customer.name.trim(),
                    email,
                    phone: customer.phone.trim(),
                    address: customer.address.trim(),
                },

                items: savedItems,

                subtotal,
                deliveryCharge,
                totalAmount,
                paymentMethod: normalizedPaymentMethod,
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

        if (normalizedPaymentMethod === "MONEYBAG") {
            const moneybagBaseUrl = (
                process.env.MONEYBAG_BASE_URL ||
                "https://sandbox.api.moneybag.com.bd"
            ).replace(/\/$/, "");

            const apiKey = process.env.MONEYBAG_API_KEY;

            const frontendUrl = (
                process.env.FRONTEND_URL ||
                "https://share-mart.vercel.app"
            ).replace(/\/$/, "");

            const backendUrl = (
                process.env.RENDER_EXTERNAL_URL ||
                "https://sharemart.onrender.com"
            ).replace(/\/$/, "");

            if (!apiKey) {
                await restoreMoneybagOrderStock(createdOrder._id);

                return res.status(500).json({
                    message: "Moneybag configuration is missing.",
                });
            }

            const returnUrl =
                `${backendUrl}/api/orders/moneybag/return` +
                `?order_id=${encodeURIComponent(createdOrder.orderNumber)}`;

            const checkoutPayload = {
                order_id: createdOrder.orderNumber,
                order_amount: createdOrder.totalAmount.toFixed(2),
                currency: "BDT",
                order_description: `ShareMart ${isDiscount ? "Discount" : "Product"} Order`,
                checkout_source: "WEBSITE_CHECKOUT",

                success_url: returnUrl,
                cancel_url: `${returnUrl}&result=cancel`,
                fail_url: `${returnUrl}&result=fail`,

                customer: {
                    name: createdOrder.customer.name,
                    email: createdOrder.customer.email,
                    phone: createdOrder.customer.phone,
                    address: createdOrder.customer.address,
                    country: "Bangladesh",
                },
            };

            try {
                const response = await fetch(
                    `${moneybagBaseUrl}/api/v2/payments/checkout`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "X-Merchant-API-Key": apiKey,
                        },
                        body: JSON.stringify(checkoutPayload),
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success || !result.data?.checkout_url) {
                    console.error(
                        "MONEYBAG CHECKOUT RESPONSE:",
                        response.status,
                        result.message || "Checkout request failed"
                    );

                    const definiteRejectionStatuses = [400, 401, 403, 404, 422];

                    if (definiteRejectionStatuses.includes(response.status)) {
                        await restoreMoneybagOrderStock(createdOrder._id);

                        return res.status(502).json({
                            message:
                                "Moneybag rejected the checkout request. Please try again.",
                        });
                    }

                    return res.status(502).json({
                        message:
                            "Payment session status is uncertain. Please contact support before retrying.",
                        orderNumber: createdOrder.orderNumber,
                    });
                }

                createdOrder.moneybagPayment = {
                    sessionId: result.data.session_id || "",
                    checkoutUrl: result.data.checkout_url,
                    transactionId: "",
                    verified: false,
                    verifiedAt: null,
                };

                await createdOrder.save();

                return res.status(201).json({
                    message: "Moneybag checkout created successfully.",
                    order: createdOrder,
                    checkoutUrl: result.data.checkout_url,
                });

            } catch (error) {

                console.error(
                    "MONEYBAG CHECKOUT NETWORK ERROR:",
                    error.message
                );

                return res.status(502).json({
                    message:
                        "Payment session status is uncertain. Please contact support before retrying.",
                    orderNumber: createdOrder.orderNumber,
                });
            }
        }


        return res.status(201).json({
            message: "Order placed successfully!",
            order: createdOrder,
        });

    } catch (error) {
        console.error("CREATE ORDER ERROR:", error);

        if (error.message === "PRODUCT_NOT_FOUND") {
            return res.status(404).json({
                message: "One or more products are unavailable.",
            });
        }

        if (error.message === "OUT_OF_STOCK") {
            return res.status(409).json({
                message: "Sorry! One or more products do not have enough stock.",
            });
        }

        if (error.message === "SELLER_NOT_FOUND") {
            return res.status(400).json({
                message: "A product seller's information is missing.",
            });
        }

        if (error.message === "INVALID_PRODUCT_PRICE") {
            return res.status(400).json({
                message: "A product has an invalid price.",
            });
        }
        if (error.message === "MONEYBAG_MIN_AMOUNT") {
            return res.status(400).json({
                message: "Moneybag payment requires a minimum order amount of 10 BDT.",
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


const createDiscountOrder = async (req, res) => {
    return createOrder(req, res, true);
};


const createProductOrder = async (req, res) => {
    return createOrder(req, res, false);
};


const createSecondHandOrder = async (req, res) => {
    try {
        const {
            productId,
            quantity,
            customer,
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

        const email = customer.email.trim().toLowerCase();

        const product = await Product.findOne({
            _id: productId,
            status: "approved",
            isDiscount: { $ne: true },
            isDeleted: { $ne: true },
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found or unavailable.",
            });
        }

        if (!product.seller) {
            return res.status(400).json({
                message: "Product seller information is missing.",
            });
        }

        if (
            String(product.seller) === String(req.user.userId)
        ) {
            return res.status(400).json({
                message: "You cannot order your own product.",
            });
        }


        if (product.stockQuantity < orderQuantity) {
            return res.status(409).json({
                message: "Not enough stock available.",
            });
        }

        const unitPrice = Number(product.price);

        if (
            !Number.isFinite(unitPrice) ||
            unitPrice <= 0
        ) {
            return res.status(400).json({
                message: "Invalid product price.",
            });
        }

        const subtotal = Number(
            (unitPrice * orderQuantity).toFixed(2)
        );

        const orderNumber =
            "SM-" +
            Date.now() +
            "-" +
            crypto.randomBytes(3).toString("hex").toUpperCase();

        const order = await Order.create({
            orderNumber,

            orderType: "SECOND_HAND",

            customer: {
                user: req.user.userId,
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
            deliveryCharge: 0,
            totalAmount: subtotal,

            paymentMethod: "DIRECT",
            paymentStatus: "Pending",

            overallStatus: "Pending",
        });

        return res.status(201).json({
            message: "Order request sent to the seller successfully!",
            order,
        });

    } catch (error) {
        console.error("SECOND HAND ORDER ERROR:", error);

        return res.status(500).json({
            message: "Failed to send order request.",
            error: error.message,
        });
    }
};


const acceptSecondHandOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { orderId } = req.params;
        const sellerId = req.user.userId;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID.",
            });
        }

        let acceptedOrder;

        await session.withTransaction(async () => {
            const order = await Order.findOne({
                _id: orderId,
                orderType: "SECOND_HAND",
                paymentMethod: "DIRECT",
                overallStatus: "Pending",
                "items.seller": sellerId,
            }).session(session);

            if (!order) {
                throw new Error("ORDER_NOT_FOUND");
            }

            if (order.items.length !== 1) {
                throw new Error("INVALID_ORDER_ITEMS");
            }

            const item = order.items[0];

            if (item.status !== "Pending") {
                throw new Error("ORDER_ALREADY_PROCESSED");
            }

            if (String(order.customer.user) === String(sellerId)) {
                throw new Error("OWN_ORDER");
            }


            const updatedProduct = await Product.findOneAndUpdate(
                {
                    _id: item.product,
                    seller: sellerId,
                    status: "approved",
                    isDiscount: { $ne: true },
                    isDeleted: { $ne: true },
                    stockQuantity: { $gte: item.quantity },
                },
                {
                    $inc: {
                        stockQuantity: -item.quantity,
                    },
                },
                {
                    new: true,
                    session,
                }
            );

            if (!updatedProduct) {
                throw new Error("OUT_OF_STOCK");
            }

            item.status = "Processing";
            item.stockRestored = false;

            order.overallStatus = "Processing";

            await order.save({ session });

            acceptedOrder = order;
        });

        return res.status(200).json({
            message: "Order accepted successfully. Stock updated.",
            order: acceptedOrder,
        });

    } catch (error) {
        console.error("ACCEPT SECOND HAND ORDER ERROR:", error);

        const errors = {
            ORDER_NOT_FOUND: [404, "Order not found or you do not own this order."],
            INVALID_ORDER_ITEMS: [400, "Invalid second-hand order."],
            ORDER_ALREADY_PROCESSED: [400, "This order has already been processed."],
            OWN_ORDER: [400, "You cannot accept your own order."],
            OUT_OF_STOCK: [409, "Not enough stock available to accept this order."],
        };

        const result = errors[error.message];

        if (result) {
            return res.status(result[0]).json({
                message: result[1],
            });
        }

        return res.status(500).json({
            message: "Failed to accept order.",
        });

    } finally {
        await session.endSession();
    }
};


const rejectSecondHandOrder = async (req, res) => {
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
            orderType: "SECOND_HAND",
            paymentMethod: "DIRECT",
            overallStatus: "Pending",
            "items.seller": sellerId,
        });

        if (!order) {
            return res.status(404).json({
                message: "Pending order not found or you do not own this order.",
            });
        }

        if (
            order.items.length !== 1 ||
            order.items[0].status !== "Pending"
        ) {
            return res.status(400).json({
                message: "This order cannot be rejected.",
            });
        }

        order.items[0].status = "Cancelled";
        order.overallStatus = "Cancelled";

        await order.save();

        return res.status(200).json({
            message: "Order rejected successfully.",
            order,
        });

    } catch (error) {
        console.error("REJECT SECOND HAND ORDER ERROR:", error);

        return res.status(500).json({
            message: "Failed to reject order.",
        });
    }
};


const markSecondHandPaymentPaid = async (req, res) => {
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
            orderType: "SECOND_HAND",
            paymentMethod: "DIRECT",
            "items.seller": sellerId,
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found or you do not own this order.",
            });
        }

        if (
            !["Processing", "Shipped", "Delivered"].includes(
                order.overallStatus
            )
        ) {
            return res.status(400).json({
                message: "Only accepted orders can be marked as paid.",
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(400).json({
                message: "Payment is already marked as paid.",
            });
        }

        if (order.paymentStatus !== "Pending") {
            return res.status(400).json({
                message: "This payment cannot be updated.",
            });
        }

        order.paymentStatus = "Paid";

        await order.save();

        return res.status(200).json({
            message: "Payment marked as paid successfully.",
            order,
        });

    } catch (error) {
        console.error("SECOND HAND PAYMENT ERROR:", error);

        return res.status(500).json({
            message: "Failed to update payment status.",
        });
    }
};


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


                if (order.orderType !== "SECOND_HAND") {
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
            }

            order.overallStatus = "Cancelled";
            order.markModified("items");

            await order.save({ session });

            cancelledOrder = order;
        });

        return res.status(200).json({
            message: "Order cancelled successfully.",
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


const getSellerOrders = async (req, res) => {
    try {
        const sellerId = new mongoose.Types.ObjectId(req.user.userId);

        const orders = await Order.find({
            "items.seller": sellerId,
        })
            .sort({ createdAt: -1 })
            .lean();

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

        if (item.status === "Cancelled") {
            return res.status(400).json({
                message: "Cancelled order items cannot be updated.",
            });
        }


        if (
            order.orderType !== "SECOND_HAND" &&
            order.paymentMethod !== "COD" &&
            order.paymentStatus !== "Paid"
        ) {
            return res.status(400).json({
                message: "Payment must be confirmed before processing this order.",
            });
        }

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

        if (
            order.orderType === "SECOND_HAND" &&
            item.status === "Pending"
        ) {
            return res.status(400).json({
                message: "Please accept this second-hand order first.",
            });
        }

        item.status = status;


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


        const itemStatuses = order.items.map(
            (orderItem) => orderItem.status
        );

        if (itemStatuses.every((value) => value === "Cancelled")) {
            order.overallStatus = "Cancelled";
        } else if (
            itemStatuses.every(
                (value) =>
                    value === "Delivered" ||
                    value === "Cancelled"
            )
        ) {
            order.overallStatus = itemStatuses.includes("Cancelled")
                ? "Partially Completed"
                : "Delivered";
        } else if (
            itemStatuses.every((value) => value === "Pending")
        ) {
            order.overallStatus = "Pending";
        } else if (
            itemStatuses.every(
                (value) =>
                    value === "Pending" ||
                    value === "Processing"
            )
        ) {
            order.overallStatus = "Processing";
        } else {
            order.overallStatus = "Partially Completed";
        }


        await order.save();


        await sendOrderStatusEmail(order, item);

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
                                $in: ["MONEYBAG", "BKASH", "NAGAD", "DIRECT"],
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
                                orderIds: { $addToSet: "$_id" },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                totalSales: 1,
                                totalItemsSold: 1,
                                totalOrders: { $size: "$orderIds" },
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
                                orderIds: { $addToSet: "$_id" },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                year: "$_id.year",
                                month: "$_id.month",
                                revenue: 1,
                                totalOrders: { $size: "$orderIds" },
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
                                orderIds: { $addToSet: "$_id" },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                year: "$_id",
                                revenue: 1,
                                totalOrders: { $size: "$orderIds" },
                            },
                        },
                        { $sort: { year: 1 } },
                    ],

                    orders: [
                        {
                            $group: {
                                _id: "$_id",
                                orderNumber: { $first: "$orderNumber" },
                                createdAt: { $first: "$createdAt" },
                                customer: { $first: "$customer" },
                                paymentMethod: { $first: "$paymentMethod" },
                                paymentStatus: { $first: "$paymentStatus" },
                                overallStatus: { $first: "$overallStatus" },
                                sellerItems: { $push: "$items" },
                                sellerTotal: {
                                    $sum: "$items.subtotal"
                                },
                            },
                        },
                        { $sort: { createdAt: -1 } },
                        {
                            $project: {
                                _id: 1,
                                orderNumber: 1,
                                createdAt: 1,
                                customer: 1,
                                paymentMethod: 1,
                                paymentStatus: 1,
                                overallStatus: 1,
                                sellerItems: 1,
                                sellerTotal: 1,
                            },
                        },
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
            orders: result.orders || [],
        });

    } catch (error) {
        console.error("SELLER ANALYTICS ERROR:", error);

        return res.status(500).json({
            message: "Failed to load sales analytics.",
        });
    }
};


const moneybagPaymentReturn = async (req, res) => {
    const frontendUrl = (
        process.env.FRONTEND_URL ||
        "https://share-mart.vercel.app"
    ).replace(/\/$/, "");

    const redirectToFrontend = (status) => {
        return res.redirect(
            `${frontendUrl}/?payment=${status}`
        );
    };

    try {
        const { order_id, transaction_id } = req.query;

        if (!order_id) {
            return redirectToFrontend("verification_failed");
        }

        const order = await Order.findOne({
            orderNumber: order_id,
            paymentMethod: "MONEYBAG",
        });

        if (!order) {
            return redirectToFrontend("verification_failed");
        }

        if (
            order.paymentStatus === "Paid" &&
            order.moneybagPayment?.verified
        ) {
            return redirectToFrontend("success");
        }


        if (!transaction_id) {
            return redirectToFrontend("cancelled");
        }

        const moneybagBaseUrl = (
            process.env.MONEYBAG_BASE_URL ||
            "https://sandbox.api.moneybag.com.bd"
        ).replace(/\/$/, "");

        const apiKey = process.env.MONEYBAG_API_KEY;

        const response = await fetch(
            `${moneybagBaseUrl}/api/v2/payments/verify/${encodeURIComponent(transaction_id)}`,
            {
                method: "GET",
                headers: {
                    "X-Merchant-API-Key": apiKey,
                    "Content-Type": "application/json",
                },
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.data) {
            console.error(
                "MONEYBAG VERIFICATION FAILED:",
                response.status
            );

            return redirectToFrontend("verification_failed");
        }

        const payment = result.data;

        const verifiedAmount = Number(payment.amount);
        const expectedAmount = Number(order.totalAmount);

        const isValidPayment =
            payment.verified === true &&
            String(payment.status).toUpperCase() === "SUCCESS" &&
            String(payment.order_id) === String(order.orderNumber) &&
            String(payment.transaction_id) === String(transaction_id) &&
            String(payment.currency).toUpperCase() === "BDT" &&
            Number.isFinite(verifiedAmount) &&
            verifiedAmount === expectedAmount;

        if (!isValidPayment) {
            console.error(
                "MONEYBAG PAYMENT DETAILS DID NOT MATCH ORDER:",
                order.orderNumber
            );

            return redirectToFrontend("verification_failed");
        }


        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                paymentMethod: "MONEYBAG",
                paymentStatus: "Pending",
                "moneybagPayment.verified": false,
                "moneybagPayment.sessionId": order.moneybagPayment.sessionId,
            },
            {
                $set: {
                    paymentStatus: "Paid",
                    "moneybagPayment.transactionId": transaction_id,
                    "moneybagPayment.verified": true,
                    "moneybagPayment.verifiedAt": new Date(),
                },
            },
            { new: true }
        );

        if (!updatedOrder) {
            const latestOrder = await Order.findById(order._id);

            if (
                latestOrder?.paymentStatus === "Paid" &&
                latestOrder?.moneybagPayment?.verified
            ) {
                return redirectToFrontend("success");
            }

            return redirectToFrontend("verification_failed");
        }

        return redirectToFrontend("success");

    } catch (error) {
        console.error(
            "MONEYBAG PAYMENT RETURN ERROR:",
            error.message
        );

        return redirectToFrontend("verification_failed");
    }
};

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
    createSecondHandOrder,

    acceptSecondHandOrder,
    rejectSecondHandOrder,
    markSecondHandPaymentPaid,

    getMyOrders,
    cancelMyOrder,

    getSellerOrders,
    updateSellerOrderItemStatus,
    getSellerAnalytics,

    verifyManualPayment,
    moneybagPaymentReturn,
};
