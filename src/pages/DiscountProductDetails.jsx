
import React from "react";
const DiscountProductDetails = ({
    product,
    onBack,
    onBuyNow,
    onAddToCart,
}) => {
    if (!product) {
        return (
            <section className="discount-details-page">
                <div className="discount-details-container">
                    <h2>Product Not Found</h2>
                    <button className="discount-back-btn" onClick={onBack}>
                        ← Back to Discount Products
                    </button>
                </div>
            </section>
        );
    }

    const originalPrice = Number(product.price || 0);
    const discountPrice = Number(product.discountPrice || 0);
    const discountPercentage = Number(product.discountPercentage || 0);

    const savings = originalPrice - discountPrice;

    const expiryDate = product.expiryDate
        ? new Date(product.expiryDate)
        : null;

    const isExpired =
        !expiryDate ||
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate.getTime() <= Date.now();

    const isOutOfStock =
        !product.stockQuantity || product.stockQuantity < 1;

    const formattedExpiry =
        expiryDate && !Number.isNaN(expiryDate.getTime())
            ? expiryDate.toLocaleString("en-BD", {
                dateStyle: "long",
                timeStyle: "short",
            })
            : "Not available";

    const handleAddToCart = () => {
        if (isExpired || isOutOfStock) return;

        if (onAddToCart) {
            onAddToCart(product);
        }
    };

    return (
        <section className="discount-details-page">
            <div className="discount-details-container">

                {/* Back Button */}
                <button
                    onClick={onBack}
                    className="discount-back-btn"
                >
                    ← Back to Discount Products
                </button>

                {/* Product Details */}
                <div className="discount-details-card">

                    {/* Product Image */}
                    <div className="discount-image-section">

                        {discountPercentage > 0 && (
                            <span className="discount-image-badge">
                                {discountPercentage}% OFF
                            </span>
                        )}

                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.name}
                                className="discount-product-image"
                            />
                        ) : (
                            <div className="discount-no-image">
                                No Image Available
                            </div>
                        )}
                    </div>

                    {/* Product Information */}
                    <div className="discount-info-section">

                        <p className="discount-category">
                            {product.category}
                        </p>

                        <h1 className="discount-product-title">
                            {product.name}
                        </h1>

                        {/* Price */}
                        <div className="discount-price-section">

                            <span className="discount-current-price">
                                ৳{discountPrice.toLocaleString("en-BD", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </span>

                            <span className="discount-original-price">
                                ৳{originalPrice.toLocaleString("en-BD", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </span>

                            <span className="discount-save-badge">
                                Save {discountPercentage}%
                            </span>

                        </div>

                        <p className="discount-savings">
                            You save ৳{savings.toLocaleString("en-BD", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </p>

                        <div className="discount-divider" />

                        {/* Description */}
                        <div className="discount-description-section">
                            <h2>Product Description</h2>

                            <p>
                                {product.description || "No description available."}
                            </p>
                        </div>

                        <div className="discount-divider" />

                        {/* Product Information */}
                        <div className="discount-information-grid">

                            <div className="discount-information-box">
                                <span>Category</span>
                                <strong>
                                    {product.category || "Not specified"}
                                </strong>
                            </div>

                            <div className="discount-information-box">
                                <span>Location</span>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: "8px",
                                        marginTop: "4px",
                                    }}
                                >
                                    <strong>{product.location || "Not specified"}</strong>

                                    {product.location && (
                                        <a
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                                product.location
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="discount-map-badge"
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

                            <div className="discount-information-box">
                                <span>Available Stock</span>
                                <strong>
                                    {product.stockQuantity ?? 0}
                                </strong>
                            </div>

                        </div>

                        {/* Expiry */}
                        <div className="discount-expiry-box">
                            <h3>⏰ Discount Offer Expiry</h3>

                            <p>{formattedExpiry}</p>

                            {isExpired && (
                                <span className="discount-expired-message">
                                    This offer has expired.
                                </span>
                            )}
                        </div>

                        {/* Add to Cart */}
                        <button
                            type="button"
                            onClick={handleAddToCart}
                            disabled={isExpired || isOutOfStock}
                            className="add-to-cart-btn"
                        >
                            {isExpired
                                ? "Offer Expired"
                                : isOutOfStock
                                    ? "Out of Stock"
                                    : "Add to Cart"}
                        </button>

                        {/* Buy Now */}
                        <button
                            type="button"
                            onClick={onBuyNow}
                            disabled={isExpired || isOutOfStock}
                            className="discount-buy-btn"
                        >
                            {isExpired
                                ? "Offer Expired"
                                : isOutOfStock
                                    ? "Out of Stock"
                                    : "Buy Now"}
                        </button>

                        <p className="discount-footer-note">
                            Special discounted price available for a limited time.
                        </p>

                    </div>
                </div>
            </div>
        </section>
    );
};

export default DiscountProductDetails;
