import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import "./AboutUs.css";

const images = {
    foodWaste:
        "https://ilkha.com/img/NewsGallery/2026/3/29/521076/FeaturedImage/63636126-4945-4bf5-9494-0afc943125fe.jpg",
    clothingWaste:
        "https://www.textiletoday.com.bd/storage/uploads/2024/11/6793YyLw7N11zpZOJXKj.jpeg",
    donation:
        "https://givito.org/images/hero/givito-hero-books-toys-640.webp",
    books:
        "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80",
    furniture:
        "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80",
    everydayItems:
        "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80",
};

const wasteCategories = [
    {
        title: "Clothes",
        image: images.clothingWaste,
        alt: "Discarded clothes and textile waste",
        description:
            "Give wearable clothes another home instead of letting them pile up unused.",
    },
    {
        title: "Books",
        image: images.books,
        alt: "Stack of used books ready to be shared",
        description:
            "Pass on textbooks, novels, and study materials to someone who needs them.",
    },
    {
        title: "Furniture",
        image: images.furniture,
        alt: "Clean secondhand sofa in a room",
        description:
            "Help functional furniture find a new room instead of being discarded.",
    },
    {
        title: "Everyday Items",
        image: images.everydayItems,
        alt: "Household essentials arranged cleanly",
        description:
            "Share practical household items that another family or student can use.",
    },
];

function AboutUs() {
    const missionRef = useRef(null);
    const [highlightMission, setHighlightMission] = useState(false);

    const handleScrollToMission = () => {
        missionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });

        setHighlightMission(false);
        setTimeout(() => {
            setHighlightMission(true);
        }, 50);

        setTimeout(() => {
            setHighlightMission(false);
        }, 1000);
    };

    return (
        <div className="about-page">
            {/* Hero Section */}
            <section className="about-hero">
                <div className="about-hero-content">
                    <h1>
                        Giving useful things
                        <span>a second life.</span>
                    </h1>

                    <p>
                        One person's unused item can become another person's
                        practical necessity. ShareMart connects people to
                        donate, share, buy, and sell everyday goods with less
                        waste and more purpose.
                    </p>

                    <div className="about-hero-actions">
                        <button
                            type="button"
                            onClick={handleScrollToMission}
                            className="about-primary-btn"
                        >
                            Read our mission <ArrowRight size={17} />
                        </button>
                    </div>
                </div>

                <div className="about-hero-media">
                    <img
                        src={images.donation}
                        alt="People sharing donated books and useful items"
                        className="about-hero-main-image"
                    />
                </div>
            </section>

            {/* Story Section */}
            <section className="about-story">
                <div className="about-story-image">
                    <img
                        src={images.foodWaste}
                        alt="Discarded food at a waste site"
                        loading="lazy"
                    />
                </div>

                <div className="about-story-content">
                    <h2>Why ShareMart exists</h2>

                    <p>
                        Every day, usable items are left idle or thrown away.
                        Food goes to waste, wearable clothes sit forgotten in
                        wardrobes, books gather dust, and sturdy furniture is
                        discarded.
                    </p>

                    <p>
                        At the same time, many people are actively looking for
                        affordable essentials or need direct support. These two
                        sides rarely meet in time.
                    </p>

                    <p>
                        We built <strong>ShareMart</strong> to bridge that gap
                        through one straightforward platform for donation and
                        second-hand exchange.
                    </p>

                    <blockquote className="about-quote">
                        "One person's extra can be another person's essential."
                    </blockquote>
                </div>
            </section>

            {/* Statistics & Full-Width Graph Section */}
            <section className="about-statistics">
                <div className="about-section-heading left-aligned">
                    <h2>Food waste in Bangladesh</h2>
                </div>

                <div className="about-chart-panel about-chart-full">
                    <div className="about-chart-header">
                        <div>
                            <h3>Household food waste comparison</h3>
                            <p>Unit: Million tonnes per year</p>
                        </div>
                        <span className="about-chart-change">
                            2021 Vs 2024
                        </span>
                    </div>

                    <div className="about-column-chart">
                        <div className="chart-y-axis">
                            <span>16</span>
                            <span>12</span>
                            <span>8</span>
                            <span>4</span>
                            <span>0</span>
                        </div>

                        <div className="chart-plot-area">
                            <div className="chart-grid-lines">
                                <span />
                                <span />
                                <span />
                                <span />
                                <span />
                            </div>

                            <div className="chart-bars">
                                <div className="chart-bar-group">
                                    <span className="bar-value">10.62</span>
                                    <div
                                        className="chart-bar bar-muted"
                                        style={{ height: "66.375%" }}
                                    />
                                    <span className="bar-label">
                                        2021 Report
                                    </span>
                                </div>

                                <div className="chart-bar-group">
                                    <span className="bar-value">14.10</span>
                                    <div
                                        className="chart-bar bar-dark"
                                        style={{ height: "88.125%" }}
                                    />
                                    <span className="bar-label">
                                        2024 Report
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="about-chart-note">
                        Source: UNEP Food Waste Index Report (2021 & 2024) and
                        Bangladesh Voluntary National Review 2025. Values
                        represent reported estimates rather than a continuous
                        annual series.
                    </p>
                </div>
            </section>

            {/* Categories Section */}
            <section className="about-waste-section">
                <div className="about-section-heading left-aligned">
                    <h2>Beyond food</h2>
                    <p>
                        Everyday items retain real value when passed to the
                        right hands.
                    </p>
                </div>

                <div className="about-waste-grid">
                    {wasteCategories.map((item) => (
                        <article className="about-waste-card" key={item.title}>
                            <img
                                src={item.image}
                                alt={item.alt}
                                loading="lazy"
                            />
                            <div className="about-waste-card-content">
                                <h3>{item.title}</h3>
                                <p>{item.description}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* Mission & Vision */}
            <section
                className={`about-mission ${highlightMission ? "is-highlighted" : ""}`}
                id="our-mission"
                ref={missionRef}
            >
                <div className="about-mission-grid">
                    <div className="about-mission-block">
                        <h3>Our Mission</h3>
                        <p>
                            To make donating, sharing, and finding affordable
                            products straightforward by connecting people
                            through one accessible platform.
                        </p>
                    </div>

                    <div className="about-mission-block">
                        <h3>Our Vision</h3>
                        <p>
                            To build a community where useful resources stay in
                            circulation, waste is reduced, and responsible
                            sharing becomes part of daily life.
                        </p>
                    </div>
                </div>
            </section>

            {/* Impact Pillars */}
            <section className="about-impact">
                <div className="about-impact-grid">
                    <div className="about-impact-item">
                        <h3>Reduce Waste</h3>
                        <p>
                            Extend the life of usable items before they end up
                            in landfills.
                        </p>
                    </div>

                    <div className="about-impact-item">
                        <h3>Support Others</h3>
                        <p>
                            Move extra essentials directly to people who can put
                            them to use.
                        </p>
                    </div>

                    <div className="about-impact-item">
                        <h3>Build Community</h3>
                        <p>
                            Encourage practical, everyday cooperation among
                            neighbors and students.
                        </p>
                    </div>
                </div>
            </section>

            {/* Bottom CTA */}
            <section className="about-bottom-cta">
                <h2>Give every useful thing a second chance.</h2>
                <p>A practical act of sharing goes a long way.</p>
            </section>
        </div>
    );
}

export default AboutUs;