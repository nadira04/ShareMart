
const Donation = require("../models/donation");
const User = require("../models/user");
const cloudinary = require("../config/cloudinary");
// Create a donation
const uploadDonationImage = async (file) => {
    if (!file) return "";

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        throw new Error("Only JPG, PNG and WEBP images are allowed.");
    }

    const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "sharemart/donations",
                resource_type: "image",
            },
            (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }
        );

        stream.end(file.buffer);
    });

    return result.secure_url;
};
const createDonation = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            quantity,
            location,
            expiryDate,
        } = req.body;

        if (
            !title?.trim() ||
            !description?.trim() ||
            !category ||
            !quantity ||
            !location?.trim()
        ) {
            return res.status(400).json({
                message: "Please provide all required fields.",
            });
        }

        const validCategories = [
            "Food",
            "Clothes",
            "Furniture",
            "Books",
            "Other",
        ];

        if (!validCategories.includes(category)) {
            return res.status(400).json({
                message: "Invalid donation category.",
            });
        }

        const donationQuantity = Number(quantity);

        if (
            !Number.isInteger(donationQuantity) ||
            donationQuantity < 1
        ) {
            return res.status(400).json({
                message: "Quantity must be a positive whole number.",
            });
        }

        if (
            category === "Food" &&
            (!expiryDate || new Date(expiryDate) <= new Date())
        ) {
            return res.status(400).json({
                message: "Food donation must have a future expiry date.",
            });
        }

        if (req.file && !req.file.mimetype.startsWith("image/")) {
            return res.status(400).json({
                message: "Please upload a valid image.",
            });
        }

        const imageUrl = await uploadDonationImage(req.file);

        const donation = await Donation.create({
            title: title.trim(),
            description: description.trim(),
            category,
            quantity: donationQuantity,
            location: location.trim(),
            image: imageUrl,
            expiryDate: category === "Food" ? expiryDate : undefined,
            donor: req.user.userId,
            approvalStatus: "Pending",
            status: "Available",
        });

        res.status(201).json({
            message: "Donation created successfully.",
            donation,
        });
    } catch (err) {
        console.error("CREATE DONATION ERROR:", err);

        res.status(500).json({
            message: err.message || "Failed to create donation.",
        });
    }
};
// Donor updates their own donation
const updateDonation = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            quantity,
            location,
            expiryDate,
        } = req.body;

        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                message: "Donation not found.",
            });
        }

        // Only the original donor can edit
        if (
            donation.donor.toString() !==
            req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "You can only edit your own donations.",
            });
        }

        // Donated items cannot be edited
        if (donation.status === "Donated") {
            return res.status(400).json({
                message: "Completed donations cannot be edited.",
            });
        }

        const validCategories = [
            "Food",
            "Clothes",
            "Furniture",
            "Books",
            "Other",
        ];

        if (
            !title?.trim() ||
            !description?.trim() ||
            !location?.trim() ||
            !validCategories.includes(category)
        ) {
            return res.status(400).json({
                message: "Please provide valid donation details.",
            });
        }

        const donationQuantity = Number(quantity);

        if (
            !Number.isInteger(donationQuantity) ||
            donationQuantity < 1
        ) {
            return res.status(400).json({
                message: "Quantity must be a positive whole number.",
            });
        }

        if (
            category === "Food" &&
            (
                !expiryDate ||
                new Date(expiryDate) <= new Date()
            )
        ) {
            return res.status(400).json({
                message: "Food donation must have a future expiry date.",
            });
        }

        // Update donation details
        donation.title = title.trim();
        donation.description = description.trim();
        donation.category = category;
        donation.quantity = donationQuantity;
        donation.location = location.trim();

        donation.expiryDate =
            category === "Food" ? expiryDate : undefined;

        // Update image only when a new image is uploaded
        if (req.file) {
            donation.image = await uploadDonationImage(req.file);
        }

        // Edited donations require admin approval again
        donation.approvalStatus = "Pending";
        donation.approvedBy = null;
        donation.approvedAt = null;

        await donation.save();

        return res.status(200).json({
            success: true,
            message: "Donation updated successfully. Waiting for admin approval.",
            donation,
        });

    } catch (err) {
        console.error("UPDATE DONATION ERROR:", err);

        return res.status(500).json({
            message: err.message || "Failed to update donation.",
        });
    }
};
// Donor deletes their own donation
const deleteDonation = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                message: "Donation not found.",
            });
        }

        // Only the original donor can delete
        if (
            donation.donor.toString() !==
            req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "You can only delete your own donations.",
            });
        }

        // Completed donations cannot be deleted
        if (
            donation.status === "Donated" ||
            donation.requests.some(
                (request) => request.status === "Accepted"
            )
        ) {
            return res.status(400).json({
                message: "This donation has already been accepted and cannot be deleted.",
            });
        }

        await Donation.findByIdAndDelete(req.params.id);

        return res.status(200).json({
            success: true,
            message: "Donation deleted successfully.",
        });

    } catch (err) {
        console.error("DELETE DONATION ERROR:", err);

        return res.status(500).json({
            message: err.message || "Failed to delete donation.",
        });
    }
};
// Get all approved donations
const getDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            approvalStatus: "Approved"
        })
            .populate("donor", "name email phone phoneNumber")
            .populate("acceptedNgo", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json(donations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get donations created by the logged-in donor
const getMyDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            donor: req.user.userId
        })
            .populate("acceptedNgo", "name email")
            .populate("requests.ngo", "name email")
            .populate("requests.requester", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json(donations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get donations accepted by the logged-in user or NGO
const getMyAcceptedDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            $or: [
                { acceptedRequester: req.user.userId },
                { acceptedNgo: req.user.userId },
            ],
            status: "Donated",
        })
            .populate("donor", "name email phone phoneNumber")
            .populate("acceptedRequester", "name email")
            .sort({ updatedAt: -1 });

        res.status(200).json(donations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


// Get requests submitted by the logged-in user or NGO
const getMyRequests = async (req, res) => {
    try {
        const donations = await Donation.find({
            $or: [
                { "requests.requester": req.user.userId },
                { "requests.ngo": req.user.userId },
            ],
        })
            .populate("donor", "name email phone")
            .sort({ updatedAt: -1 });

        const myRequests = [];

        donations.forEach((donation) => {
            const request = donation.requests.find((item) => {
                const requesterId = item.requester || item.ngo;

                return (
                    requesterId &&
                    requesterId.toString() === req.user.userId.toString()
                );
            });

            if (request) {
                myRequests.push({
                    _id: donation._id,
                    title: donation.title,
                    description: donation.description,
                    category: donation.category,
                    quantity: donation.quantity,
                    location: donation.location,
                    image: donation.image,
                    expiryDate: donation.expiryDate,
                    approvalStatus: donation.approvalStatus,
                    donationStatus: donation.status,

                    requestId: request._id,
                    requestStatus: request.status,
                    requestedAt: request.requestedAt,

                    requesterRole: request.requesterRole || "ngo",
                    requesterName: request.requesterName || "",
                    requesterEmail: request.requesterEmail || "",
                    requesterAddress: request.requesterAddress || "",
                    additionalDetails: request.additionalDetails || "",

                    donor: donation.donor,
                });
            }
        });

        res.status(200).json(myRequests);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


// User or NGO requests a donation
const requestDonation = async (req, res) => {
    try {
        const { address, additionalDetails = "" } = req.body;

        if (!address || !address.trim()) {
            return res.status(400).json({
                message: "Please provide your delivery address.",
            });
        }

        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                message: "Donation not found.",
            });
        }

        if (donation.approvalStatus !== "Approved") {
            return res.status(400).json({
                message: "This donation is not approved yet.",
            });
        }

        if (donation.status !== "Available") {
            return res.status(400).json({
                message: "This donation is no longer available.",
            });
        }

        if (
            donation.donor.toString() === req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "You cannot request your own donation.",
            });
        }

        const alreadyRequested = donation.requests.some((request) => {
            const requesterId = request.requester || request.ngo;

            return (
                requesterId &&
                requesterId.toString() === req.user.userId.toString()
            );
        });

        if (alreadyRequested) {
            return res.status(400).json({
                message: "You have already requested this donation.",
            });
        }

        // Get name and email from the logged-in account
        const requester = await User.findById(req.user.userId)
            .select("name email");

        if (!requester) {
            return res.status(404).json({
                message: "User account not found.",
            });
        }

        const roleNames = (req.userData?.roles || []).map(
            (role) => role.name
        );

        const requesterRole = roleNames.includes("ngo")
            ? "ngo"
            : "user";

        donation.requests.push({
            requester: requester._id,
            ngo: requesterRole === "ngo" ? requester._id : null,

            requesterRole,
            requesterName: requester.name,
            requesterEmail: requester.email,

            requesterAddress: address.trim(),
            additionalDetails: String(additionalDetails).trim(),
        });

        await donation.save();

        res.status(201).json({
            message: "Donation request submitted successfully.",
            request: donation.requests[
                donation.requests.length - 1
            ],
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Donor accepts or rejects an NGO request
const updateDonationRequest = async (req, res) => {
    try {
        const { action } = req.body;

        if (!["Accepted", "Rejected"].includes(action)) {
            return res.status(400).json({
                message: "Action must be Accepted or Rejected."
            });
        }

        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                message: "Donation not found."
            });
        }

        if (donation.donor.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                message: "Only the donor can manage donation requests."
            });
        }

        if (donation.status !== "Available") {
            return res.status(400).json({
                message: "This donation is no longer available."
            });
        }

        const request = donation.requests.id(req.params.requestId);

        if (!request) {
            return res.status(404).json({
                message: "Donation request not found."
            });
        }

        if (request.status !== "Pending") {
            return res.status(400).json({
                message: "This request has already been processed."
            });
        }

        request.status = action;

        if (action === "Accepted") {
            donation.acceptedRequester = request.requester || request.ngo;

            donation.acceptedRequesterRole =
                request.requesterRole || "ngo";

            donation.acceptedNgo =
                donation.acceptedRequesterRole === "ngo"
                    ? (request.requester || request.ngo)
                    : null;

            donation.status = "Donated";

            donation.requests.forEach((item) => {
                if (
                    item._id.toString() !== request._id.toString() &&
                    item.status === "Pending"
                ) {
                    item.status = "Rejected";
                }
            });
        }

        await donation.save();

        res.status(200).json({
            message: `Donation request ${action.toLowerCase()} successfully.`,
            donation
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get donations waiting for admin approval
const getPendingDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            approvalStatus: "Pending"
        })
            .populate("donor", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json(donations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Admin approves or rejects a donation
const reviewDonation = async (req, res) => {
    try {
        const { action } = req.body;

        if (!["Approved", "Rejected"].includes(action)) {
            return res.status(400).json({
                message: "Action must be Approved or Rejected."
            });
        }

        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                message: "Donation not found."
            });
        }

        if (donation.approvalStatus !== "Pending") {
            return res.status(400).json({
                message: "This donation has already been reviewed."
            });
        }

        donation.approvalStatus = action;

        if (action === "Approved") {
            donation.approvedBy = req.user.userId;
            donation.approvedAt = new Date();
        }

        await donation.save();

        res.status(200).json({
            message: `Donation ${action.toLowerCase()} successfully.`,
            donation
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = {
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
};
