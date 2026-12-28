
import { useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import SearchSection from "./components/SearchSection";
import Categories from "./components/Categories";
import HowItWorks from "./components/HowItWorks";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";

import AdminDashboard from "./pages/AdminDashboard";
import DynamicDashboard from "./pages/DynamicDashboard";

import AddProduct from "./pages/AddProduct";
import AddDiscountProduct from "./pages/AddDiscountProduct";
import Marketplace from "./pages/Marketplace";
import DiscountPage from "./pages/DiscountPage";
import DiscountProductDetails from "./pages/DiscountProductDetails";
import DiscountCheckout from "./pages/DiscountCheckout";

import AddDonation from "./pages/AddDonation";
import DonationPage from "./pages/DonationPage";
import MyRequests from "./pages/MyRequests";

import Contact from "./pages/Contact";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  const [authMode, setAuthMode] = useState(null);

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("token")
  );

  const [showDashboard, setShowDashboard] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddDiscountProduct, setShowAddDiscountProduct] =
    useState(false);

  const [showMarketplace, setShowMarketplace] = useState(false);
  const [showDiscountPage, setShowDiscountPage] = useState(false);
  const [showDiscountDetails, setShowDiscountDetails] = useState(false);
  const [showDiscountCheckout, setShowDiscountCheckout] = useState(false);

  const [selectedDiscountProduct, setSelectedDiscountProduct] =
    useState(null);

  const [showAddDonation, setShowAddDonation] = useState(false);
  const [showDonationPage, setShowDonationPage] = useState(false);
  const [showMyRequests, setShowMyRequests] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");

  const [showContact, setShowContact] = useState(false);

  // Toast Message
  const showToast = (message, type = "success") => {
    setToastMessage(message);
    setToastType(type);

    setTimeout(() => {
      setToastMessage("");
    }, 3000);
  };

  // Reset All Pages
  const resetPages = () => {
    setShowDashboard(false);
    setShowAddProduct(false);
    setShowAddDiscountProduct(false);

    setShowMarketplace(false);

    setShowDiscountPage(false);
    setShowDiscountDetails(false);
    setShowDiscountCheckout(false);

    setSelectedDiscountProduct(null);

    setShowAddDonation(false);
    setShowDonationPage(false);
    setShowMyRequests(false);

    setShowContact(false);
  };

  // Login
  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    setAuthMode(null);

    showToast("Login successful!", "success");
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setIsLoggedIn(false);

    resetPages();

    showToast("Logout successful!", "success");
  };

  // Current User
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch (error) {
    console.error("Could not read saved user:", error);
  }

  const userRoles = (user?.roles || []).map((role) =>
    (typeof role === "string" ? role : role?.name || "").toLowerCase()
  );

  const isAdmin = userRoles.includes("admin");

  // Active Navbar Page
  const activePage = showContact
    ? "contact"
    : showMyRequests
      ? "donations"
      : showDonationPage || showAddDonation
        ? "donations"
        : showDiscountPage ||
          showDiscountDetails ||
          showDiscountCheckout
          ? "discount"
          : showMarketplace
            ? "marketplace"
            : showDashboard || showAddProduct || showAddDiscountProduct
              ? "dashboard"
              : "home";

  // Navigation Functions

  const goHome = () => {
    resetPages();

    setSelectedCategory("");
    setSearchQuery("");
  };

  const goToDashboard = () => {
    resetPages();
    setShowDashboard(true);
  };

  const goToDonations = () => {
    resetPages();
    setShowDonationPage(true);
  };

  const goToAddDonation = () => {
    resetPages();
    setShowAddDonation(true);
  };

  const goToMyRequests = () => {
    resetPages();
    setShowMyRequests(true);
  };

  const goToMarketplace = (category = "", query = "") => {
    resetPages();

    setSelectedCategory(category);
    setSearchQuery(query);

    setShowMarketplace(true);
  };

  const goToDiscountPage = () => {
    resetPages();
    setShowDiscountPage(true);
  };

  // Open Discount Product Details
  const goToDiscountProductDetails = (product) => {
    resetPages();

    setSelectedDiscountProduct(product);
    setShowDiscountDetails(true);
  };

  // Open Discount Checkout
  const goToDiscountCheckout = () => {
    if (!selectedDiscountProduct) {
      showToast("Please select a product first.", "error");
      return;
    }

    setShowDiscountPage(false);
    setShowDiscountDetails(false);
    setShowDiscountCheckout(true);
  };

  // Back to Discount Product Details
  const backToDiscountDetails = () => {
    setShowDiscountCheckout(false);
    setShowDiscountDetails(true);
  };

  const goToContact = () => {
    resetPages();
    setShowContact(true);
  };

  const goToAddDiscountProduct = () => {
    resetPages();
    setShowAddDiscountProduct(true);
  };

  // Temporary Checkout Submission

  const API_URL = (
    import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
  ).replace(/\/$/, "");


  const handleDiscountOrder = async (orderData) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && {
            Authorization: `Bearer ${token}`,
          }),
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to place order.");
      }

      showToast("Order placed successfully!", "success");

      console.log("Saved Order:", data.order);

    } catch (error) {
      console.error("Order Error:", error);

      showToast(
        error.message || "Failed to place order.",
        "error"
      );

      throw error;
    }
  };



  return (
    <div className="app">

      <Navbar
        activePage={activePage}
        onLoginClick={() => setAuthMode("login")}
        isLoggedIn={isLoggedIn}
        onLogout={handleLogout}
        onDashboardClick={goToDashboard}
        onHomeClick={goHome}
        onMarketplaceClick={() => goToMarketplace()}
        onDiscountClick={goToDiscountPage}
        onDonatedItemClick={goToDonations}
        onContactClick={goToContact}
      />

      {showContact ? (
        <Contact />

      ) : showMyRequests ? (
        <MyRequests onBack={goToDashboard} />

      ) : showDonationPage ? (
        <DonationPage />

      ) : showAddDonation ? (
        <AddDonation
          onBack={goToDashboard}
          onSuccess={goToDashboard}
        />

      ) : showAddProduct ? (
        <AddProduct />

      ) : showAddDiscountProduct ? (
        <AddDiscountProduct onBack={goToDashboard} />

      ) : showDiscountCheckout ? (
        <DiscountCheckout
          product={selectedDiscountProduct}
          onBack={backToDiscountDetails}
          onPlaceOrder={handleDiscountOrder}
        />

      ) : showDiscountDetails ? (
        <DiscountProductDetails
          product={selectedDiscountProduct}
          onBack={goToDiscountPage}
          onBuyNow={goToDiscountCheckout}
        />

      ) : showDiscountPage ? (
        <DiscountPage
          onProductClick={goToDiscountProductDetails}
        />

      ) : showMarketplace ? (
        <Marketplace
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          isLoggedIn={isLoggedIn}
          onLoginClick={() => setAuthMode("login")}
        />

      ) : showDashboard && isAdmin ? (
        <AdminDashboard />

      ) : showDashboard ? (
        <DynamicDashboard
          onAddProduct={() => {
            resetPages();
            setShowAddProduct(true);
          }}
          onAddDiscountProduct={goToAddDiscountProduct}
          onViewProducts={() => goToMarketplace()}
          onViewDonations={goToDonations}
          onViewMyRequests={goToMyRequests}
          onCreateDonation={goToAddDonation}
          onLogout={handleLogout}
        />

      ) : (
        <main>
          <Hero
            onDonateClick={goToDonations}
            onMarketplaceClick={() => goToMarketplace()}
            onDiscountClick={goToDiscountPage}
          />

          <SearchSection
            onSearch={(query, category) =>
              goToMarketplace(category, query)
            }
            onMarketplaceClick={() => goToMarketplace()}
            onDonationClick={goToDonations}
            onDiscountClick={goToDiscountPage}
          />

          <Categories
            onCategorySelect={(category) =>
              goToMarketplace(category)
            }
            onViewAll={() => goToMarketplace()}
            onDonateClick={goToDonations}
            onDiscountClick={goToDiscountPage}
          />

          <HowItWorks />
        </main>
      )}

      <Footer />

      {/* Authentication Modal */}
      {authMode && (
        <AuthModal
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onSwitchMode={(newMode) => setAuthMode(newMode)}
          onSuccess={(message, type) => {
            if (type === "success" && authMode === "login") {
              handleLoginSuccess();
            } else {
              showToast(message, type);
            }
          }}
        />
      )}

      {/* Custom Toast */}
      {toastMessage && (
        <div className={`success-toast ${toastType}`}>
          <span className="toast-icon">
            {toastType === "success" ? "✓" : "×"}
          </span>

          <span>{toastMessage}</span>
        </div>
      )}

      <ToastContainer
        position="top-right"
        autoClose={2500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
      />

    </div>
  );
}

export default App;
