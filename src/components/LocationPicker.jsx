import { useState, useEffect, useRef } from "react";
import { MapPin, Loader2, ExternalLink } from "lucide-react";

function LocationPicker({
    value = "",
    onChange,
    placeholder = "Type address or click Use My Location",
}) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [searching, setSearching] = useState(false);
    const wrapperRef = useRef(null);

    // বাইরে ক্লিক করলে ড্রপডাউন বন্ধ হবে
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // টাইপ করার পর Address Autocomplete সার্চ (Debounce সহ)
    useEffect(() => {
        const query = typeof value === "string" ? value.trim() : "";
        if (!showSuggestions || query.length < 3) {
            setSuggestions([]);
            return;
        }

        const timer = setTimeout(async () => {
            try {
                setSearching(true);
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
                        query
                    )}&limit=5&accept-language=en&countrycodes=bd`
                );
                const data = await res.json();
                setSuggestions(Array.isArray(data) ? data : []);
            } catch {
                setSuggestions([]);
            } finally {
                setSearching(false);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [value, showSuggestions]);

    // GPS বন্ধ থাকলে IP দিয়ে আনুমানিক শহর বের করার Fallback
    const fallbackToIpLocation = async () => {
        try {
            const res = await fetch("https://ipapi.co/json/");
            const data = await res.json();
            if (data?.city) {
                const approx = [data.city, data.region, data.country_name]
                    .filter(Boolean)
                    .join(", ");
                onChange(approx);
                setError("Device GPS blocked — approximate city added. Please refine if needed.");
            } else {
                setError("Location blocked. Please type your area above to pick from suggestions.");
            }
        } catch {
            setError("Location blocked. Please type your area above to pick from suggestions.");
        } finally {
            setLoading(false);
        }
    };

    const handleGetCurrentLocation = () => {
        setError("");
        setShowSuggestions(false);

        if (!navigator.geolocation) {
            setLoading(true);
            fallbackToIpLocation();
            return;
        }

        setLoading(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;

                try {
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
                    onChange(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
                } finally {
                    setLoading(false);
                }
            },
            () => {
                // Windows/Browser পারমিশন ব্লক থাকলে IP fallback চেষ্টা করবে
                fallbackToIpLocation();
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
        );
    };

    const handleSelectSuggestion = (place) => {
        onChange(place.display_name);
        setSuggestions([]);
        setShowSuggestions(false);
        setError("");
    };

    const safeValue = typeof value === "string" ? value : "";
    const googleMapsSearchUrl = safeValue.trim()
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(safeValue)}`
        : "https://www.google.com/maps";

    return (
        <div ref={wrapperRef} style={{ width: "100%", position: "relative" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <input
                    type="text"
                    value={safeValue}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setShowSuggestions(true);
                        setError("");
                    }}
                    onFocus={() => setShowSuggestions(true)}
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

            {/* Autocomplete Suggestions Dropdown */}
            {showSuggestions && (searching || suggestions.length > 0) && (
                <ul
                    style={{
                        position: "absolute",
                        top: "calc(100% + 4px)",
                        left: 0,
                        right: 0,
                        backgroundColor: "#ffffff",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
                        listStyle: "none",
                        margin: 0,
                        padding: "4px 0",
                        zIndex: 1000,
                        maxHeight: "220px",
                        overflowY: "auto",
                    }}
                >
                    {searching && (
                        <li style={{ padding: "8px 12px", fontSize: "13px", color: "#6b7280" }}>
                            Searching places...
                        </li>
                    )}
                    {!searching &&
                        suggestions.map((place) => (
                            <li
                                key={place.place_id}
                                onClick={() => handleSelectSuggestion(place)}
                                style={{
                                    padding: "9px 12px",
                                    fontSize: "13px",
                                    color: "#1f2937",
                                    cursor: "pointer",
                                    borderBottom: "1px solid #f3f4f6",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = "#eff6ff";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = "#ffffff";
                                }}
                            >
                                {place.display_name}
                            </li>
                        ))}
                </ul>
            )}

            {/* Google Maps Helper Link */}
            <div style={{ marginTop: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                {error ? (
                    <p style={{ color: "#d93025", fontSize: "12px", margin: 0 }}>
                        {error}
                    </p>
                ) : (
                    <span style={{ fontSize: "12px", color: "#6b7280" }}>
                        Start typing your area to see suggestions.
                    </span>
                )}

                <a
                    href={googleMapsSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "12px",
                        color: "#1e3a5f",
                        fontWeight: "600",
                        textDecoration: "none",
                    }}
                >
                    Open in Google Maps
                    <ExternalLink size={12} />
                </a>
            </div>
        </div>
    );
}

export default LocationPicker;