
import { useEffect, useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import SearchSection from "./components/SearchSection";
import Categories from "./components/Categories";
import AboutUs from "./pages/AboutUs";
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
import DiscountCart from "./pages/DiscountCart";

import AddDonation from "./pages/AddDonation";
import DonationPage from "./pages/DonationPage";
import MyRequests from "./pages/MyRequests";
import DonationDetails from "./pages/DonationDetails";
import Contact from "./pages/Contact";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://sharemart.onrender.com"
).replace(/\/$/, "");

const CART_STORAGE_KEY = "sharemart_discount_cart";

function App() {
  const [authMode, setAuthMode] = useState(null);

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("token")
  );

  // Main Pages
  const [showDashboard, setShowDashboard] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddDiscountProduct, setShowAddDiscountProduct] =
    useState(false);

  const [showMarketplace, setShowMarketplace] = useState(false);
  const [showDiscountPage, setShowDiscountPage] = useState(false);
  const [showDiscountDetails, setShowDiscountDetails] = useState(false);
  const [showDiscountCart, setShowDiscountCart] = useState(false);
  const [showDiscountCheckout, setShowDiscountCheckout] = useState(false);
  const [showDonationDetails, setShowDonationDetails] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [donationRequestOpen, setDonationRequestOpen] = useState(false);
  const [selectedDiscountProduct, setSelectedDiscountProduct] =
    useState(null);
  const [showAboutUs, setShowAboutUs] = useState(false);

  // Cart State - Load saved cart from localStorage
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);

      if (!savedCart) return [];

      const parsedCart = JSON.parse(savedCart);

      if (!Array.isArray(parsedCart)) return [];

      return parsedCart.filter(
        (item) =>
          item?.product?._id &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0
      );
    } catch (error) {
      console.error("Could not load saved cart:", error);
      return [];
    }
  });

  // Products currently being checked out
  const [checkoutItems, setCheckoutItems] = useState([]);

  // Track Checkout Source
  const [checkoutFromCart, setCheckoutFromCart] = useState(false);

  // Donation Pages
  const [showAddDonation, setShowAddDonation] = useState(false);
  const [showDonationPage, setShowDonationPage] = useState(false);
  const [showMyRequests, setShowMyRequests] = useState(false);

  // Search
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Contact
  const [showContact, setShowContact] = useState(false);

  // Save Cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cartItems)
      );
    } catch (error) {
      console.error("Could not save cart:", error);
    }
  }, [cartItems]);

  // Toast Message
  const showToast = (message, type = "success") => {
    if (type === "error") {
      toast.error(message);
    } else if (type === "warning") {
      toast.warning(message);
    } else {
      toast.success(message);
    }
  };

  // Reset All Pages
  const resetPages = () => {
    setShowDashboard(false);
    setShowAddProduct(false);
    setShowAddDiscountProduct(false);

    setShowMarketplace(false);

    setShowDiscountPage(false);
    setShowDiscountDetails(false);
    setShowDiscountCart(false);
    setShowDiscountCheckout(false);

    setCheckoutFromCart(false);

    setSelectedDiscountProduct(null);

    setShowAddDonation(false);
    setShowDonationPage(false);
    setShowMyRequests(false);

    setShowContact(false);
    setShowAboutUs(false);
    setShowDonationDetails(false);
    setSelectedDonation(null);
    setDonationRequestOpen(false);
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
    (
      typeof role === "string"
        ? role
        : role?.name || ""
    ).toLowerCase()
  );

  const isAdmin = userRoles.includes("admin");

  // Total Cart Quantity
  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  // Add Product to Cart
  const handleAddToCart = (product) => {
    if (!product?._id) {
      showToast("Invalid product.", "error");
      return;
    }

    const expiryDate = new Date(product.expiryDate);

    if (
      !product.expiryDate ||
      Number.isNaN(expiryDate.getTime()) ||
      expiryDate.getTime() <= Date.now()
    ) {
      showToast("This discount product has expired.", "error");
      return;
    }

    const stock = Number(product.stockQuantity ?? 0);

    if (stock < 1) {
      showToast("This product is out of stock.", "error");
      return;
    }

    const existingItem = cartItems.find(
      (item) => String(item.product._id) === String(product._id)
    );

    if (existingItem && existingItem.quantity >= stock) {
      showToast("Maximum available stock reached.", "error");
      return;
    }

    setCartItems((previousItems) => {
      const existing = previousItems.find(
        (item) => String(item.product._id) === String(product._id)
      );

      if (existing) {
        return previousItems.map((item) =>
          String(item.product._id) === String(product._id)
            ? {
              ...item,
              product,
              quantity: item.quantity + 1,
            }
            : item
        );
      }

      return [
        ...previousItems,
        {
          product,
          quantity: 1,
        },
      ];
    });

    showToast("Product added to cart!", "success");
  };

  // Update Cart Quantity
  const updateCartQuantity = (productId, newQuantity) => {
    const quantity = Number(newQuantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      return;
    }

    const currentItem = cartItems.find(
      (item) => String(item.product._id) === String(productId)
    );

    if (!currentItem) return;

    const stock = Number(currentItem.product.stockQuantity ?? 0);

    if (quantity > stock) {
      showToast("Not enough stock available.", "error");
      return;
    }

    setCartItems((previousItems) =>
      previousItems.map((item) =>
        String(item.product._id) === String(productId)
          ? {
            ...item,
            quantity,
          }
          : item
      )
    );
  };

  // Remove Product from Cart
  const removeFromCart = (productId) => {
    setCartItems((previousItems) =>
      previousItems.filter(
        (item) => String(item.product._id) !== String(productId)
      )
    );

    showToast("Product removed from cart.", "success");
  };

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
  const goToAboutUs = () => {
    resetPages();
    setShowAboutUs(true);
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
  const goToDonationDetails = (donation, openRequest = false) => {
    resetPages();
    setSelectedDonation(donation);
    setDonationRequestOpen(openRequest);
    setShowDonationDetails(true);
  };
  // Open Discount Product Details
  const goToDiscountProductDetails = (product) => {
    resetPages();

    setSelectedDiscountProduct(product);
    setShowDiscountDetails(true);
  };

  // Open Cart
  const goToDiscountCart = () => {
    resetPages();
    setShowDiscountCart(true);
  };

  // Checkout Entire Cart
  const goToCartCheckout = () => {
    if (cartItems.length === 0) {
      showToast("Your cart is empty.", "error");
      return;
    }

    setCheckoutItems(
      cartItems.map((item) => ({
        product: item.product,
        quantity: item.quantity,
      }))
    );

    setCheckoutFromCart(true);

    setShowDiscountPage(false);
    setShowDiscountDetails(false);
    setShowDiscountCart(false);
    setShowDiscountCheckout(true);
  };

  // Buy Now - Single Product Checkout
  const goToDiscountCheckout = () => {
    if (!selectedDiscountProduct) {
      showToast("Please select a product first.", "error");
      return;
    }

    setCheckoutItems([
      {
        product: selectedDiscountProduct,
        quantity: 1,
      },
    ]);

    setCheckoutFromCart(false);

    setShowDiscountPage(false);
    setShowDiscountDetails(false);
    setShowDiscountCart(false);
    setShowDiscountCheckout(true);
  };

  // Back to Cart
  const backToDiscountCart = () => {
    setShowDiscountCheckout(false);
    setShowDiscountCart(true);
  };

  // Back to Discount Product Details
  const backToDiscountDetails = () => {
    setShowDiscountCheckout(false);
    setShowDiscountDetails(true);
  };

  // Contact
  const goToContact = () => {
    resetPages();
    setShowContact(true);
  };

  // Add Discount Product
  const goToAddDiscountProduct = () => {
    resetPages();
    setShowAddDiscountProduct(true);
  };

  // Submit Discount Order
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

      // Remove only successfully ordered products from cart
      const orderedIds = checkoutItems.map(
        (item) => String(item.product._id)
      );

      setCartItems((previousItems) =>
        previousItems.filter(
          (item) =>
            !orderedIds.includes(String(item.product._id))
        )
      );

      setCheckoutItems([]);
      setCheckoutFromCart(false);

      resetPages();

    } catch (error) {
      console.error("Order Error:", error);

      showToast(
        error.message || "Failed to place order.",
        "error"
      );

      throw error;
    }
  };

  // Active Navbar Page
  const activePage = showAboutUs
    ? "about"
    : showContact
      ? "contact"
      : showMyRequests
        ? "donations"
        : showDonationDetails || showDonationPage || showAddDonation
          ? "donations"
          : showDiscountPage ||
            showDiscountDetails ||
            showDiscountCart ||
            showDiscountCheckout
            ? "discount"
            : showMarketplace
              ? "marketplace"
              : showDashboard || showAddProduct || showAddDiscountProduct
                ? "dashboard"
                : "home";

  return (
    <div className="app">

      {/* Navbar */}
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
        onAboutClick={goToAboutUs}
        cartCount={cartCount}
        onCartClick={goToDiscountCart}
      />

      {/* Main Pages */}

      {showAboutUs ? (
        <AboutUs />
      ) : showContact ? (
        <Contact />

      ) : showMyRequests ? (
        <MyRequests onBack={goToDashboard} />

      ) : showDonationDetails ? (
        <DonationDetails
          donation={selectedDonation}
          onBack={goToDonations}
          openRequestInitially={donationRequestOpen}
        />

      ) : showDonationPage ? (
        <DonationPage onViewDetails={goToDonationDetails} />

      ) : showAddDonation ? (
        <AddDonation
          onBack={goToDashboard}
          onSuccess={goToDashboard}
        />

      ) : showAddProduct ? (
        <AddProduct onBack={goToDashboard} />

      ) : showAddDiscountProduct ? (
        <AddDiscountProduct onBack={goToDashboard} />

      ) : showDiscountCheckout ? (
        <DiscountCheckout
          cartItems={checkoutItems}
          onBack={
            checkoutFromCart
              ? backToDiscountCart
              : backToDiscountDetails
          }
          onPlaceOrder={handleDiscountOrder}
          showToast={showToast}
        />

      ) : showDiscountCart ? (
        <DiscountCart
          cartItems={cartItems}
          onUpdateQuantity={updateCartQuantity}
          onRemove={removeFromCart}
          onBack={goToDiscountPage}
          onCheckout={goToCartCheckout}
          onProductClick={goToDiscountProductDetails}
        />

      ) : showDiscountDetails ? (
        <DiscountProductDetails
          product={selectedDiscountProduct}
          onBack={goToDiscountPage}
          onBuyNow={goToDiscountCheckout}
          onAddToCart={handleAddToCart}
        />

      ) : showDiscountPage ? (
        <DiscountPage
          onProductClick={goToDiscountProductDetails}
          onAddToCart={handleAddToCart}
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


        </main>
      )}

      <Footer
        onDonateClick={goToDonations}
        onDiscountClick={goToDiscountPage}
        onMarketplaceClick={() => goToMarketplace()}
        onAboutClick={goToAboutUs}
        onContactClick={goToContact}
      />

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

      <ToastContainer
        position="top-right"
        autoClose={2500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
        style={{ zIndex: 1000001 }}
      />

    </div>
  );
}

export default App;
