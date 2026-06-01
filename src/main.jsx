import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import Home from './home.jsx'
import Contact from './ContactUs.jsx'
import Registration from './Registration.jsx'
import Detail from './Detail.jsx'
import PrivacyPolicy from './PrivacyPolicy.jsx'
import AboutUs from './AboutUs.jsx'
import TermsAndConditions from './TermsAndConditions.jsx'
import Search from './search.jsx'
import GoogleForm from './GoogleForm.jsx'
import GoogleFormTA from './GoogleFormTA.jsx'
import UserLogin from './UserLogin.jsx'
import UserSignup from './UserSignup.jsx'
import RequireAuth from './RequireAuth.jsx'
import AdminLogin from './admin/AdminLogin.jsx'
import AdminLayout from './admin/AdminLayout.jsx'
import AdminDashboard from './admin/AdminDashboard.jsx'
import AdminProfiles from './admin/AdminProfiles.jsx'
import AdminProfileEdit from './admin/AdminProfileEdit.jsx'
import AdminUsers from './admin/AdminUsers.jsx'
import './index.css'
import './i18n.js'

// Component to scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  // The admin panel has its own chrome — hide the public navbar/footer there.
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <div>
      <ScrollToTop />
      {!isAdmin && <Navbar />}
      <Routes>
        <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
        <Route path="/registration" element={<RequireAuth><Registration /></RequireAuth>} />
        <Route path="/google-form" element={<GoogleForm />} />
        <Route path="/google-form-ta" element={<GoogleFormTA />} />
        <Route path="/contact" element={<RequireAuth><Contact /></RequireAuth>} />
        <Route path="/detail/:id" element={<Detail />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/about-us" element={<AboutUs />} />
        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
        <Route path="/search" element={<RequireAuth><Search /></RequireAuth>} />
        <Route path="/login" element={<UserLogin />} />
        <Route path="/signup" element={<UserSignup />} />

        {/* Admin panel */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="profiles" element={<AdminProfiles />} />
          <Route path="profiles/:id" element={<AdminProfileEdit />} />
          <Route path="users" element={<AdminUsers />} />
        </Route>
      </Routes>
      {!isAdmin && <Footer />}
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>,
)
