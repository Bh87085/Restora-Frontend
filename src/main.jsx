import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";

import App from "./App.jsx";
import { AuthProvider } from "./shared/auth/AuthContext.jsx";
import { CartProvider } from "./shared/cart/CartContext.jsx";
import { TableProvider } from "./shared/table/TableContext.jsx";
import { GOOGLE_CLIENT_ID } from "./shared/components/SignInButton.jsx";
import "./shared/styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || ""}>
      <AuthProvider>
        <TableProvider>
          <CartProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </CartProvider>
        </TableProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  </StrictMode>
);
