
import { useEffect, useState } from "react";
import { Heart, ArrowLeft, ImagePlus, X } from "lucide-react";
import "./AdminDashboard.css";

const API = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "") + "/api";

function AddDonation({ onBack, onSuccess }) {
    const [form, setForm] = useState({
        title: "",
        description: "",
        category: "Food",
        quantity: "",
        location: "",
        expiryDate: "",
    });

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!imageFile) {
            setImagePreview("");
            return;
        }

        const previewUrl = URL.createObjectURL(imageFile);
        setImagePreview(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);
    }, [imageFile]);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please select a JPG, PNG or WEBP image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        setError("");
        setImageFile(file);
    };

    const removeImage = () => {
        setImageFile(null);

        const fileInput = document.getElementById("donationImage");

        if (fileInput) {
            fileInput.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setMessage("");
        setError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please login again.");
            }

            const formData = new FormData();

            formData.append("title", form.title.trim());
            formData.append("description", form.description.trim());
            formData.append("category", form.category);
            formData.append("quantity", form.quantity);
            formData.append("location", form.location.trim());

            if (form.category === "Food") {
                if (!form.expiryDate) {
                    throw new Error("Please select food expiry date.");
                }

                formData.append("expiryDate", form.expiryDate);
            }

            if (imageFile) {
                formData.append("image", imageFile);
            }

            const response = await fetch(`${API}/donations`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to submit donation."
                );
            }

            setMessage(
                data.message || "Donation submitted for admin approval!"
            );

            setForm({
                title: "",
                description: "",
                category: "Food",
                quantity: "",
                location: "",
                expiryDate: "",
            });

            setImageFile(null);

            const fileInput = document.getElementById("donationImage");

            if (fileInput) {
                fileInput.value = "";
            }

            if (onSuccess) {
                onSuccess();
            }
        } catch (err) {
            setError(err.message || "Could not connect to the server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-container">
            <main
                className="dashboard-main"
                style={{
                    maxWidth: "850px",
                    margin: "0 auto",
                    width: "100%",
                }}
            >
                <div className="dashboard-topbar">
                    {onBack && (
                        <button
                            type="button"
                            className="donation-form-back"
                            onClick={onBack}
                            disabled={loading}
                        >
                            <ArrowLeft size={18} />
                            Back
                        </button>
                    )}

                    <div>
                        <h2>Create Donation</h2>
                        <p>
                            Share useful items with people who need them.
                        </p>
                    </div>
                </div>

                <section className="dashboard-section">
                    <div className="section-header">
                        <h2>
                            <Heart size={22} />
                            Donation Details
                        </h2>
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

                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: "16px" }}>
                            <label htmlFor="title">
                                Donation Title *
                            </label>

                            <input
                                id="title"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                placeholder="e.g. Fresh vegetables"
                                required
                                maxLength={120}
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "6px",
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: "16px" }}>
                            <label htmlFor="description">
                                Description *
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Describe the items you want to donate"
                                required
                                rows={4}
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "6px",
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: "16px" }}>
                            <label htmlFor="category">
                                Category *
                            </label>

                            <select
                                id="category"
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                required
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "6px",
                                }}
                            >
                                <option value="Food">Food</option>
                                <option value="Clothes">Clothes</option>
                                <option value="Books">Books</option>
                                <option value="Furniture">Furniture</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: "16px" }}>
                            <label htmlFor="quantity">
                                Quantity *
                            </label>

                            <input
                                id="quantity"
                                name="quantity"
                                type="number"
                                min="1"
                                step="1"
                                value={form.quantity}
                                onChange={handleChange}
                                placeholder="Enter quantity"
                                required
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "6px",
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: "16px" }}>
                            <label htmlFor="location">
                                Pickup Location *
                            </label>

                            <input
                                id="location"
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                placeholder="Enter location"
                                required
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "6px",
                                }}
                            />
                        </div>

                        {form.category === "Food" && (
                            <div style={{ marginBottom: "16px" }}>
                                <label htmlFor="expiryDate">
                                    Food Expiry Date *
                                </label>

                                <input
                                    id="expiryDate"
                                    name="expiryDate"
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    value={form.expiryDate}
                                    onChange={handleChange}
                                    required
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        marginTop: "6px",
                                    }}
                                />
                            </div>
                        )}

                        {/* IMAGE UPLOAD */}
                        <div className="donation-image-upload">
                            <label htmlFor="donationImage">
                                Donation Image (Optional)
                            </label>

                            <label
                                htmlFor="donationImage"
                                className="donation-image-picker"
                            >
                                <ImagePlus size={28} />

                                <span>
                                    Click to upload donation image
                                </span>

                                <small>
                                    JPG, PNG or WEBP · Maximum 5 MB
                                </small>
                            </label>

                            <input
                                id="donationImage"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleImageChange}
                                hidden
                            />

                            {imagePreview && (
                                <div className="donation-image-preview">
                                    <img
                                        src={imagePreview}
                                        alt="Donation preview"
                                    />

                                    <button
                                        type="button"
                                        onClick={removeImage}
                                        disabled={loading}
                                        aria-label="Remove image"
                                    >
                                        <X size={18} />
                                        Remove Image
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="donation-form-actions">
                            {onBack && (
                                <button
                                    type="button"
                                    className="donation-form-back"
                                    onClick={onBack}
                                    disabled={loading}
                                >
                                    <ArrowLeft size={18} />
                                    Back
                                </button>
                            )}

                            <button
                                type="submit"
                                className="donation-form-submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Submitting..."
                                    : "Submit Donation"}
                            </button>
                        </div>
                    </form>
                </section>
            </main>
        </div>
    );
}

export default AddDonation;
