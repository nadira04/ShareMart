
import { useState } from "react";
import LocationPicker from "../components/LocationPicker";

function AddDiscountProduct({ onBack }) {
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        price: "",
        category: "",
        location: "",
        discountPercentage: "",
        expiryDate: "",
        stockQuantity: "1",
    });

    const [image, setImage] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleImageChange = (e) => {
        setImage(e.target.files[0] || null);
    };

    const originalPrice = Number(formData.price);
    const discount = Number(formData.discountPercentage);

    const discountPrice =
        originalPrice > 0 && discount >= 1 && discount <= 99
            ? (originalPrice * (100 - discount)) / 100
            : 0;

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!formData.expiryDate ||
            new Date(formData.expiryDate) <= new Date()) {
            setError("Please select a future expiry date and time.");
            return;
        }

        if (!Number.isInteger(Number(formData.stockQuantity)) ||
            Number(formData.stockQuantity) < 0) {
            setError("Please enter a valid stock quantity.");
            return;
        }

        if (!image) {
            setError("Please select a product image.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setError("Please login first.");
            return;
        }

        const data = new FormData();

        data.append("name", formData.name.trim());
        data.append("description", formData.description.trim());
        data.append("price", formData.price);
        data.append("category", formData.category);
        data.append("location", formData.location.trim());
        data.append("discountPercentage", formData.discountPercentage);
        data.append("stockQuantity", formData.stockQuantity);
        data.append(
            "expiryDate",
            new Date(formData.expiryDate).toISOString()
        );
        data.append("image", image);

        try {
            setLoading(true);

            const response = await fetch(
                "https://sharemart.onrender.com/api/products/discount",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: data,
                }
            );

            const result = await response.json();

            if (!response.ok) {
                setError(result.message || "Failed to add discount product");
                return;
            }

            setMessage(
                "Discount product submitted successfully! Pending for admin approval."
            );

            setFormData({
                name: "",
                description: "",
                price: "",
                category: "",
                location: "",
                discountPercentage: "",
                expiryDate: "",
                stockQuantity: "1",
            });

            setImage(null);

            const fileInput = document.getElementById(
                "discount-product-image"
            );

            if (fileInput) {
                fileInput.value = "";
            }

        } catch (error) {
            setError("Server connection failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="add-product-page">
            <div className="add-product-container">
                <h1>Discount Product Form</h1>

                <p>
                    Sell products at a special discount before their expiry date.
                </p>

                {onBack && (
                    <button
                        type="button"
                        className="back-to-dashboard-btn"
                        onClick={onBack}
                    >
                        ← Back to Dashboard
                    </button>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Product Name</label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Original Price (BDT)</label>
                        <input
                            type="number"
                            name="price"
                            min="0.01"
                            step="0.01"
                            value={formData.price}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Discount Percentage (%)</label>
                        <input
                            type="number"
                            name="discountPercentage"
                            min="1"
                            max="99"
                            step="1"
                            value={formData.discountPercentage}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Discount Price (BDT)</label>
                        <input
                            type="text"
                            value={discountPrice > 0 ? discountPrice.toFixed(2) : ""}
                            placeholder="Automatically calculated"
                            readOnly
                        />
                    </div>

                    <div className="form-group">
                        <label>Stock Quantity</label>
                        <input
                            type="number"
                            name="stockQuantity"
                            min="0"
                            step="1"
                            value={formData.stockQuantity}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Category</label>
                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Category</option>
                            <option value="Food">Food</option>
                            <option value="Grocery">Grocery</option>
                            <option value="Bakery">Bakery</option>
                            <option value="Electronics">Electronics</option>
                            <option value="Mobile">Mobile</option>
                            <option value="Laptop">Laptop</option>
                            <option value="Furniture">Furniture</option>
                            <option value="Books">Books</option>
                            <option value="Fashion">Fashion</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Location *</label>
                        <LocationPicker
                            value={formData.location}
                            onChange={(newLocation) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    location: newLocation,
                                }))
                            }
                            placeholder="Enter location or click Use My Location"
                        />
                    </div>

                    <div className="form-group">
                        <label>Expiry Date and Time</label>
                        <input
                            type="datetime-local"
                            name="expiryDate"
                            min={new Date(
                                Date.now() - new Date().getTimezoneOffset() * 60000
                            ).toISOString().slice(0, 16)}
                            value={formData.expiryDate}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Product Image</label>
                        <input
                            id="discount-product-image"
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            required
                        />

                        {image && <small>Selected: {image.name}</small>}
                    </div>

                    {discountPrice > 0 && (
                        <div className="discount-preview">
                            <h3>Discount Preview</h3>
                            <p>Original Price: ৳{originalPrice.toFixed(2)}</p>
                            <p>Discount: {discount}%</p>
                            <h2>Discount Price: ৳{discountPrice.toFixed(2)}</h2>
                        </div>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Submitting..." : "Add Discount Product"}
                    </button>
                </form>

                {message && (
                    <div className="success-message">{message}</div>
                )}

                {error && (
                    <div className="error-message">{error}</div>
                )}
            </div>
        </div>
    );
}

export default AddDiscountProduct;
