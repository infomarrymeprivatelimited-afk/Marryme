import { Navigate, useLocation } from "react-router-dom";
import { isUserLoggedIn } from "./userAuth";

// Route guard: only render the page if a user is logged in.
// Guests are sent to /login, with the page they tried to open kept in
// location state so the login flow can return them there afterwards.
export default function RequireAuth({ children }) {
  const location = useLocation();

  if (!isUserLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return children;
}
