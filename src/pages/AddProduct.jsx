
import { useState } from "react";
import LocationPicker from "../components/LocationPicker";
function AddProduct({ onBack }) {
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        price: "",
        category: "",
        condition: "",
        location: "",
        stockQuantity: "1",
    });

    const [image, setImage] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleImageChange = (e) => {
        setImage(e.target.files[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (
            !Number.isInteger(Number(formData.stockQuantity)) ||
            Number(formData.stockQuantity) < 0
        ) {
            setError("Stock quantity must be a valid non-negative number.");
            return;
        }

        const token = localStorage.getItem("token");
        const data = new FormData();

        Object.entries(formData).forEach(([key, value]) => {
            data.append(key, value);
        });

        if (image) {
            data.append("image", image);
        }

        try {
            const response = await fetch(
                "https://sharemart.onrender.com/api/products",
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
                setError(result.message || "Failed to add product");
                return;
            }

            setMessage(
                "Product submitted successfully! Pending for admin approval."
            );

            setFormData({
                name: "",
                description: "",
                price: "",
                category: "",
                condition: "",
                location: "",
                stockQuantity: "1",
            });

            setImage(null);

            document.getElementById("product-image").value = "";
        } catch (error) {
            setError("Server connection failed.");
        }
    };

    return (
        <div className="add-product-page">
            <div className="add-product-container">
                <h1>Add Second-Hand Product</h1>

                <p>
                    Sell your used products on ShareMart Marketplace.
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
                            placeholder="Example: Dell Latitude 5420"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            name="description"
                            placeholder="Describe your product..."
                            value={formData.description}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Price (BDT)</label>
                        <input
                            type="number"
                            name="price"
                            min="0"
                            placeholder="Example: 25000"
                            value={formData.price}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Available Stock Quantity</label>
                        <input
                            type="number"
                            name="stockQuantity"
                            min="0"
                            step="1"
                            placeholder="Example: 10"
                            value={formData.stockQuantity}
                            onChange={handleChange}
                            required
                        />
                        <small>
                            Enter how many units are available for sale.
                        </small>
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
                            <option value="Electronics">Electronics</option>
                            <option value="Mobile">Mobile</option>
                            <option value="Laptop">Laptop</option>
                            <option value="Furniture">Furniture</option>
                            <option value="Books">Books</option>
                            <option value="Fashion">Fashion</option>
                            <option value="Education">Education</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Condition</label>
                        <select
                            name="condition"
                            value={formData.condition}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select Condition</option>
                            <option value="Like New">Like New</option>
                            <option value="Good">Good</option>
                            <option value="Used">Used</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Pickup Location *</label>
                        <LocationPicker
                            value={formData.location}
                            onChange={(newLocation) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    location: newLocation,
                                }))
                            }
                            placeholder="Enter pickup address or click Use My Location"
                        />
                    </div>

                    <div className="form-group">
                        <label>Product Image</label>
                        <input
                            id="product-image"
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                        />

                        {image && (
                            <small>Selected: {image.name}</small>
                        )}
                    </div>

                    <button type="submit">
                        Add Product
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

export default AddProduct;
