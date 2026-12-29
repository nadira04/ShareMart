
import React from "react";

const DELIVERY_CHARGE = 60;

function DiscountCart({
    cartItems = [],
    onUpdateQuantity,
    onRemove,
    onBack,
    onCheckout,
    onProductClick,
}) {
    const subtotal = cartItems.reduce((sum, item) => {
        const price = Number(item.product?.discountPrice || 0);
        const quantity = Number(item.quantity || 1);

        return sum + price * quantity;
    }, 0);

    const totalQuantity = cartItems.reduce(
        (sum, item) => sum + Number(item.quantity || 1),
        0
    );

    const total = subtotal + DELIVERY_CHARGE;

    if (cartItems.length === 0) {
        return (
            <section className="discount-cart-page">
                <div className="discount-cart-container">

                    <button
                        type="button"
                        className="checkout-back-btn"
                        onClick={onBack}
                    >
                        ← Continue Shopping
                    </button>

                    <div className="discount-cart-empty">
                        <div className="cart-empty-icon">
                            🛒
                        </div>

                        <h2>Your Cart is Empty</h2>

                        <p>
                            You haven't added any discount products yet.
                            Explore our discount products and grab amazing deals!
                        </p>

                        <button
                            type="button"
                            className="cart-continue-btn"
                            onClick={onBack}
                        >
                            Explore Discount Products
                        </button>
                    </div>

                </div>
            </section>
        );
    }

    return (
        <section className="discount-cart-page">
            <div className="discount-cart-container">

                {/* Header */}
                <div className="discount-cart-header">

                    <div>
                        <button
                            type="button"
                            className="checkout-back-btn"
                            onClick={onBack}
                        >
                            ← Continue Shopping
                        </button>

                        <h1>My Shopping Cart</h1>

                        <p>
                            Review your discount products before checkout.
                        </p>
                    </div>

                    <div className="cart-item-count">
                        {totalQuantity} Items
                    </div>

                </div>

                <div className="discount-cart-layout">

                    {/* Cart Products */}
                    <div className="discount-cart-products">

                        {cartItems.map((item) => {
                            const product = item.product;
                            const quantity = Number(item.quantity || 1);
                            const price = Number(product.discountPrice || 0);
                            const stock = Number(product.stockQuantity || 0);

                            const itemTotal = price * quantity;

                            return (
                                <div
                                    className="discount-cart-item"
                                    key={product._id}
                                >

                                    {/* Product Image */}
                                    <div
                                        className="discount-cart-image"
                                        onClick={() =>
                                            onProductClick &&
                                            onProductClick(product)
                                        }
                                    >
                                        {product.image ? (
                                            <img
                                                src={product.image}
                                                alt={product.name}
                                            />
                                        ) : (
                                            <div className="no-image">
                                                No Image
                                            </div>
                                        )}
                                    </div>

                                    {/* Product Details */}
                                    <div className="discount-cart-info">

                                        <span className="product-category">
                                            {product.category}
                                        </span>

                                        <h2
                                            onClick={() =>
                                                onProductClick &&
                                                onProductClick(product)
                                            }
                                            style={{ cursor: "pointer" }}
                                        >
                                            {product.name}
                                        </h2>

                                        <div className="cart-product-price">
                                            <strong>
                                                ৳{price.toLocaleString("en-BD")}
                                            </strong>

                                            {product.price && (
                                                <span className="original-price">
                                                    ৳{Number(
                                                        product.price
                                                    ).toLocaleString("en-BD")}
                                                </span>
                                            )}
                                        </div>

                                        <p className="cart-stock-info">
                                            Available Stock: {stock}
                                        </p>

                                        {/* Quantity */}
                                        <div className="discount-cart-quantity">

                                            <button
                                                type="button"
                                                disabled={quantity <= 1}
                                                onClick={() =>
                                                    onUpdateQuantity(
                                                        product._id,
                                                        quantity - 1
                                                    )
                                                }
                                            >
                                                −
                                            </button>

                                            <span>{quantity}</span>

                                            <button
                                                type="button"
                                                disabled={quantity >= stock}
                                                onClick={() =>
                                                    onUpdateQuantity(
                                                        product._id,
                                                        quantity + 1
                                                    )
                                                }
                                            >
                                                +
                                            </button>

                                        </div>

                                        <p className="cart-item-total">
                                            Item Total:{" "}
                                            <strong>
                                                ৳{itemTotal.toLocaleString("en-BD")}
                                            </strong>
                                        </p>

                                    </div>

                                    {/* Remove Button */}
                                    <button
                                        type="button"
                                        className="discount-cart-remove"
                                        onClick={() =>
                                            onRemove(product._id)
                                        }
                                        title="Remove product"
                                    >
                                        ✕ Remove
                                    </button>

                                </div>
                            );
                        })}

                    </div>

                    {/* Cart Summary */}
                    <div className="discount-cart-summary">

                        <h2>Order Summary</h2>

                        <div className="cart-summary-row">
                            <span>Total Products</span>
                            <strong>{totalQuantity}</strong>
                        </div>

                        <div className="cart-summary-row">
                            <span>Subtotal</span>

                            <strong>
                                ৳{subtotal.toLocaleString("en-BD")}
                            </strong>
                        </div>

                        <div className="cart-summary-row">
                            <span>Delivery Charge</span>

                            <strong>
                                ৳{DELIVERY_CHARGE}
                            </strong>
                        </div>

                        <div className="cart-summary-divider" />

                        <div className="cart-summary-total">
                            <span>Total Amount</span>

                            <strong>
                                ৳{total.toLocaleString("en-BD")}
                            </strong>
                        </div>

                        <button
                            type="button"
                            className="cart-checkout-btn"
                            onClick={onCheckout}
                        >
                            Proceed to Checkout →
                        </button>

                        <p className="cart-summary-note">
                            Delivery charge is calculated once for your entire order.
                        </p>

                    </div>

                </div>

            </div>
        </section>
    );
}

export default DiscountCart;
