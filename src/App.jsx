import { Navigate, Route, Routes } from "react-router-dom";

import Header from "./shared/components/Header.jsx";
import Footer from "./shared/components/Footer.jsx";
import LandingPage from "./customer/LandingPage.jsx";
import AccountPage from "./customer/AccountPage.jsx";
import MenuPage from "./customer/MenuPage.jsx";
import AdminMenuPage from "./admin/AdminMenuPage.jsx";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/admin/menu" element={<AdminMenuPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
