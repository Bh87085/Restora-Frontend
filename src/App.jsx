import { Navigate, Route, Routes } from "react-router-dom";

import Header from "./shared/components/Header.jsx";
import Footer from "./shared/components/Footer.jsx";
import LandingPage from "./customer/LandingPage.jsx";
import AccountPage from "./customer/AccountPage.jsx";
import MenuPage from "./customer/MenuPage.jsx";
import AdminMenuPage from "./admin/AdminMenuPage.jsx";
import AdminStaffPage from "./admin/AdminStaffPage.jsx";
import StaffLoginPage from "./staff/StaffLoginPage.jsx";
import StaffHomePage from "./staff/StaffHomePage.jsx";
import StaffChangePasswordPage from "./staff/StaffChangePasswordPage.jsx";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/admin/menu" element={<AdminMenuPage />} />
          <Route path="/admin/staff" element={<AdminStaffPage />} />
          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route path="/staff" element={<StaffHomePage />} />
          <Route path="/staff/change-password" element={<StaffChangePasswordPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
