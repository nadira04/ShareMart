const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const permissionMiddleware = require("../middleware/permissionMiddleware");
const transporter = require("../config/emailConfig");
const userModel = require("../models/user");
const Role = require("../models/role");
const Permission = require("../models/permission");
const productModel = require("../models/product");
const {
  getContacts,
  updateContactStatus,
  deleteContact
} = require("../controllers/contactController");

router.get(
  "/dashboard",
  authMiddleware,
  permissionMiddleware("dashboard.view"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Dashboard",
      user: req.userData,
    });
  }
);

router.get(
  "/users",
  authMiddleware,
  permissionMiddleware("user.view"),
  async (req, res) => {
    try {
      const users = await userModel
        .find()
        .select("-password")
        .populate("roles")
        .sort({ createdAt: -1 });

      res.status(200).json({
        users,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to fetch users",
        error: error.message,
      });
    }
  }
);

router.put(
  "/users/:id/roles",
  authMiddleware,
  permissionMiddleware("user.update"),
  async (req, res) => {
    try {
      const { roles } = req.body;

      if (!Array.isArray(roles)) {
        return res.status(400).json({
          message: "Roles must be an array",
        });
      }

      const user = await userModel
        .findByIdAndUpdate(
          req.params.id,
          {
            roles,
          },
          {
            new: true,
          }
        )
        .select("-password")
        .populate("roles");

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      res.status(200).json({
        message: "User roles updated successfully",
        user,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to update user roles",
        error: error.message,
      });
    }
  }
);

router.get(
  "/roles",
  authMiddleware,
  permissionMiddleware("role.view"),
  async (req, res) => {
    try {
      const roles = await Role.find()
        .populate("permissions")
        .sort({ createdAt: -1 });

      res.status(200).json({
        roles,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to fetch roles",
        error: error.message,
      });
    }
  }
);

router.post(
  "/roles",
  authMiddleware,
  permissionMiddleware("role.create"),
  async (req, res) => {
    try {
      const { name, description, permissions } = req.body;

      if (!name) {
        return res.status(400).json({
          message: "Role name is required",
        });
      }

      const existingRole = await Role.findOne({ name });

      if (existingRole) {
        return res.status(400).json({
          message: "Role already exists",
        });
      }

      const role = await Role.create({
        name,
        description,
        permissions: permissions || [],
      });

      const populatedRole = await Role.findById(role._id).populate(
        "permissions"
      );

      res.status(201).json({
        message: "Role created successfully",
        role: populatedRole,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to create role",
        error: error.message,
      });
    }
  }
);

router.put(
  "/roles/:id",
  authMiddleware,
  permissionMiddleware("role.update"),
  async (req, res) => {
    try {
      const { name, description, permissions } = req.body;

      const role = await Role.findByIdAndUpdate(
        req.params.id,
        {
          name,
          description,
          permissions,
        },
        {
          new: true,
        }
      ).populate("permissions");

      if (!role) {
        return res.status(404).json({
          message: "Role not found",
        });
      }

      res.status(200).json({
        message: "Role updated successfully",
        role,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to update role",
        error: error.message,
      });
    }
  }
);

router.delete(
  "/roles/:id",
  authMiddleware,
  permissionMiddleware("role.delete"),
  async (req, res) => {
    try {
      const role = await Role.findById(req.params.id);

      if (!role) {
        return res.status(404).json({
          message: "Role not found",
        });
      }

      if (role.name === "admin") {
        return res.status(400).json({
          message: "Admin role cannot be deleted",
        });
      }

      await userModel.updateMany(
        {
          roles: role._id,
        },
        {
          $pull: {
            roles: role._id,
          },
        }
      );

      await Role.findByIdAndDelete(req.params.id);

      res.status(200).json({
        message: "Role deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to delete role",
        error: error.message,
      });
    }
  }
);

router.get(
  "/permissions",
  authMiddleware,
  permissionMiddleware("permission.view"),
  async (req, res) => {
    try {
      const permissions = await Permission.find().sort({
        createdAt: -1,
      });

      res.status(200).json({
        permissions,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to fetch permissions",
        error: error.message,
      });
    }
  }
);


router.post(
  "/permissions",
  authMiddleware,
  permissionMiddleware("permission.create"),
  async (req, res) => {
    try {
      const { name, description } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({
          message: "Permission name is required",
        });
      }

      const permissionName = name.trim();

      const existingPermission = await Permission.findOne({
        name: permissionName,
      });

      if (existingPermission) {
        return res.status(400).json({
          message: "Permission already exists",
        });
      }

      // Find Admin role first
      const adminRole = await Role.findOne({
        name: /^admin$/i,
      });

      if (!adminRole) {
        return res.status(404).json({
          message: "Admin role not found",
        });
      }

      // Create new permission
      const permission = await Permission.create({
        name: permissionName,
        description,
      });

      // Automatically assign permission to Admin
      await Role.findByIdAndUpdate(
        adminRole._id,
        {
          $addToSet: {
            permissions: permission._id,
          },
        },
        {
          new: true,
        }
      );

      res.status(201).json({
        message: "Permission created and assigned to Admin successfully",
        permission,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to create permission",
        error: error.message,
      });
    }
  }
);


