
import { useEffect, useState } from "react";
import "./ListingPages.css";
function DiscountPage({ onProductClick, onAddToCart }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [now, setNow] = useState(Date.now());
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    const categories = [
        "All",
        ...new Set(
            products
                .map((product) => product.category)
                .filter(Boolean)
        )
    ];
    useEffect(() => {
        const fetchDiscountProducts = async () => {
            try {
                const response = await fetch(
                    "https://sharemart.onrender.com/api/products/discount"
                );

                const data = await response.json();

                if (!response.ok) {
                    setError(data.message || "Failed to load discount products");
                    return;
                }

                setProducts(data.products || []);
            } catch (error) {
                setError("Server connection failed.");
            } finally {
                setLoading(false);
            }
        };

        fetchDiscountProducts();
    }, []);

    useEffect(() => {
        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const getCountdown = (expiryDate) => {
        const difference = new Date(expiryDate).getTime() - now;

        if (difference <= 0) {
            return "EXPIRED";
        }

        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor(
            (difference / (1000 * 60 * 60)) % 24
        );
        const minutes = Math.floor(
            (difference / (1000 * 60)) % 60
        );
        const seconds = Math.floor(
            (difference / 1000) % 60
        );

        return `${days}d ${hours}h ${minutes}m ${seconds}s`;
    };

    const activeProducts = products.filter((product) => {

        const isActive =
            new Date(product.expiryDate).getTime() > now;

        const categoryMatch =
            selectedCategory === "All" ||
            product.category?.toLowerCase() ===
            selectedCategory.toLowerCase();

        const searchableText = [
            product.name,
            product.description,
            product.category,
            product.location
        ].filter(Boolean).join(" ").toLowerCase();

        const searchMatch = searchableText.includes(
            search.toLowerCase().trim()
        );

        return isActive && categoryMatch && searchMatch;
    });

    const handleAddToCart = (event, product) => {
        event.stopPropagation();

        if (!product.stockQuantity || product.stockQuantity < 1) {
            return;
        }

        if (new Date(product.expiryDate).getTime() <= Date.now()) {
            return;
        }

        if (onAddToCart) {
            onAddToCart(product);
        }
    };

    if (loading) {
        return <div>Loading discount products...</div>;
    }

    if (error) {
        return <div>{error}</div>;
    }

    return (
        <div className="marketplace-page">
            <div className="marketplace-container">
                <div className="marketplace-header">
                    <h1>Discount Products</h1>
                    <div className="listing-search">

                        <input
                            type="text"
                            placeholder="Search discount products..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                    </div>

                    <div className="listing-categories">

                        {categories.map((category) => (

                            <button
                                key={category}
                                type="button"
                                className={
                                    selectedCategory === category ? "active" : ""
                                }
                                onClick={() => setSelectedCategory(category)}
                            >
                                {category}

                            </button>

                        ))}

                    </div>

                </div>

                {activeProducts.length === 0 ? (
                    <div className="empty-marketplace">
                        <h3>No Discount Products Available</h3>

                        <p>
                            Active discount products will appear here.
                            Please check again later.
                        </p>
                    </div>
                ) : (
                    <div className="listing-grid">
                        {activeProducts.map((product) => (
                            <div
                                className="product-card discount-product-card listing-card"
                                key={product._id}
                                onClick={() => onProductClick(product)}
                            >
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

                                    <div className="discount-prices">
                                        <span className="original-price">
                                            ৳{product.price}
                                        </span>

                                        <strong className="discount-price">
                                            ৳{product.discountPrice}
                                        </strong>
                                    </div>

                                    <div className="discount-countdown">
                                        <span>Offer ends in</span>

                                        <strong>
                                            {getCountdown(product.expiryDate)}
                                        </strong>
                                    </div>





                                    <button
                                        type="button"
                                        className="add-to-cart-btn"
                                        disabled={
                                            !product.stockQuantity ||
                                            product.stockQuantity < 1
                                        }
                                        onClick={(event) =>
                                            handleAddToCart(event, product)
                                        }
                                    >
                                        {!product.stockQuantity ||
                                            product.stockQuantity < 1
                                            ? "Out of Stock"
                                            : "Add to Cart"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default DiscountPage;
