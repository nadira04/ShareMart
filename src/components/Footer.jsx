
import {
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

function Footer({
  onDonateClick,
  onDiscountClick,
  onMarketplaceClick,
  onAboutClick,
  onContactClick,
}) {
  return (
    <footer>
      <div className="container footer-grid">

        <div className="footer-brand">

          {/* ShareMart Logo */}

          <div className="footer-logo">

            <div className="logo-icon">
              ♻
            </div>

            <span className="brand-text">
              Share<span>Mart</span><i>.</i>
            </span>

          </div>

          <p>
            A community platform for sharing food,
            reducing waste, and giving products a
            second life.
          </p>

        </div>
        <div>
          <h3>Quick Links</h3>

          <a href="#donate" onClick={(e) => {
            e.preventDefault();
            onDonateClick();
          }}>Donate Food</a>

          <a href="#discount" onClick={(e) => {
            e.preventDefault();
            onDiscountClick();
          }}>Discount Food</a>

          <a href="#marketplace" onClick={(e) => {
            e.preventDefault();
            onMarketplaceClick();
          }}>Marketplace</a>

          <a href="#about" onClick={(e) => {
            e.preventDefault();
            onAboutClick();
          }}>About Us</a>

          <a href="#contact" onClick={(e) => {
            e.preventDefault();
            onContactClick();
          }}>Contact</a>
        </div>

        <div>
          <h3>Contact Us</h3>

          <p>
            <Mail size={16} />
            nadira.nasir04@gmail.com
          </p>

          <p>
            <Phone size={16} />
            +8801796047492
          </p>

          <p>
            <MapPin size={16} />
            Bangladesh
          </p>
        </div>

      </div>

      <div className="footer-bottom">
        <div className="container">
          <span>
            © 2026 ShareMart. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
