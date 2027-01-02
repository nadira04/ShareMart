
import React, { useState } from "react";
import "./ProductDetails.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "");

function ProductDetails({ product, onBack, onLoginClick }) {
    const [showOrderModal, setShowOrderModal] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const [customer, setCustomer] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
    });

    if (!product) {
        return <div>Product not found.</div>;
    }

    const sellerPhone =
        product.seller?.phone ||
        product.seller?.phoneNumber ||
        product.seller?.mobile ||
        "";

    const sellerEmail = product.seller?.email || "";
    const sellerName = product.seller?.name || "ShareMart Seller";

    const cleanPhone = sellerPhone.replace(/[^\d+]/g, "");
    const whatsappPhone = sellerPhone.replace(/\D/g, "");

    const formattedWhatsappPhone = whatsappPhone.startsWith("0")
        ? "88" + whatsappPhone
        : whatsappPhone.startsWith("880")
            ? whatsappPhone
            : "880" + whatsappPhone;

    const whatsappMessage = `Hello ${sellerName},

I am interested in your product "${product.name}" listed on ShareMart.

Could you please provide more details about this product?

Thank you.`;

    const whatsappLink = `https://wa.me/${formattedWhatsappPhone}?text=${encodeURIComponent(
        whatsappMessage
    )}`;

    const emailSubject = `Inquiry about ${product.name}`;

    const emailBody = `Hello ${sellerName},

I am interested in your product "${product.name}" listed on ShareMart.

Could you please provide more details about this product?

Thank you.`;

    const emailLink = `mailto:${sellerEmail}?subject=${encodeURIComponent(
        emailSubject
    )}&body=${encodeURIComponent(emailBody)}`;

    const stock = Number(product.stockQuantity ?? 0);
    const isOutOfStock = stock <= 0;

    const handleOrderNow = () => {
        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please login first to place an order.");

            if (onLoginClick) {
                onLoginClick();
            }

            return;
        }

        if (isOutOfStock) {
            alert("Sorry! This product is out of stock.");
            return;
        }

        try {
            const savedUser = JSON.parse(
                localStorage.getItem("user") || "{}"
            );

            setCustomer({
                name: savedUser.name || "",
                email: savedUser.email || "",
                phone:
                    savedUser.phone ||
                    savedUser.phoneNumber ||
                    "",
                address: savedUser.address || "",
            });
        } catch (error) {
            console.error("USER DATA ERROR:", error);
        }

        setQuantity(1);
        setMessage("");
        setShowOrderModal(true);
    };

    const handleCustomerChange = (e) => {
        const { name, value } = e.target;

        setCustomer((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleConfirmOrder = async (e) => {
        e.preventDefault();

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Your session has expired. Please login again.");

            setShowOrderModal(false);

            if (onLoginClick) {
                onLoginClick();
            }

            return;
        }

        if (
            !customer.name.trim() ||
            !customer.email.trim() ||
            !customer.phone.trim() ||
            !customer.address.trim()
        ) {
            setMessage("Please fill in all customer information.");
            return;
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) < 1 ||
            Number(quantity) > 100
        ) {
            setMessage("Please enter a valid quantity.");
            return;
        }

        if (stock > 0 && Number(quantity) > stock) {
            setMessage(`Only ${stock} items are currently available.`);
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/orders/second-hand`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        productId: product._id,
                        quantity: Number(quantity),
                        customer: {
                            name: customer.name.trim(),
                            email: customer.email.trim(),
                            phone: customer.phone.trim(),
                            address: customer.address.trim(),
                        },
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to send order request."
                );
            }

            alert(
                "Your order request has been sent successfully! Please wait for the seller's response."
            );

            setShowOrderModal(false);
            setQuantity(1);

        } catch (error) {
            console.error("SECOND-HAND ORDER ERROR:", error);
            setMessage(error.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const closeOrderModal = () => {
        if (!loading) {
            setShowOrderModal(false);
            setMessage("");
        }
    };

    return (
        <div className="product-details-page">
            <div className="product-details-container">

                <button
                    className="back-marketplace-btn"
                    onClick={onBack}
                >
                    ← Back to Marketplace
                </button>

                <div className="product-details-card">

                    <div className="details-image-section">
                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.name}
                                className="details-product-image"
                            />
                        ) : (
                            <div className="details-no-image">
                                No Image Available
                            </div>
                        )}
                    </div>

                    <div className="details-info-section">

                        <span className="details-category">
                            {product.category}
                        </span>

                        <h1>{product.name}</h1>

                        <h2 className="details-price">
                            ৳{product.price}
                        </h2>

                        <div className="details-condition">
                            Condition: <strong>{product.condition}</strong>
                        </div>

                        <div className="details-description">
                            <h3>Product Description</h3>
                            <p>{product.description}</p>
                        </div>

                        <div className="details-location">
                            <h3>📍 Pickup Address</h3>
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    flexWrap: "wrap",
                                    gap: "10px",
                                    marginTop: "6px",
                                }}
                            >
                                <p style={{ margin: 0 }}>
                                    {product.location || "Address not provided"}
                                </p>

                                {product.location && (
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                            product.location
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="product-map-badge"
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            fontSize: "12px",
                                            fontWeight: 600,
                                            color: "#163252",
                                            backgroundColor: "#dbeafe",
                                            border: "1px solid #93c5fd",
                                            padding: "5px 11px",
                                            borderRadius: "999px",
                                            lineHeight: 1,
                                            whiteSpace: "nowrap",
                                            textDecoration: "none",
                                            transition: "all 0.2s ease",
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = "#1e3a5f";
                                            e.currentTarget.style.color = "#ffffff";
                                            e.currentTarget.style.borderColor = "#1e3a5f";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = "#dbeafe";
                                            e.currentTarget.style.color = "#163252";
                                            e.currentTarget.style.borderColor = "#93c5fd";
                                        }}
                                    >
                                        View on Google Maps
                                    </a>
                                )}
                            </div>
                        </div>

                        <div className="details-seller">
                            <h3>Seller Information</h3>

                            <p>
                                <strong>Name:</strong> {sellerName}
                            </p>

                            <p>
                                <strong>Phone:</strong>{" "}
                                {sellerPhone || "Not available"}
                            </p>

                            <p>
                                <strong>Email:</strong>{" "}
                                {sellerEmail || "Not available"}
                            </p>
                        </div>

                        {/* ORDER NOW BEFORE CONTACT BUTTONS */}
                        <div className="seller-contact-buttons">

                            {!product.isDiscount && (
                                <button
                                    type="button"
                                    className="order-now-btn"
                                    onClick={handleOrderNow}
                                    disabled={isOutOfStock}
                                >
                                    {isOutOfStock
                                        ? "Out of Stock"
                                        : "🛒 Order Now"}
                                </button>
                            )}

                            {cleanPhone ? (
                                <a
                                    href={`tel:${cleanPhone}`}
                                    className="call-seller-btn"
                                >
                                    ☎ Call Now
                                </a>
                            ) : (
                                <button
                                    className="call-seller-btn"
                                    disabled
                                >
                                    ☎ Phone Not Available
                                </button>
                            )}

                            {sellerEmail ? (
                                <a
                                    href={emailLink}
                                    className="email-seller-btn"
                                >
                                    ✉ Email Seller
                                </a>
                            ) : (
                                <button
                                    className="email-seller-btn"
                                    disabled
                                >
                                    ✉ Email Not Available
                                </button>
                            )}

                            {sellerPhone ? (
                                <a
                                    href={whatsappLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="whatsapp-seller-btn"
                                >
                                    WhatsApp Chat
                                </a>
                            ) : (
                                <button
                                    className="whatsapp-seller-btn"
                                    disabled
                                >
                                    WhatsApp Not Available
                                </button>
                            )}

                        </div>
                    </div>
                </div>
            </div>

            {/* ORDER CONFIRMATION MODAL */}
            {showOrderModal && (
                <div
                    style={modalStyles.overlay}
                    onClick={closeOrderModal}
                >
                    <div
                        style={modalStyles.modal}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            style={modalStyles.closeButton}
                            onClick={closeOrderModal}
                            disabled={loading}
                        >
                            ×
                        </button>

                        <h2 style={modalStyles.title}>
                            Confirm Your Order
                        </h2>

                        <p style={modalStyles.subtitle}>
                            Please provide your information to send an
                            order request to the seller.
                        </p>

                        <div style={modalStyles.productBox}>
                            <strong>{product.name}</strong>

                            <p>Price: ৳{product.price}</p>

                            <p>
                                Available Stock: {product.stockQuantity}
                            </p>

                            <p>
                                Total: ৳
                                {(
                                    Number(product.price) *
                                    Number(quantity)
                                ).toFixed(2)}
                            </p>
                        </div>

                        <form onSubmit={handleConfirmOrder}>
                            <label style={modalStyles.label}>
                                Full Name
                            </label>

                            <input
                                style={modalStyles.input}
                                type="text"
                                name="name"
                                value={customer.name}
                                onChange={handleCustomerChange}
                                placeholder="Enter your full name"
                                required
                            />

                            <label style={modalStyles.label}>
                                Email Address
                            </label>

                            <input
                                style={modalStyles.input}
                                type="email"
                                name="email"
                                value={customer.email}
                                onChange={handleCustomerChange}
                                placeholder="Enter your email"
                                required
                            />

                            <label style={modalStyles.label}>
                                Phone Number
                            </label>

                            <input
                                style={modalStyles.input}
                                type="tel"
                                name="phone"
                                value={customer.phone}
                                onChange={handleCustomerChange}
                                placeholder="Enter your phone number"
                                required
                            />

                            <label style={modalStyles.label}>
                                Delivery / Pickup Address
                            </label>

                            <textarea
                                style={modalStyles.textarea}
                                name="address"
                                value={customer.address}
                                onChange={handleCustomerChange}
                                placeholder="Enter your address"
                                rows="3"
                                required
                            />

                            <label style={modalStyles.label}>
                                Quantity
                            </label>

                            <input
                                style={modalStyles.input}
                                type="number"
                                min="1"
                                max={Math.min(stock, 100)}
                                value={quantity}
                                onChange={(e) =>
                                    setQuantity(Number(e.target.value))
                                }
                                required
                            />

                            {message && (
                                <p style={modalStyles.error}>
                                    {message}
                                </p>
                            )}

                            <p style={modalStyles.note}>
                                Note: This is an order request. The seller
                                must accept it before your order is confirmed.
                                Payment will be arranged directly with the seller.
                            </p>

                            <button
                                type="submit"
                                style={{
                                    ...modalStyles.confirmButton,
                                    opacity: loading ? 0.7 : 1,
                                }}
                                disabled={loading}
                            >
                                {loading
                                    ? "Sending Request..."
                                    : "Confirm Order Request"}
                            </button>

                            <button
                                type="button"
                                style={modalStyles.cancelButton}
                                onClick={closeOrderModal}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

// =====================================
// MODAL STYLES
// =====================================
const modalStyles = {
    overlay: {
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(0, 0, 0, 0.65)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 9999,
        padding: "15px",
        overflowY: "auto",
    },

    modal: {
        position: "relative",
        backgroundColor: "#ffffff",
        width: "100%",
        maxWidth: "480px",
        maxHeight: "90vh",
        overflowY: "auto",
        borderRadius: "14px",
        padding: "28px",
        boxShadow: "0 10px 40px rgba(0,0,0,0.25)",
    },

    closeButton: {
        position: "absolute",
        right: "15px",
        top: "10px",
        border: "none",
        background: "none",
        fontSize: "28px",
        cursor: "pointer",
        color: "#555",
    },

    title: {
        color: "#000000",
        marginBottom: "8px",
        fontSize: "24px",
    },

    subtitle: {
        color: "#666",
        fontSize: "14px",
        marginBottom: "18px",
        lineHeight: "1.5",
    },

    productBox: {
        backgroundColor: "#f1f8f2",
        padding: "14px",
        borderRadius: "9px",
        marginBottom: "18px",
        color: "#333",
        lineHeight: "1.6",
    },

    label: {
        display: "block",
        marginBottom: "6px",
        marginTop: "12px",
        fontWeight: "600",
        fontSize: "14px",
        color: "#333",
    },

    input: {
        width: "100%",
        boxSizing: "border-box",
        padding: "11px",
        border: "1px solid #ddd",
        borderRadius: "7px",
        fontSize: "14px",
        outline: "none",
    },

    textarea: {
        width: "100%",
        boxSizing: "border-box",
        padding: "11px",
        border: "1px solid #ddd",
        borderRadius: "7px",
        fontSize: "14px",
        resize: "vertical",
        outline: "none",
    },

    error: {
        color: "#d93025",
        fontSize: "13px",
        marginTop: "10px",
    },

    note: {
        backgroundColor: "#fff8e6",
        color: "#765b18",
        padding: "10px",
        borderRadius: "7px",
        fontSize: "12px",
        lineHeight: "1.5",
        marginTop: "15px",
    },

    confirmButton: {
        width: "100%",
        padding: "13px",
        marginTop: "15px",
        border: "none",
        borderRadius: "7px",
        backgroundColor: "#000000",
        color: "#fff",
        fontWeight: "600",
        fontSize: "15px",
        cursor: "pointer",
    },

    cancelButton: {
        width: "100%",
        padding: "11px",
        marginTop: "9px",
        border: "1px solid #ddd",
        borderRadius: "7px",
        backgroundColor: "#fff",
        color: "#555",
        fontWeight: "600",
        cursor: "pointer",
    },
};

export default ProductDetails;
