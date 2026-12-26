
import React, { useState } from "react";
import { Mail, MapPin, Phone, Send, MessageCircle } from "lucide-react";
import "./Contact.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "");

const Contact = () => {
    const [form, setForm] = useState({
        name: "",
        email: "",
        subject: "",
        message: "",
    });

    const [sending, setSending] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSuccess("");
        setError("");

        if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
            setError("Please fill in all required fields.");
            return;
        }

        setSending(true);

        try {
            const response = await fetch(`${API_URL}/api/contact`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to send message.");
            }

            setSuccess(result.message || "Message sent successfully!");
            setForm({ name: "", email: "", subject: "", message: "" });
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setSending(false);
        }
    };

    return (
        <section className="contact-page">
            <div className="contact-container">

                <div className="contact-heading">
                    <span>GET IN TOUCH</span>
                    <h1>Contact <strong>Us</strong></h1>
                    <p>
                        Have questions or need assistance? We would love to hear from you.
                        Send us a message and our team will be happy to help.
                    </p>
                </div>

                <div className="contact-layout">

                    <div className="contact-info">
                        <span className="contact-small-title">CONTACT INFORMATION</span>
                        <h2>Let's start a conversation.</h2>


                        <div className="contact-info-list">
                            <div className="contact-info-item">
                                <div className="contact-info-icon"><Mail /></div>
                                <div>
                                    <h4>Email Us</h4>
                                    <p>nadira.nasir04@gmail.com</p>
                                </div>
                            </div>

                            <div className="contact-info-item">
                                <div className="contact-info-icon"><Phone /></div>
                                <div>
                                    <h4>Call Us</h4>
                                    <p>+880 1796047492</p>
                                </div>
                            </div>

                            <div className="contact-info-item">
                                <div className="contact-info-icon"><MapPin /></div>
                                <div>
                                    <h4>Our Location</h4>
                                    <p>Sylhet, Bangladesh</p>
                                </div>
                            </div>
                        </div>

                        <div className="contact-note">
                            <MessageCircle size={22} />
                            <p>Every message matters. Thank you for being part of ShareMart!</p>
                        </div>
                    </div>

                    <div className="contact-form-card">
                        <h2>Send Us a Message</h2>
                        <p className="contact-form-subtitle">
                            Fill out the form below and we'll get back to you.
                        </p>

                        {success && <div className="contact-success">{success}</div>}
                        {error && <div className="contact-error">{error}</div>}

                        <form onSubmit={handleSubmit}>
                            <div className="contact-form-row">
                                <div className="contact-field">
                                    <label>Your Name *</label>
                                    <input
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        placeholder="Enter your name"
                                        required
                                    />
                                </div>

                                <div className="contact-field">
                                    <label>Email Address *</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="Enter your email"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="contact-field">
                                <label>Subject</label>
                                <input
                                    name="subject"
                                    value={form.subject}
                                    onChange={handleChange}
                                    placeholder="What is this about?"
                                />
                            </div>

                            <div className="contact-field">
                                <label>Your Message *</label>
                                <textarea
                                    name="message"
                                    value={form.message}
                                    onChange={handleChange}
                                    placeholder="Write your message here..."
                                    rows="6"
                                    required
                                />
                            </div>

                            <button type="submit" disabled={sending}>
                                <Send size={17} />
                                {sending ? "Sending..." : "Send Message"}
                            </button>
                        </form>
                    </div>

                </div>
            </div>
        </section>
    );
};

export default Contact;
