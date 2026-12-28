
const crypto = require("crypto");

const Order = require("../models/order");
const Product = require("../models/product");
const EmailOtp = require("../models/emailOtp");

const DELIVERY_CHARGE = 60;

const createDiscountOrder = async (req, res) => {
    try {
        const {
            productId,
            quantity,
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

        const allowedMethods = [
            "COD",
            "SSLCOMMERZ",
            "BKASH",
            "NAGAD",
        ];

        if (!allowedMethods.includes(paymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method.",
            });
        }

        if (
            paymentMethod === "BKASH" ||
            paymentMethod === "NAGAD"
        ) {
            if (
                !manualPayment?.senderNumber ||
                !manualPayment?.transactionId
            ) {
                return res.status(400).json({
                    message: "Payment number and transaction ID are required.",
                });
            }
        }

        const product = await Product.findOne({
            _id: productId,
            status: "approved",
            isDiscount: true,
        });

        if (!product) {
            return res.status(404).json({
                message: "Discount product not found or unavailable.",
            });
        }

        if (!product.seller) {
            return res.status(400).json({
                message: "Product seller information is missing.",
            });
        }

        if (
            !Number.isFinite(product.discountPrice) ||
            product.discountPrice < 0
        ) {
            return res.status(400).json({
                message: "Invalid discount product price.",
            });
        }

        const subtotal = Number(
            (product.discountPrice * orderQuantity).toFixed(2)
        );

        const totalAmount = Number(
            (subtotal + DELIVERY_CHARGE).toFixed(2)
        );

        let otpRecord = null;

        if (
            paymentMethod === "BKASH" ||
            paymentMethod === "NAGAD"
        ) {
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

        const orderNumber =
            "SM-" +
            Date.now() +
            "-" +
            crypto.randomBytes(3).toString("hex").toUpperCase();

        const order = await Order.create({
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
                    productImage: product.image,
                    quantity: orderQuantity,
                    unitPrice: product.discountPrice,
                    subtotal,
                    status: "Pending",
                },
            ],

            subtotal,
            deliveryCharge: DELIVERY_CHARGE,
            totalAmount,

            paymentMethod,
            paymentStatus: "Pending",

            manualPayment:
                paymentMethod === "BKASH" ||
                    paymentMethod === "NAGAD"
                    ? {
                        senderNumber: manualPayment.senderNumber.trim(),
                        transactionId: manualPayment.transactionId.trim(),
                        verified: false,
                    }
                    : undefined,

            overallStatus: "Pending",
        });

        if (otpRecord) {
            await EmailOtp.deleteOne({
                _id: otpRecord._id,
                verified: true,
            });
        }

        return res.status(201).json({
            message: "Order placed successfully!",
            order,
        });

    } catch (error) {
        console.error("Create Discount Order Error:", error);

        return res.status(500).json({
            message: "Failed to place order. Please try again.",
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

module.exports = {
    createDiscountOrder,
    getMyOrders,
};