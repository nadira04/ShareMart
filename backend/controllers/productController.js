
const mongoose = require("mongoose");
const productModel = require("../models/product");
const cloudinary = require("../config/cloudinary");
const userModel = require("../models/user");

const uploadProductImage = async (file) => {
    if (!file) return "";

    const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "sharemart/products",
            },
            (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }
        );

        stream.end(file.buffer);
    });

    return result.secure_url;
};

// CREATE NORMAL PRODUCT
const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            condition,
            location,
            stockQuantity,
        } = req.body;

        if (
            !name ||
            !description ||
            price === undefined ||
            price === "" ||
            !category ||
            !condition ||
            !location ||
            stockQuantity === undefined ||
            stockQuantity === ""
        ) {
            return res.status(400).json({
                message: "All required fields are required",
            });
        }

        const productPrice = Number(price);
        const stock = Number(stockQuantity);

        if (!Number.isFinite(productPrice) || productPrice <= 0) {
            return res.status(400).json({
                message: "Please enter a valid price",
            });
        }

        if (!Number.isInteger(stock) || stock < 0) {
            return res.status(400).json({
                message: "Stock must be a non-negative whole number",
            });
        }

        const imageUrl = await uploadProductImage(req.file);

        const product = await productModel.create({
            name,
            description,
            price: productPrice,
            category,
            condition,
            location,
            image: imageUrl,
            stockQuantity: stock,
            seller: req.user.userId,
            isDiscount: false,
            isDeleted: false,
            status: "pending",
        });

        res.status(201).json({
            message: "Product submitted for admin approval",
            product,
        });

    } catch (error) {
        console.log("PRODUCT ERROR:", error);

        res.status(500).json({
            message: "Failed to add product",
            error: error.message,
        });
    }
};

// CREATE DISCOUNT PRODUCT
const createDiscountProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            location,
            discountPercentage,
            expiryDate,
            stockQuantity,
        } = req.body;

        if (
            !name ||
            !description ||
            price === undefined ||
            price === "" ||
            !category ||
            !location ||
            discountPercentage === undefined ||
            discountPercentage === "" ||
            !expiryDate ||
            stockQuantity === undefined ||
            stockQuantity === ""
        ) {
            return res.status(400).json({
                message: "All required fields are required",
            });
        }

        const originalPrice = Number(price);
        const discount = Number(discountPercentage);
        const stock = Number(stockQuantity);
        const expiry = new Date(expiryDate);

        if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
            return res.status(400).json({
                message: "Please enter a valid original price",
            });
        }

        if (
            !Number.isFinite(discount) ||
            discount < 1 ||
            discount > 99
        ) {
            return res.status(400).json({
                message: "Discount must be between 1 and 99 percent",
            });
        }

        if (!Number.isInteger(stock) || stock < 0) {
            return res.status(400).json({
                message: "Stock must be a non-negative whole number",
            });
        }

        if (
            Number.isNaN(expiry.getTime()) ||
            expiry <= new Date()
        ) {
            return res.status(400).json({
                message: "Expiry date must be in the future",
            });
        }

        const discountPrice = Number(
            (originalPrice * (100 - discount) / 100).toFixed(2)
        );

        const imageUrl = await uploadProductImage(req.file);

        const product = await productModel.create({
            name,
            description,
            price: originalPrice,
            category,
            location,
            image: imageUrl,
            stockQuantity: stock,
            seller: req.user.userId,
            isDiscount: true,
            isDeleted: false,
            discountPercentage: discount,
            discountPrice,
            expiryDate: expiry,
            status: "pending",
        });

        res.status(201).json({
            message: "Discount product submitted for admin approval",
            product,
        });

    } catch (error) {
        console.log("DISCOUNT PRODUCT ERROR:", error);

        res.status(500).json({
            message: "Failed to add discount product",
            error: error.message,
        });
    }
};

// GET ALL APPROVED NORMAL PRODUCTS
const getProducts = async (req, res) => {
    try {
        const products = await productModel.collection
            .find({
                status: "approved",
                isDiscount: { $ne: true },
                isDeleted: { $ne: true },
            })
            .sort({ createdAt: -1 })
            .toArray();

        const finalProducts = await Promise.all(
            products.map(async (product) => {
                let seller = null;
                let sellerId = product.seller;

                if (sellerId && typeof sellerId === "object") {
                    if (sellerId.$oid) {
                        sellerId = sellerId.$oid;
                    } else if (sellerId._id) {
                        sellerId = sellerId._id;
                    }
                }

                if (
                    sellerId &&
                    mongoose.Types.ObjectId.isValid(String(sellerId))
                ) {
                    const objectId = new mongoose.Types.ObjectId(
                        String(sellerId)
                    );

                    const sellerData = await userModel.collection.findOne(
                        { _id: objectId },
                        {
                            projection: {
                                name: 1,
                                email: 1,
                                phone: 1,
                            },
                        }
                    );

                    if (sellerData) {
                        seller = {
                            _id: sellerData._id,
                            name: sellerData.name,
                            email: sellerData.email,
                            phone: sellerData.phone,
                        };
                    }
                }

                return {
                    ...product,
                    seller,
                    stockQuantity: product.stockQuantity ?? 0,
                };
            })
        );

        res.status(200).json({
            products: finalProducts,
        });

    } catch (error) {
        console.log("GET PRODUCTS ERROR:", error);

        res.status(500).json({
            message: "Failed to load products",
            error: error.message,
        });
    }
};

