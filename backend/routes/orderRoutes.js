
const express = require("express");
const router = express.Router();

const {
    createDiscountOrder,
} = require("../controllers/orderController");

router.post("/", createDiscountOrder);

module.exports = router;
