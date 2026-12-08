const STEPS = [
  {
    title: "Scan the QR",
    text: "Find the QR code on your table and scan it with your phone camera.",
  },
  {
    title: "Browse the menu",
    text: "See every dish with its price. No login needed just to look.",
  },
  {
    title: "Place your order",
    text: "Sign in with Google when you are ready to order. It takes seconds.",
  },
  {
    title: "Pay and relax",
    text: "Once the kitchen accepts your order, pay online and we bring it to your table.",
  },
];

const FEATURES = [
  {
    title: "Live availability",
    text: "Dishes that are sold out show greyed out, so you never order what the kitchen cannot make.",
  },
  {
    title: "Your table, remembered",
    text: "Every order is tied to your table, so the staff always know where to serve it.",
  },
  {
    title: "Secure online payment",
    text: "Pay by card or UPI. Your payment is confirmed securely, never by guesswork.",
  },
  {
    title: "Track your order",
    text: "Follow it from accepted to preparing to ready, right on your phone.",
  },
];

export default function LandingPage() {
  return (
    <>
      <section id="top" className="hero">
        <div className="container hero__inner">
          <p className="eyebrow">Dine-in ordering</p>
          <h1>Order from your table, no waiting for the menu.</h1>
          <p className="hero__lead">
            Scan the QR code at your table, pick your dishes and pay from your
            phone. Simple for you, smooth for the kitchen.
          </p>
          <div className="hero__actions">
            <a href="#how-it-works" className="btn btn--primary">
              See how it works
            </a>
            <a href="#features" className="btn btn--ghost">
              Why Restora
            </a>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="section">
        <div className="container">
          <h2>How it works</h2>
          <p className="section__lead">Four simple steps from sitting down to eating.</p>
          <ol className="steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="card">
                <span className="steps__num">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="features" className="section section--alt">
        <div className="container">
          <h2>Built for a better meal</h2>
          <p className="section__lead">What you get when you order with Restora.</p>
          <div className="grid">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="card">
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="get-started" className="section">
        <div className="container cta">
          <h2>Ready to order?</h2>
          <p>
            Scan the QR code on your table to open the menu. Hungry already?
            Your table is waiting.
          </p>
        </div>
      </section>
    </>
  );
}
