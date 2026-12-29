
import { useEffect, useState } from "react";

import {
    Heart,
    Plus,
    Package,
    ClipboardList,
    Clock,
    RefreshCw,
    CheckCircle,
    XCircle,
    LogOut,
    TrendingUp,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

const API = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "") + "/api";

function DynamicDashboard({
    onAddProduct,
    onAddDiscountProduct,
    onViewProducts,
    onViewDonations,
    onViewMyRequests,
    onCreateDonation,
    onLogout,
}) {
    const [user, setUser] = useState(null);

    const [selectedType, setSelectedType] = useState("");
    const [showCreateOptions, setShowCreateOptions] = useState(false);

    // DROPDOWN STATES
    const [showMyProducts, setShowMyProducts] = useState(false);
    const [showCustomerOrders, setShowCustomerOrders] = useState(false);
    const [showSecondHandOrders, setShowSecondHandOrders] = useState(false);

    // DONOR STATES
    const [donations, setDonations] = useState([]);
    const [loadingDonations, setLoadingDonations] = useState(false);

    // CUSTOMER ORDER HISTORY
    const [myOrders, setMyOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [orderError, setOrderError] = useState("");

    // SELLER PRODUCT STATES
    const [myProducts, setMyProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [productError, setProductError] = useState("");
    const [stockInputs, setStockInputs] = useState({});

    // SELLER ORDER STATES
    const [verifyingPayment, setVerifyingPayment] = useState("");
    const [sellerOrders, setSellerOrders] = useState([]);
    const [loadingSellerOrders, setLoadingSellerOrders] = useState(false);
    const [sellerOrderError, setSellerOrderError] = useState("");
    const [updatingItem, setUpdatingItem] = useState("");
    const [processingSecondHandOrder, setProcessingSecondHandOrder] = useState("");

    const [showVerifyPopup, setShowVerifyPopup] = useState(false);
    const [selectedVerifyOrder, setSelectedVerifyOrder] = useState(null);

    // SELLER ANALYTICS STATES
    const [sellerAnalytics, setSellerAnalytics] = useState({
        summary: {
            totalSales: 0,
            totalItemsSold: 0,
            totalOrders: 0,
        },
        monthly: [],
        yearly: [],
    });

    const [loadingAnalytics, setLoadingAnalytics] = useState(false);
    const [analyticsError, setAnalyticsError] = useState("");

    // COMMON STATES
    const [processing, setProcessing] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // LOAD LOGGED-IN USER
    useEffect(() => {
        try {
            const savedUser = localStorage.getItem("user");

            if (savedUser) {
                setUser(JSON.parse(savedUser));
            }
        } catch (err) {
            console.error("Could not read saved user:", err);
        }
    }, []);

    // USER ROLES AND PERMISSIONS
    const permissions = user?.permissions || [];

    const userRoles = (user?.roles || []).map((role) =>
        (
            typeof role === "string"
                ? role
                : role?.name || ""
        ).toLowerCase()
    );

    const isDonor = userRoles.includes("donor");
    const isNGO = userRoles.some((role) => role.includes("ngo"));
    const isSeller = userRoles.includes("seller");

    const canViewProducts = permissions.includes("product.view");
    const canCreateProducts = permissions.includes("product.create");
    const canCreateDiscounts = permissions.includes("discount.create");
    const canViewDonations = permissions.includes("donation.view");
    const canCreateDonations = permissions.includes("donation.create");

    const canCreateItems =
        canCreateProducts ||
        canCreateDiscounts ||
        canCreateDonations;

    // =====================================
    // DONOR: LOAD DONATIONS
    // =====================================
    const getDonations = async () => {
        setLoadingDonations(true);
        setError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(`${API}/donations/my`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load donations."
                );
            }

            const list = Array.isArray(data)
                ? data
                : Array.isArray(data.donations)
                    ? data.donations
                    : Array.isArray(data.data)
                        ? data.data
                        : [];

            setDonations(list);
        } catch (err) {
            setError(err.message || "Server connection failed.");
        } finally {
            setLoadingDonations(false);
        }
    };

    // =====================================
    // CUSTOMER: LOAD MY ORDER HISTORY
    // =====================================
    const getMyOrders = async () => {
        setLoadingOrders(true);
        setOrderError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(`${API}/orders/my-orders`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load order history."
                );
            }

            setMyOrders(
                Array.isArray(data.orders) ? data.orders : []
            );
        } catch (err) {
            setOrderError(err.message || "Failed to load orders.");
        } finally {
            setLoadingOrders(false);
        }
    };

    // =====================================
    // SELLER: LOAD MY PRODUCTS
    // =====================================
    const getMyProducts = async () => {
        setLoadingProducts(true);
        setProductError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/products/my-products`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load products."
                );
            }

            const products = Array.isArray(data.products)
                ? data.products
                : [];

            setMyProducts(products);

            const stockValues = {};

            products.forEach((product) => {
                stockValues[product._id] =
                    product.stockQuantity ?? 0;
            });

            setStockInputs(stockValues);
        } catch (err) {
            setProductError(err.message);
        } finally {
            setLoadingProducts(false);
        }
    };

    // =====================================
    // SELLER: UPDATE PRODUCT STOCK
    // =====================================
    const handleStockUpdate = async (productId) => {
        try {
            setProductError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const stockQuantity = Number(stockInputs[productId]);

            if (
                !Number.isInteger(stockQuantity) ||
                stockQuantity < 0
            ) {
                throw new Error(
                    "Please enter a valid stock quantity."
                );
            }

            const response = await fetch(
                `${API}/products/${productId}/stock`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ stockQuantity }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Stock update failed."
                );
            }

            setMessage("Stock updated successfully!");
            await getMyProducts();
        } catch (err) {
            setProductError(err.message);
        }
    };

    // =====================================
    // SELLER: ARCHIVE PRODUCT
    // =====================================
    const handleDeleteProduct = async (productId) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to archive this product?"
        );

        if (!confirmDelete) return;

        try {
            setProductError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/products/${productId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Archive failed."
                );
            }

            setMessage("Product archived successfully!");
            await getMyProducts();
        } catch (err) {
            setProductError(err.message);
        }
    };

    // =====================================
    // SELLER: LOAD CUSTOMER ORDERS
    // =====================================
    const getSellerOrders = async () => {
        setLoadingSellerOrders(true);
        setSellerOrderError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/seller-orders`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load customer orders."
                );
            }

            setSellerOrders(
                Array.isArray(data.orders) ? data.orders : []
            );
        } catch (err) {
            setSellerOrderError(err.message);
        } finally {
            setLoadingSellerOrders(false);
        }
    };

    // =====================================
    // SELLER: LOAD SALES ANALYTICS
    // =====================================
    const getSellerAnalytics = async () => {
        setLoadingAnalytics(true);
        setAnalyticsError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/seller-analytics`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load sales analytics."
                );
            }

            setSellerAnalytics({
                summary: data.summary || {
                    totalSales: 0,
                    totalItemsSold: 0,
                    totalOrders: 0,
                },
                monthly: Array.isArray(data.monthly)
                    ? data.monthly
                    : [],
                yearly: Array.isArray(data.yearly)
                    ? data.yearly
                    : [],
            });
        } catch (err) {
            setAnalyticsError(err.message);
        } finally {
            setLoadingAnalytics(false);
        }
    };

    // =====================================
    // SELLER: VERIFY MANUAL PAYMENT
    // =====================================
    const handleVerifyPayment = async () => {
        if (!selectedVerifyOrder) return;

        const orderId = selectedVerifyOrder;

        try {
            setVerifyingPayment(orderId);
            setSellerOrderError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/${orderId}/verify-manual-payment`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Payment verification failed."
                );
            }

            setMessage("Payment verified successfully!");
            setShowVerifyPopup(false);
            setSelectedVerifyOrder(null);

            await Promise.all([
                getSellerOrders(),
                getSellerAnalytics(),
            ]);
        } catch (err) {
            setSellerOrderError(err.message);
        } finally {
            setVerifyingPayment("");
        }
    };

    // =====================================
    // SELLER: UPDATE REGULAR ORDER STATUS
    // =====================================
    const handleSellerOrderStatus = async (
        orderId,
        itemId,
        status
    ) => {
        const updateKey = `${orderId}-${itemId}`;

        try {
            setUpdatingItem(updateKey);
            setSellerOrderError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/${orderId}/items/${itemId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ status }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update order status."
                );
            }

            setMessage("Order status updated successfully!");

            await Promise.all([
                getSellerOrders(),
                getSellerAnalytics(),
            ]);
        } catch (err) {
            setSellerOrderError(err.message);
        } finally {
            setUpdatingItem("");
        }
    };

    // =====================================
    // SELLER: ACCEPT OR REJECT SECOND-HAND
    // =====================================
    const handleSecondHandOrderAction = async (
        orderId,
        action
    ) => {
        const actionText = action === "accept" ? "accept" : "reject";

        const confirmed = window.confirm(
            `Are you sure you want to ${actionText} this second-hand order request?`
        );

        if (!confirmed) return;

        try {
            setProcessingSecondHandOrder(orderId);
            setSellerOrderError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/${orderId}/second-hand/${action}`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    `Failed to ${actionText} second-hand order.`
                );
            }

            setMessage(
                data.message ||
                `Second-hand order ${actionText}ed successfully!`
            );

            await Promise.all([
                getSellerOrders(),
                getMyProducts(),
                getSellerAnalytics(),
            ]);
        } catch (err) {
            setSellerOrderError(err.message);
        } finally {
            setProcessingSecondHandOrder("");
        }
    };

    // =====================================
    // SELLER: MARK SECOND-HAND PAYMENT PAID
    // =====================================
    const handleSecondHandPaymentPaid = async (orderId) => {
        const confirmed = window.confirm(
            "Have you received the full payment from the customer?"
        );

        if (!confirmed) return;

        try {
            setProcessingSecondHandOrder(orderId);
            setSellerOrderError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/${orderId}/second-hand/payment-paid`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update payment."
                );
            }

            setMessage("Payment marked as paid successfully!");

            await Promise.all([
                getSellerOrders(),
                getSellerAnalytics(),
            ]);
        } catch (err) {
            setSellerOrderError(err.message);
        } finally {
            setProcessingSecondHandOrder("");
        }
    };

    // =====================================
    // LOAD DASHBOARD DATA
    // =====================================
    useEffect(() => {
        if (!user) return;

        if (isSeller) {
            getMyProducts();
            getSellerOrders();
            getSellerAnalytics();
        } else {
            getMyOrders();
        }

        if (isDonor) {
            getDonations();
        }
    }, [user]);

    // =====================================
    // DONOR: ACCEPT OR REJECT NGO REQUEST
    // =====================================
    const handleRequest = async (
        donationId,
        requestId,
        action
    ) => {
        try {
            setProcessing(requestId);
            setMessage("");
            setError("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/donations/${donationId}/requests/${requestId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ action }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not update request."
                );
            }

            setMessage(
                data.message ||
                `Request ${action.toLowerCase()} successfully.`
            );

            await getDonations();
        } catch (err) {
            setError(
                err.message || "Failed to update request."
            );
        } finally {
            setProcessing("");
        }
    };

    // =====================================
    // CREATE NEW ITEM
    // =====================================
    const handleContinue = () => {
        if (
            selectedType === "sell" &&
            canCreateProducts
        ) {
            onAddProduct?.();
        } else if (
            selectedType === "discount" &&
            canCreateDiscounts
        ) {
            onAddDiscountProduct?.();
        } else if (
            selectedType === "donate" &&
            canCreateDonations
        ) {
            onCreateDonation?.();
        }

        setSelectedType("");
        setShowCreateOptions(false);
    };

    // =====================================
    // LOGOUT
    // =====================================
    const handleLogout = () => {
        if (onLogout) {
            onLogout();
        } else {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.reload();
        }
    };

    if (!user) {
        return (
            <div className="empty-dashboard">
                Loading dashboard...
            </div>
        );
    }

    // =====================================
    // DONATION CALCULATIONS
    // =====================================
    const totalDonations = donations.length;

    const activeDonations = donations.filter(
        (donation) => donation.status === "Available"
    ).length;

    const completedDonations = donations.filter(
        (donation) => donation.status === "Donated"
    ).length;

    const totalRequests = donations.reduce(
        (total, donation) =>
            total + (donation.requests?.length || 0),
        0
    );

    const donationHistory = donations.filter(
        (donation) => donation.status === "Donated"
    );

    const formatMoney = (amount) =>
        `৳${Number(amount || 0).toLocaleString("en-BD")}`;

    const statusSteps = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
    ];

    // SELLER ORDER FILTERS
    const regularSellerOrders = sellerOrders.filter(
        (order) => order.orderType !== "SECOND_HAND"
    );

    const secondHandSellerOrders = sellerOrders.filter(
        (order) => order.orderType === "SECOND_HAND"
    );

    return (
        <div className="dashboard-container">
            <div className="dashboard-main">

                {/* DASHBOARD HEADER */}
                <div className="dashboard-topbar">
                    <div>
                        <h1>My Dashboard</h1>
                        <p>Welcome back, {user.name}!</p>
                    </div>

                    <div className="dashboard-profile">
                        <div className="profile-avatar">
                            {user.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <strong>{user.name}</strong>

                            <small>
                                {isDonor
                                    ? "ShareMart Donor"
                                    : isNGO
                                        ? "ShareMart NGO"
                                        : isSeller
                                            ? "ShareMart Seller"
                                            : "ShareMart User"}
                            </small>
                        </div>

                        <button
                            type="button"
                            className="sidebar-item"
                            onClick={handleLogout}
                        >
                            <LogOut size={17} />
                            Logout
                        </button>
                    </div>
                </div>

                {/* WELCOME SECTION */}
                <div className="dashboard-welcome">
                    <div>
                        <h2>Welcome to ShareMart!</h2>
                        <p>
                            Your dashboard is based on the roles and
                            permissions assigned to your account.
                        </p>
                    </div>
                </div>

                {/* ================================= */}
                {/* CUSTOMER: MY ORDER HISTORY */}
                {/* ================================= */}
                {!isSeller && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>My Order History</h2>
                                <p>
                                    Track your purchases and order status.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={getMyOrders}
                                disabled={loadingOrders}
                            >
                                <RefreshCw size={16} />
                                {loadingOrders ? "Loading..." : "Refresh"}
                            </button>
                        </div>

                        {loadingOrders ? (
                            <p>Loading your orders...</p>
                        ) : orderError ? (
                            <p className="error-message">
                                {orderError}
                            </p>
                        ) : myOrders.length === 0 ? (
                            <div className="empty-state">
                                <Package size={35} />
                                <h3>No Orders Yet</h3>
                                <p>
                                    You haven't placed any orders yet.
                                </p>
                            </div>
                        ) : (
                            <div className="orders-list">
                                {myOrders.map((order) => (
                                    <div
                                        className="order-card"
                                        key={order._id}
                                    >
                                        <div className="order-card-header">
                                            <div>
                                                <h3>
                                                    Order #{order.orderNumber}
                                                </h3>
                                                <p>
                                                    {new Date(
                                                        order.createdAt
                                                    ).toLocaleDateString()}
                                                </p>
                                            </div>

                                            <span className="order-status">
                                                {order.overallStatus}
                                            </span>
                                        </div>

                                        <div className="order-items">
                                            {order.items?.map((item, index) => (
                                                <div
                                                    className="order-item"
                                                    key={item._id || index}
                                                >
                                                    <div className="order-item-info">
                                                        {item.productImage && (
                                                            <img
                                                                src={item.productImage}
                                                                alt={item.productName}
                                                            />
                                                        )}

                                                        <div>
                                                            <h4>{item.productName}</h4>
                                                            <p>Quantity: {item.quantity}</p>
                                                            <p>
                                                                {formatMoney(item.unitPrice)} × {item.quantity}
                                                            </p>
                                                            <p>Item Status: {item.status}</p>
                                                        </div>
                                                    </div>

                                                    <strong>
                                                        {formatMoney(item.subtotal)}
                                                    </strong>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="order-card-footer">
                                            <div>
                                                <p>Payment: {order.paymentMethod}</p>
                                                <p>Payment Status: {order.paymentStatus}</p>
                                                <p>
                                                    Delivery Charge: {formatMoney(order.deliveryCharge)}
                                                </p>
                                            </div>

                                            <h3>
                                                Total: {formatMoney(order.totalAmount)}
                                            </h3>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ================================= */}
                {/* SELLER: MY PRODUCTS DROPDOWN */}
                {/* ================================= */}
                {isSeller && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>My Products</h2>
                                <p>
                                    Manage your products and available stock.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    const nextState = !showMyProducts;
                                    setShowMyProducts(nextState);

                                    if (nextState) {
                                        getMyProducts();
                                    }
                                }}
                            >
                                {showMyProducts ? (
                                    <>
                                        <ChevronUp size={17} />
                                        Hide Products
                                    </>
                                ) : (
                                    <>
                                        <ChevronDown size={17} />
                                        View Products ({myProducts.length})
                                    </>
                                )}
                            </button>
                        </div>

                        {showMyProducts && (
                            <>
                                <div style={{ marginBottom: "15px" }}>
                                    <button
                                        type="button"
                                        onClick={getMyProducts}
                                        disabled={loadingProducts}
                                    >
                                        <RefreshCw size={16} />
                                        {loadingProducts ? "Loading..." : "Refresh"}
                                    </button>
                                </div>

                                {message && (
                                    <div className="dashboard-api-message">
                                        {message}
                                    </div>
                                )}

                                {productError && (
                                    <div className="dashboard-api-error">
                                        {productError}
                                    </div>
                                )}

                                {loadingProducts ? (
                                    <p>Loading products...</p>
                                ) : myProducts.length === 0 ? (
                                    <div className="empty-dashboard">
                                        <Package size={40} />
                                        <h3>No products added yet</h3>
                                        <p>
                                            Your products will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="donation-list">
                                        {myProducts.map((product) => (
                                            <div
                                                className="dashboard-card"
                                                key={product._id}
                                                style={{
                                                    display: "block",
                                                    width: "100%",
                                                    marginBottom: "16px",
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        gap: "15px",
                                                        alignItems: "center",
                                                        flexWrap: "wrap",
                                                    }}
                                                >
                                                    {product.image && (
                                                        <img
                                                            src={product.image}
                                                            alt={product.name}
                                                            style={{
                                                                width: "100px",
                                                                height: "100px",
                                                                objectFit: "cover",
                                                                borderRadius: "10px",
                                                            }}
                                                        />
                                                    )}

                                                    <div>
                                                        <h3>{product.name}</h3>
                                                        <p>
                                                            Price: {formatMoney(product.price)}
                                                        </p>
                                                        <p>
                                                            Category: {product.category}
                                                        </p>
                                                        <p>
                                                            Approval: <strong>{product.status}</strong>
                                                        </p>
                                                        <p>
                                                            Available Stock:{" "}
                                                            <strong>
                                                                {product.stockQuantity ?? 0}
                                                            </strong>
                                                        </p>
                                                        <p>
                                                            {(product.stockQuantity ?? 0) > 0
                                                                ? "In Stock"
                                                                : "Stock Out"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div
                                                    style={{
                                                        display: "flex",
                                                        gap: "10px",
                                                        flexWrap: "wrap",
                                                        marginTop: "15px",
                                                    }}
                                                >
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={
                                                            stockInputs[product._id] ?? 0
                                                        }
                                                        onChange={(e) =>
                                                            setStockInputs((prev) => ({
                                                                ...prev,
                                                                [product._id]: e.target.value,
                                                            }))
                                                        }
                                                        style={{
                                                            padding: "10px",
                                                            width: "130px",
                                                            border: "1px solid #ddd",
                                                            borderRadius: "6px",
                                                        }}
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleStockUpdate(product._id)
                                                        }
                                                    >
                                                        Update Stock
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDeleteProduct(product._id)
                                                        }
                                                        style={{
                                                            background: "#dc2626",
                                                            color: "white",
                                                        }}
                                                    >
                                                        Archive Product
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* ================================= */}
                {/* SELLER: CUSTOMER ORDERS DROPDOWN */}
                {/* ================================= */}
                {isSeller && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>Customer Orders</h2>
                                <p>
                                    View and manage your regular product orders.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    const nextState = !showCustomerOrders;
                                    setShowCustomerOrders(nextState);

                                    if (nextState) {
                                        getSellerOrders();
                                    }
                                }}
                            >
                                {showCustomerOrders ? (
                                    <>
                                        <ChevronUp size={17} />
                                        Hide Orders
                                    </>
                                ) : (
                                    <>
                                        <ChevronDown size={17} />
                                        View Orders ({regularSellerOrders.length})
                                    </>
                                )}
                            </button>
                        </div>

                        {showCustomerOrders && (
                            <>
                                <div style={{ marginBottom: "15px" }}>
                                    <button
                                        type="button"
                                        onClick={getSellerOrders}
                                        disabled={loadingSellerOrders}
                                    >
                                        <RefreshCw size={16} />
                                        {loadingSellerOrders ? "Loading..." : "Refresh"}
                                    </button>
                                </div>

                                {message && (
                                    <div className="dashboard-api-message">
                                        {message}
                                    </div>
                                )}

                                {sellerOrderError && (
                                    <div className="dashboard-api-error">
                                        {sellerOrderError}
                                    </div>
                                )}

                                {loadingSellerOrders ? (
                                    <p>Loading customer orders...</p>
                                ) : regularSellerOrders.length === 0 ? (
                                    <div className="empty-state">
                                        <Package size={35} />
                                        <h3>No Customer Orders Yet</h3>
                                        <p>
                                            Your regular customer orders will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    regularSellerOrders.map((order) => (
                                        <div
                                            className="order-card"
                                            key={order._id}
                                            style={{
                                                background: "#faf8f6",
                                                border: "1px solid #e7e1dc",
                                                borderRadius: "14px",
                                                padding: "20px",
                                                marginBottom: "24px",
                                                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                                            }}
                                        >
                                            <div className="order-card-header">
                                                <div>
                                                    <h3>
                                                        Order #{order.orderNumber}
                                                    </h3>
                                                    <p>
                                                        {new Date(
                                                            order.createdAt
                                                        ).toLocaleDateString()}
                                                    </p>
                                                </div>

                                                <span className="order-status">
                                                    {order.overallStatus}
                                                </span>
                                            </div>

                                            {/* CUSTOMER INFORMATION */}
                                            <div
                                                style={{
                                                    background: "#ffffff",
                                                    padding: "15px",
                                                    borderRadius: "10px",
                                                    margin: "15px 0",
                                                    border: "1px solid #eee",
                                                }}
                                            >
                                                <h4>Customer Information</h4>
                                                <p>Name: {order.customer?.name || "N/A"}</p>
                                                <p>Email: {order.customer?.email || "N/A"}</p>
                                                <p>Phone: {order.customer?.phone || "N/A"}</p>
                                                <p>Address: {order.customer?.address || "N/A"}</p>
                                                <p>Payment: {order.paymentMethod}</p>
                                                <p>Payment Status: {order.paymentStatus}</p>

                                                {["BKASH", "NAGAD"].includes(order.paymentMethod) && (
                                                    <div
                                                        style={{
                                                            marginTop: "15px",
                                                            padding: "15px",
                                                            background: "#fff7ed",
                                                            border: "1px solid #fed7aa",
                                                            borderRadius: "10px",
                                                        }}
                                                    >
                                                        <h4>Manual Payment Details</h4>

                                                        <p>
                                                            Payment Method: {order.paymentMethod}
                                                        </p>

                                                        <p>
                                                            Sender Number:{" "}
                                                            {order.manualPayment?.senderNumber || "N/A"}
                                                        </p>

                                                        <p>
                                                            Transaction ID:{" "}
                                                            {order.manualPayment?.transactionId || "N/A"}
                                                        </p>

                                                        <p>
                                                            Amount to Receive:{" "}
                                                            {formatMoney(order.totalAmount)}
                                                        </p>

                                                        <p>
                                                            Verification Status:{" "}
                                                            <strong>
                                                                {order.manualPayment?.verified
                                                                    ? "Verified"
                                                                    : "Pending Verification"}
                                                            </strong>
                                                        </p>

                                                        {order.paymentStatus === "Pending" && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedVerifyOrder(order._id);
                                                                    setShowVerifyPopup(true);
                                                                }}
                                                                disabled={
                                                                    verifyingPayment === order._id
                                                                }
                                                                style={{
                                                                    padding: "10px 20px",
                                                                    backgroundColor: "#7c3aed",
                                                                    color: "#ffffff",
                                                                    border: "none",
                                                                    borderRadius: "8px",
                                                                    fontSize: "14px",
                                                                    fontWeight: "600",
                                                                    cursor: "pointer",
                                                                    opacity:
                                                                        verifyingPayment === order._id
                                                                            ? 0.5
                                                                            : 1,
                                                                }}
                                                            >
                                                                {verifyingPayment === order._id
                                                                    ? "Verifying..."
                                                                    : "✓ Verify Payment"}
                                                            </button>
                                                        )}

                                                        {order.paymentStatus === "Paid" && (
                                                            <strong style={{ color: "#15803d" }}>
                                                                ✓ Payment Verified
                                                            </strong>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* ORDER PRODUCTS */}
                                            <div className="seller-order-products">
                                                {order.items?.map((item) => {
                                                    const updateKey =
                                                        `${order._id}-${item._id}`;

                                                    const currentIndex =
                                                        statusSteps.indexOf(item.status);

                                                    return (
                                                        <div
                                                            key={item._id}
                                                            className="seller-order-product"
                                                        >
                                                            <div className="seller-product-left">
                                                                {item.productImage ? (
                                                                    <img
                                                                        src={item.productImage}
                                                                        alt={item.productName}
                                                                    />
                                                                ) : (
                                                                    <div className="seller-no-image">
                                                                        No Image
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="seller-product-right">
                                                                <div className="seller-product-details">
                                                                    <h4>{item.productName}</h4>
                                                                    <p>Quantity: {item.quantity}</p>
                                                                    <p>
                                                                        Unit Price: {formatMoney(item.unitPrice)}
                                                                    </p>
                                                                    <p>
                                                                        Subtotal: {formatMoney(item.subtotal)}
                                                                    </p>
                                                                    <p>
                                                                        Current Status:
                                                                        <strong> {item.status}</strong>
                                                                    </p>
                                                                </div>

                                                                <div className="seller-status-update">
                                                                    <label>
                                                                        Update Order Status
                                                                    </label>

                                                                    {item.status === "Cancelled" ||
                                                                        item.status === "Delivered" ? (
                                                                        <strong className="seller-final-status">
                                                                            {item.status}
                                                                        </strong>
                                                                    ) : (
                                                                        <select
                                                                            value={item.status}
                                                                            disabled={
                                                                                updatingItem === updateKey
                                                                            }
                                                                            onChange={(e) =>
                                                                                handleSellerOrderStatus(
                                                                                    order._id,
                                                                                    item._id,
                                                                                    e.target.value
                                                                                )
                                                                            }
                                                                        >
                                                                            {statusSteps.map(
                                                                                (status, index) => (
                                                                                    <option
                                                                                        key={status}
                                                                                        value={status}
                                                                                        disabled={
                                                                                            index === 0 ||
                                                                                            index < currentIndex ||
                                                                                            index > currentIndex + 1
                                                                                        }
                                                                                    >
                                                                                        {status}
                                                                                    </option>
                                                                                )
                                                                            )}
                                                                        </select>
                                                                    )}

                                                                    {updatingItem === updateKey && (
                                                                        <small>Updating...</small>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="order-card-footer">
                                                <div>
                                                    <p>
                                                        Delivery Charge:{" "}
                                                        {formatMoney(order.deliveryCharge)}
                                                    </p>
                                                </div>

                                                <h3>
                                                    Total: {formatMoney(order.totalAmount)}
                                                </h3>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* ================================= */}
                {/* SELLER: SECOND-HAND ORDER REQUESTS */}
                {/* ================================= */}
                {isSeller && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>Second-Hand Order Requests</h2>
                                <p>
                                    Accept or reject direct order requests from customers.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    const nextState = !showSecondHandOrders;
                                    setShowSecondHandOrders(nextState);

                                    if (nextState) {
                                        getSellerOrders();
                                    }
                                }}
                            >
                                {showSecondHandOrders ? (
                                    <>
                                        <ChevronUp size={17} />
                                        Hide Requests
                                    </>
                                ) : (
                                    <>
                                        <ChevronDown size={17} />
                                        View Requests ({secondHandSellerOrders.length})
                                    </>
                                )}
                            </button>
                        </div>

                        {showSecondHandOrders && (
                            <>
                                <div style={{ marginBottom: "15px" }}>
                                    <button
                                        type="button"
                                        onClick={getSellerOrders}
                                        disabled={loadingSellerOrders}
                                    >
                                        <RefreshCw size={16} />
                                        {loadingSellerOrders ? "Loading..." : "Refresh"}
                                    </button>
                                </div>

                                {sellerOrderError && (
                                    <div className="dashboard-api-error">
                                        {sellerOrderError}
                                    </div>
                                )}

                                {loadingSellerOrders ? (
                                    <p>Loading second-hand requests...</p>
                                ) : secondHandSellerOrders.length === 0 ? (
                                    <div className="empty-state">
                                        <Package size={35} />
                                        <h3>No Second-Hand Requests Yet</h3>
                                        <p>
                                            New direct order requests will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    secondHandSellerOrders.map((order) => (
                                        <div
                                            className="order-card"
                                            key={order._id}
                                            style={{
                                                background: "#faf8f6",
                                                border: "1px solid #e7e1dc",
                                                borderRadius: "14px",
                                                padding: "20px",
                                                marginBottom: "24px",
                                            }}
                                        >
                                            {/* REQUEST HEADER */}
                                            <div className="order-card-header">
                                                <div>
                                                    <h3>
                                                        Request #{order.orderNumber}
                                                    </h3>
                                                    <p>
                                                        {new Date(
                                                            order.createdAt
                                                        ).toLocaleDateString()}
                                                    </p>
                                                </div>

                                                <span className="order-status">
                                                    {order.overallStatus}
                                                </span>
                                            </div>

                                            {/* CUSTOMER INFORMATION */}
                                            <div
                                                style={{
                                                    background: "#fff",
                                                    padding: "15px",
                                                    borderRadius: "10px",
                                                    margin: "15px 0",
                                                    border: "1px solid #eee",
                                                }}
                                            >
                                                <h4>Customer Information</h4>
                                                <p>
                                                    Name: {order.customer?.name || "N/A"}
                                                </p>
                                                <p>
                                                    Email: {order.customer?.email || "N/A"}
                                                </p>
                                                <p>
                                                    Phone: {order.customer?.phone || "N/A"}
                                                </p>
                                                <p>
                                                    Address: {order.customer?.address || "N/A"}
                                                </p>
                                                <p>
                                                    Payment Status: {order.paymentStatus}
                                                </p>
                                            </div>

                                            {/* REQUESTED PRODUCTS */}
                                            <div className="seller-order-products">
                                                {order.items?.map((item, index) => (
                                                    <div
                                                        key={item._id || index}
                                                        className="seller-order-product"
                                                    >
                                                        <div className="seller-product-left">
                                                            {item.productImage ? (
                                                                <img
                                                                    src={item.productImage}
                                                                    alt={item.productName}
                                                                />
                                                            ) : (
                                                                <div className="seller-no-image">
                                                                    No Image
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="seller-product-right">
                                                            <div className="seller-product-details">
                                                                <h4>{item.productName}</h4>
                                                                <p>
                                                                    Quantity: {item.quantity}
                                                                </p>
                                                                <p>
                                                                    Unit Price:{" "}
                                                                    {formatMoney(item.unitPrice)}
                                                                </p>
                                                                <p>
                                                                    Subtotal:{" "}
                                                                    {formatMoney(item.subtotal)}
                                                                </p>
                                                                <p>
                                                                    Item Status: {item.status}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* ORDER TOTAL */}
                                            <div className="order-card-footer">
                                                <div>
                                                    <p>
                                                        Payment Method: {order.paymentMethod}
                                                    </p>
                                                    <p>
                                                        Delivery Charge:{" "}
                                                        {formatMoney(order.deliveryCharge)}
                                                    </p>
                                                </div>

                                                <h3>
                                                    Total: {formatMoney(order.totalAmount)}
                                                </h3>
                                            </div>

                                            {/* ACCEPT / REJECT */}
                                            {order.overallStatus === "Pending" && (
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        gap: "12px",
                                                        flexWrap: "wrap",
                                                        marginTop: "18px",
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleSecondHandOrderAction(
                                                                order._id,
                                                                "accept"
                                                            )
                                                        }
                                                        disabled={
                                                            processingSecondHandOrder === order._id
                                                        }
                                                        style={{
                                                            background: "#15803d",
                                                            color: "#fff",
                                                            padding: "11px 22px",
                                                            border: "none",
                                                            borderRadius: "8px",
                                                            cursor: "pointer",
                                                        }}
                                                    >
                                                        <CheckCircle size={16} />
                                                        {processingSecondHandOrder === order._id
                                                            ? "Processing..."
                                                            : "Accept Request"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleSecondHandOrderAction(
                                                                order._id,
                                                                "reject"
                                                            )
                                                        }
                                                        disabled={
                                                            processingSecondHandOrder === order._id
                                                        }
                                                        style={{
                                                            background: "#dc2626",
                                                            color: "#fff",
                                                            padding: "11px 22px",
                                                            border: "none",
                                                            borderRadius: "8px",
                                                            cursor: "pointer",
                                                        }}
                                                    >
                                                        <XCircle size={16} />
                                                        {processingSecondHandOrder === order._id
                                                            ? "Processing..."
                                                            : "Reject Request"}
                                                    </button>
                                                </div>
                                            )}

                                            {/* ACCEPTED REQUEST */}
                                            {order.overallStatus !== "Pending" &&
                                                order.overallStatus !== "Cancelled" && (
                                                    <div
                                                        style={{
                                                            marginTop: "18px",
                                                            padding: "15px",
                                                            background: "#f0fdf4",
                                                            border: "1px solid #bbf7d0",
                                                            borderRadius: "10px",
                                                        }}
                                                    >
                                                        <p>
                                                            <strong>Request Accepted</strong>
                                                        </p>

                                                        <p>
                                                            Payment Status:{" "}
                                                            <strong>{order.paymentStatus}</strong>
                                                        </p>

                                                        {order.paymentStatus === "Pending" && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleSecondHandPaymentPaid(
                                                                        order._id
                                                                    )
                                                                }
                                                                disabled={
                                                                    processingSecondHandOrder === order._id
                                                                }
                                                                style={{
                                                                    marginTop: "10px",
                                                                    background: "#15803d",
                                                                    color: "#fff",
                                                                    padding: "11px 20px",
                                                                    border: "none",
                                                                    borderRadius: "8px",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                {processingSecondHandOrder === order._id
                                                                    ? "Updating..."
                                                                    : "Mark as Paid"}
                                                            </button>
                                                        )}

                                                        {order.paymentStatus === "Paid" && (
                                                            <p
                                                                style={{
                                                                    color: "#15803d",
                                                                    fontWeight: "600",
                                                                    marginTop: "8px",
                                                                }}
                                                            >
                                                                ✓ Payment Received
                                                            </p>
                                                        )}

                                                        {order.overallStatus === "Cancelled" && (
                                                            <p>
                                                                This request has been cancelled.
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                            {order.overallStatus === "Cancelled" && (
                                                <p
                                                    style={{
                                                        color: "#dc2626",
                                                        fontWeight: "600",
                                                        marginTop: "15px",
                                                    }}
                                                >
                                                    This request was rejected or cancelled.
                                                </p>
                                            )}
                                        </div>
                                    ))
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* ================================= */}
                {/* SELLER: SALES ANALYTICS */}
                {/* ================================= */}
                {isSeller && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>Sales Analytics</h2>
                                <p>
                                    Monitor your sales performance and revenue.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={getSellerAnalytics}
                                disabled={loadingAnalytics}
                            >
                                <RefreshCw size={16} />
                                {loadingAnalytics ? "Loading..." : "Refresh"}
                            </button>
                        </div>

                        {analyticsError && (
                            <div className="dashboard-api-error">
                                {analyticsError}
                            </div>
                        )}

                        {loadingAnalytics ? (
                            <p>Loading sales analytics...</p>
                        ) : (
                            <>
                                <div className="dashboard-cards">
                                    <div className="dashboard-card">
                                        <div className="card-icon">
                                            <TrendingUp size={24} />
                                        </div>

                                        <div>
                                            <p>Total Sales Revenue</p>
                                            <h3>
                                                {formatMoney(
                                                    sellerAnalytics.summary.totalSales
                                                )}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="dashboard-card">
                                        <div className="card-icon">
                                            <ClipboardList size={24} />
                                        </div>

                                        <div>
                                            <p>Total Orders</p>
                                            <h3>
                                                {sellerAnalytics.summary.totalOrders || 0}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="dashboard-card">
                                        <div className="card-icon">
                                            <Package size={24} />
                                        </div>

                                        <div>
                                            <p>Items Sold</p>
                                            <h3>
                                                {sellerAnalytics.summary.totalItemsSold || 0}
                                            </h3>
                                        </div>
                                    </div>
                                </div>

                                {/* MONTHLY SALES */}
                                <div
                                    className="dashboard-card"
                                    style={{
                                        display: "block",
                                        width: "100%",
                                        marginTop: "20px",
                                    }}
                                >
                                    <h3>Monthly Sales Report</h3>

                                    {sellerAnalytics.monthly.length === 0 ? (
                                        <p>
                                            No monthly sales data available.
                                        </p>
                                    ) : (
                                        <div
                                            style={{
                                                overflowX: "auto",
                                                marginTop: "15px",
                                            }}
                                        >
                                            <table
                                                style={{
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                }}
                                            >
                                                <thead>
                                                    <tr>
                                                        <th style={{ padding: "12px", textAlign: "left" }}>
                                                            Month
                                                        </th>
                                                        <th style={{ padding: "12px", textAlign: "left" }}>
                                                            Revenue
                                                        </th>
                                                        <th style={{ padding: "12px", textAlign: "left" }}>
                                                            Orders
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {sellerAnalytics.monthly.map(
                                                        (record, index) => (
                                                            <tr
                                                                key={`${record.year}-${record.month}-${index}`}
                                                            >
                                                                <td style={{ padding: "12px" }}>
                                                                    {new Date(
                                                                        record.year,
                                                                        Number(record.month) - 1
                                                                    ).toLocaleString(
                                                                        "en-US",
                                                                        {
                                                                            month: "long",
                                                                            year: "numeric",
                                                                        }
                                                                    )}
                                                                </td>

                                                                <td style={{ padding: "12px" }}>
                                                                    {formatMoney(record.revenue)}
                                                                </td>

                                                                <td style={{ padding: "12px" }}>
                                                                    {record.totalOrders || 0}
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>

                                {/* YEARLY SALES */}
                                <div
                                    className="dashboard-card"
                                    style={{
                                        display: "block",
                                        width: "100%",
                                        marginTop: "20px",
                                    }}
                                >
                                    <h3>Yearly Sales Report</h3>

                                    {sellerAnalytics.yearly.length === 0 ? (
                                        <p>
                                            No yearly sales data available.
                                        </p>
                                    ) : (
                                        <div
                                            style={{
                                                overflowX: "auto",
                                                marginTop: "15px",
                                            }}
                                        >
                                            <table
                                                style={{
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                }}
                                            >
                                                <thead>
                                                    <tr>
                                                        <th style={{ padding: "12px", textAlign: "left" }}>
                                                            Year
                                                        </th>
                                                        <th style={{ padding: "12px", textAlign: "left" }}>
                                                            Revenue
                                                        </th>
                                                        <th style={{ padding: "12px", textAlign: "left" }}>
                                                            Orders
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {sellerAnalytics.yearly.map(
                                                        (record) => (
                                                            <tr key={record.year}>
                                                                <td style={{ padding: "12px" }}>
                                                                    {record.year}
                                                                </td>

                                                                <td style={{ padding: "12px" }}>
                                                                    {formatMoney(record.revenue)}
                                                                </td>

                                                                <td style={{ padding: "12px" }}>
                                                                    {record.totalOrders || 0}
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* ================================= */}
                {/* DONOR DASHBOARD FEATURES */}
                {/* ================================= */}
                {isDonor && (
                    <>
                        <div className="dashboard-section">
                            <div className="section-header">
                                <div>
                                    <h2>My Donation Overview</h2>
                                    <p>
                                        Track your contributions and donation requests.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={getDonations}
                                    disabled={loadingDonations}
                                >
                                    <RefreshCw size={16} />
                                    {loadingDonations
                                        ? "Loading..."
                                        : "Refresh"}
                                </button>
                            </div>

                            <div className="dashboard-cards">
                                <div className="dashboard-card">
                                    <div className="card-icon">
                                        <Heart size={24} />
                                    </div>
                                    <div>
                                        <p>Total Donations</p>
                                        <h3>{totalDonations}</h3>
                                    </div>
                                </div>

                                <div className="dashboard-card">
                                    <div className="card-icon">
                                        <Clock size={24} />
                                    </div>
                                    <div>
                                        <p>Active Donations</p>
                                        <h3>{activeDonations}</h3>
                                    </div>
                                </div>

                                <div className="dashboard-card">
                                    <div className="card-icon">
                                        <Package size={24} />
                                    </div>
                                    <div>
                                        <p>Completed Donations</p>
                                        <h3>{completedDonations}</h3>
                                    </div>
                                </div>

                                <div className="dashboard-card">
                                    <div className="card-icon">
                                        <ClipboardList size={24} />
                                    </div>
                                    <div>
                                        <p>Total Requests</p>
                                        <h3>{totalRequests}</h3>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {message && (
                            <div className="dashboard-api-message">
                                {message}
                            </div>
                        )}

                        {error && (
                            <div className="dashboard-api-error">
                                {error}
                            </div>
                        )}

                        {/* MY DONATIONS */}
                        <div className="dashboard-section">
                            <div className="section-header">
                                <h2>My Donations</h2>

                                {canCreateDonations && (
                                    <button
                                        type="button"
                                        onClick={onCreateDonation}
                                    >
                                        <Plus size={16} />
                                        Add Donation
                                    </button>
                                )}
                            </div>

                            {loadingDonations ? (
                                <p>Loading donations...</p>
                            ) : donations.length === 0 ? (
                                <div className="empty-dashboard">
                                    <Heart size={40} />
                                    <h3>No donations yet</h3>
                                    <p>
                                        Your donations will appear here.
                                    </p>
                                </div>
                            ) : (
                                <div className="donation-list">
                                    {donations.map((donation) => (
                                        <div
                                            className="dashboard-card"
                                            key={donation._id}
                                            style={{
                                                display: "block",
                                                marginBottom: "16px",
                                                width: "100%",
                                            }}
                                        >
                                            <h3>{donation.title}</h3>
                                            <p>{donation.description}</p>
                                            <p>Category: {donation.category}</p>
                                            <p>Quantity: {donation.quantity}</p>
                                            <p>Location: {donation.location}</p>

                                            <p>
                                                Approval Status:{" "}
                                                <strong>
                                                    {donation.approvalStatus === "Approved"
                                                        ? "Approved"
                                                        : donation.approvalStatus === "Rejected"
                                                            ? "Rejected"
                                                            : "Waiting for Admin Approval"}
                                                </strong>
                                            </p>

                                            <p>
                                                Donation Status:{" "}
                                                <strong>{donation.status}</strong>
                                            </p>

                                            {donation.expiryDate && (
                                                <p>
                                                    Expiry:{" "}
                                                    {new Date(
                                                        donation.expiryDate
                                                    ).toLocaleDateString()}
                                                </p>
                                            )}

                                            {/* NGO REQUESTS */}
                                            <div>
                                                <h4>
                                                    NGO Requests (
                                                    {donation.requests?.length || 0}
                                                    )
                                                </h4>

                                                {!donation.requests?.length ? (
                                                    <p>No NGO requests yet.</p>
                                                ) : (
                                                    donation.requests.map(
                                                        (request) => (
                                                            <div
                                                                key={request._id}
                                                                style={{
                                                                    padding: "12px",
                                                                    marginTop: "10px",
                                                                    border: "1px solid #ddd",
                                                                    borderRadius: "8px",
                                                                }}
                                                            >
                                                                <p>
                                                                    NGO:{" "}
                                                                    {typeof request.ngo === "object"
                                                                        ? request.ngo?.name ||
                                                                        request.ngo?.email ||
                                                                        "NGO"
                                                                        : `NGO ID: ${request.ngo}`}
                                                                </p>

                                                                <p>
                                                                    Request status:{" "}
                                                                    <strong>
                                                                        {request.status}
                                                                    </strong>
                                                                </p>

                                                                {request.status === "Pending" &&
                                                                    donation.status === "Available" && (
                                                                        <div
                                                                            style={{
                                                                                display: "flex",
                                                                                gap: "10px",
                                                                                marginTop: "10px",
                                                                                flexWrap: "wrap",
                                                                            }}
                                                                        >
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    handleRequest(
                                                                                        donation._id,
                                                                                        request._id,
                                                                                        "Accepted"
                                                                                    )
                                                                                }
                                                                                disabled={
                                                                                    processing === request._id
                                                                                }
                                                                            >
                                                                                <CheckCircle size={16} />
                                                                                {processing === request._id
                                                                                    ? "Processing..."
                                                                                    : "Accept"}
                                                                            </button>

                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    handleRequest(
                                                                                        donation._id,
                                                                                        request._id,
                                                                                        "Rejected"
                                                                                    )
                                                                                }
                                                                                disabled={
                                                                                    processing === request._id
                                                                                }
                                                                            >
                                                                                <XCircle size={16} />
                                                                                {processing === request._id
                                                                                    ? "Processing..."
                                                                                    : "Reject"}
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                            </div>
                                                        )
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* DONATION HISTORY */}
                        <div className="dashboard-section">
                            <div className="section-header">
                                <h2>Donation History</h2>
                            </div>

                            {loadingDonations ? (
                                <p>Loading history...</p>
                            ) : donationHistory.length === 0 ? (
                                <p>No completed donations yet.</p>
                            ) : (
                                donationHistory.map((donation) => (
                                    <div
                                        className="dashboard-card"
                                        key={donation._id}
                                    >
                                        <h3>{donation.title}</h3>
                                        <p>Status: {donation.status}</p>
                                        <p>Location: {donation.location}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </>
                )}

                {/* ================================= */}
                {/* CREATE PRODUCT / DISCOUNT / DONATION */}
                {/* ================================= */}
                {canCreateItems && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>Create Something New</h2>
                                <p>
                                    Choose what you want to sell, discount or donate.
                                </p>
                            </div>
                        </div>

                        {!showCreateOptions ? (
                            <div className="overview-grid">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateOptions(true)}
                                >
                                    <Plus size={25} />
                                    <strong>Add New Item</strong>
                                    <span>
                                        Choose your product type
                                    </span>
                                </button>
                            </div>
                        ) : (
                            <div className="overview-grid">
                                <div className="create-item-selector">
                                    <label htmlFor="productType">
                                        What would you like to do?
                                    </label>

                                    <select
                                        id="productType"
                                        value={selectedType}
                                        onChange={(e) =>
                                            setSelectedType(e.target.value)
                                        }
                                    >
                                        <option value="">
                                            Select an option
                                        </option>

                                        {canCreateProducts && (
                                            <option value="sell">
                                                Sell a Product
                                            </option>
                                        )}

                                        {canCreateDiscounts && (
                                            <option value="discount">
                                                Discount Product
                                            </option>
                                        )}

                                        {canCreateDonations && (
                                            <option value="donate">
                                                Donate a Product
                                            </option>
                                        )}
                                    </select>

                                    <button
                                        type="button"
                                        disabled={!selectedType}
                                        onClick={handleContinue}
                                    >
                                        Continue
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowCreateOptions(false);
                                            setSelectedType("");
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ================================= */}
                {/* MARKETPLACE */}
                {/* ================================= */}
                {canViewProducts && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>Marketplace</h2>
                                <p>
                                    Browse products available on ShareMart.
                                </p>
                            </div>
                        </div>

                        <div className="overview-grid">
                            <button
                                type="button"
                                onClick={onViewProducts}
                            >
                                <Package size={25} />
                                <strong>View Products</strong>
                                <span>
                                    Browse marketplace products
                                </span>
                            </button>
                        </div>
                    </div>
                )}

                {/* ================================= */}
                {/* DONATIONS FOR USER AND NGO */}
                {/* ================================= */}
                {canViewDonations && !isDonor && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>Donations</h2>
                                <p>
                                    Browse available donations.
                                </p>
                            </div>
                        </div>

                        <div className="overview-grid">
                            <button
                                type="button"
                                onClick={onViewDonations}
                            >
                                <Heart size={25} />
                                <strong>View Donations</strong>
                                <span>
                                    Browse available donations
                                </span>
                            </button>
                        </div>
                    </div>
                )}

                {/* ================================= */}
                {/* NGO REQUESTS */}
                {/* ================================= */}
                {isNGO && (
                    <div className="dashboard-section">
                        <div className="section-header">
                            <div>
                                <h2>NGO Donation Requests</h2>
                                <p>
                                    View your requests and check their current status.
                                </p>
                            </div>
                        </div>

                        <div className="overview-grid">
                            <button
                                type="button"
                                onClick={onViewMyRequests}
                            >
                                <ClipboardList size={25} />
                                <strong>My Requests</strong>
                                <span>
                                    Track Pending, Accepted and Rejected requests
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={onViewDonations}
                            >
                                <Heart size={25} />
                                <strong>Find Donations</strong>
                                <span>
                                    Browse available donations to request
                                </span>
                            </button>
                        </div>
                    </div>
                )}

            </div>

            {/* ================================= */}
            {/* MANUAL PAYMENT VERIFICATION POPUP */}
            {/* ================================= */}
            {showVerifyPopup && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
                        backgroundColor: "rgba(0, 0, 0, 0.55)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        zIndex: 999999,
                        padding: "20px",
                        boxSizing: "border-box",
                    }}
                >
                    <div
                        style={{
                            backgroundColor: "#ffffff",
                            width: "100%",
                            maxWidth: "430px",
                            padding: "30px",
                            borderRadius: "18px",
                            textAlign: "center",
                            boxShadow: "0 15px 40px rgba(0,0,0,0.2)",
                            boxSizing: "border-box",
                        }}
                    >
                        <div
                            style={{
                                width: "65px",
                                height: "65px",
                                borderRadius: "50%",
                                backgroundColor: "#f3e8ff",
                                color: "#7c3aed",
                                fontSize: "32px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                margin: "0 auto 18px",
                            }}
                        >
                            ৳
                        </div>

                        <h2
                            style={{
                                fontSize: "23px",
                                fontWeight: "700",
                                color: "#222",
                                marginBottom: "12px",
                            }}
                        >
                            Confirm Payment
                        </h2>

                        <p
                            style={{
                                color: "#666",
                                fontSize: "15px",
                                lineHeight: "1.6",
                            }}
                        >
                            Have you checked your bKash/Nagad account and confirmed
                            that the full payment has been received?
                        </p>

                        <p
                            style={{
                                color: "#dc2626",
                                fontSize: "13px",
                                marginTop: "12px",
                            }}
                        >
                            Please verify the actual transaction before confirming.
                        </p>

                        <div
                            style={{
                                display: "flex",
                                gap: "12px",
                                marginTop: "25px",
                            }}
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    setShowVerifyPopup(false);
                                    setSelectedVerifyOrder(null);
                                }}
                                style={{
                                    flex: 1,
                                    padding: "12px",
                                    border: "1px solid #ddd",
                                    borderRadius: "9px",
                                    backgroundColor: "#fff",
                                    color: "#444",
                                    cursor: "pointer",
                                    fontWeight: "600",
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleVerifyPayment}
                                disabled={!!verifyingPayment}
                                style={{
                                    flex: 1,
                                    padding: "12px",
                                    border: "none",
                                    borderRadius: "9px",
                                    backgroundColor: "#7c3aed",
                                    color: "#fff",
                                    cursor: "pointer",
                                    fontWeight: "600",
                                    opacity: verifyingPayment ? 0.6 : 1,
                                }}
                            >
                                {verifyingPayment
                                    ? "Verifying..."
                                    : "Confirm Payment"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DynamicDashboard;
