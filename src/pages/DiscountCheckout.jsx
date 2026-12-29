
import React, { useState } from "react";
import { toast } from "react-toastify";

const API_URL = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "");

const DELIVERY_CHARGE = 60;

function DiscountCheckout({
    cartItems = [],
    product,
    onBack,
    onPlaceOrder,
}) {
    const [paymentMethod, setPaymentMethod] = useState("COD");

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        senderNumber: "",
        transactionId: "",
        verificationCode: "",
    });

    const [otpSent, setOtpSent] = useState(false);
    const [otpVerified, setOtpVerified] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);

    // Support both cart checkout and single-product Buy Now
    const checkoutItems = cartItems.length > 0
        ? cartItems
        : product
            ? [{ product, quantity: 1 }]
            : [];

    const validItems = checkoutItems.filter(
        (item) => item.product && item.product._id
    );

    const subtotal = validItems.reduce((sum, item) => {
        const price = Number(item.product.discountPrice || 0);
        const quantity = Number(item.quantity || 1);

        return sum + price * quantity;
    }, 0);

    const total = subtotal + DELIVERY_CHARGE;

    const isManualPayment =
        paymentMethod === "BKASH" || paymentMethod === "NAGAD";

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (name === "email") {
            setOtpSent(false);
            setOtpVerified(false);

            setFormData((prev) => ({
                ...prev,
                verificationCode: "",
            }));
        }

        if (
            name === "senderNumber" ||
            name === "transactionId"
        ) {
            setOtpVerified(false);
        }
    };

    const normalizePhone = (value) => {
        let phone = value.replace(/[\s-]/g, "");

        if (phone.startsWith("+880")) {
            phone = "0" + phone.slice(4);
        } else if (phone.startsWith("880")) {
            phone = "0" + phone.slice(3);
        }

        return phone;
    };

    const validateCustomerPhone = () => {
        const phone = normalizePhone(formData.phone);

        if (!/^01[3-9]\d{8}$/.test(phone)) {
            toast.error("Please enter a valid mobile number.");
            return null;
        }

        return phone;
    };

    // Send OTP
    const handleSendOtp = async () => {
        const email = formData.email.trim().toLowerCase();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            toast.error("Please enter a valid email address.");
            return;
        }

        if (!formData.senderNumber.trim()) {
            toast.error("Please enter your payment number.");
            return;
        }

        if (!formData.transactionId.trim()) {
            toast.error("Please enter your transaction ID.");
            return;
        }

        setSendingOtp(true);

        try {
            const response = await fetch(
                `${API_URL}/api/email-otp/send`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ email }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to send OTP.");
            }

            setOtpSent(true);
            setOtpVerified(false);

            setFormData((prev) => ({
                ...prev,
                verificationCode: "",
            }));

            toast.success("Verification code sent to your email!");

        } catch (error) {
            toast.error(error.message || "Could not send verification code.");
        } finally {
            setSendingOtp(false);
        }
    };

    // Verify OTP
    const verifyOtp = async () => {
        const response = await fetch(
            `${API_URL}/api/email-otp/verify`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: formData.email.trim().toLowerCase(),
                    otp: formData.verificationCode.trim(),
                }),
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "OTP verification failed.");
        }

        setOtpVerified(true);
        return true;
    };

    // Place Order
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (validItems.length === 0) {
            toast.error("No products available for checkout.");
            return;
        }

        const phone = validateCustomerPhone();

        if (!phone) return;

        if (isManualPayment) {
            if (!otpSent) {
                toast.error("Please send the email verification code first.");
                return;
            }

            if (!/^\d{6}$/.test(formData.verificationCode.trim())) {
                toast.error("Please enter a valid 6-digit verification code.");
                return;
            }
        }

        setPlacingOrder(true);

        try {
            if (isManualPayment && !otpVerified) {
                await verifyOtp();
            }

            const orderData = {
                items: validItems.map((item) => ({
                    productId: item.product._id,
                    quantity: Number(item.quantity || 1),
                })),

                paymentMethod,

                customer: {
                    name: formData.name.trim(),
                    email: formData.email.trim().toLowerCase(),
                    phone,
                    address: formData.address.trim(),
                },

                manualPayment: isManualPayment
                    ? {
                        senderNumber: formData.senderNumber.trim(),
                        transactionId: formData.transactionId.trim(),
                    }
                    : null,
            };

            await onPlaceOrder(orderData);

        } catch (error) {
            toast.error(error.message || "Could not place order.");
        } finally {
            setPlacingOrder(false);
        }
    };

    if (validItems.length === 0) {
        return (
            <div className="discount-checkout-page">
                <div className="checkout-container">
                    <h2>No products available for checkout.</h2>

                    <button
                        type="button"
                        className="checkout-back-btn"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <section className="discount-checkout-page">
            <div className="checkout-container">

                <button
                    type="button"
                    className="checkout-back-btn"
                    onClick={onBack}
                >
                    ← Back
                </button>

                <h1 className="checkout-heading">Checkout</h1>

                <p className="checkout-subheading">
                    Complete your information to place your order.
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="checkout-layout">

                        <div className="checkout-left">

                            {/* Customer Information */}
                            <div className="checkout-card">
                                <h2>Customer Information</h2>

                                <div className="checkout-field">
                                    <label>Full Name</label>
                                    <input
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Enter your full name"
                                        required
                                    />
                                </div>

                                <div className="checkout-field">
                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="Enter your email"
                                        required
                                    />
                                </div>

                                <div className="checkout-field">
                                    <label>Phone Number</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="01XXXXXXXXX"
                                        inputMode="tel"
                                        maxLength={14}
                                        required
                                    />
                                </div>

                                <div className="checkout-field">
                                    <label>Delivery Address</label>
                                    <textarea
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        placeholder="Enter your complete delivery address"
                                        rows="3"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Payment Methods */}
                            <div className="checkout-card">
                                <h2>Payment Method</h2>

                                <div className="payment-options">
                                    {[
                                        ["COD", "Cash on Delivery"],
                                        ["SSLCOMMERZ", "Online Payment (SSLCommerz Demo)"],
                                        ["BKASH", "bKash (01796047492)"],
                                        ["NAGAD", "Nagad (01796047492)"],
                                    ].map(([value, label]) => (
                                        <label
                                            key={value}
                                            className={`payment-option ${paymentMethod === value ? "selected" : ""
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                value={value}
                                                checked={paymentMethod === value}
                                                onChange={(e) => {
                                                    setPaymentMethod(e.target.value);
                                                    setOtpSent(false);
                                                    setOtpVerified(false);

                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        verificationCode: "",
                                                    }));
                                                }}
                                            />

                                            <span>{label}</span>
                                        </label>
                                    ))}
                                </div>

                                {/* Manual Payment */}
                                {isManualPayment && (
                                    <div className="manual-payment-section">

                                        <h3>
                                            {paymentMethod === "BKASH"
                                                ? "bKash"
                                                : "Nagad"} Payment Details
                                        </h3>

                                        <p>
                                            Complete your payment and enter your transaction details.
                                        </p>

                                        <div className="checkout-field">
                                            <label>Your Payment Number</label>

                                            <input
                                                name="senderNumber"
                                                value={formData.senderNumber}
                                                onChange={handleChange}
                                                placeholder="017XXXXXXXX"
                                                required
                                            />
                                        </div>

                                        <div className="checkout-field">
                                            <label>Transaction ID</label>

                                            <input
                                                name="transactionId"
                                                value={formData.transactionId}
                                                onChange={handleChange}
                                                placeholder="Enter Transaction ID"
                                                required
                                            />
                                        </div>

                                        <div className="checkout-field">
                                            <label>Email Verification</label>

                                            <p>
                                                Verification code will be sent to your checkout email.
                                            </p>

                                            <button
                                                type="button"
                                                className="place-order-btn"
                                                onClick={handleSendOtp}
                                                disabled={sendingOtp}
                                            >
                                                {sendingOtp
                                                    ? "Sending..."
                                                    : otpSent
                                                        ? "Resend Verification Code"
                                                        : "Send Verification Code"}
                                            </button>
                                        </div>

                                        {otpSent && (
                                            <div className="checkout-field">
                                                <label>
                                                    Enter 6-digit Verification Code
                                                </label>

                                                <input
                                                    type="text"
                                                    name="verificationCode"
                                                    value={formData.verificationCode}
                                                    onChange={handleChange}
                                                    placeholder="Enter 6-digit OTP"
                                                    disabled={otpVerified}
                                                />

                                                {otpVerified && (
                                                    <p style={{ color: "green" }}>
                                                        Email verified successfully.
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Order Summary */}
                        <div className="checkout-right">
                            <div className="checkout-card order-summary">

                                <h2>Order Summary</h2>

                                {validItems.map((item) => {
                                    const currentProduct = item.product;
                                    const quantity = Number(item.quantity || 1);
                                    const price = Number(
                                        currentProduct.discountPrice || 0
                                    );

                                    return (
                                        <div
                                            className="checkout-product"
                                            key={currentProduct._id}
                                        >
                                            {currentProduct.image ? (
                                                <img
                                                    src={currentProduct.image}
                                                    alt={currentProduct.name}
                                                />
                                            ) : (
                                                <div className="no-image">
                                                    No Image
                                                </div>
                                            )}

                                            <div>
                                                <h3>{currentProduct.name}</h3>

                                                <p>
                                                    Discount Product
                                                </p>

                                                <p>
                                                    Quantity: {quantity}
                                                </p>

                                                <strong>
                                                    ৳{price.toLocaleString("en-BD")} × {quantity}
                                                </strong>

                                                <p>
                                                    Total: ৳{(
                                                        price * quantity
                                                    ).toLocaleString("en-BD")}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}

                                <div className="checkout-total-row">
                                    <span>Total Products</span>
                                    <span>{validItems.reduce(
                                        (sum, item) =>
                                            sum + Number(item.quantity || 1),
                                        0
                                    )}</span>
                                </div>

                                <div className="checkout-total-row">
                                    <span>Subtotal</span>
                                    <span>
                                        ৳{subtotal.toLocaleString("en-BD")}
                                    </span>
                                </div>

                                <div className="checkout-total-row">
                                    <span>Delivery Charge</span>
                                    <span>৳{DELIVERY_CHARGE}</span>
                                </div>

                                <div className="checkout-grand-total">
                                    <strong>Total Amount</strong>

                                    <strong>
                                        ৳{total.toLocaleString("en-BD")}
                                    </strong>
                                </div>

                                <button
                                    type="submit"
                                    className="place-order-btn"
                                    disabled={
                                        placingOrder ||
                                        (isManualPayment && !otpSent)
                                    }
                                >
                                    {placingOrder
                                        ? "Processing..."
                                        : "Place Order"}
                                </button>

                                <p className="checkout-note">
                                    Your order will be processed after payment verification.
                                </p>

                            </div>
                        </div>

                    </div>
                </form>
            </div>
        </section>
    );
}

export default DiscountCheckout;