// GET DISCOUNT PRODUCTS
const getDiscountProducts = async (req, res) => {
    try {
        const products = await productModel.find({
            isDiscount: true,
            status: "approved",
            isDeleted: { $ne: true },
        }).sort({ createdAt: -1 });

        res.status(200).json({
            products,
        });

    } catch (error) {
        console.log("DISCOUNT PRODUCT ERROR:", error);

        res.status(500).json({
            message: "Failed to load discount products",
            error: error.message,
        });
    }
};

// GET SELLER DISCOUNT HISTORY
const getSellerDiscountHistory = async (req, res) => {
    try {
        const products = await productModel.find({
            seller: req.user.userId,
            isDiscount: true,
            isDeleted: { $ne: true },
        }).sort({ createdAt: -1 });

        res.status(200).json({
            products,
        });

    } catch (error) {
        console.log("DISCOUNT HISTORY ERROR:", error);

        res.status(500).json({
            message: "Failed to load discount history",
            error: error.message,
        });
    }
};

// GET SELLER NORMAL PRODUCTS
const getSellerProducts = async (req, res) => {
    try {
        const products = await productModel.find({
            seller: req.user.userId,
            isDiscount: { $ne: true },
            isDeleted: { $ne: true },
        }).sort({ createdAt: -1 });

        res.status(200).json({
            products,
        });

    } catch (error) {
        console.log("SELLER PRODUCTS ERROR:", error);

        res.status(500).json({
            message: "Failed to load your products",
        });
    }
};

// EDIT OWN PRODUCT
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid product ID",
            });
        }

        const product = await productModel.findOne({
            _id: id,
            seller: req.user.userId,
            isDiscount: { $ne: true },
            isDeleted: { $ne: true },
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found or you do not own this product",
            });
        }

        const {
            name,
            description,
            price,
            category,
            condition,
            location,
        } = req.body;

        if (price !== undefined) {
            const productPrice = Number(price);

            if (!Number.isFinite(productPrice) || productPrice <= 0) {
                return res.status(400).json({
                    message: "Please enter a valid price",
                });
            }

            product.price = productPrice;
        }

        if (name !== undefined) product.name = name;
        if (description !== undefined) product.description = description;
        if (category !== undefined) product.category = category;
        if (condition !== undefined) product.condition = condition;
        if (location !== undefined) product.location = location;

        if (req.file) {
            product.image = await uploadProductImage(req.file);
        }

        await product.save();

        res.status(200).json({
            message: "Product updated successfully",
            product,
        });

    } catch (error) {
        console.log("UPDATE PRODUCT ERROR:", error);

        res.status(500).json({
            message: "Failed to update product",
            error: error.message,
        });
    }
};

// UPDATE OWN PRODUCT STOCK
const updateProductStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { stockQuantity } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid product ID",
            });
        }

        const stock = Number(stockQuantity);

        if (
            stockQuantity === undefined ||
            stockQuantity === "" ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            return res.status(400).json({
                message: "Please enter a valid stock quantity",
            });
        }

        const product = await productModel.findOneAndUpdate(
            {
                _id: id,
                seller: req.user.userId,
                isDiscount: { $ne: true },
                isDeleted: { $ne: true },
            },
            {
                $set: { stockQuantity: stock },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found or you do not own this product",
            });
        }

        res.status(200).json({
            message: "Stock updated successfully",
            product,
        });

    } catch (error) {
        console.log("UPDATE STOCK ERROR:", error);

        res.status(500).json({
            message: "Failed to update stock",
            error: error.message,
        });
    }
};

// DELETE / ARCHIVE OWN PRODUCT
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid product ID",
            });
        }

        const product = await productModel.findOneAndUpdate(
            {
                _id: id,
                seller: req.user.userId,
                isDiscount: { $ne: true },
                isDeleted: { $ne: true },
            },
            {
                $set: { isDeleted: true },
            },
            {
                new: true,
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found or you do not own this product",
            });
        }

        res.status(200).json({
            message: "Product archived successfully",
        });

    } catch (error) {
        console.log("DELETE PRODUCT ERROR:", error);

        res.status(500).json({
            message: "Failed to delete product",
            error: error.message,
        });
    }
};

module.exports = {
    createProduct,
    createDiscountProduct,
    getProducts,
    getDiscountProducts,
    getSellerDiscountHistory,
    getSellerProducts,
    updateProduct,
    deleteProduct,
    updateProductStock,
};
