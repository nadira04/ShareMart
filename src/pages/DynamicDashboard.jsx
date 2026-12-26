import { useEffect, useState } from "react";

import {
    LayoutDashboard,
    ShoppingBag,
    Heart,
    Plus,
    Package,
    ClipboardList,
    Tag,
    Clock,
    RefreshCw,
    CheckCircle,
    XCircle,
    LogOut,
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

    const [donations, setDonations] = useState([]);
    const [loadingDonations, setLoadingDonations] = useState(false);

    const [processing, setProcessing] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        try {
            const savedUser = localStorage.getItem("user");

            if (savedUser) {
                setUser(JSON.parse(savedUser));
            }
        } catch (error) {
            console.error("Could not read saved user:", error);
        }
    }, []);

    const permissions = user?.permissions || [];

    const userRoles = (user?.roles || []).map((role) =>
        (typeof role === "string" ? role : role?.name || "").toLowerCase()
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

    // Load donor's donations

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

    useEffect(() => {
        if (isDonor) {
            getDonations();
        }
    }, [isDonor]);

    // Accept or reject NGO request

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
            setError(err.message || "Failed to update request.");

        } finally {
            setProcessing("");
        }
    };

    // Create new item

    const handleContinue = () => {
        if (selectedType === "sell" && canCreateProducts) {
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

    // Logout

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

    // Donation calculations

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

    return (
        <div className="dashboard-container">

            <div className="dashboard-main">

                {/* Dashboard Header */}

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

                {/* Welcome Section */}

                <div className="dashboard-welcome">

                    <div>
                        <h2>Welcome to ShareMart! 👋</h2>

                        <p>
                            Your dashboard is based on the roles and
                            permissions assigned to your account.
                        </p>
                    </div>

                </div>

                {/* Permission Based Cards */}

                <div className="dashboard-cards">

                    {canViewProducts && (
                        <div className="dashboard-card">

                            <div className="card-icon">
                                <ShoppingBag size={24} />
                            </div>

                            <div>
                                <p>Products</p>
                                <h3>Marketplace</h3>
                            </div>

                        </div>
                    )}

                    {canViewDonations && (
                        <div className="dashboard-card">

                            <div className="card-icon">
                                <Heart size={24} />
                            </div>

                            <div>
                                <p>Donations</p>
                                <h3>Donation Center</h3>
                            </div>

                        </div>
                    )}

                    {canCreateProducts && (
                        <div className="dashboard-card">

                            <div className="card-icon">
                                <Plus size={24} />
                            </div>

                            <div>
                                <p>Product Access</p>
                                <h3>Can Create</h3>
                            </div>

                        </div>
                    )}

                    {canCreateDiscounts && (
                        <div className="dashboard-card">

                            <div className="card-icon">
                                <Tag size={24} />
                            </div>

                            <div>
                                <p>Discount Access</p>
                                <h3>Can Create</h3>
                            </div>

                        </div>
                    )}

                    {canCreateDonations && (
                        <div className="dashboard-card">

                            <div className="card-icon">
                                <Plus size={24} />
                            </div>

                            <div>
                                <p>Donation Access</p>
                                <h3>Can Create</h3>
                            </div>

                        </div>
                    )}

                    {isNGO && (
                        <div className="dashboard-card">

                            <div className="card-icon">
                                <ClipboardList size={24} />
                            </div>

                            <div>
                                <p>NGO Requests</p>
                                <h3>Track Requests</h3>
                            </div>

                        </div>
                    )}

                </div>

                {/* Donor Dashboard Features */}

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

                        {/* My Donations */}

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
                                    <p>Your donations will appear here.</p>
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

                                            <p>
                                                Category: {donation.category}
                                            </p>

                                            <p>
                                                Quantity: {donation.quantity}
                                            </p>

                                            <p>
                                                Location: {donation.location}
                                            </p>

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

                                            {/* NGO Requests */}

                                            <div>

                                                <h4>
                                                    NGO Requests (
                                                    {donation.requests?.length || 0}
                                                    )
                                                </h4>

                                                {!donation.requests?.length ? (

                                                    <p>No NGO requests yet.</p>

                                                ) : (

                                                    donation.requests.map((request) => (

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

                                                    ))

                                                )}

                                            </div>

                                        </div>

                                    ))}

                                </div>

                            )}

                        </div>

                        {/* Donation History */}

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

                {/* Create Product / Discount / Donation */}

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

                                    <span>Choose your product type</span>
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

                {/* Marketplace */}

                {canViewProducts && (

                    <div className="dashboard-section">

                        <div className="section-header">

                            <div>
                                <h2>Marketplace</h2>
                                <p>Browse products available on ShareMart.</p>
                            </div>

                        </div>

                        <div className="overview-grid">

                            <button
                                type="button"
                                onClick={onViewProducts}
                            >
                                <Package size={25} />

                                <strong>View Products</strong>

                                <span>Browse marketplace products</span>
                            </button>

                        </div>

                    </div>

                )}

                {/* Donations for User and NGO */}

                {canViewDonations && !isDonor && (

                    <div className="dashboard-section">

                        <div className="section-header">

                            <div>
                                <h2>Donations</h2>
                                <p>Browse available donations.</p>
                            </div>

                        </div>

                        <div className="overview-grid">

                            <button
                                type="button"
                                onClick={onViewDonations}
                            >
                                <Heart size={25} />

                                <strong>View Donations</strong>

                                <span>Browse available donations</span>
                            </button>

                        </div>

                    </div>

                )}

                {/* NGO Requests */}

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

                {/* Empty Dashboard */}

                {!canViewProducts &&
                    !canViewDonations &&
                    !isNGO &&
                    !canCreateItems &&
                    !isDonor && (

                        <div className="empty-dashboard">

                            <LayoutDashboard size={40} />

                            <h3>No dashboard features available</h3>

                            <p>
                                Your account does not have any dashboard
                                feature permissions yet.
                            </p>

                        </div>

                    )}

            </div>

        </div>
    );
}

export default DynamicDashboard;