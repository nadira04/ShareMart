import { useState } from "react";
import { MapPin, Loader2 } from "lucide-react";

function LocationPicker({ value, onChange, placeholder = "Enter pickup location" }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleGetCurrentLocation = () => {
        setError("");

        if (!navigator.geolocation) {
            setError("Your browser does not support location detection.");
            return;
        }

        setLoading(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;

                try {
                    // Free OpenStreetMap Reverse Geocoding API
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`
                    );

                    const data = await response.json();

                    if (data?.display_name) {
                        onChange(data.display_name);
                    } else {
                        onChange(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
                    }
                } catch {
                    // নেটওয়ার্ক বা API সমস্যা হলে শুধু lat, lng বসিয়ে দেবে
                    onChange(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
                } finally {
                    setLoading(false);
                }
            },
            (err) => {
                setLoading(false);
                if (err.code === 1) {
                    setError("Location permission denied. Please allow access or type manually.");
                } else {
                    setError("Could not detect location. Please try again.");
                }
            },
            { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
        );
    };

    return (
        <div style={{ width: "100%" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    required
                    style={{
                        flex: "1",
                        minWidth: "200px",
                        padding: "11px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                    }}
                />

                <button
                    type="button"
                    onClick={handleGetCurrentLocation}
                    disabled={loading}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "10px 14px",
                        backgroundColor: "#dbeafe",
                        color: "#163252",
                        border: "1px solid #93c5fd",
                        borderRadius: "8px",
                        fontSize: "13px",
                        fontWeight: "600",
                        cursor: loading ? "not-allowed" : "pointer",
                        whiteSpace: "nowrap",
                        transition: "all 0.2s ease",
                    }}
                    onMouseEnter={(e) => {
                        if (!loading) {
                            e.currentTarget.style.backgroundColor = "#1e3a5f";
                            e.currentTarget.style.color = "#ffffff";
                            e.currentTarget.style.borderColor = "#1e3a5f";
                        }
                    }}
                    onMouseLeave={(e) => {
                        if (!loading) {
                            e.currentTarget.style.backgroundColor = "#dbeafe";
                            e.currentTarget.style.color = "#163252";
                            e.currentTarget.style.borderColor = "#93c5fd";
                        }
                    }}
                >
                    {loading ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            Detecting...
                        </>
                    ) : (
                        <>
                            <MapPin size={16} />
                            Use My Location
                        </>
                    )}
                </button>
            </div>

            {error && (
                <p style={{ color: "#d93025", fontSize: "12px", marginTop: "6px" }}>
                    {error}
                </p>
            )}
        </div>
    );
}

export default LocationPicker;