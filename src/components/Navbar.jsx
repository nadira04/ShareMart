
import { useState } from "react";

import {
  ShoppingCart,
  User,
  Menu,
  X,
} from "lucide-react";

function Navbar({
  activePage,
  onLoginClick,
  isLoggedIn,
  onLogout,
  onDashboardClick,
  onHomeClick,
  onMarketplaceClick,
  onDonatedItemClick,
  onDiscountClick,
  onContactClick,
  cartCount = 0,
  onCartClick,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch (error) {
    console.error("Could not read saved user:", error);
  }

  const handleNavigation = (callback) => {
    callback?.();
    setMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="container nav-content">

        {/* Logo */}
        <div
          className="logo"
          onClick={() => handleNavigation(onHomeClick)}
          style={{ cursor: "pointer" }}
        >
          <div className="logo-icon">♻</div>

          <span>
            Share<span>Mart</span>
          </span>
        </div>

        {/* Navigation Links */}
        <div className={`nav-links ${menuOpen ? "mobile-open" : ""}`}>

          <a
            className={activePage === "home" ? "active" : ""}
            onClick={() => handleNavigation(onHomeClick)}
          >
            Home
          </a>

          <a
            className={activePage === "donations" ? "active" : ""}
            onClick={() => handleNavigation(onDonatedItemClick)}
          >
            Donated Item
          </a>

          <a
            className={activePage === "discount" ? "active" : ""}
            onClick={() => handleNavigation(onDiscountClick)}
          >
            Discount Item
          </a>

          <a
            className={activePage === "marketplace" ? "active" : ""}
            onClick={() => handleNavigation(onMarketplaceClick)}
          >
            Marketplace
          </a>

          <a
            onClick={() => {
              handleNavigation(onHomeClick);

              setTimeout(() => {
                document.querySelector(".how-section")?.scrollIntoView({
                  behavior: "smooth",
                });
              }, 100);
            }}
          >
            How It Works
          </a>

          <a
            className={activePage === "contact" ? "active" : ""}
            onClick={() => handleNavigation(onContactClick)}
          >
            Contact Us
          </a>

          {isLoggedIn && (
            <a
              className={activePage === "dashboard" ? "active" : ""}
              onClick={() => handleNavigation(onDashboardClick)}
            >
              Dashboard
            </a>
          )}

          {isLoggedIn && (
            <button
              className="mobile-logout-btn"
              onClick={() => {
                onLogout?.();
                setMenuOpen(false);
              }}
            >
              <User size={18} />
              {user?.name || "User"} | Logout
            </button>
          )}

        </div>

        {/* Navbar Actions */}
        <div className="nav-actions">

          {/* Shopping Cart */}
          <button
            className="cart-btn"
            onClick={() => handleNavigation(onCartClick)}
            type="button"
            aria-label={`Shopping cart with ${cartCount} items`}
            title="View Shopping Cart"
          >
            <ShoppingCart size={21} />

            {cartCount > 0 && (
              <span className="cart-number">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </button>

          {/* Login / Logout */}
          {!isLoggedIn ? (
            <button
              className="login-btn"
              onClick={onLoginClick}
            >
              <User size={18} />
              Login / Sign Up
            </button>
          ) : (
            <button
              className="login-btn desktop-login-btn"
              onClick={onLogout}
              title={`${user?.name || "User"} | Logout`}
            >
              <User size={18} />

              <span className="nav-user-text">
                {user?.name || "User"} | Logout
              </span>
            </button>
          )}

          {/* Mobile Menu */}
          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            type="button"
          >
            {menuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>

        </div>

      </div>
    </nav>
  );
}

export default Navbar;
