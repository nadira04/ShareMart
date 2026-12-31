
import nodemailer from "nodemailer";

const RENDER_API_URL = (
    process.env.RENDER_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "");

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({
            message: "Method not allowed"
        });
    }

    try {
        const authHeader = req.headers.authorization;

        if (!authHeader?.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required."
            });
        }

        const { recipientType, subject, message } = req.body || {};

        const allowedTypes = [
            "all",
            "user",
            "donor",
            "seller",
            "ngo"
        ];

        if (!allowedTypes.includes(recipientType)) {
            return res.status(400).json({
                message: "Invalid recipient category."
            });
        }

        if (
            typeof subject !== "string" ||
            typeof message !== "string" ||
            !subject.trim() ||
            !message.trim()
        ) {
            return res.status(400).json({
                message: "Subject and message are required."
            });
        }

        if (
            subject.trim().length > 150 ||
            message.trim().length > 10000
        ) {
            return res.status(400).json({
                message: "Email content exceeds the allowed limit."
            });
        }

        if (
            !process.env.EMAIL_USER ||
            !process.env.EMAIL_APP_PASSWORD
        ) {
            throw new Error("Email environment variables are missing.");
        }

        // Fetch recipients from Render.
        // Render validates authentication and email.send permission.
        const subscriberResponse = await fetch(
            `${RENDER_API_URL}/api/admin/subscribers?recipientType=${encodeURIComponent(recipientType)}`,
            {
                method: "GET",
                headers: {
                    Authorization: authHeader
                }
            }
        );

        const subscriberData = await subscriberResponse.json();

        if (!subscriberResponse.ok) {
            return res.status(subscriberResponse.status).json({
                success: false,
                message: subscriberData.message ||
                    "Unable to access recipients."
            });
        }

        const subscribers = subscriberData.subscribers || [];

        if (subscribers.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid recipients found."
            });
        }

        // Gmail transporter
        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_APP_PASSWORD.replace(/\s/g, "")
            }
        });

        const safeMessage = escapeHtml(message.trim())
            .replace(/\r?\n/g, "<br>");

        let sent = 0;
        let failed = 0;

        const failedEmails = [];

        // Send emails in batches of 5
        const batchSize = 5;

        for (
            let i = 0;
            i < subscribers.length;
            i += batchSize
        ) {
            const batch = subscribers.slice(i, i + batchSize);

            const results = await Promise.allSettled(
                batch.map((user) =>
                    transporter.sendMail({
                        from: `"ShareMart" <${process.env.EMAIL_USER}>`,
                        to: user.email,
                        subject: subject.trim(),
                        text: message.trim(),

                        html: `
                            <div style="
                                font-family: Arial, sans-serif;
                                line-height: 1.7;
                                color: #333;
                            ">
                                <h2 style="color: #8b5e3c;">
                                    ShareMart
                                </h2>

                                <p>Hello ${escapeHtml(user.name || "User")},</p>

                                <p>${safeMessage}</p>

                                <br />

                                <p>
                                    Thank you for being part of ShareMart.
                                </p>

                                <p>
                                    Best regards,<br />
                                    ShareMart Team
                                </p>
                            </div>
                        `
                    })
                )
            );

            results.forEach((result, index) => {
                if (result.status === "fulfilled") {
                    sent++;
                } else {
                    failed++;

                    const error = result.reason;

                    console.error("EMAIL FAILED:", {
                        recipient: batch[index].email,
                        code: error?.code,
                        message: error?.message
                    });

                    failedEmails.push({
                        email: batch[index].email,
                        error: error?.message || "Unknown error",
                        code: error?.code || "UNKNOWN"
                    });
                }
            });
        }

        console.log("SHAREMART BULK EMAIL RESULTS:", {
            total: subscribers.length,
            sent,
            failed
        });

        return res.status(200).json({
            success: failed === 0,
            total: subscribers.length,
            sent,
            failed,
            failedEmails,
            message: `Bulk email completed. ${sent} sent, ${failed} failed.`
        });

    } catch (error) {
        console.error("VERCEL BULK EMAIL ERROR:", {
            code: error.code,
            message: error.message
        });

        return res.status(500).json({
            success: false,
            message: "Failed to send bulk emails. Please try again."
        });
    }
}
