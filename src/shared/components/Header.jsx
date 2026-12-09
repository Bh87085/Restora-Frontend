import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../auth/AuthContext.jsx";
import SignInButton from "./SignInButton.jsx";

// The links point at sections (ids) on the landing page.
export const NAV_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Features", href: "/#features" },
  { label: "Get started", href: "/#get-started" },
];

export default function Header() {
  const { user, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Add a shadow to the header once the page is scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={`header${scrolled ? " header--scrolled" : ""}`}>
      <div className="container header__inner">
        <a href="/#top" className="brand" onClick={closeMenu}>
          <span className="brand__mark" aria-hidden="true">R</span>
          Restora
        </a>

        <button
          type="button"
          className="header__toggle"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav
          id="main-nav"
          className={`nav${menuOpen ? " nav--open" : ""}`}
          aria-label="Main"
        >
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={closeMenu}>
              {link.label}
            </a>
          ))}
          <Link to="/menu" className="btn btn--primary btn--small" onClick={closeMenu}>
            Menu
          </Link>
          {user && (user.role === "customer" || user.role === "admin") && (
            <Link to="/orders" className="nav__stafflink" onClick={closeMenu}>
              My orders
            </Link>
          )}
          {user?.role === "admin" && (
            <Link to="/admin/menu" className="btn btn--ghost btn--small" onClick={closeMenu}>
              Admin
            </Link>
          )}
          {!loading && !user && (
            <Link to="/staff/login" className="nav__stafflink" onClick={closeMenu}>
              Staff login
            </Link>
          )}
          <SignInButton />
        </nav>
      </div>
    </header>
  );
}
