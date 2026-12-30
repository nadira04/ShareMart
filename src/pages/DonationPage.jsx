
import { useEffect, useState } from "react";
import { Search, Heart, MapPin, Package } from "lucide-react";
import "./AdminDashboard.css";

const API = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "") + "/api";

const categories = [
    "All",
    "Food",
    "Clothes",
    "Books",
    "Furniture",
    "Other",
];

function DonationPage({ onViewDetails }) {
    const [donations, setDonations] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDonations = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(`${API}/donations`);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to load donations.");
                }

                const items = Array.isArray(data)
                    ? data
                    : data.donations || [];

                setDonations(
                    items.filter(
                        (item) =>
                            item.approvalStatus === "Approved" &&
                            item.status === "Available"
                    )
                );
            } catch (err) {
                setError(err.message || "Could not load donations.");
            } finally {
                setLoading(false);
            }
        };

        fetchDonations();
    }, []);

    const filteredDonations = donations.filter((donation) => {
        const categoryMatch =
            selectedCategory === "All" ||
            donation.category?.toLowerCase() === selectedCategory.toLowerCase();

        const searchMatch = [
            donation.title,
            donation.description,
            donation.category,
            donation.location,
        ]
            .filter(Boolean)
            .some((value) =>
                value.toLowerCase().includes(search.toLowerCase())
            );

        return categoryMatch && searchMatch;
    });

    return (
        <main className="dashboard-container donation-page">
            <div className="donation-page-inner">
                <div className="donation-heading">
                    <Heart size={38} color="#000000" />
                    <h1>Donated Items</h1>
                    <p>Discover donated items shared by generous people.</p>
                </div>

                <div className="donation-search-wrap">
                    <div className="donation-search-box">
                        <Search size={19} color="#777" />
                        <input
                            type="text"
                            placeholder="Search donated items..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="donation-categories">
                    {categories.map((category) => (
                        <button
                            key={category}
                            type="button"
                            className={selectedCategory === category ? "active" : ""}
                            onClick={() => setSelectedCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <p className="donation-status">Loading donated items...</p>
                ) : error ? (
                    <p className="donation-error">{error}</p>
                ) : filteredDonations.length === 0 ? (
                    <div className="donation-empty">
                        <Package size={44} color="#999" />
                        <h3>No donated items found</h3>
                        <p>Try another category or search keyword.</p>
                    </div>
                ) : (
                    <div className="donation-grid">
                        {filteredDonations.map((donation) => (
                            <article className="donation-card" key={donation._id}>
                                {donation.image && (
                                    <img
                                        src={donation.image}
                                        alt={donation.title}
                                        style={{
                                            width: "100%",
                                            height: "190px",
                                            objectFit: "cover",
                                            borderRadius: "10px",
                                        }}
                                    />
                                )}

                                <span className="donation-category-badge">
                                    {donation.category}
                                </span>

                                <h3>{donation.title}</h3>

                                <p className="donation-description">
                                    {donation.description || "No description available."}
                                </p>

                                <p className="donation-detail">
                                    <Package size={16} />
                                    Quantity: {donation.quantity ?? "—"}
                                </p>

                                <p className="donation-detail donation-location">
                                    <MapPin size={16} />
                                    {donation.location || "Location not provided"}
                                </p>

                                <div
                                    style={{
                                        display: "flex",
                                        gap: "10px",
                                        flexWrap: "wrap",
                                        marginTop: "15px",
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="donation-request-button"
                                        onClick={() => onViewDetails(donation, false)}
                                    >
                                        Details
                                    </button>

                                    <button
                                        type="button"
                                        className="donation-request-button"
                                        onClick={() => onViewDetails(donation, true)}
                                    >
                                        Request Donation
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}

export default DonationPage;
