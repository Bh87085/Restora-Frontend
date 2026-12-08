import { NAV_LINKS } from "./Header.jsx";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <a href="/#top" className="brand brand--light">
            <span className="brand__mark" aria-hidden="true">R</span>
            Restora
          </a>
          <p>Scan. Order. Pay. Enjoy your meal.</p>
        </div>

        <nav className="footer__links" aria-label="Footer">
          <h3>Explore</h3>
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="footer__links">
          <h3>Dine-in only</h3>
          <span>Find the QR code on your table</span>
          <span>Pay securely from your phone</span>
        </div>
      </div>

      <div className="footer__bottom">
        <div className="container">
          © {new Date().getFullYear()} Restora. A learning project.
        </div>
      </div>
    </footer>
  );
}
