import { useLocation } from "react-router-dom";

import { useAuth } from "../shared/auth/AuthContext.jsx";
import { ROLE_LABEL } from "./roles.js";

// The first page after signing in. The layout around it has already checked that the person
// is a signed-in waiter or kitchen member who has chosen their own password.
// The real dashboards (orders, kitchen queue) come with the order modules.
export default function StaffHomePage() {
  const { user } = useAuth();
  const { state } = useLocation(); // set by the change-password page after a success

  return (
    <div className="staffpage">
      <h1>Welcome, {user.full_name}</h1>

      {state?.passwordChanged && (
        <div className="card notice notice--ok" role="status">
          Password changed. Use your new password next time you sign in.
        </div>
      )}

      <div className="card">
        <p>
          Your {ROLE_LABEL[user.role].toLowerCase()} dashboard will appear here once the order
          system is built.
        </p>
      </div>
    </div>
  );
}
