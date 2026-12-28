
const express = require("express");
const router = express.Router();

const {
    sendCheckoutOtp,
    verifyCheckoutOtp,
} = require("../controllers/emailOtpController");

router.post("/send", sendCheckoutOtp);
router.post("/verify", verifyCheckoutOtp);

module.exports = router;
