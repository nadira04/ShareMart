
import nodemailer from "nodemailer";

const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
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
        // Verify that the request comes from our Render backend.
        const secret = req.headers["x-email-secret"];

        if (
            !process.env.ORDER_EMAIL_SECRET ||
            secret !== process.env.ORDER_EMAIL_SECRET
        ) {
            return res.status(401).json({
                message: "Unauthorized request."
            });
        }

        const {
            customerEmail,
            customerName,
            orderNumber,
            productName,
            quantity,
            status
        } = req.body || {};

        const allowedStatuses = [
            "Processing",
            "Shipped",
            "Delivered"
        ];

        if (
            !customerEmail ||
            !customerName ||
            !orderNumber ||
            !productName ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid order notification details."
            });
        }

        if (
            !process.env.EMAIL_USER ||
            !process.env.EMAIL_APP_PASSWORD
        ) {
            throw new Error("Email environment variables are missing.");
        }

        const messages = {
            Processing:
                "Your order is now being processed by the seller.",

            Shipped:
                "Good news! Your order has been shipped.",

            Delivered:
                "Your order has been successfully delivered."
        };

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_APP_PASSWORD.replace(/\s/g, "")
            }
        });

        const safeName = escapeHtml(customerName);
        const safeOrderNumber = escapeHtml(orderNumber);
        const safeProductName = escapeHtml(productName);
        const safeStatus = escapeHtml(status);

        const info = await transporter.sendMail({
            from: `"ShareMart" <${process.env.EMAIL_USER}>`,
            to: customerEmail,
            subject: `ShareMart Order Update - ${status}`,

            text: `
Hello ${customerName},

${messages[status]}

Order Number: ${orderNumber}
Product: ${productName}
Quantity: ${quantity}
Status: ${status}

Thank you for choosing ShareMart.
ShareMart Team
            `,

            html: `
                <div style="
                    font-family: Arial, sans-serif;
                    max-width: 600px;
                    margin: auto;
                    padding: 25px;
                    border: 1px solid #eeeeee;
                    border-radius: 10px;
                    line-height: 1.7;
                    color: #333;
                ">
                    <h2 style="color: #8b5e3c;">
                        ShareMart Order Update
                    </h2>

                    <p>Hello ${safeName},</p>

                    <p>${messages[status]}</p>

                    <div style="
                        background: #f5f7fa;
                        padding: 18px;
                        border-radius: 8px;
                    ">
                        <p><strong>Order Number:</strong> ${safeOrderNumber}</p>
                        <p><strong>Product:</strong> ${safeProductName}</p>
                        <p><strong>Quantity:</strong> ${quantity}</p>
                        <p><strong>Status:</strong> ${safeStatus}</p>
                    </div>

                    <p>Thank you for choosing ShareMart!</p>
                    <p>Best regards,<br/>ShareMart Team</p>
                </div>
            `
        });

        console.log("ORDER STATUS EMAIL SENT:", {
            messageId: info.messageId,
            customerEmail,
            status
        });

        return res.status(200).json({
            success: true,
            message: "Order notification email sent successfully."
        });

    } catch (error) {
        console.error("ORDER STATUS EMAIL ERROR:", {
            code: error.code,
            message: error.message
        });

        return res.status(500).json({
            success: false,
            message: "Failed to send order notification email."
        });
    }
}
