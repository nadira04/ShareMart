
import { useState } from "react";
import {
    ArrowLeft,
    MapPin,
    Package,
    Calendar,
    Phone,
    Mail,
    MessageCircle,
    Heart,
} from "lucide-react";
import "./AdminDashboard.css";

const API = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "") + "/api";

function DonationDetails({ donation, onBack, openRequestInitially = false }) {
    const [showRequestForm, setShowRequestForm] = useState(
        openRequestInitially
    );
    const [address, setAddress] = useState("");
    const [additionalDetails, setAdditionalDetails] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [requestedQuantity, setRequestedQuantity] = useState(1);

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    const token = localStorage.getItem("token");

    const userRoles = (user?.roles || []).map((role) =>
        (typeof role === "string" ? role : role?.name || "").toLowerCase()
    );

    const canRequest =
        userRoles.includes("user") || userRoles.includes("ngo");

    const donor = donation?.donor || {};
    const phone = donor.phone || "";
    const email = donor.email || "";

    const whatsappNumber = phone.replace(/\D/g, "");

    const handleRequest = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!token) {
            setError("Please login before requesting a donation.");
            return;
        }

        if (!canRequest) {
            setError("Only User and NGO accounts can request donations.");
            return;
        }

        if (!address.trim()) {
            setError("Please enter your delivery address.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                `${API}/donations/${donation._id}/request`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        address: address.trim(),
                        additionalDetails: additionalDetails.trim(),
                        requestedQuantity,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not submit donation request."
                );
            }

            setMessage(
                data.message || "Donation request submitted successfully!"
            );

            setAddress("");
            setAdditionalDetails("");
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    if (!donation) {
        return <p>Donation information not found.</p>;
    }

    return (
        <main className="dashboard-container">
            <div
                className="dashboard-main"
                style={{ maxWidth: "1050px", margin: "0 auto", width: "100%" }}
            >
                <button
                    type="button"
                    onClick={onBack}
                    className="donation-outline-button donation-back-button"
                >
                    <ArrowLeft size={18} />
                    Back to Donated Items
                </button>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "30px",
                        alignItems: "start",
                    }}
                >
                    <div>
                        {donation.image ? (
                            <img
                                src={donation.image}
                                alt={donation.title}
                                style={{
                                    width: "100%",
                                    maxHeight: "430px",
                                    objectFit: "cover",
                                    borderRadius: "14px",
                                }}
                            />
                        ) : (
                            <div
                                style={{
                                    minHeight: "280px",
                                    borderRadius: "14px",
                                    background: "#eeeeee",
                                    display: "grid",
                                    placeItems: "center",
                                }}
                            >
                                <Package size={70} color="#777" />
                            </div>
                        )}
                    </div>

                    <div>
                        <span className="donation-category-badge">
                            {donation.category}
                        </span>

                        <h1 style={{ marginTop: "14px" }}>
                            {donation.title}
                        </h1>

                        <p style={{ lineHeight: 1.7, color: "#555" }}>
                            {donation.description}
                        </p>

                        <p className="donation-detail">
                            <Package size={18} />
                            Quantity: {donation.quantity}
                        </p>

                        <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                donation.location || ""
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="donation-detail donation-map-link"
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "10px",
                                color: "#1e3a5f",
                                textDecoration: "none",
                                cursor: "pointer",
                                lineHeight: 1.4,
                            }}
                            onMouseEnter={(e) => {
                                const badge = e.currentTarget.querySelector(".map-badge");
                                if (badge) {
                                    badge.style.backgroundColor = "#1e3a5f";
                                    badge.style.color = "#ffffff";
                                    badge.style.borderColor = "#1e3a5f";
                                }
                            }}
                            onMouseLeave={(e) => {
                                const badge = e.currentTarget.querySelector(".map-badge");
                                if (badge) {
                                    badge.style.backgroundColor = "#dbeafe";
                                    badge.style.color = "#163252";
                                    badge.style.borderColor = "#93c5fd";
                                }
                            }}
                        >
                            <MapPin size={18} style={{ flexShrink: 0 }} />

                            <span>{donation.location || "Location not provided"}</span>

                            <span
                                className="map-badge"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    color: "#163252",
                                    backgroundColor: "#dbeafe",
                                    border: "1px solid #93c5fd",
                                    padding: "5px 11px",
                                    borderRadius: "999px",
                                    lineHeight: 1,
                                    whiteSpace: "nowrap",
                                    transition: "all 0.2s ease",
                                }}
                            >
                                View on Google Maps
                            </span>
                        </a>
                        {donation.expiryDate && (
                            <p className="donation-detail">
                                <Calendar size={18} />
                                Expiry:{" "}
                                {new Date(donation.expiryDate).toLocaleDateString()}
                            </p>
                        )}

                        <hr style={{ margin: "22px 0" }} />

                        <h3>Donor Contact Information</h3>

                        <p>
                            <strong>Name:</strong> {donor.name || "Not available"}
                        </p>

                        <p>
                            <strong>Email:</strong> {email || "Not available"}
                        </p>

                        <p>
                            <strong>Phone:</strong> {phone || "Not available"}
                        </p>


                        <div className="donation-contact-actions">
                            {phone && (
                                <>
                                    <a href={`tel:${phone}`} className="donation-outline-button">
                                        <Phone size={16} /> Call Now
                                    </a>

                                    <a
                                        href={`https://wa.me/${whatsappNumber}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="donation-outline-button"
                                    >
                                        <MessageCircle size={16} /> WhatsApp
                                    </a>
                                </>
                            )}

                            {email && (
                                <a
                                    href={`mailto:${email}`}
                                    className="donation-outline-button"
                                >
                                    <Mail size={16} /> Email
                                </a>
                            )}
                        </div>

                        <button
                            type="button"
                            className="donation-outline-button donation-request-main"
                            onClick={() => {
                                setShowRequestForm(!showRequestForm);
                                setError("");
                                setMessage("");
                            }}
                        >

                            {showRequestForm ? "Close Request Form" : "Request Donation"}
                        </button>
                    </div>
                </div>

                {showRequestForm && (
                    <section
                        className="dashboard-section"
                        style={{ marginTop: "35px" }}
                    >
                        <h2>Donation Request Form</h2>

                        <p>
                            Your account information will be used for this
                            request.
                        </p>

                        <form onSubmit={handleRequest}>
                            <div style={{ marginBottom: "16px" }}>
                                <div className="donation-form-field"></div>
                                <label>Your Name</label>
                                <input
                                    value={user?.name || ""}
                                    readOnly
                                    style={{ width: "100%", padding: "12px", marginTop: "6px" }}
                                />
                            </div>

                            <div style={{ marginBottom: "16px" }}>
                                <div className="donation-form-field"></div>
                                <label>Your Email</label>
                                <input
                                    type="email"
                                    value={user?.email || ""}
                                    readOnly
                                    style={{ width: "100%", padding: "12px", marginTop: "6px" }}
                                />
                            </div>

                            <div style={{ marginBottom: "16px" }}>
                                <div className="donation-form-field"></div>
                                <label>Donation Item</label>
                                <input
                                    value={donation.title || ""}
                                    readOnly
                                    style={{ width: "100%", padding: "12px", marginTop: "6px" }}
                                />
                            </div>
                            <div className="donation-form-field">
                                <label htmlFor="requestedQuantity">
                                    Required Quantity *
                                </label>

                                <select
                                    id="requestedQuantity"
                                    value={requestedQuantity}
                                    onChange={(e) =>
                                        setRequestedQuantity(Number(e.target.value))
                                    }
                                    required
                                >
                                    {Array.from(
                                        { length: Number(donation.quantity) },
                                        (_, index) => index + 1
                                    ).map((quantity) => (
                                        <option key={quantity} value={quantity}>
                                            {quantity}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div style={{ marginBottom: "16px" }}>
                                <label htmlFor="requestAddress">
                                    Delivery Address *
                                </label>
                                <textarea
                                    id="requestAddress"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Enter your complete delivery address"
                                    rows={3}
                                    required
                                    style={{ width: "100%", padding: "12px", marginTop: "6px" }}
                                />
                            </div>

                            <div style={{ marginBottom: "16px" }}>
                                <label htmlFor="additionalDetails">
                                    Additional Details (Optional)
                                </label>
                                <textarea
                                    id="additionalDetails"
                                    value={additionalDetails}
                                    onChange={(e) =>
                                        setAdditionalDetails(e.target.value)
                                    }
                                    placeholder="Any additional information..."
                                    rows={3}
                                    style={{ width: "100%", padding: "12px", marginTop: "6px" }}
                                />
                            </div>

                            {message && (
                                <p className="donation-message" role="status">
                                    {message}
                                </p>
                            )}

                            {error && (
                                <p className="donation-error" role="alert">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="donation-outline-button donation-submit-button"
                                disabled={loading}
                            >
                                {loading ? "Submitting..." : "Submit Request"}
                            </button>
                        </form>
                    </section>
                )}
            </div>
        </main>
    );
}

export default DonationDetails;
