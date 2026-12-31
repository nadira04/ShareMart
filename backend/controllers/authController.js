
const userModel = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Role = require("../models/role");

const signup = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
    const phoneRegex = /^01[3-9]\d{8}$/;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        message: "Please enter a valid name",
      });
    }

    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (!phone || !phoneRegex.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid 11-digit Bangladeshi phone number",
      });
    }

    if (!password || !passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must contain uppercase, lowercase and a number, and be at least 6 characters",
      });
    }

    const existingUser = await userModel.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "Email already exists",
      });
    }

    const existingPhone = await userModel.findOne({ phone });

    if (existingPhone) {
      return res.status(400).json({
        message: "Phone number already exists",
      });
    }
    const defaultUserRole = await Role.findOne({
      name: "user"
    });

    if (!defaultUserRole) {
      return res.status(500).json({
        message: "Default user role not found. Please run seed."
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
      name: name.trim(),
      email,
      phone,
      password: hashedPassword,
      roles: [defaultUserRole._id],
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: user.roles,
      },
    });

  } catch (error) {
    console.log("SIGNUP ERROR:", error);

    res.status(500).json({
      message: "Signup failed",
      error: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    const user = await userModel
      .findOne({ email })
      .populate({
        path: "roles",
        populate: {
          path: "permissions",
        },
      });

    if (!user) {
      return res.status(404).json({
        message: "Account not found. Please register first.",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Incorrect password",
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    const permissions = [];

    user.roles.forEach((role) => {
      role.permissions.forEach((permission) => {
        if (!permissions.includes(permission.name)) {
          permissions.push(permission.name);
        }
      });
    });

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        roles: user.roles,
        permissions,
      },
    });

  } catch (error) {
    console.log("LOGIN ERROR:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  signup,
  login,
};
