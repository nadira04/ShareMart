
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
    Pencil,
    Trash2,
    Save,
    X,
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
    const [showMyProducts, setShowMyProducts] = useState(false);
    const [showCustomerOrders, setShowCustomerOrders] = useState(false);
    const [showSecondHandOrders, setShowSecondHandOrders] = useState(false);
    const [donations, setDonations] = useState([]);
    const [loadingDonations, setLoadingDonations] = useState(false);
    const [myOrders, setMyOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [orderError, setOrderError] = useState("");
    const [myProducts, setMyProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [productError, setProductError] = useState("");
    const [stockInputs, setStockInputs] = useState({});
    const [verifyingPayment, setVerifyingPayment] = useState("");
    const [sellerOrders, setSellerOrders] = useState([]);
    const [loadingSellerOrders, setLoadingSellerOrders] = useState(false);
    const [sellerOrderError, setSellerOrderError] = useState("");
    const [updatingItem, setUpdatingItem] = useState("");
    const [processingSecondHandOrder, setProcessingSecondHandOrder] = useState("");
    const [expandedSalesMonth, setExpandedSalesMonth] = useState(null);
    const [showSalesAnalytics, setShowSalesAnalytics] = useState(false);
    const [analyticsPeriod, setAnalyticsPeriod] = useState("monthly");
    const [showMyOrderHistory, setShowMyOrderHistory] = useState(false);
    const [cancellingOrder, setCancellingOrder] = useState("");
    const [selectedAnalyticsYear, setSelectedAnalyticsYear] = useState(
        new Date().getFullYear()
    );

    const [myDiscountProducts, setMyDiscountProducts] = useState([]);
    const [showMyDonations, setShowMyDonations] = useState(false);
    const [showSecondHandProducts, setShowSecondHandProducts] = useState(false);
    const [showDiscountProducts, setShowDiscountProducts] = useState(false);
    const [showVerifyPopup, setShowVerifyPopup] = useState(false);
    const [selectedVerifyOrder, setSelectedVerifyOrder] = useState(null);

    const [sellerAnalytics, setSellerAnalytics] = useState({
        summary: {
            totalSales: 0,
            totalItemsSold: 0,
            totalOrders: 0,
        },
        monthly: [],
        yearly: [],
        orders: [],
    });


    const [loadingAnalytics, setLoadingAnalytics] = useState(false);
    const [analyticsError, setAnalyticsError] = useState("");
    const [processing, setProcessing] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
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
    const [editingDonationId, setEditingDonationId] = useState("");
    const [savingDonation, setSavingDonation] = useState(false);
    const [deletingDonation, setDeletingDonation] = useState("");
    const [donationImageFile, setDonationImageFile] = useState(null);

    const [donationForm, setDonationForm] = useState({
        title: "",
        description: "",
        category: "Food",
        quantity: "",
        location: "",
        expiryDate: "",
    });
    const canCreateItems =
        canCreateProducts ||
        canCreateDiscounts ||
        canCreateDonations;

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
    const handleCancelOrder = async (orderId) => {
        const confirmCancel = window.confirm(
            "Are you sure you want to cancel this order?"
        );

        if (!confirmCancel) return;

        try {
            setCancellingOrder(orderId);
            setOrderError("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/orders/${orderId}/cancel`,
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
                    data.message || "Failed to cancel order."
                );
            }

            setMessage("Order cancelled successfully!");

            await getMyOrders();

        } catch (err) {
            setOrderError(err.message);
        } finally {
            setCancellingOrder("");
        }
    };
    const getMyProducts = async () => {
        setLoadingProducts(true);
        setProductError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const headers = {
                Authorization: `Bearer ${token}`,
            };

            const [normalResponse, discountResponse] = await Promise.all([
                fetch(`${API}/products/my-products`, { headers }),
                fetch(`${API}/products/my-discounts`, { headers }),
            ]);

            const normalData = await normalResponse.json();
            const discountData = await discountResponse.json();

            if (!normalResponse.ok) {
                throw new Error(
                    normalData.message || "Failed to load second-hand products."
                );
            }

            if (!discountResponse.ok) {
                throw new Error(
                    discountData.message || "Failed to load discount products."
                );
            }

            const normalProducts = Array.isArray(normalData.products)
                ? normalData.products
                : [];

            const discountProducts = Array.isArray(discountData.products)
                ? discountData.products
                : [];

            setMyProducts(normalProducts);
            setMyDiscountProducts(discountProducts);

            const stockValues = {};

            [...normalProducts, ...discountProducts].forEach((product) => {
                stockValues[product._id] = product.stockQuantity ?? 0;
            });

            setStockInputs(stockValues);

        } catch (err) {
            setProductError(err.message || "Failed to load products.");
        } finally {
            setLoadingProducts(false);
        }
    };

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
    const analyticsRecords =
        analyticsPeriod === "monthly"
            ? sellerAnalytics.monthly
            : sellerAnalytics.yearly;

    const getSellerRevenue = (order) => {
        return (order.items || [])
            .filter((item) => item.status !== "Cancelled")
            .reduce(
                (total, item) =>
                    total + Number(item.subtotal || 0),
                0
            );
    };

    const isSaleEligible = (order) => {
        if (order.paymentMethod === "COD") {
            return order.items?.some(
                (item) =>
                    item.status === "Delivered" &&
                    order.paymentStatus === "Paid"
            );
        }

        return order.paymentStatus === "Paid";
    };

    const completedSellerSales = sellerOrders.filter(isSaleEligible);

    const maxRevenue = Math.max(
        ...analyticsRecords.map((record) =>
            Number(record.revenue || 0)
        ),
        1
    );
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
                monthly: Array.isArray(data.monthly) ? data.monthly : [],
                yearly: Array.isArray(data.yearly) ? data.yearly : [],
                orders: Array.isArray(data.orders) ? data.orders : [],
            });

        } catch (err) {
            setAnalyticsError(err.message);
        } finally {
            setLoadingAnalytics(false);
        }
    };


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
    const startEditDonation = (donation) => {
        setEditingDonationId(donation._id);

        setDonationForm({
            title: donation.title || "",
            description: donation.description || "",
            category: donation.category || "Food",
            quantity: donation.quantity || "",
            location: donation.location || "",
            expiryDate: donation.expiryDate
                ? new Date(donation.expiryDate)
                    .toISOString()
                    .slice(0, 10)
                : "",
        });

        setDonationImageFile(null);
        setError("");
        setMessage("");
    };

    const handleSaveDonation = async (e) => {
        e.preventDefault();

        try {
            setSavingDonation(true);
            setError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const formData = new FormData();

            formData.append("title", donationForm.title);
            formData.append("description", donationForm.description);
            formData.append("category", donationForm.category);
            formData.append("quantity", donationForm.quantity);
            formData.append("location", donationForm.location);

            if (donationForm.category === "Food") {
                formData.append(
                    "expiryDate",
                    donationForm.expiryDate
                );
            }

            if (donationImageFile) {
                formData.append("image", donationImageFile);
            }

            const response = await fetch(
                `${API}/donations/${editingDonationId}`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update donation."
                );
            }

            setMessage(
                data.message || "Donation updated successfully."
            );

            setEditingDonationId("");
            setDonationImageFile(null);

            await getDonations();

        } catch (err) {
            setError(err.message || "Failed to update donation.");
        } finally {
            setSavingDonation(false);
        }
    };

    const handleDeleteDonation = async (donationId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this donation?"
        );

        if (!confirmed) return;

        try {
            setDeletingDonation(donationId);
            setError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const response = await fetch(
                `${API}/donations/${donationId}`,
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
                    data.message || "Failed to delete donation."
                );
            }

            setMessage(data.message || "Donation deleted successfully.");

            await getDonations();

        } catch (err) {
            setError(err.message || "Failed to delete donation.");
        } finally {
            setDeletingDonation("");
        }
    };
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

    const regularSellerOrders = sellerOrders.filter(
        (order) => order.orderType !== "SECOND_HAND"
    );

    const secondHandSellerOrders = sellerOrders.filter(
        (order) => order.orderType === "SECOND_HAND"
    );

    return (
        <div className="dashboard-container">
            <div className="dashboard-main">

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



                {!isSeller && !isNGO && !isDonor && (
                    <div className="dashboard-section">
                        <div className="section-header my-orders-header">
                            <div className="my-orders-title-group">
                                <h3>My Order History</h3>
                                <p>Track your purchases and order status.</p>
                            </div>

                            <div className="my-orders-actions">
                                <button
                                    type="button"
                                    onClick={getMyOrders}
                                    disabled={loadingOrders}
                                    className="refresh-orders-btn"
                                >
                                    <RefreshCw size={16} />
                                    {loadingOrders ? "Loading..." : "Refresh"}
                                </button>

                                <button
                                    type="button"
                                    className="dashboard-dropdown-toggle"
                                    onClick={() =>
                                        setShowMyOrderHistory(!showMyOrderHistory)
                                    }
                                    aria-expanded={showMyOrderHistory}
                                    aria-label="Toggle order history"
                                >
                                    {showMyOrderHistory ? (
                                        <ChevronUp size={22} />
                                    ) : (
                                        <ChevronDown size={22} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {showMyOrderHistory && (
                            <>
                                {loadingOrders ? (
                                    <p>Loading your orders...</p>
                                ) : orderError ? (
                                    <p className="error-message">{orderError}</p>
                                ) : myOrders.length === 0 ? (
                                    <div className="empty-state">
                                        <Package size={35} />
                                        <h3>No Orders Yet</h3>
                                        <p>You haven't placed any orders yet.</p>
                                    </div>
                                ) : (
                                    <div className="orders-list">
                                        {myOrders.map((order) => (
                                            <div className="order-card" key={order._id}>
                                                <div className="order-card-header">
                                                    <div>
                                                        <h3>Order #{order.orderNumber}</h3>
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

                                                                <div className="order-item-details">
                                                                    <h4>{item.productName}</h4>
                                                                    <p>Quantity: {item.quantity}</p>
                                                                    <p>
                                                                        {formatMoney(item.unitPrice)} ×{" "}
                                                                        {item.quantity}
                                                                    </p>
                                                                    <p>Item Status: {item.status}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="order-card-footer">
                                                    <div className="order-card-footer">
                                                        {(() => {
                                                            const itemsSubtotal = (order.items || []).reduce(
                                                                (sum, item) =>
                                                                    sum +
                                                                    Number(
                                                                        item.subtotal ??
                                                                        Number(item.unitPrice || 0) * Number(item.quantity || 0)
                                                                    ),
                                                                0
                                                            );
                                                            const deliveryCharge = Number(order.deliveryCharge || 0);
                                                            const grandTotal =
                                                                order.totalAmount ?? order.total ?? itemsSubtotal + deliveryCharge;

                                                            return (
                                                                <div className="order-payment-summary">
                                                                    <p>Payment: {order.paymentMethod || "COD"}</p>
                                                                    <p>Payment Status: {order.paymentStatus || "Pending"}</p>
                                                                    <p>Delivery Charge: {formatMoney(deliveryCharge)}</p>
                                                                    <p className="order-grand-total">
                                                                        Total: {formatMoney(grandTotal)}
                                                                    </p>
                                                                </div>
                                                            );
                                                        })()}

                                                        {/* Tomar Cancel Order button thakle ekhane rekho */}
                                                        {order.overallStatus === "Pending" && (
                                                            <button
                                                                type="button"
                                                                className="cancel-order-btn"
                                                                disabled={cancellingOrder === order._id}
                                                                onClick={() => handleCancelOrder(order._id)}
                                                            >
                                                                {cancellingOrder === order._id ? "Cancelling..." : "Cancel Order"}
                                                            </button>
                                                        )}
                                                    </div>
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
                {/* SELLER: MY PRODUCTS */}
                {/* ================================= */}
                {isSeller && (
                    <div className="dashboard-section">

                        <div className="section-header">
                            <div>
                                <h2>My Products</h2>
                                <p>
                                    Manage your second-hand and discount products.
                                </p>
                            </div>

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

                        {/* SECOND-HAND PRODUCTS */}
                        <div style={{ marginTop: "20px" }}>

                            <div className="section-header">
                                <h3>Second-Hand Products ({myProducts.length})</h3>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowSecondHandProducts(!showSecondHandProducts)
                                    }
                                >
                                    {showSecondHandProducts ? (
                                        <>
                                            <ChevronUp size={17} />
                                            Hide
                                        </>
                                    ) : (
                                        <>
                                            <ChevronDown size={17} />
                                            View Products
                                        </>
                                    )}
                                </button>
                            </div>

                            {showSecondHandProducts && (
                                loadingProducts ? (
                                    <p>Loading products...</p>
                                ) : myProducts.length === 0 ? (
                                    <div className="empty-dashboard">
                                        <Package size={35} />
                                        <h3>No Second-Hand Products</h3>
                                        <p>Your second-hand products will appear here.</p>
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
                                                        <p>Price: {formatMoney(product.price)}</p>
                                                        <p>Category: {product.category}</p>
                                                        <p>
                                                            Approval: <strong>{product.status}</strong>
                                                        </p>
                                                        <p>
                                                            Available Stock:{" "}
                                                            <strong>{product.stockQuantity ?? 0}</strong>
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
                                                        value={stockInputs[product._id] ?? 0}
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
                                )
                            )}
                        </div>

                        {/* DISCOUNT PRODUCTS */}
                        <div style={{ marginTop: "25px" }}>

                            <div className="section-header">
                                <h3>Discount Products ({myDiscountProducts.length})</h3>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowDiscountProducts(!showDiscountProducts)
                                    }
                                >
                                    {showDiscountProducts ? (
                                        <>
                                            <ChevronUp size={17} />
                                            Hide
                                        </>
                                    ) : (
                                        <>
                                            <ChevronDown size={17} />
                                            View Products
                                        </>
                                    )}
                                </button>
                            </div>

                            {showDiscountProducts && (
                                loadingProducts ? (
                                    <p>Loading discount products...</p>
                                ) : myDiscountProducts.length === 0 ? (
                                    <div className="empty-dashboard">
                                        <Package size={35} />
                                        <h3>No Discount Products</h3>
                                        <p>Your discount products will appear here.</p>
                                    </div>
                                ) : (
                                    <div className="donation-list">
                                        {myDiscountProducts.map((product) => (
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
                                                            Original Price:{" "}
                                                            {formatMoney(product.price)}
                                                        </p>
                                                        <p>
                                                            Discount:{" "}
                                                            {product.discountPercentage}%
                                                        </p>
                                                        <p>
                                                            Discount Price:{" "}
                                                            <strong>
                                                                {formatMoney(product.discountPrice)}
                                                            </strong>
                                                        </p>
                                                        <p>Category: {product.category}</p>
                                                        <p>
                                                            Approval: <strong>{product.status}</strong>
                                                        </p>
                                                        <p>
                                                            Available Stock:{" "}
                                                            <strong>{product.stockQuantity ?? 0}</strong>
                                                        </p>
                                                        <p>
                                                            Expiry Date:{" "}
                                                            {product.expiryDate
                                                                ? new Date(product.expiryDate).toLocaleDateString()
                                                                : "N/A"}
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
                                                        value={stockInputs[product._id] ?? 0}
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
                                )
                            )}
                        </div>

                    </div>
                )}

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
                                                                        Unit Price: {formatMoney(item.unitPrice || 0)}
                                                                    </p>

                                                                    <p>
                                                                        Subtotal: {formatMoney(item.subtotal || 0)}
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

                {/* SELLER: SALES ANALYTICS */}
                {isSeller && (
                    <div className="dashboard-section seller-analytics-section">
                        <div
                            className="section-header"
                            style={{
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "15px",
                                flexWrap: "wrap",
                            }}
                            onClick={() => setShowSalesAnalytics((prev) => !prev)}
                        >
                            <div>
                                <h2>Sales Analytics</h2>
                                <p>View your complete sales performance and reports.</p>
                            </div>

                            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        getSellerAnalytics();
                                        getSellerOrders();
                                    }}
                                    disabled={loadingAnalytics || loadingSellerOrders}
                                >
                                    <RefreshCw size={16} />
                                    Refresh
                                </button>

                                {showSalesAnalytics ? (
                                    <ChevronUp size={22} />
                                ) : (
                                    <ChevronDown size={22} />
                                )}
                            </div>
                        </div>

                        {analyticsError && (
                            <div className="dashboard-api-error">{analyticsError}</div>
                        )}

                        {showSalesAnalytics && (
                            <div style={{ marginTop: "20px" }}>
                                {loadingAnalytics ? (
                                    <p>Loading sales analytics...</p>
                                ) : (
                                    <>
                                        {/* SUMMARY */}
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

                                        {/* PERIOD SELECTOR */}
                                        <div
                                            className="dashboard-card"
                                            style={{
                                                display: "block",
                                                width: "100%",
                                                marginTop: "20px",
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    gap: "15px",
                                                    flexWrap: "wrap",
                                                }}
                                            >
                                                <div>
                                                    <h3>Sales Report</h3>
                                                    <p>Choose monthly or yearly report.</p>
                                                </div>

                                                <select
                                                    value={analyticsPeriod}
                                                    onChange={(e) =>
                                                        setAnalyticsPeriod(e.target.value)
                                                    }
                                                    style={{
                                                        padding: "11px 16px",
                                                        borderRadius: "8px",
                                                        border: "1px solid #ddd",
                                                        fontSize: "14px",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    <option value="monthly">Monthly Report</option>
                                                    <option value="yearly">Yearly Report</option>
                                                </select>
                                            </div>

                                            {/* MONTHLY REPORT */}
                                            {analyticsPeriod === "monthly" && (
                                                <div style={{ marginTop: "25px" }}>
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            justifyContent: "space-between",
                                                            alignItems: "center",
                                                            gap: "12px",
                                                            flexWrap: "wrap",
                                                        }}
                                                    >
                                                        <h3>Monthly Sales Report</h3>

                                                        <select
                                                            value={selectedAnalyticsYear}
                                                            onChange={(e) =>
                                                                setSelectedAnalyticsYear(
                                                                    Number(e.target.value)
                                                                )
                                                            }
                                                            style={{
                                                                padding: "9px 13px",
                                                                borderRadius: "8px",
                                                                border: "1px solid #ddd",
                                                            }}
                                                        >
                                                            {[...new Set(
                                                                sellerAnalytics.monthly.map(
                                                                    (record) => record.year
                                                                )
                                                            )]
                                                                .sort((a, b) => b - a)
                                                                .map((year) => (
                                                                    <option key={year} value={year}>
                                                                        {year}
                                                                    </option>
                                                                ))}
                                                            {!sellerAnalytics.monthly.some(
                                                                (record) =>
                                                                    record.year === selectedAnalyticsYear
                                                            ) && (
                                                                    <option value={selectedAnalyticsYear}>
                                                                        {selectedAnalyticsYear}
                                                                    </option>
                                                                )}
                                                        </select>
                                                    </div>

                                                    {(() => {
                                                        const months = [
                                                            "January", "February", "March",
                                                            "April", "May", "June",
                                                            "July", "August", "September",
                                                            "October", "November", "December",
                                                        ];

                                                        const yearRecords =
                                                            sellerAnalytics.monthly.filter(
                                                                (record) =>
                                                                    Number(record.year) ===
                                                                    Number(selectedAnalyticsYear)
                                                            );

                                                        const monthData = months.map(
                                                            (month, index) => {
                                                                const record = yearRecords.find(
                                                                    (item) =>
                                                                        Number(item.month) === index + 1
                                                                );

                                                                return {
                                                                    month,
                                                                    revenue: Number(record?.revenue || 0),
                                                                    totalOrders: Number(
                                                                        record?.totalOrders || 0
                                                                    ),
                                                                };
                                                            }
                                                        );

                                                        const yearRevenue = monthData.reduce(
                                                            (sum, item) => sum + item.revenue,
                                                            0
                                                        );

                                                        const yearOrders = yearRecords.reduce(
                                                            (sum, item) =>
                                                                sum + Number(item.totalOrders || 0),
                                                            0
                                                        );

                                                        const maxMonthRevenue = Math.max(
                                                            ...monthData.map((item) => item.revenue),
                                                            1
                                                        );

                                                        return (
                                                            <>
                                                                <div
                                                                    style={{
                                                                        padding: "18px",
                                                                        border: "1px solid #e5e7eb",
                                                                        borderRadius: "12px",
                                                                        marginTop: "15px",
                                                                        marginBottom: "20px",
                                                                    }}
                                                                >
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            justifyContent: "space-between",
                                                                            alignItems: "center",
                                                                            gap: "15px",
                                                                            flexWrap: "wrap",
                                                                        }}
                                                                    >
                                                                        <div>
                                                                            <h3>{selectedAnalyticsYear}</h3>
                                                                            <p>{yearOrders} Orders</p>
                                                                        </div>

                                                                        <div style={{ textAlign: "right" }}>
                                                                            <h3>
                                                                                {formatMoney(yearRevenue)}
                                                                            </h3>
                                                                            <p>Total Sales</p>
                                                                        </div>
                                                                    </div>

                                                                    <div
                                                                        style={{
                                                                            height: "10px",
                                                                            background: "#f1f5f9",
                                                                            borderRadius: "20px",
                                                                            marginTop: "18px",
                                                                            overflow: "hidden",
                                                                        }}
                                                                    >
                                                                        <div
                                                                            style={{
                                                                                height: "100%",
                                                                                width: yearRevenue > 0
                                                                                    ? "100%"
                                                                                    : "0%",
                                                                                background: "#287d46",
                                                                                borderRadius: "20px",
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>

                                                                <h3 style={{ marginBottom: "15px" }}>
                                                                    Monthly Sales - {selectedAnalyticsYear}
                                                                </h3>

                                                                <div
                                                                    style={{
                                                                        display: "grid",
                                                                        gridTemplateColumns:
                                                                            "repeat(auto-fit, minmax(250px, 1fr))",
                                                                        gap: "15px",
                                                                    }}
                                                                >
                                                                    {monthData.map((item) => {
                                                                        const monthIndex = months.indexOf(item.month) + 1;

                                                                        const monthOrders = (sellerOrders || []).filter((order) => {
                                                                            const orderDate = new Date(order.createdAt);

                                                                            return (
                                                                                orderDate.getFullYear() === Number(selectedAnalyticsYear) &&
                                                                                orderDate.getMonth() + 1 === monthIndex &&
                                                                                order.items?.some((item) => {
                                                                                    const isPaid =
                                                                                        ["SSLCOMMERZ", "BKASH", "NAGAD", "DIRECT"].includes(
                                                                                            order.paymentMethod
                                                                                        ) && order.paymentStatus === "Paid";

                                                                                    const isCODDelivered =
                                                                                        order.paymentMethod === "COD" &&
                                                                                        (item.status === "Delivered" ||
                                                                                            order.overallStatus === "Delivered");

                                                                                    return isPaid || isCODDelivered;
                                                                                })
                                                                            );
                                                                        });

                                                                        const isExpanded = expandedSalesMonth === item.month;

                                                                        return (
                                                                            <div
                                                                                key={item.month}
                                                                                style={{
                                                                                    padding: "18px",
                                                                                    border: isExpanded
                                                                                        ? "2px solid #287d46"
                                                                                        : "1px solid #e5e7eb",
                                                                                    borderRadius: "12px",
                                                                                    background: "#fff",
                                                                                    transition: "0.2s",
                                                                                }}
                                                                            >
                                                                                {/* MONTH CARD HEADER */}
                                                                                <div
                                                                                    onClick={() =>
                                                                                        setExpandedSalesMonth(
                                                                                            isExpanded ? null : item.month
                                                                                        )
                                                                                    }
                                                                                    style={{
                                                                                        cursor: "pointer",
                                                                                    }}
                                                                                >
                                                                                    <div
                                                                                        style={{
                                                                                            display: "flex",
                                                                                            justifyContent: "space-between",
                                                                                            alignItems: "center",
                                                                                            gap: "10px",
                                                                                        }}
                                                                                    >
                                                                                        <strong>{item.month}</strong>

                                                                                        <strong>
                                                                                            {formatMoney(item.revenue)}
                                                                                        </strong>
                                                                                    </div>

                                                                                    <div
                                                                                        style={{
                                                                                            display: "flex",
                                                                                            justifyContent: "space-between",
                                                                                            alignItems: "center",
                                                                                            margin: "10px 0",
                                                                                        }}
                                                                                    >
                                                                                        <p style={{ color: "#6b7280", margin: 0 }}>
                                                                                            {item.totalOrders} Orders
                                                                                        </p>

                                                                                        <span
                                                                                            style={{
                                                                                                display: "flex",
                                                                                                alignItems: "center",
                                                                                                gap: "5px",
                                                                                                color: "#287d46",
                                                                                                fontSize: "13px",
                                                                                                fontWeight: "600",
                                                                                            }}
                                                                                        >

                                                                                        </span>
                                                                                    </div>

                                                                                    <div
                                                                                        style={{
                                                                                            height: "9px",
                                                                                            background: "#f1f5f9",
                                                                                            borderRadius: "20px",
                                                                                            overflow: "hidden",
                                                                                        }}
                                                                                    >
                                                                                        <div
                                                                                            style={{
                                                                                                height: "100%",
                                                                                                width: `${(item.revenue /
                                                                                                    maxMonthRevenue) * 100}%`,
                                                                                                background: "#287d46",
                                                                                                borderRadius: "20px",
                                                                                            }}
                                                                                        />
                                                                                    </div>
                                                                                </div>

                                                                                {/* EXPANDABLE ORDER DETAILS */}
                                                                                {isExpanded && (
                                                                                    <div
                                                                                        style={{
                                                                                            marginTop: "18px",
                                                                                            paddingTop: "15px",
                                                                                            borderTop: "1px solid #e5e7eb",
                                                                                        }}
                                                                                    >
                                                                                        <h4 style={{ marginBottom: "15px" }}>
                                                                                            {item.month} {selectedAnalyticsYear} - Order Details
                                                                                        </h4>

                                                                                        {monthOrders.length === 0 ? (
                                                                                            <p style={{ color: "#6b7280" }}>
                                                                                                No order details found for this month.
                                                                                            </p>
                                                                                        ) : (
                                                                                            monthOrders.map((order) => (
                                                                                                <div
                                                                                                    key={order._id}
                                                                                                    style={{
                                                                                                        padding: "15px",
                                                                                                        marginBottom: "12px",
                                                                                                        border: "1px solid #e5e7eb",
                                                                                                        borderRadius: "10px",
                                                                                                        background: "#f9fafb",
                                                                                                    }}
                                                                                                >
                                                                                                    <div
                                                                                                        style={{
                                                                                                            display: "flex",
                                                                                                            justifyContent: "space-between",
                                                                                                            flexWrap: "wrap",
                                                                                                            gap: "10px",
                                                                                                        }}
                                                                                                    >
                                                                                                        <strong>
                                                                                                            Order #{order.orderNumber}
                                                                                                        </strong>

                                                                                                        <strong>
                                                                                                            {formatMoney(
                                                                                                                order.sellerItems?.reduce(
                                                                                                                    (total, item) =>
                                                                                                                        total + Number(
                                                                                                                            item.subtotal ??
                                                                                                                            (Number(item.price || 0) * Number(item.quantity || 0))
                                                                                                                        ),
                                                                                                                    0
                                                                                                                ) || 0
                                                                                                            )}
                                                                                                        </strong>
                                                                                                    </div>

                                                                                                    <p style={{ margin: "8px 0" }}>
                                                                                                        Date:{" "}
                                                                                                        {new Date(
                                                                                                            order.createdAt
                                                                                                        ).toLocaleDateString()}
                                                                                                    </p>

                                                                                                    <p>
                                                                                                        Customer:{" "}
                                                                                                        {order.customer?.name || "N/A"}
                                                                                                    </p>

                                                                                                    <p>
                                                                                                        Email:{" "}
                                                                                                        {order.customer?.email || "N/A"}
                                                                                                    </p>

                                                                                                    <p>
                                                                                                        Payment: {order.paymentMethod}
                                                                                                        {" | "}
                                                                                                        {order.paymentStatus}
                                                                                                    </p>

                                                                                                    <p>
                                                                                                        Order Status: {order.overallStatus}
                                                                                                    </p>

                                                                                                    <div
                                                                                                        style={{
                                                                                                            marginTop: "12px",
                                                                                                            paddingTop: "10px",
                                                                                                            borderTop: "1px solid #e5e7eb",
                                                                                                        }}
                                                                                                    >
                                                                                                        <strong>Products</strong>

                                                                                                        {order.sellerItems?.map(
                                                                                                            (product, index) => (
                                                                                                                <div
                                                                                                                    key={
                                                                                                                        product._id || index
                                                                                                                    }
                                                                                                                    style={{
                                                                                                                        marginTop: "10px",
                                                                                                                        padding: "10px",
                                                                                                                        background: "#fff",
                                                                                                                        borderRadius: "8px",
                                                                                                                    }}
                                                                                                                >
                                                                                                                    <p>
                                                                                                                        Product:{" "}
                                                                                                                        {product.product?.name ||
                                                                                                                            product.productName ||
                                                                                                                            product.name ||
                                                                                                                            "Product"}
                                                                                                                    </p>

                                                                                                                    <p>
                                                                                                                        Quantity:{" "}
                                                                                                                        {product.quantity}
                                                                                                                    </p>

                                                                                                                    <p>
                                                                                                                        Price:{" "}
                                                                                                                        {formatMoney(
                                                                                                                            product.price ??
                                                                                                                            product.unitPrice ??
                                                                                                                            product.discountPrice ??
                                                                                                                            0
                                                                                                                        )}
                                                                                                                    </p>

                                                                                                                    <p>
                                                                                                                        Subtotal:{" "}
                                                                                                                        {formatMoney(
                                                                                                                            product.subtotal || 0
                                                                                                                        )}
                                                                                                                    </p>
                                                                                                                </div>
                                                                                                            )
                                                                                                        )}
                                                                                                    </div>
                                                                                                </div>
                                                                                            ))
                                                                                        )}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            )}

                                            {/* YEARLY REPORT */}
                                            {analyticsPeriod === "yearly" && (
                                                <div style={{ marginTop: "25px" }}>
                                                    <h3>Yearly Sales Report</h3>

                                                    {sellerAnalytics.yearly.length === 0 ? (
                                                        <p style={{ marginTop: "15px" }}>
                                                            No yearly sales data available.
                                                        </p>
                                                    ) : (
                                                        <div
                                                            style={{
                                                                display: "grid",
                                                                gridTemplateColumns:
                                                                    "repeat(auto-fit, minmax(250px, 1fr))",
                                                                gap: "15px",
                                                                marginTop: "15px",
                                                            }}
                                                        >
                                                            {sellerAnalytics.yearly.map((record) => {
                                                                const maxYearRevenue = Math.max(
                                                                    ...sellerAnalytics.yearly.map(
                                                                        (item) =>
                                                                            Number(item.revenue || 0)
                                                                    ),
                                                                    1
                                                                );

                                                                return (
                                                                    <div
                                                                        key={record.year}
                                                                        style={{
                                                                            padding: "18px",
                                                                            border: "1px solid #e5e7eb",
                                                                            borderRadius: "12px",
                                                                        }}
                                                                    >
                                                                        <div
                                                                            style={{
                                                                                display: "flex",
                                                                                justifyContent: "space-between",
                                                                                gap: "12px",
                                                                            }}
                                                                        >
                                                                            <div>
                                                                                <h3>{record.year}</h3>
                                                                                <p>
                                                                                    {record.totalOrders || 0} Orders
                                                                                </p>
                                                                            </div>

                                                                            <div style={{ textAlign: "right" }}>
                                                                                <h3>
                                                                                    {formatMoney(record.revenue)}
                                                                                </h3>
                                                                                <p>Total Sales</p>
                                                                            </div>
                                                                        </div>

                                                                        <div
                                                                            style={{
                                                                                height: "9px",
                                                                                background: "#f1f5f9",
                                                                                borderRadius: "20px",
                                                                                overflow: "hidden",
                                                                                marginTop: "18px",
                                                                            }}
                                                                        >
                                                                            <div
                                                                                style={{
                                                                                    height: "100%",
                                                                                    width: `${(Number(record.revenue || 0) /
                                                                                        maxYearRevenue) *
                                                                                        100
                                                                                        }%`,
                                                                                    background: "#287d46",
                                                                                }}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* ORDER DETAILS */}
                                        <div style={{ marginTop: "25px" }}>


                                            {loadingSellerOrders ? (
                                                <p>Loading orders...</p>
                                            ) : (() => {
                                                const filteredOrders =
                                                    sellerAnalytics.orders.filter((order) => {
                                                        const date = new Date(order.createdAt);
                                                        const year = date.getFullYear();

                                                        if (analyticsPeriod === "yearly") {
                                                            return true;
                                                        }

                                                        return year === Number(selectedAnalyticsYear);
                                                    });

                                                return filteredOrders.length === 0 ? (
                                                    <div className="empty-state">

                                                    </div>
                                                ) : (
                                                    <div style={{ display: "grid", gap: "15px" }}>
                                                        {filteredOrders.map((order) => (
                                                            <div
                                                                key={order._id}
                                                                style={{
                                                                    border: "1px solid #e5e7eb",
                                                                    borderRadius: "12px",
                                                                    padding: "18px",
                                                                    background: "#fff",
                                                                }}
                                                            >
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        justifyContent: "space-between",
                                                                        gap: "12px",
                                                                        flexWrap: "wrap",
                                                                    }}
                                                                >
                                                                    <div>
                                                                        <h3>
                                                                            Order #{order.orderNumber}
                                                                        </h3>
                                                                        <p style={{ color: "#6b7280" }}>
                                                                            {new Date(
                                                                                order.createdAt
                                                                            ).toLocaleString("en-BD", {
                                                                                dateStyle: "medium",
                                                                                timeStyle: "short",
                                                                            })}
                                                                        </p>
                                                                    </div>

                                                                    <h3 style={{ color: "#15803d" }}>
                                                                        {formatMoney(order.sellerTotal)}
                                                                    </h3>
                                                                </div>

                                                                <div
                                                                    style={{
                                                                        padding: "13px",
                                                                        background: "#f8fafc",
                                                                        borderRadius: "8px",
                                                                        margin: "15px 0",
                                                                    }}
                                                                >
                                                                    <strong>
                                                                        {order.customer?.name || "Customer"}
                                                                    </strong>
                                                                    <p>
                                                                        {order.customer?.email || ""}
                                                                    </p>
                                                                    <p>
                                                                        {order.customer?.phone || ""}
                                                                    </p>
                                                                    <p>
                                                                        {order.customer?.address || ""}
                                                                    </p>
                                                                </div>

                                                                {/* ALL PRODUCTS IN THIS ORDER */}
                                                                <div style={{ display: "grid", gap: "12px" }}>
                                                                    {order.sellerItems?.map((item, index) => (
                                                                        <div
                                                                            key={item._id || index}
                                                                            style={{
                                                                                display: "flex",
                                                                                alignItems: "center",
                                                                                justifyContent: "space-between",
                                                                                gap: "15px",
                                                                                flexWrap: "wrap",
                                                                            }}
                                                                        >
                                                                            <div
                                                                                style={{
                                                                                    display: "flex",
                                                                                    alignItems: "center",
                                                                                    gap: "12px",
                                                                                }}
                                                                            >
                                                                                {item.productImage && (
                                                                                    <img
                                                                                        src={item.productImage}
                                                                                        alt={item.productName}
                                                                                        style={{
                                                                                            width: "68px",
                                                                                            height: "68px",
                                                                                            objectFit: "cover",
                                                                                            borderRadius: "8px",
                                                                                        }}
                                                                                    />
                                                                                )}

                                                                                <div>
                                                                                    <strong>
                                                                                        {item.productName}
                                                                                    </strong>
                                                                                    <p>
                                                                                        Quantity: {item.quantity}
                                                                                    </p>
                                                                                    <p>
                                                                                        Unit Price:{" "}
                                                                                        {formatMoney(item.unitPrice)}
                                                                                    </p>
                                                                                </div>
                                                                            </div>

                                                                            <strong>
                                                                                {formatMoney(item.subtotal)}
                                                                            </strong>
                                                                        </div>
                                                                    ))}
                                                                </div>

                                                                <hr
                                                                    style={{
                                                                        border: 0,
                                                                        borderTop: "1px solid #e5e7eb",
                                                                        margin: "16px 0",
                                                                    }}
                                                                />

                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        justifyContent: "space-between",
                                                                        gap: "15px",
                                                                        flexWrap: "wrap",
                                                                    }}
                                                                >
                                                                    <div>
                                                                        <p>Payment Method</p>
                                                                        <strong>
                                                                            {order.paymentMethod}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <p>Payment Status</p>
                                                                        <strong
                                                                            style={{
                                                                                color:
                                                                                    order.paymentStatus === "Paid"
                                                                                        ? "#15803d"
                                                                                        : "#d97706",
                                                                            }}
                                                                        >
                                                                            {order.paymentStatus}
                                                                        </strong>
                                                                    </div>

                                                                    <div>
                                                                        <p>Order Status</p>
                                                                        <strong>{order.overallStatus}</strong>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                )}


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

                        <div className="my-donations-section">
                            <div className="section-header donation-section-header">
                                <button
                                    type="button"
                                    className="donation-dropdown-trigger"
                                    onClick={() => setShowMyDonations(!showMyDonations)}
                                    aria-expanded={showMyDonations}
                                >
                                    <h2>My Donations</h2>
                                    {showMyDonations ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
                                </button>

                                {canCreateDonations && (
                                    <button
                                        type="button"
                                        className="create-donation-btn"
                                        onClick={onCreateDonation}
                                    >
                                        <Plus size={18} />
                                        Create Donation
                                    </button>
                                )}
                            </div>



                            {showMyDonations && (
                                <>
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
                                                    {donation.status !== "Donated" && (
                                                        <div className="donation-action-buttons">

                                                            <button
                                                                type="button"
                                                                className="donation-edit-btn"
                                                                onClick={() => startEditDonation(donation)}
                                                                disabled={!!deletingDonation || savingDonation}
                                                            >
                                                                <Pencil size={16} />
                                                                Edit
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="donation-delete-btn"
                                                                onClick={() => handleDeleteDonation(donation._id)}
                                                                disabled={deletingDonation === donation._id}
                                                            >
                                                                <Trash2 size={16} />

                                                                {deletingDonation === donation._id
                                                                    ? "Deleting..."
                                                                    : "Delete"}
                                                            </button>

                                                        </div>
                                                    )}
                                                    {editingDonationId === donation._id && (
                                                        <form
                                                            className="donation-edit-form"
                                                            onSubmit={handleSaveDonation}
                                                            style={{
                                                                padding: "20px",
                                                                marginBottom: "20px",
                                                                border: "1px solid #ddd",
                                                                borderRadius: "10px",
                                                                background: "#fff",
                                                            }}
                                                        >
                                                            <h3>Edit Donation</h3>

                                                            <label>Donation Title</label>
                                                            <input
                                                                className="donation-form-control"
                                                                type="text"
                                                                value={donationForm.title}
                                                                required
                                                                onChange={(e) =>
                                                                    setDonationForm({
                                                                        ...donationForm,
                                                                        title: e.target.value,
                                                                    })
                                                                }
                                                            />

                                                            <label>Description</label>
                                                            <textarea
                                                                className="donation-form-control"
                                                                value={donationForm.description}
                                                                required
                                                                onChange={(e) =>
                                                                    setDonationForm({
                                                                        ...donationForm,
                                                                        description: e.target.value,
                                                                    })
                                                                }
                                                            />

                                                            <label>Category</label>
                                                            <select
                                                                className="donation-form-control"
                                                                value={donationForm.category}
                                                                onChange={(e) =>
                                                                    setDonationForm({
                                                                        ...donationForm,
                                                                        category: e.target.value,
                                                                    })
                                                                }
                                                            >
                                                                <option value="Food">Food</option>
                                                                <option value="Clothes">Clothes</option>
                                                                <option value="Furniture">Furniture</option>
                                                                <option value="Books">Books</option>
                                                                <option value="Other">Other</option>
                                                            </select>

                                                            <label>Quantity</label>
                                                            <input
                                                                type="number"
                                                                min="1"
                                                                required
                                                                value={donationForm.quantity}
                                                                onChange={(e) =>
                                                                    setDonationForm({
                                                                        ...donationForm,
                                                                        quantity: e.target.value,
                                                                    })
                                                                }
                                                            />

                                                            <label>Location</label>
                                                            <input
                                                                type="text"
                                                                required
                                                                value={donationForm.location}
                                                                onChange={(e) =>
                                                                    setDonationForm({
                                                                        ...donationForm,
                                                                        location: e.target.value,
                                                                    })
                                                                }
                                                            />

                                                            {donationForm.category === "Food" && (
                                                                <>
                                                                    <label>Expiry Date</label>
                                                                    <input
                                                                        type="date"
                                                                        required
                                                                        min={new Date().toISOString().slice(0, 10)}
                                                                        value={donationForm.expiryDate}
                                                                        onChange={(e) =>
                                                                            setDonationForm({
                                                                                ...donationForm,
                                                                                expiryDate: e.target.value,
                                                                            })
                                                                        }
                                                                    />
                                                                </>
                                                            )}

                                                            <label>Change Donation Image (Optional)</label>
                                                            <input
                                                                type="file"
                                                                accept="image/jpeg,image/png,image/webp"
                                                                onChange={(e) =>
                                                                    setDonationImageFile(
                                                                        e.target.files?.[0] || null
                                                                    )
                                                                }
                                                            />

                                                            <div className="donation-form-actions">
                                                                <button
                                                                    type="submit"
                                                                    className="donation-save-btn"
                                                                    disabled={savingDonation}
                                                                >
                                                                    <Save size={16} />
                                                                    {savingDonation ? "Saving..." : "Save Changes"}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="donation-cancel-btn"
                                                                    onClick={() => {
                                                                        setEditingDonationId("");
                                                                        setDonationImageFile(null);
                                                                    }}
                                                                    disabled={savingDonation}
                                                                >
                                                                    <X size={16} />
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </form>
                                                    )}

                                                    <div>
                                                        <h4>
                                                            Requests (
                                                            {donation.requests?.length || 0}
                                                            )
                                                        </h4>

                                                        {!donation.requests?.length ? (
                                                            <p>No requests yet.</p>
                                                        ) : (
                                                            donation.requests.map(
                                                                (request) => (
                                                                    <div
                                                                        key={request._id}
                                                                        className="donation-request"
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
                                </>
                            )}

                        </div>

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

                {canCreateItems && !isDonor && !isNGO && (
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

            {
                showVerifyPopup && (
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
                )
            }
        </div >
    );
}

export default DynamicDashboard;
