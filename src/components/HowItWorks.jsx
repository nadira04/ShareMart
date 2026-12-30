
import {
  Recycle,
  HeartHandshake,
  Users,
  BookOpen,
  Shirt,
  Armchair,
  ArrowRight,
  Leaf,
  Package,
} from "lucide-react";

function HowItWorks() {
  const impacts = [
    {
      icon: <Recycle size={25} />,
      title: "Reduce Waste",
      text: "Give useful products a second life instead of throwing them away.",
    },
    {
      icon: <HeartHandshake size={25} />,
      title: "Help People",
      text: "Connect unused items with people who genuinely need them.",
    },
    {
      icon: <Users size={25} />,
      title: "Build Community",
      text: "Create a culture of sharing, kindness, and responsible consumption.",
    },
  ];

  const categories = [
    { icon: <BookOpen />, label: "Books" },
    { icon: <Shirt />, label: "Clothes" },
    { icon: <Armchair />, label: "Furniture" },
    { icon: <Package />, label: "Everyday Items" },
  ];

  return (
    <section className="why-section">
      <div className="why-container">

        <div className="why-main">

          <div className="why-story">
            <span className="why-label">
              <Leaf size={15} /> OUR PURPOSE
            </span>

            <h2>
              Why <span>ShareMart?</span>
            </h2>

            <h3>
              One person's unused item can be another person's greatest need.
            </h3>

            <p>
              Every year, countless useful items are thrown away or left
              unused in our homes. Books, clothes, furniture, and everyday
              essentials often lose their purpose simply because we no
              longer need them.
            </p>

            <p>
              But what if those items could find a new home instead of
              becoming waste? What if people could easily donate, share,
              or find affordable products through one platform?
            </p>

            <p>
              That is why we created <strong>ShareMart</strong> — a platform
              where sharing becomes easier, waste becomes an opportunity,
              and useful things get a second chance.
            </p>

            <div className="why-highlight">
              "Don't throw away what someone else could use."
            </div>
          </div>

          <div className="why-visual">
            <div className="why-visual-header">
              <span>THE IDEA BEHIND SHAREMART</span>
              <span className="why-visual-icon">
                <Recycle size={19} />
              </span>
            </div>

            <div className="why-graph">

              <div className="why-graph-item">
                <div className="why-graph-circle unused">
                  <Package size={32} />
                </div>
                <h4>Unused Items</h4>
                <p>Things we no longer need</p>
              </div>

              <div className="why-graph-arrow">
                <ArrowRight size={24} />
              </div>

              <div className="why-graph-item">
                <div className="why-graph-circle platform">
                  <HeartHandshake size={34} />
                </div>
                <h4>ShareMart</h4>
                <p>A place to connect and share</p>
              </div>

              <div className="why-graph-arrow">
                <ArrowRight size={24} />
              </div>

              <div className="why-graph-item">
                <div className="why-graph-circle purpose">
                  <HeartHandshake size={32} />
                </div>
                <h4>New Purpose</h4>
                <p>Items find people who need them</p>
              </div>

            </div>

            <div className="why-category-box">
              <h4>Every item has a second chance</h4>
              <div className="why-categories">
                {categories.map((category) => (
                  <div className="why-category" key={category.label}>
                    {category.icon}
                    <span>{category.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="why-visual-footer">
              <span><Recycle size={15} /> Reuse</span>
              <span><HeartHandshake size={15} /> Share</span>
              <span><Leaf size={15} /> Make an Impact</span>
            </div>
          </div>

        </div>

        <div className="why-impact-header">
          <span>WHAT WE BELIEVE IN</span>
          <h2>Small Acts. Meaningful Impact.</h2>
          <p>
            A simple act of sharing can make a difference in someone's life.
          </p>
        </div>

        <div className="why-impact-grid">
          {impacts.map((impact) => (
            <div className="why-impact-card" key={impact.title}>
              <div className="why-impact-icon">
                {impact.icon}
              </div>
              <h3>{impact.title}</h3>
              <p>{impact.text}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

export default HowItWorks;
