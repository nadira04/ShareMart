
const Order = require("../models/order");

const getSellerOrders = async (req, res) => {
    try {
        const sellerId = req.user.userId;

        const orders = await Order.find({
            "items.seller": sellerId,
        })
            .populate("customer.user", "name email")
            .sort({ createdAt: -1 });

        const sellerOrders = orders.map((order) => {
            const sellerItems = order.items.filter(
                (item) => item.seller?.toString() === sellerId
            );

            return {
                _id: order._id,
                customer: order.customer,
                items: sellerItems,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt,
                sellerTotal: sellerItems.reduce(
                    (total, item) => total + item.subtotal,
                    0
                ),
            };
        });

        return res.status(200).json({
            message: "Seller orders fetched successfully",
            totalOrders: sellerOrders.length,
            orders: sellerOrders,
        });
    } catch (error) {
        console.error("Get Seller Orders Error:", error);

        return res.status(500).json({
            message: "Failed to fetch seller orders",
        });
    }
};

module.exports = {
    getSellerOrders,
};
