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

import AddDonation from "./pages/AddDonation";
import DonationPage from "./pages/DonationPage";
import MyRequests from "./pages/MyRequests";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Contact from "./pages/Contact";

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
  const [showAddDonation, setShowAddDonation] = useState(false);
  const [showDonationPage, setShowDonationPage] = useState(false);
  const [showMyRequests, setShowMyRequests] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showContact, setShowContact] = useState(false);

  const showToast = (message, type = "success") => {
    setToastMessage(message);
    setToastType(type);

    setTimeout(() => {
      setToastMessage("");
    }, 3000);
  };

  const resetPages = () => {
    setShowDashboard(false);
    setShowAddProduct(false);
    setShowAddDiscountProduct(false);
    setShowMarketplace(false);
    setShowDiscountPage(false);
    setShowAddDonation(false);
    setShowDonationPage(false);
    setShowMyRequests(false);
    setShowContact(false);
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    setAuthMode(null);
    showToast("Login successful!", "success");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setIsLoggedIn(false);
    resetPages();

    showToast("Logout successful!", "success");
  };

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

  const activePage = showContact
    ? "contact"
    : showMyRequests
      ? "donations"
      : showDonationPage || showAddDonation
        ? "donations"
        : showDiscountPage
          ? "discount"
          : showMarketplace
            ? "marketplace"
            : showDashboard || showAddProduct || showAddDiscountProduct
              ? "dashboard"
              : "home";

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
  const goToContact = () => {
    resetPages();
    setShowContact(true);
  };
  const goToAddDiscountProduct = () => {
    resetPages();
    setShowAddDiscountProduct(true);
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
      ) : showDiscountPage ? (
        <DiscountPage />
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