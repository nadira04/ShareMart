
import nodemailer from "nodemailer";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({
            message: "Method not allowed",
        });
    }

    try {
        const secret = process.env.OTP_EMAIL_SECRET;
        const authHeader = req.headers.authorization;

        if (!secret || authHeader !== `Bearer ${secret}`) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }

        const { email, otp } = req.body || {};

        if (
            !email ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !otp ||
            !/^\d{6}$/.test(String(otp))
        ) {
            return res.status(400).json({
                message: "Invalid email or OTP",
            });
        }

        if (
            !process.env.EMAIL_USER ||
            !process.env.EMAIL_APP_PASSWORD
        ) {
            throw new Error("Email environment variables are missing.");
        }

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_APP_PASSWORD,
            },
        });

        await transporter.sendMail({
            from: `"ShareMart" <${process.env.EMAIL_USER}>`,
            to: email.trim().toLowerCase(),
            subject: "ShareMart - Email Verification Code",
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>ShareMart Email Verification</h2>
                    <p>Your checkout verification code is:</p>
                    <h1 style="letter-spacing: 6px; color: #2f7d3c;">
                        ${otp}
                    </h1>
                    <p>This code will expire in 5 minutes.</p>
                    <p>Do not share this code with anyone.</p>
                    <p>Thank you for using ShareMart!</p>
                </div>
            `,
        });

        return res.status(200).json({
            message: "Verification code sent successfully.",
        });

    } catch (error) {
        console.error("Vercel OTP Email Error:", error);

        return res.status(500).json({
            message: "Failed to send OTP email.",
        });
    }
}
