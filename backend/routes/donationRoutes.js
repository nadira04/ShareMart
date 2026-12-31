
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const permissionMiddleware = require("../middleware/permissionMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
    createDonation,
    updateDonation,
    deleteDonation,
    getDonations,
    getMyDonations,
    getMyAcceptedDonations,
    getMyRequests,
    requestDonation,
    updateDonationRequest,
    getPendingDonations,
    reviewDonation
} = require("../controllers/donationController");

router.get("/", getDonations);

router.post(
    "/",
    authMiddleware,
    roleMiddleware("donor"),
    permissionMiddleware("donation.create"),
    upload.single("image"),
    createDonation
);

router.get(
    "/my",
    authMiddleware,
    roleMiddleware("donor"),
    getMyDonations
);
// Update own donation
router.put(
    "/:id",
    authMiddleware,
    roleMiddleware("donor"),
    permissionMiddleware("donation.update"),
    upload.single("image"),
    updateDonation
);

// Delete own donation
router.delete(
    "/:id",
    authMiddleware,
    roleMiddleware("donor"),
    permissionMiddleware("donation.delete"),
    deleteDonation
);
router.get(
    "/my-accepted",
    authMiddleware,
    roleMiddleware("user", "ngo"),
    getMyAcceptedDonations
);

router.get(
    "/my-requests",
    authMiddleware,
    roleMiddleware("user", "ngo"),
    permissionMiddleware("donation.request"),
    getMyRequests
);

router.post(
    "/:id/request",
    authMiddleware,
    roleMiddleware("user", "ngo"),
    permissionMiddleware("donation.request"),
    requestDonation
);

router.patch(
    "/:id/requests/:requestId",
    authMiddleware,
    roleMiddleware("donor"),
    permissionMiddleware("donation.accept"),
    updateDonationRequest
);

router.get(
    "/admin/pending",
    authMiddleware,
    roleMiddleware("admin"),
    getPendingDonations
);

router.patch(
    "/admin/:id/review",
    authMiddleware,
    roleMiddleware("admin"),
    permissionMiddleware("donation.approve"),
    reviewDonation
);

module.exports = router;