router.put(
  "/permissions/:id",
  authMiddleware,
  permissionMiddleware("permission.update"),
  async (req, res) => {
    try {
      const { name, description } = req.body;

      const permission = await Permission.findByIdAndUpdate(
        req.params.id,
        {
          name,
          description,
        },
        {
          new: true,
        }
      );

      if (!permission) {
        return res.status(404).json({
          message: "Permission not found",
        });
      }

      res.status(200).json({
        message: "Permission updated successfully",
        permission,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to update permission",
        error: error.message,
      });
    }
  }
);

router.delete(
  "/permissions/:id",
  authMiddleware,
  permissionMiddleware("permission.delete"),
  async (req, res) => {
    try {
      const permission = await Permission.findById(
        req.params.id
      );

      if (!permission) {
        return res.status(404).json({
          message: "Permission not found",
        });
      }

      await Role.updateMany(
        {
          permissions: permission._id,
        },
        {
          $pull: {
            permissions: permission._id,
          },
        }
      );

      await Permission.findByIdAndDelete(req.params.id);

      res.status(200).json({
        message: "Permission deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to delete permission",
        error: error.message,
      });
    }
  }
);

router.delete(
  "/users/:id",
  authMiddleware,
  permissionMiddleware("user.delete"),
  async (req, res) => {
    try {
      const user = await userModel.findByIdAndDelete(
        req.params.id
      );

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      res.status(200).json({
        message: "User deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to delete user",
        error: error.message,
      });
    }
  }
);

// Get pending products
router.get(
  "/pending-products",
  authMiddleware,
  permissionMiddleware("product.approve"),
  async (req, res) => {
    try {
      const products = await productModel
        .find({ status: "pending" })
        .populate("seller", "name email")
        .sort({ createdAt: -1 });

      res.status(200).json({
        products,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to fetch pending products",
        error: error.message,
      });
    }
  }
);

// Approve a product
router.patch(
  "/products/:id/approve",
  authMiddleware,
  permissionMiddleware("product.approve"),
  async (req, res) => {
    try {
      const product = await productModel.findByIdAndUpdate(
        req.params.id,
        {
          status: "approved",
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      res.status(200).json({
        message: "Product approved successfully",
        product,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to approve product",
        error: error.message,
      });
    }
  }
);

// Reject a product
router.patch(
  "/products/:id/reject",
  authMiddleware,
  permissionMiddleware("product.approve"),
  async (req, res) => {
    try {
      const product = await productModel.findByIdAndUpdate(
        req.params.id,
        {
          status: "rejected",
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      res.status(200).json({
        message: "Product rejected successfully",
        product,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to reject product",
        error: error.message,
      });
    }
  }
);
// Contact Messages

router.get(
  "/contacts",
  authMiddleware,
  permissionMiddleware("contact.view"),
  getContacts
);

router.put(
  "/contacts/:id",
  authMiddleware,
  permissionMiddleware("contact.update"),
  updateContactStatus
);

router.delete(
  "/contacts/:id",
  authMiddleware,
  permissionMiddleware("contact.delete"),
  deleteContact
);

// ==========================================
// BULK EMAIL - CATEGORY WISE
// ==========================================

router.post(
  "/send-bulk-email",
  authMiddleware,
  permissionMiddleware("email.send"),
  async (req, res) => {
    try {
      const { recipientType, subject, message } = req.body;

      // Validate input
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

      if (subject.length > 150 || message.length > 10000) {
        return res.status(400).json({
          message: "Email content exceeds the allowed limit."
        });
      }

      // Fetch users with their roles
      const users = await userModel
        .find()
        .select("name email roles")
        .populate("roles", "name");

      // Filter recipients by category
      let recipients = users;

      if (recipientType !== "all") {
        recipients = users.filter((user) =>
          user.roles?.some(
            (role) =>
              role.name.toLowerCase() === recipientType
          )
        );
      }

      // Remove invalid and duplicate emails
      const uniqueRecipients = [
        ...new Map(
          recipients
            .filter(
              (user) =>
                user.email &&
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)
            )
            .map((user) => [
              user.email.trim().toLowerCase(),
              user
            ])
        ).values()
      ];

      if (uniqueRecipients.length === 0) {
        return res.status(400).json({
          message: "No recipients found in this category."
        });
      }

      // HTML escaping
      const escapeHtml = (value) =>
        value.replace(/[&<>"']/g, (char) => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        })[char]);

      const safeMessage = escapeHtml(message.trim())
        .replace(/\r?\n/g, "<br>");

      let sent = 0;
      let failed = 0;

      // Send in small batches to avoid SMTP overload
      const batchSize = 5;

      for (
        let i = 0;
        i < uniqueRecipients.length;
        i += batchSize
      ) {
        const batch = uniqueRecipients.slice(
          i,
          i + batchSize
        );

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
                  <h2 style="color: #2f7d3c;">
                    ShareMart
                  </h2>

                  <p>Hello ${escapeHtml(user.name || "User")},</p>

                  <p>${safeMessage}</p>

                  <br />

                  <p>
                    Thank you for being part of ShareMart.
                  </p>
                </div>
              `
            })
          )
        );

        sent += results.filter(
          (result) => result.status === "fulfilled"
        ).length;

        failed += results.filter(
          (result) => result.status === "rejected"
        ).length;
      }

      return res.status(200).json({
        success: true,
        total: uniqueRecipients.length,
        sent,
        failed,
        message: `Bulk email completed. ${sent} sent, ${failed} failed.`
      });

    } catch (error) {
      console.error("Bulk Email Error:", error);

      return res.status(500).json({
        message: "Failed to send bulk emails."
      });
    }
  }
);

module.exports = router;