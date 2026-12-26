
const express = require("express");
const router = express.Router();

const {
    createContact,
    getContacts,
    updateContactStatus,
    deleteContact
} = require("../controllers/contactController");

router.post("/", createContact);

module.exports = router;
