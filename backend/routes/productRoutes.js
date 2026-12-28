
const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const permissionMiddleware = require("../middleware/permissionMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    createProduct,
    createDiscountProduct,
    getProducts,
    getDiscountProducts,
    getSellerDiscountHistory,

    getSellerProducts,
    updateProduct,
    deleteProduct,
    updateProductStock,
} = require("../controllers/productController");

// Add Normal Product
router.post(
    "/",
    authMiddleware,
    permissionMiddleware("product.create"),
    upload.single("image"),
    createProduct
);

// Add Discount Product
router.post(
    "/discount",
    authMiddleware,
    permissionMiddleware("discount.create"),
    upload.single("image"),
    createDiscountProduct
);

// Discount Products
router.get("/discount", getDiscountProducts);

// Seller's Discount History
router.get(
    "/my-discounts",
    authMiddleware,
    getSellerDiscountHistory
);

// Seller's Normal Products
router.get(
    "/my-products",
    authMiddleware,
    getSellerProducts
);

// Edit Own Product
router.put(
    "/:id",
    authMiddleware,
    upload.single("image"),
    updateProduct
);

// Update Own Product Stock
router.patch(
    "/:id/stock",
    authMiddleware,
    updateProductStock
);

// Delete / Archive Own Product
router.delete(
    "/:id",
    authMiddleware,
    deleteProduct
);

// Marketplace Products
router.get("/", getProducts);

module.exports = router;
