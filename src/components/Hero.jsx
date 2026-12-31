import { useState, useEffect } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import "./Hero.css";

const SLIDES = [
  {
    id: "donate",
    tag: "Food Donation",
    title: "Hand over extra meals to someone who needs them today.",
    cta: "Donate Food",
    image:
      "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1600&q=80",
    alt: "Community food sharing and meal distribution",
  },
  {
    id: "discount",
    tag: "Discount Items",
    title: "Fresh food at lower prices before closing time.",
    cta: "Browse deals",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=80",
    alt: "Fresh vegetables and groceries at a local market",
  },
  {
    id: "marketplace",
    tag: "Second-hand Market",
    title: "Give your unused things a second home.",
    cta: "Visit marketplace",
    image:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1600&q=80",
    alt: "Pre-loved books and everyday items arranged neatly",
  },
];

const QUICK_CARDS = [
  {
    id: "donate",
    title: "Donated Items",
    description: "Share items directly with local NGOs and families.",
    cta: "Open page",
    image:
      "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1200&q=80",
    alt: "Volunteers holding food donation boxes",
  },
  {
    id: "discount",
    title: "Discount Items",
    description: "Grab quality bakery items, meals, and groceries for less.",
    cta: "See deals",
    image:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1200&q=80",
    alt: "Freshly baked croissants and pastries on display",
  },
  {
    id: "marketplace",
    title: "Second-hand Market",
    description: "Buy or sell pre-loved clothes, books, and everyday items.",
    cta: "Browse items",
    image:
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1200&q=80",
    alt: "Folded second-hand clothing in warm tones",
  },
];

function Hero({ onDonateClick, onMarketplaceClick, onDiscountClick }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const handleAction = (id) => {
    if (id === "donate") onDonateClick?.();
    if (id === "discount") onDiscountClick?.();
    if (id === "marketplace") onMarketplaceClick?.();
  };

  const prevSlide = () =>
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const nextSlide = () => setCurrent((prev) => (prev + 1) % SLIDES.length);

  return (
    <section className="sm-hero">
      <div className="sm-container">
        <header className="sm-header">
          <h1 className="sm-headline">
            Your extra can be <span>someone&apos;s essential.</span>
          </h1>
        </header>

        <div className="sm-carousel">
          {SLIDES.map((slide, index) => (
            <div
              key={slide.id}
              className={`sm-slide ${index === current ? "is-active" : ""}`}
            >
              <img src={slide.image} alt={slide.alt} />
              <div className="sm-slide-overlay" />
              <div className="sm-slide-content">
                <span className="sm-slide-tag">{slide.tag}</span>
                <h2>{slide.title}</h2>
                <button
                  type="button"
                  className="sm-slide-btn"
                  onClick={() => handleAction(slide.id)}
                >
                  {slide.cta} <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            className="sm-nav-btn prev"
            onClick={prevSlide}
            aria-label="Previous slide"
          >
            <ChevronLeft size={22} />
          </button>

          <button
            type="button"
            className="sm-nav-btn next"
            onClick={nextSlide}
            aria-label="Next slide"
          >
            <ChevronRight size={22} />
          </button>

          <div className="sm-dots">
            {SLIDES.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                className={index === current ? "active" : ""}
                onClick={() => setCurrent(index)}
                aria-label={`Go to ${slide.tag}`}
              />
            ))}
          </div>
        </div>

        <div className="sm-quick-grid">
          {QUICK_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              className="sm-quick-card"
              onClick={() => handleAction(card.id)}
            >
              <div className="sm-quick-thumb">
                <img src={card.image} alt={card.alt} />
              </div>
              <div className="sm-quick-body">
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <span className="sm-quick-link">
                  {card.cta} <ArrowRight size={15} />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;