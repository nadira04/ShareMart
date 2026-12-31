
import { useEffect, useState } from "react";
import ProductDetails from "./ProductDetails";
import "./ListingPages.css";
function Marketplace({
    selectedCategory = "",
    searchQuery = "",
    isLoggedIn = false,
    onLoginClick
}) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [showLoginPopup, setShowLoginPopup] = useState(false);
    const [localSearch, setLocalSearch] = useState("");
    const [localCategory, setLocalCategory] = useState("All");

    const categories = [
        "All",
        ...new Set(
            products
                .map((product) => product.category)
                .filter(Boolean)
        )
    ];
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);

                const response = await fetch(
                    "https://sharemart.onrender.com/api/products",
                    {
                        method: "GET",
                        cache: "no-store",
                        headers: {
                            Accept: "application/json",
                            "Cache-Control": "no-cache"
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to load products"
                    );
                }

                setProducts(data.products || []);
                setError("");

            } catch (error) {
                console.error("Marketplace Error:", error);
                setError(error.message || "Server connection failed.");

            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    // Search and category filtering
    const filteredProducts = products.filter((product) => {

        const category = (product.category || "")
            .toLowerCase()
            .trim();

        const selected = localCategory.toLowerCase().trim();
        const globalCategory = selectedCategory.toLowerCase().trim();

        const matchesCategory =
            (selected === "all" || category === selected) &&
            (!globalCategory || category === globalCategory);

        const searchableText = [
            product.name,
            product.description,
            product.category,
            product.location
        ].filter(Boolean).join(" ").toLowerCase();

        const matchesLocalSearch =
            searchableText.includes(localSearch.toLowerCase().trim());

        const matchesGlobalSearch =
            searchableText.includes(searchQuery.toLowerCase().trim());

        return matchesCategory &&
            matchesLocalSearch &&
            matchesGlobalSearch;
    });

    // Buy Now handler
    const handleBuyNow = (product) => {
        if (!isLoggedIn) {
            setShowLoginPopup(true);
            return;
        }

        setSelectedProduct(product);
    };

    // Close popup and open login modal
    const handleLogin = () => {
        setShowLoginPopup(false);

        if (onLoginClick) {
            onLoginClick();
        }
    };

    if (loading) {
        return (
            <div className="marketplace-page">
                <div className="marketplace-container">
                    <h2>Loading products...</h2>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="marketplace-page">
                <div className="marketplace-container">
                    <h2>Something went wrong</h2>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    if (selectedProduct) {
        return (
            <ProductDetails
                product={selectedProduct}
                onBack={() => setSelectedProduct(null)}
                onLoginClick={onLoginClick}
            />
        );
    }

    return (
        <div className="marketplace-page">
            <div className="marketplace-container">

                <div className="marketplace-header">
                    <h1>Marketplace</h1>


                    {/* Search */}

                    <div className="listing-search">

                        <input
                            type="text"
                            placeholder="Search products..."
                            value={localSearch}
                            onChange={(e) => setLocalSearch(e.target.value)}
                        />

                    </div>

                    {/* Categories */}

                    <div className="listing-categories">

                        {categories.map((category) => (

                            <button
                                key={category}
                                type="button"
                                className={
                                    localCategory === category ? "active" : ""
                                }
                                onClick={() => setLocalCategory(category)}
                            >
                                {category}

                            </button>

                        ))}

                    </div>
                    {selectedCategory && (
                        <p>
                            Category: <strong>{selectedCategory}</strong>
                        </p>
                    )}

                    {searchQuery && (
                        <p>
                            Search results for: <strong>{searchQuery}</strong>
                        </p>
                    )}
                </div>

                {filteredProducts.length === 0 ? (
                    <div className="empty-marketplace">
                        <h3>No products found</h3>

                        <p>
                            Try searching with another keyword or category.
                        </p>
                    </div>
                ) : (
                    <>


                        <div className="listing-grid">


                            {filteredProducts.map((product) => (
                                <div className="product-card listing-card" key={product._id}>

                                    <div className="listing-image-wrap">

                                        {product.image ? (
                                            <img
                                                src={product.image}
                                                alt={product.name}
                                                className="listing-image"
                                            />
                                        ) : (
                                            <div className="no-image">
                                                No Image
                                            </div>
                                        )}

                                    </div>

                                    <div className="product-info listing-content">

                                        <span className="product-category">
                                            {product.category}
                                        </span>

                                        <h2>{product.name}</h2>

                                        <p className="product-description">
                                            {product.description}
                                        </p>

                                        <div className="product-bottom">
                                            <strong>৳{product.price}</strong>
                                            <span>{product.condition}</span>
                                        </div>

                                        <p className="product-stock">
                                            {Number(product.stockQuantity) > 0
                                                ? `Available Stock: ${product.stockQuantity}`
                                                : "Stock Out"}
                                        </p>

                                        <p className="product-location">
                                            📍 {product.location}
                                        </p>

                                        {product.seller && (
                                            <p className="product-seller">
                                                Seller: {product.seller.name}
                                            </p>
                                        )}

                                        <button
                                            className="view-details-btn"
                                            type="button"
                                            disabled={Number(product.stockQuantity) <= 0}
                                            onClick={() => handleBuyNow(product)}
                                        >
                                            {Number(product.stockQuantity) > 0
                                                ? "Buy Now →"
                                                : "Stock Out"}
                                        </button>

                                    </div>
                                </div>
                            ))}

                        </div>
                    </>
                )}

                {/* Login Required Popup */}
                {showLoginPopup && (
                    <div
                        className="login-popup-overlay"
                        onClick={() => setShowLoginPopup(false)}
                    >
                        <div
                            className="login-popup"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                className="popup-close"
                                onClick={() => setShowLoginPopup(false)}
                                aria-label="Close popup"
                            >
                                ×
                            </button>

                            <div className="popup-icon">
                                <span>🔐</span>
                            </div>

                            <h2>Login Required!</h2>

                            <p className="popup-subtitle">
                                You're just one step away!
                            </p>

                            <p className="popup-message">
                                Please log in to your ShareMart account
                                before buying this product.
                            </p>

                            <button
                                className="popup-login-btn"
                                onClick={handleLogin}
                            >
                                Login Now →
                            </button>

                            <button
                                className="popup-cancel-btn"
                                onClick={() => setShowLoginPopup(false)}
                            >
                                Maybe Later
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

export default Marketplace;
