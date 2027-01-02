
import { useEffect, useState, useRef } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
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
const PENDING_PAYMENT_KEY = "sharemart_pending_moneybag_payment";
function App() {
  const [authMode, setAuthMode] = useState(null);

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("token")
  );


  const [showDashboard, setShowDashboard] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddDiscountProduct, setShowAddDiscountProduct] =
    useState(false);
  const paymentReturnHandled = useRef(false);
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


  const [checkoutItems, setCheckoutItems] = useState([]);


  const [checkoutFromCart, setCheckoutFromCart] = useState(false);

  const [showAddDonation, setShowAddDonation] = useState(false);
  const [showDonationPage, setShowDonationPage] = useState(false);
  const [showMyRequests, setShowMyRequests] = useState(false);


  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");


  const [showContact, setShowContact] = useState(false);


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




  const showToast = (message, type = "success") => {
    if (type === "error") {
      toast.error(message);
    } else if (type === "warning") {
      toast.warning(message);
    } else {
      toast.success(message);
    }
  };

  useEffect(() => {
    if (paymentReturnHandled.current) return;

    paymentReturnHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");

    if (!paymentStatus) return;

    if (paymentStatus === "success") {
      try {
        const pendingPayment = JSON.parse(
          localStorage.getItem(PENDING_PAYMENT_KEY) || "null"
        );

        if (pendingPayment?.productIds) {
          const orderedIds = pendingPayment.productIds.map(String);

          setCartItems((previousItems) =>
            previousItems.filter(
              (item) =>
                !orderedIds.includes(String(item.product._id))
            )
          );
        }

        showToast("Payment successful! Your order is confirmed.", "success");
      } catch (error) {
        console.error("Payment return handling error:", error);
        showToast("Payment successful. Please check your order history.");
      }

      localStorage.removeItem(PENDING_PAYMENT_KEY);
    } else if (paymentStatus === "cancelled") {
      showToast("Payment was cancelled. Your cart is safe.", "warning");
    } else {
      showToast(
        "Payment verification failed. Please check your order status.",
        "error"
      );
    }

    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );

  }, []);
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
    (
      typeof role === "string"
        ? role
        : role?.name || ""
    ).toLowerCase()
  );

  const isAdmin = userRoles.includes("admin");


  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );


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


  const removeFromCart = (productId) => {
    setCartItems((previousItems) =>
      previousItems.filter(
        (item) => String(item.product._id) !== String(productId)
      )
    );

    showToast("Product removed from cart.", "success");
  };


  const goHome = () => {
    resetPages();
    setSelectedCategory("");
    setSearchQuery("");
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  const goToDiscountProductDetails = (product) => {
    resetPages();

    setSelectedDiscountProduct(product);
    setShowDiscountDetails(true);
  };


  const goToDiscountCart = () => {
    resetPages();
    setShowDiscountCart(true);
  };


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


  const backToDiscountCart = () => {
    setShowDiscountCheckout(false);
    setShowDiscountCart(true);
  };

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

      console.log("Saved Order:", data.order);


      if (orderData.paymentMethod === "MONEYBAG") {
        if (!data.checkoutUrl) {
          throw new Error("Moneybag checkout URL was not received.");
        }


        localStorage.setItem(
          PENDING_PAYMENT_KEY,
          JSON.stringify({
            orderNumber: data.order?.orderNumber,
            productIds: checkoutItems.map(
              (item) => String(item.product._id)
            ),
          })
        );


        window.location.assign(data.checkoutUrl);

        return;
      }


      showToast("Order placed successfully!", "success");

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
        autoClose={3000}
        newestOnTop
        closeOnClick
        pauseOnHover
      />

    </div>
  );
}

export default App;
