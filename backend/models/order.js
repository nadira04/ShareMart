
const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },

        seller: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        productName: {
            type: String,
            required: true,
        },

        productImage: {
            type: String,
            default: "",
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
        },

        unitPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
            ],
            default: "Pending",
        },

        stockRestored: {
            type: Boolean,
            default: false,
        },
    },
    { _id: true }
);

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            unique: true,
            required: true,
        },

        orderType: {
            type: String,
            enum: [
                "REGULAR",
                "DISCOUNT",
                "SECOND_HAND",
            ],
            default: "REGULAR",
        },

        customer: {
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                default: null,
            },

            name: {
                type: String,
                required: true,
                trim: true,
            },

            email: {
                type: String,
                required: true,
                lowercase: true,
                trim: true,
            },

            phone: {
                type: String,
                required: true,
                trim: true,
            },

            address: {
                type: String,
                required: true,
                trim: true,
            },
        },

        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: (items) =>
                    Array.isArray(items) && items.length > 0,
                message: "Order must contain at least one item.",
            },
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },

        deliveryCharge: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },

        paymentMethod: {
            type: String,
            enum: [
                "COD",
                "MONEYBAG",
                "BKASH",
                "NAGAD",
                "DIRECT",
            ],
            required: true,
        },

        paymentStatus: {
            type: String,
            enum: [
                "Pending",
                "Paid",
                "Failed",
                "Refunded",
            ],
            default: "Pending",
        },

        moneybagPayment: {
            sessionId: {
                type: String,
                default: "",
            },

            transactionId: {
                type: String,
                default: "",
            },

            checkoutUrl: {
                type: String,
                default: "",
            },

            verified: {
                type: Boolean,
                default: false,
            },

            verifiedAt: {
                type: Date,
                default: null,
            },
        },

        manualPayment: {
            senderNumber: {
                type: String,
                default: "",
            },

            transactionId: {
                type: String,
                default: "",
            },

            verified: {
                type: Boolean,
                default: false,
            },
        },

        overallStatus: {
            type: String,
            enum: [
                "Pending",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
                "Partially Completed",
            ],
            default: "Pending",
        },
    },
    {
        timestamps: true,
    }
);

orderSchema.index({ "items.seller": 1, createdAt: -1 });
orderSchema.index({ "customer.user": 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
