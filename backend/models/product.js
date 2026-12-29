
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        category: {
            type: String,
            required: true,
        },
        condition: {
            type: String,
            enum: ["Like New", "Good", "Used"],
            required: function () {
                return this.isDiscount !== true;
            },
        },
        location: {
            type: String,
            required: true,
        },
        image: {
            type: String,
            default: "",
        },

        // Seller who owns this product
        seller: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // Available stock quantity
        stockQuantity: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        isDiscount: {
            type: Boolean,
            default: false,
        },
        discountPercentage: {
            type: Number,
            min: 1,
            max: 99,
            default: null,
        },
        discountPrice: {
            type: Number,
            min: 0,
            default: null,
        },
        expiryDate: {
            type: Date,
            default: null,
        },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

productSchema.index({ seller: 1, createdAt: -1 });
productSchema.index({ status: 1, isDeleted: 1 });

module.exports = mongoose.model("Product", productSchema);
