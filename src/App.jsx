import { Navigate, Route, Routes } from "react-router-dom";

import Header from "./shared/components/Header.jsx";
import Footer from "./shared/components/Footer.jsx";
import LandingPage from "./customer/LandingPage.jsx";
import AccountPage from "./customer/AccountPage.jsx";
import CartPage from "./customer/CartPage.jsx";
import MenuPage from "./customer/MenuPage.jsx";
import MyOrdersPage from "./customer/MyOrdersPage.jsx";
import OrderPage from "./customer/OrderPage.jsx";
import TableScanPage from "./customer/TableScanPage.jsx";
import AdminDashboardPage from "./admin/AdminDashboardPage.jsx";
import AdminMenuPage from "./admin/AdminMenuPage.jsx";
import AdminOrdersPage from "./admin/AdminOrdersPage.jsx";
import AdminPaymentsPage from "./admin/AdminPaymentsPage.jsx";
import AdminStaffPage from "./admin/AdminStaffPage.jsx";
import AdminTablesPage from "./admin/AdminTablesPage.jsx";
import AdminTablesPrintPage from "./admin/AdminTablesPrintPage.jsx";
import StaffLoginPage from "./staff/StaffLoginPage.jsx";
import StaffHomePage from "./staff/StaffHomePage.jsx";
import StaffLayout from "./staff/StaffLayout.jsx";
import WaiterOrdersPage from "./staff/WaiterOrdersPage.jsx";
import KitchenAvailabilityPage from "./staff/KitchenAvailabilityPage.jsx";
import KitchenOrdersPage from "./staff/KitchenOrdersPage.jsx";
import StaffChangePasswordPage from "./staff/StaffChangePasswordPage.jsx";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/t/:code" element={<TableScanPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<MyOrdersPage />} />
          <Route path="/orders/:id" element={<OrderPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          <Route path="/admin/menu" element={<AdminMenuPage />} />
          <Route path="/admin/staff" element={<AdminStaffPage />} />
          <Route path="/admin/tables" element={<AdminTablesPage />} />
          <Route path="/admin/tables/print" element={<AdminTablesPrintPage />} />
          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<StaffHomePage />} />
            <Route path="orders" element={<WaiterOrdersPage />} />
            <Route path="kitchen" element={<KitchenOrdersPage />} />
            <Route path="availability" element={<KitchenAvailabilityPage />} />
            <Route path="change-password" element={<StaffChangePasswordPage />} />
          </Route>
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
