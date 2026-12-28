
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const EmailOtp = require("../models/emailOtp");
const transporter = require("../config/emailConfig");

// Send OTP
const sendCheckoutOtp = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingOtp = await EmailOtp.findOne({
            email: normalizedEmail,
            purpose: "checkout",
        });

        const now = Date.now();

        if (existingOtp) {
            const timeSinceLastSend =
                now - existingOtp.createdAt.getTime();

            if (timeSinceLastSend < 60000) {
                const remainingSeconds = Math.ceil(
                    (60000 - timeSinceLastSend) / 1000
                );

                return res.status(429).json({
                    message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
                });
            }

            if (
                existingOtp.expiresAt.getTime() > now &&
                existingOtp.attempts >= 5
            ) {
                return res.status(429).json({
                    message: "Maximum OTP attempts reached. Please try again after expiry.",
                });
            }

            await EmailOtp.deleteOne({ _id: existingOtp._id });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        const otpHash = await bcrypt.hash(otp, 10);

        await EmailOtp.create({
            email: normalizedEmail,
            otpHash,
            purpose: "checkout",
            attempts: 0,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
            verified: false,
        });

        await transporter.sendMail({
            from: `"ShareMart" <${process.env.EMAIL_USER}>`,
            to: normalizedEmail,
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
        console.error("Send OTP Error:", error);

        return res.status(500).json({
            message: "Failed to send verification code. Please try again.",
        });
    }
};

// Verify OTP
const verifyCheckoutOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (
            !email ||
            !otp ||
            !/^\d{6}$/.test(String(otp))
        ) {
            return res.status(400).json({
                message: "Please provide a valid email and 6-digit OTP.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const otpRecord = await EmailOtp.findOne({
            email: normalizedEmail,
            purpose: "checkout",
        });

        if (!otpRecord) {
            return res.status(400).json({
                message: "Verification code not found. Please request a new code.",
            });
        }

        if (otpRecord.verified) {
            return res.status(400).json({
                message: "This verification code has already been used.",
            });
        }

        if (otpRecord.expiresAt.getTime() <= Date.now()) {
            await EmailOtp.deleteOne({ _id: otpRecord._id });

            return res.status(400).json({
                message: "Verification code has expired. Please request a new code.",
            });
        }

        if (otpRecord.attempts >= 5) {
            return res.status(429).json({
                message: "Maximum verification attempts reached. Please request a new code after expiry.",
            });
        }

        const isMatch = await bcrypt.compare(
            String(otp),
            otpRecord.otpHash
        );

        if (!isMatch) {
            otpRecord.attempts += 1;
            await otpRecord.save();

            return res.status(400).json({
                message: `Incorrect verification code. ${5 - otpRecord.attempts} attempts remaining.`,
            });
        }

        otpRecord.verified = true;
        await otpRecord.save();

        return res.status(200).json({
            message: "Email verified successfully.",
        });

    } catch (error) {
        console.error("Verify OTP Error:", error);

        return res.status(500).json({
            message: "OTP verification failed.",
        });
    }
};

module.exports = {
    sendCheckoutOtp,
    verifyCheckoutOtp,
};
