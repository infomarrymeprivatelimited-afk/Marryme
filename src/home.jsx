import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { fetchProfiles } from './api';
import { registerUser } from './userAuth';
import { mockProfiles } from './mockProfiles';

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const casteOptions = t("registration.casteOptions", { returnObjects: true }) || [];
  const languageOptions = t("search.languageOptions", { returnObjects: true }) || [];
  const maritalOptions = t("search.maritalOptions", { returnObjects: true }) || [];
  const genderOptions = t("search.genderOptions", { returnObjects: true }) || [];

  const [quickSearch, setQuickSearch] = useState({ gender: '', language: '', caste: '', subcaste: '' });
  const [regNumber, setRegNumber] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [adIndex, setAdIndex] = useState(0);
  const [searchResult, setSearchResult] = useState(null);
  const [showSearchResultModal, setShowSearchResultModal] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [registrationData, setRegistrationData] = useState({ createdFor: '', name: '', countryCode: '+91', phone: '', username: '', password: '' });
  const [signupError, setSignupError] = useState('');
  const [signupBusy, setSignupBusy] = useState(false);
  const [isPausedMale,   setIsPausedMale]   = useState(false);
  const [isPausedFemale, setIsPausedFemale] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [profilesLoading, setProfilesLoading] = useState(true);
  const [profilesError, setProfilesError] = useState(false);

  const maleScrollRef   = useRef(null);
  const femaleScrollRef = useRef(null);
  const maleInnerRef    = useRef(null);
  const femaleInnerRef  = useRef(null);
  const malePosRef      = useRef(null); // null = not yet initialised
  const femalePosRef    = useRef(null);

  // ── Load profiles from the backend ──
  useEffect(() => {
    setProfilesLoading(true);
    setProfilesError(false);
    fetchProfiles()
      .then((list) => { setProfiles(list); setProfilesError(false); })
      .catch((err) => { console.error('Failed to load profiles:', err); setProfilesError(true); })
      .finally(() => setProfilesLoading(false));
  }, []);

  // Use real backend profiles; fall back to TEST mock data only when the
  // backend returned nothing or errored (e.g. Atlas IP not allowlisted yet).
  // Once the API returns real profiles, the mocks are ignored automatically.
  const usingMockProfiles = !profilesLoading && profiles.length === 0;
  const displayProfiles = usingMockProfiles ? mockProfiles : profiles;

  // Grooms / Brides split, each doubled for a seamless scroll loop.
  const maleList   = displayProfiles.filter(p => p.gender === 'Male');
  const femaleList = displayProfiles.filter(p => p.gender === 'Female');
  const maleLoop   = [...maleList,   ...maleList];
  const femaleLoop = [...femaleList, ...femaleList];

  // ── Registration modal: create a user account (username + password) ──
  const handleSignup = async (e) => {
    e.preventDefault();
    setSignupError('');

    if (registrationData.username.trim().length < 3) {
      setSignupError('Username must be at least 3 characters.');
      return;
    }
    if (registrationData.password.length < 6) {
      setSignupError('Password must be at least 6 characters.');
      return;
    }

    setSignupBusy(true);
    try {
      await registerUser({
        username: registrationData.username.trim(),
        password: registrationData.password,
        name: registrationData.name,
        phone: registrationData.phone,
        countryCode: registrationData.countryCode,
        createdFor: registrationData.createdFor,
      });
      setShowRegistrationModal(false);
      setRegistrationData({ createdFor: '', name: '', countryCode: '+91', phone: '', username: '', password: '' });
      setFeedbackMessage('Welcome to MarryMe! Your account has been created.');
      setTimeout(() => setFeedbackMessage(''), 4000);
    } catch (err) {
      setSignupError(err.message || 'Sign up failed. Please try again.');
    } finally {
      setSignupBusy(false);
    }
  };

  const adImages = [
    '/assets/addcarimg.png',
    '/assets/coming.png',
    '/assets/pondymatri_Ads.jpeg',
  ];

  useEffect(() => {
    const adTimer = setInterval(() => {
      setAdIndex((prevIndex) => (prevIndex + 1) % adImages.length);
    }, 5000);
    return () => clearInterval(adTimer);
  }, [adImages.length]);

  // ── MALE carousel: scrolls top → bottom, seamless ──
  useEffect(() => {
    const inner = maleInnerRef.current;
    if (!inner) return;

    const speed = 0.5;
    let animationId = null;
    let initialised = false;

    const animate = () => {
      // Wait one frame so the DOM has rendered and scrollHeight is correct
      if (!initialised) {
        const oneSetHeight = inner.scrollHeight / 2;
        malePosRef.current = -oneSetHeight; // start showing the second copy
        inner.style.transform = `translateY(${malePosRef.current}px)`;
        initialised = true;
      }

      if (!isPausedMale) {
        malePosRef.current += speed; // move downward

        const oneSetHeight = inner.scrollHeight / 2;
        // When the second copy has fully scrolled into view, jump back seamlessly
        if (malePosRef.current >= 0) {
          malePosRef.current = -oneSetHeight;
        }

        inner.style.transform = `translateY(${malePosRef.current}px)`;
      }

      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => { if (animationId) cancelAnimationFrame(animationId); };
  }, [isPausedMale, maleList.length]);

  // ── FEMALE carousel: same logic ──
  useEffect(() => {
    const inner = femaleInnerRef.current;
    if (!inner) return;

    const speed = 0.5;
    let animationId = null;
    let initialised = false;

    const animate = () => {
      if (!initialised) {
        const oneSetHeight = inner.scrollHeight / 2;
        femalePosRef.current = -oneSetHeight;
        inner.style.transform = `translateY(${femalePosRef.current}px)`;
        initialised = true;
      }

      if (!isPausedFemale) {
        femalePosRef.current += speed;

        const oneSetHeight = inner.scrollHeight / 2;
        if (femalePosRef.current >= 0) {
          femalePosRef.current = -oneSetHeight;
        }

        inner.style.transform = `translateY(${femalePosRef.current}px)`;
      }

      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => { if (animationId) cancelAnimationFrame(animationId); };
  }, [isPausedFemale, femaleList.length]);

  const maleProfiles = [
    { id: 1, name: 'Arjun', age: '28' }, { id: 2, name: 'Vikram', age: '26' },
    { id: 3, name: 'Rohan', age: '30' }, { id: 4, name: 'Aditya', age: '27' },
    { id: 5, name: 'Karthik', age: '29' }, { id: 6, name: 'Nikhil', age: '25' },
    { id: 7, name: 'Rahul', age: '31' },
  ];
  const femaleProfiles = [
    { id: 1, name: 'Ananya', age: '26' }, { id: 2, name: 'Priya', age: '24' },
    { id: 3, name: 'Divya', age: '28' }, { id: 4, name: 'Sneha', age: '25' },
    { id: 5, name: 'Mehira', age: '27' }, { id: 6, name: 'Sakshi', age: '23' },
    { id: 7, name: 'Kavya', age: '29' },
  ];
  const loopMaleProfiles   = [...maleProfiles,   ...maleProfiles];
  const loopFemaleProfiles = [...femaleProfiles, ...femaleProfiles];

  const handleQuickSearchChange = (e) => {
    const { name, value } = e.target;
    setQuickSearch((prev) => ({ ...prev, [name]: value }));
  };

  const handleQuickSearchSubmit = (e) => {
    e.preventDefault();
    if (regNumber.trim()) {
      const profile = profiles.find(p => p.regId.toLowerCase() === regNumber.toLowerCase());
      if (profile) {
        setSearchResult(profile); setShowSearchResultModal(true);
        setFeedbackMessage(t('home.profileSearch'));
        setTimeout(() => setFeedbackMessage(''), 2000);
      } else {
        setFeedbackMessage('Profile not found');
        setTimeout(() => setFeedbackMessage(''), 3000);
      }
      return;
    }
    const results = profiles.filter(profile => {
      if (quickSearch.gender && profile.gender !== quickSearch.gender) return false;
      if (quickSearch.language && quickSearch.language !== 'Any' && profile.language !== quickSearch.language) return false;
      if (quickSearch.caste && profile.caste !== quickSearch.caste) return false;
      return true;
    });
    if (results.length > 0) {
      // Navigate to search page with filtered results
      navigate('/search', { state: { quickSearchResults: results, quickSearchFilters: quickSearch } });
    } else {
      setFeedbackMessage(t('home.noProfilesFound') || 'No profiles found matching your criteria');
      setTimeout(() => setFeedbackMessage(''), 3000);
    }
  };

  const maskPhone = (phone) => {
    if (!phone) return "";
    const phoneStr = phone.toString();
    if (phoneStr.length <= 5) return phoneStr;
    return phoneStr.substring(0, 5) + "*".repeat(phoneStr.length - 5);
  };

  const getLabel = (options, value) => {
    const found = options.find(o => o.value === value);
    return found ? found.label : value;
  };

  const maritalColor = (m) => ({
    "Single": "#e8fdf0:#1a7a40",
    "Divorce": "#fff3e0:#d35400",
    "Widow": "#f3e8fd:#7d3c98",
    "Awaiting Divorce": "#fef9e7:#b7950b"
  }[m] || "#f0f0f0:#666").split(":");

  return (
    <div style={{ fontFamily: "'Cormorant Garamond', 'Georgia', serif", minHeight: '100vh', background: '#fdf8f2' }}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Jost:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --maroon: #FF6347; --maroon-light: #9B2A40; --maroon-dark: #E5452C;
          --gold: #C9913A; --gold-light: #E8B76A; --gold-dark: #A97324;
          --cream: #fdf8f2; --cream-dark: #f5ede0;
          --text-dark: #2A1810; --text-mid: #5a3828; --text-light: #8a6a5a;
          --shadow-sm: 0 2px 8px rgba(0,0,0,0.08);
          --shadow-md: 0 4px 16px rgba(0,0,0,0.12);
          --shadow-lg: 0 12px 32px rgba(0,0,0,0.15);
        }

        /* ── TOAST ── */
        .toast {
          position: fixed; top: 24px; left: 50%; transform: translateX(-50%);
          background: linear-gradient(135deg, var(--maroon) 0%, var(--maroon-dark) 100%);
          color: #fff; padding: 14px 28px; border-radius: 10px;
          font-family: 'Jost', sans-serif; font-size: 0.85rem; letter-spacing: 0.08em;
          z-index: 999; border-left: 4px solid var(--gold-light);
          box-shadow: 0 12px 40px rgba(123,28,46,0.4);
          animation: slideDown 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateX(-50%) translateY(-16px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }

        /* ── ANNOUNCEMENT BAR ── */
        .top-scroll-bar {
          width: 100%; overflow: hidden;
          background: linear-gradient(135deg, var(--maroon) 0%, var(--maroon-dark) 100%);
          padding: 10px 0; box-shadow: 0 4px 12px rgba(123,28,46,0.2);
        }
        .top-scroll-bar:hover .scroll-text { animation-play-state: paused; }
        .scroll-row { display: flex; white-space: nowrap; overflow: hidden; width: 100%; }
        .scroll-text {
          font-family: 'Jost', sans-serif; font-size: clamp(0.75rem, 1.5vw, 0.9rem);
          color: #ffffff; font-weight: 500; letter-spacing: 0.05em;
          padding-left: 100%; padding-right: 30px;
          will-change: transform; animation: scrollLeft 50s linear infinite;
          flex-shrink: 0; display: inline-block;
        }
        @keyframes scrollLeft {
          from { transform: translateX(0%); }
          to   { transform: translateX(-100%); }
        }

        /* ── MAIN ── */
        .main {
          max-width: 1100px; margin: 0 auto;
          padding: clamp(16px, 4vw, 24px) clamp(16px, 5vw, 32px) clamp(40px, 8vw, 64px);
        }

        /* ── ORNAMENT ── */
        .ornament {
          display: flex; align-items: center; gap: clamp(12px, 3vw, 16px);
          margin-bottom: clamp(4px, 1vw, 8px); animation: fadeInSlide 0.6s ease;
        }
        @keyframes fadeInSlide {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .ornament-line {
          flex: 1; height: 2px;
          background: linear-gradient(to right, transparent, rgba(201,145,58,0.4), transparent);
        }
        .ornament-diamond {
          width: 8px; height: 8px;
          background: linear-gradient(135deg, var(--gold), var(--gold-light));
          transform: rotate(45deg); flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(201,145,58,0.3);
        }

        /* ── SECTION LABELS ── */
        .section-label {
          font-family: 'Jost', sans-serif; font-size: clamp(0.65rem, 2vw, 0.72rem);
          letter-spacing: 0.3em; text-transform: uppercase;
          color: var(--gold-dark); font-weight: 600; margin-bottom: 4px;
        }
        .section-heading {
          font-family: 'Cormorant Garamond', serif;
          font-size: clamp(1.6rem, 2.5vw, 2.4rem);
          font-weight: 700; margin-bottom: clamp(16px, 3vw, 24px); line-height: 1.2;
          background: linear-gradient(135deg, var(--text-dark) 0%, var(--maroon) 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
        }

        .top-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          align-items: stretch;
          margin-bottom: 24px;
        }

        .col-left {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .col-right {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .split-carousel-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          flex: 1;
          min-height: 0;
        }

        /* ── AD SECTION ── */
        .ad-section {
          width: 100%;
          margin-bottom: 0;
        }
        .ad-section-heading {
          font-family: 'Cormorant Garamond', serif;
          font-size: clamp(1.4rem, 2.5vw, 2rem);
          font-weight: 700; margin-bottom: 16px; line-height: 1.2;
          background: linear-gradient(135deg, var(--text-dark) 0%, var(--maroon) 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
        }

        .ad-carousel {
          position: relative;
          height: 380px;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: var(--shadow-md);
          cursor: pointer;
          transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          border: 1px solid rgba(201,145,58,0.15);
          background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
          width: 100%;
        }
        .ad-carousel:hover {
          box-shadow: var(--shadow-lg);
          transform: translateY(-4px);
          border-color: rgba(201,145,58,0.3);
        }
        .ad-image-container { position: relative; width: 100%; height: 100%; overflow: hidden; }
        .ad-image {
          width: 100%; height: 100%;
          object-fit: cover; object-position: center;
          transition: opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1);
          background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
        }
        .ad-dots {
          position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%);
          display: flex; gap: 10px; z-index: 10;
        }
        .ad-dot {
          width: 10px; height: 10px; border-radius: 50%;
          background: rgba(255,255,255,0.4); border: 2px solid rgba(255,255,255,0.6);
          cursor: pointer; transition: all 0.3s ease;
        }
        .ad-dot.active {
          background: rgba(201,145,58,0.8); border-color: rgba(201,145,58,1); transform: scale(1.2);
        }
        .ad-nav-btn {
          position: absolute; top: 50%; transform: translateY(-50%);
          width: 44px; height: 44px; border-radius: 50%;
          background: rgba(255,255,255,0.2); backdrop-filter: blur(4px);
          border: 2px solid rgba(255,255,255,0.4); color: #fff; cursor: pointer;
          display: flex; align-items: center; justify-content: center; font-size: 1.5rem;
          transition: all 0.3s ease; z-index: 5;
        }
        .ad-nav-btn:hover {
          background: rgba(255,255,255,0.4); border-color: rgba(255,255,255,0.7);
          transform: translateY(-50%) scale(1.1);
        }
        .ad-nav-btn.prev { left: 16px; }
        .ad-nav-btn.next { right: 16px; }

        /* ── CARD ── */
        .card {
          background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
          border-radius: 16px;
          padding: clamp(20px, 4vw, 28px) clamp(16px, 4vw, 28px);
          border: 1px solid rgba(201,145,58,0.15);
          box-shadow: var(--shadow-md);
          transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative; overflow: hidden;
        }
        .card::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 4px;
          background: linear-gradient(90deg, var(--maroon), var(--gold));
          animation: shimmer 2s infinite;
        }
        @keyframes shimmer { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
        .card:hover { box-shadow: var(--shadow-lg); transform: translateY(-4px); border-color: rgba(201,145,58,0.3); }

        .card-header {
          display: flex; align-items: center; gap: 14px;
          margin-bottom: 24px; padding-bottom: 18px;
          border-bottom: 2px solid rgba(201,145,58,0.15);
        }
        .card-icon {
          width: 44px; height: 44px;
          background: linear-gradient(135deg, var(--maroon) 0%, var(--maroon-light) 100%);
          border-radius: 12px; display: flex; align-items: center; justify-content: center;
          font-size: 1.2rem; flex-shrink: 0; box-shadow: 0 4px 12px rgba(123,28,46,0.2);
          transition: all 0.3s ease;
        }
        .card:hover .card-icon { transform: scale(1.1) rotate(-5deg); }
        .card-title {
          font-family: 'Cormorant Garamond', serif; font-size: 1.5rem;
          font-weight: 700; color: var(--text-dark); line-height: 1.1;
        }
        .card-subtitle {
          font-family: 'Jost', sans-serif; font-size: 0.75rem;
          color: var(--text-light); margin-top: 3px; letter-spacing: 0.05em;
        }

        /* ── FORM ── */
        .field { margin-bottom: 18px; }
        .field label {
          display: block; font-family: 'Jost', sans-serif; font-size: 0.78rem;
          font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase;
          color: var(--text-mid); margin-bottom: 7px;
        }
        .field select, .field input {
          width: 100%; padding: 11px 14px;
          border: 2px solid rgba(201,145,58,0.2); border-radius: 10px;
          font-family: 'Jost', sans-serif; font-size: 0.92rem; color: var(--text-dark);
          background: linear-gradient(135deg, var(--cream) 0%, #fbf9f6 100%);
          outline: none; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          appearance: none; -webkit-appearance: none; min-height: 44px;
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.04);
        }
        .field select {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23C9913A' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
          background-repeat: no-repeat; background-position: right 14px center; padding-right: 36px; cursor: pointer;
        }
        .field select:focus, .field input:focus {
          border-color: var(--gold-dark);
          box-shadow: 0 0 0 4px rgba(201,145,58,0.15), inset 0 2px 4px rgba(0,0,0,0.04);
          background: #fff; transform: translateY(-1px);
        }
        .field input::placeholder { color: #bbb; font-style: italic; }
        .fields-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

        /* ── BUTTONS ── */
        .btn-primary {
          width: 100%; padding: 13px 24px;
          background: linear-gradient(135deg, var(--maroon) 0%, var(--maroon-light) 100%);
          color: #fff; border: none; border-radius: 10px;
          font-family: 'Jost', sans-serif; font-size: 0.85rem; font-weight: 600;
          letter-spacing: 0.15em; text-transform: uppercase; cursor: pointer;
          margin-top: 6px; transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex; align-items: center; justify-content: center; gap: 10px;
          position: relative; overflow: hidden; min-height: 44px;
          box-shadow: 0 4px 16px rgba(123,28,46,0.2);
        }
        .btn-primary::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(135deg, rgba(201,145,58,0), rgba(201,145,58,0.3));
          opacity: 0; transition: opacity 0.35s;
        }
        .btn-primary:hover::after { opacity: 1; }
        .btn-primary:hover { transform: translateY(-3px); box-shadow: 0 8px 28px rgba(123,28,46,0.35); }

        .btn-create-profile {
          width: 100%; padding: 14px 24px;
          background: linear-gradient(135deg, #E8B76A 0%, #C9913A 100%);
          color: #fff; border: none; border-radius: 10px;
          font-family: 'Jost', sans-serif; font-size: 0.9rem; font-weight: 600;
          letter-spacing: 0.15em; text-transform: uppercase; cursor: pointer;
          transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex; align-items: center; justify-content: center; gap: 10px;
          position: relative; overflow: hidden; min-height: 48px;
          box-shadow: 0 4px 16px rgba(201,145,58,0.3), 0 0 20px rgba(232,183,106,0.4);
        }
        .btn-create-profile::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0), rgba(255,255,255,0.2));
          opacity: 0; transition: opacity 0.35s;
        }
        .btn-create-profile:hover::after { opacity: 1; }
        .btn-create-profile:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 28px rgba(201,145,58,0.5), 0 0 30px rgba(232,183,106,0.6);
        }

        /* ── WHATSAPP CARD ── */
        .whatsapp-card {
          background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
          border-radius: 12px; padding: 12px 16px;
          border: 1px solid rgba(201,145,58,0.15); box-shadow: var(--shadow-md);
          display: flex; flex-direction: column; align-items: center;
          gap: 8px; text-align: center;
          transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer; text-decoration: none; flex-shrink: 0;
        }
        .whatsapp-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); border-color: rgba(201,145,58,0.3); }
        .whatsapp-card-text { font-size: 13px; color: var(--text-dark); font-weight: 600; font-family: 'Jost', sans-serif; letter-spacing: 0.05em; }
        .whatsapp-card-image { width: auto; height: 50px; object-fit: contain; display: block; transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1); }
        .whatsapp-card:hover .whatsapp-card-image { transform: scale(1.08); }

        /* ── VERTICAL CAROUSEL ── */
        .vertical-carousel-wrapper {
          position: relative; border-radius: 12px; overflow: hidden;
          border: 1px solid rgba(201,145,58,0.15); box-shadow: var(--shadow-sm);
          background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
          display: flex; flex-direction: column;
        }
        .vertical-carousel-wrapper::before,
        .vertical-carousel-wrapper::after {
          content: ''; position: absolute; left: 0; right: 0; height: 36px; z-index: 2; pointer-events: none;
        }
        .vertical-carousel-wrapper::before { top: 0; background: linear-gradient(to bottom, rgba(255,255,255,0.95), transparent); }
        .vertical-carousel-wrapper::after  { bottom: 0; background: linear-gradient(to top, rgba(255,255,255,0.95), transparent); }

        /* overflow:hidden clips the inner div; height constrains visible area */
        .profiles-scroller-vertical {
          height: 420px;
          overflow: hidden;
          position: relative;
        }

        /* inner div is absolutely free to move; no flex/gap so height is exact */
        .profiles-scroller-inner {
          position: absolute;
          top: 0; left: 0; right: 0;
          will-change: transform;
        }

        .profile-card-vertical {
          background: transparent; cursor: pointer;
          border-bottom: 1px solid rgba(201,145,58,0.10);
          display: flex; flex-direction: column; align-items: center;
          gap: 8px; padding: 18px 10px;
          transition: background 0.25s ease;
        }
        .profile-card-vertical:hover { background: rgba(123,28,46,0.04); }
        .profile-card-vertical:last-child { border-bottom: none; }

        .carousel-empty-state {
          display: flex; align-items: center; justify-content: center;
          height: 100%; padding: 24px 16px; text-align: center;
          font-family: 'Jost', sans-serif; font-size: 0.85rem;
          color: var(--text-light); line-height: 1.5;
        }

        .profile-image-vertical {
          width: 200px; height: 200px; object-fit: cover; border-radius: 4px;
          border: 2px solid rgba(201,145,58,0.3); flex-shrink: 0;
          background: linear-gradient(135deg, var(--gold-light), var(--maroon-light)); display: block;
        }
        .profile-info-vertical { flex: 1; min-width: 0; text-align: center; width: 100%; }
        .profile-name-vertical {
          font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; font-weight: 700;
          color: var(--text-dark); margin-bottom: 3px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%;
        }
        .profile-age-vertical {
          font-family: 'Jost', sans-serif; font-size: 0.88rem;
          color: var(--text-light); letter-spacing: 0.03em;
        }
        .profile-badge-vertical {
          font-family: 'Jost', sans-serif; font-size: 0.82rem; font-weight: 600;
          padding: 5px 12px; border-radius: 10px; flex-shrink: 0; letter-spacing: 0.03em; margin-top: 2px;
        }

        .gender-label-bar {
          display: flex; align-items: center; gap: 6px; padding: 6px 10px 4px;
          border-bottom: 1px solid rgba(201,145,58,0.12); flex-shrink: 0;
        }
        .gender-label-icon { font-size: 0.85rem; }
        .gender-label-text { font-family: 'Jost', sans-serif; font-size: 0.65rem; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; }
        .gender-label-count { margin-left: auto; font-family: 'Jost', sans-serif; font-size: 0.6rem; color: var(--text-light); background: rgba(201,145,58,0.1); padding: 1px 6px; border-radius: 8px; }

        /* ── FEATURED PROFILES GRID (below Our Other Services) ── */
        .featured-section { margin-top: 40px; }
        .featured-heading {
          font-family: 'Cormorant Garamond', 'Georgia', serif;
          font-size: clamp(1.6rem, 4vw, 2.2rem); font-weight: 700;
          color: var(--maroon); margin-bottom: 6px;
        }
        .featured-sub {
          font-family: 'Jost', sans-serif; font-size: 0.85rem;
          color: var(--text-light); margin-bottom: 22px;
        }
        .featured-grid {
          display: grid; gap: 20px;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
        }
        .fp-card {
          background: #fff; border-radius: 14px; overflow: hidden;
          box-shadow: 0 4px 14px rgba(139,0,0,0.08);
          border: 1px solid rgba(139,0,0,0.10);
          display: flex; flex-direction: column;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .fp-card:hover { transform: translateY(-4px); box-shadow: 0 10px 28px rgba(139,0,0,0.18); }
        .fp-imgwrap { position: relative; width: 100%; height: 240px; background: linear-gradient(135deg,#fdecea,#fff); }
        .fp-img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .fp-regid {
          position: absolute; top: 10px; left: 10px;
          background: rgba(255,255,255,0.92); color: #1a7a40;
          font-family: 'Jost', sans-serif; font-size: 0.7rem; font-weight: 700;
          padding: 3px 8px; border-radius: 6px; letter-spacing: 0.04em;
        }
        .fp-body { padding: 14px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
        .fp-name { font-family: 'Cormorant Garamond','Georgia',serif; font-size: 1.15rem; font-weight: 700; color: var(--text-dark); line-height: 1.2; }
        .fp-meta { font-family: 'Jost', sans-serif; font-size: 0.8rem; color: var(--text-mid); }
        .fp-tags { display: flex; flex-wrap: wrap; gap: 6px; }
        .fp-tag { font-family: 'Jost', sans-serif; font-size: 0.7rem; font-weight: 600; padding: 3px 9px; border-radius: 12px; }
        .fp-btn {
          margin-top: auto; width: 100%; border: none; cursor: pointer;
          background: linear-gradient(135deg,#1a7a40,#27ae60); color: #fff;
          font-family: 'Jost', sans-serif; font-size: 0.85rem; font-weight: 700;
          padding: 11px; border-radius: 8px; transition: filter 0.2s;
        }
        .fp-btn:hover { filter: brightness(1.07); }
        @media (max-width: 520px) { .featured-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; } .fp-imgwrap { height: 180px; } }

        /* ── PROFILE SCROLLERS (bottom section) ── */
        .scroller-section { margin-top: 48px; }
        .scroller-title {
          font-family: 'Cormorant Garamond', serif; font-size: clamp(1.2rem, 2vw, 1.6rem);
          font-weight: 700; color: var(--text-dark); margin-bottom: 20px;
          display: flex; align-items: center; gap: 10px;
        }
        .scroller-title-icon { font-size: 1.4rem; }
        .profiles-scroller { display: flex; gap: 20px; overflow: hidden; position: relative; }
        .scroller-track { display: flex; gap: 20px; animation: scrollLoop 60s linear infinite; }
        .scroller-track:hover { animation-play-state: paused; }
        @keyframes scrollLoop {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .profile-card {
          flex: 0 0 200px; background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
          border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1); cursor: pointer;
          border: 2px solid rgba(201,145,58,0.15);
        }
        .profile-card:hover { transform: translateY(-8px) scale(1.02); box-shadow: 0 12px 24px rgba(123,28,46,0.2); border-color: rgba(201,145,58,0.4); }
        .profile-image { width: 100%; height: 200px; background: linear-gradient(135deg, var(--gold-light) 0%, var(--maroon-light) 100%); display: flex; align-items: center; justify-content: center; font-size: 3rem; color: rgba(255,255,255,0.8); }
        .profile-info { padding: 14px; text-align: center; }
        .profile-name { font-family: 'Cormorant Garamond', serif; font-size: 1rem; font-weight: 700; color: var(--text-dark); margin-bottom: 4px; }
        .profile-age { font-family: 'Jost', sans-serif; font-size: 0.75rem; color: var(--text-light); letter-spacing: 0.05em; }

        /* ── MODAL ── */
        .modal-overlay {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(42,24,16,0.7); display: flex; align-items: center;
          justify-content: center; z-index: 1000; backdrop-filter: blur(4px); animation: fadeIn 0.3s ease;
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal-content {
          background: #fff; border-radius: 20px; overflow: hidden;
          max-width: 500px; width: 90%; max-height: 90vh; overflow-y: auto;
          box-shadow: 0 20px 60px rgba(123,28,46,0.3); animation: slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .modal-header { background: linear-gradient(135deg, #27A74A 0%, #1F8A3D 100%); padding: 28px 24px; text-align: center; position: relative; overflow: visible; }
        .modal-header::after {
          content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0;
          background-image: repeating-linear-gradient(45deg, rgba(255,255,255,0.1) 0px, rgba(255,255,255,0.1) 1px, transparent 1px, transparent 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 12px);
        }
        .modal-header-title { font-family: 'Cormorant Garamond', serif; font-size: 1.8rem; font-weight: 700; color: #fff; position: relative; z-index: 2; letter-spacing: 0.02em; }
        .modal-body { padding: 32px 24px; }
        .modal-title { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; font-weight: 700; color: var(--text-dark); text-align: center; margin-bottom: 28px; }
        .modal-form-group { margin-bottom: 20px; }
        .modal-label { display: block; font-family: 'Jost', sans-serif; font-size: 0.8rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-mid); margin-bottom: 8px; }
        .modal-select, .modal-input { width: 100%; padding: 12px 16px; border: 2px solid #ccc; border-radius: 10px; font-family: 'Jost', sans-serif; font-size: 0.95rem; color: var(--text-dark); background: #fff; outline: none; transition: all 0.3s ease; appearance: none; -webkit-appearance: none; }
        .modal-select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23666' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 36px; cursor: pointer; }
        .modal-select:focus, .modal-input:focus { border-color: var(--gold-dark); box-shadow: 0 0 0 4px rgba(201,145,58,0.15); }
        .modal-form-row { display: grid; grid-template-columns: 120px 1fr; gap: 12px; }
        .modal-phone-code { border: 2px solid #ccc; border-radius: 10px; padding: 12px 16px; font-family: 'Jost', sans-serif; font-size: 0.95rem; color: var(--text-dark); background: #f5f5f5; outline: none; transition: all 0.3s ease; cursor: pointer; }
        .modal-button { width: 100%; padding: 14px 20px; background: linear-gradient(135deg, #FF8C00 0%, #E67E22 100%); color: #fff; border: none; border-radius: 10px; font-family: 'Jost', sans-serif; font-size: 0.9rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; margin-top: 20px; transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1); display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; box-shadow: 0 4px 16px rgba(255,140,0,0.3); }
        .modal-button:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(255,140,0,0.4); }
        .modal-disclaimer { font-family: 'Jost', sans-serif; font-size: 0.75rem; color: var(--text-light); text-align: center; margin-top: 16px; line-height: 1.5; }
        .modal-disclaimer a { color: var(--maroon); text-decoration: underline; cursor: pointer; }
        .modal-close-btn { position: absolute; top: 16px; right: 16px; width: 36px; height: 36px; background: rgba(255,255,255,0.2); border: none; border-radius: 50%; color: #fff; font-size: 1.2rem; cursor: pointer; transition: all 0.3s ease; display: flex; align-items: center; justify-content: center; z-index: 10; }
        .modal-close-btn:hover { background: rgba(255,255,255,0.3); }

        /* ── RESPONSIVE ── */
        @media (max-width: 768px) {
          .top-row { grid-template-columns: 1fr; gap: 20px; }
          .col-right { order: -1; }
          .split-carousel-container { grid-template-columns: 1fr 1fr; }
          .profiles-scroller-vertical { height: 320px; }
          .ad-carousel { height: 260px; }
          .fields-row { grid-template-columns: 1fr; gap: 12px; }
          .main { padding: 20px 14px 40px; }
        }
        @media (max-width: 480px) {
          .split-carousel-container { grid-template-columns: 1fr; }
          .profiles-scroller-vertical { height: 280px; }
          .ad-carousel { height: 220px; }
          .profile-image { height: 150px; }
          .profile-card { flex: 0 0 140px; }
        }
      `}</style>

      {/* Announcement Bar */}
      <div className="top-scroll-bar">
        <div className="scroll-row">
          <span className="scroll-text">✨ MarryMe Matrimony – Find your perfect life partner ❤️ | Verified Profiles | 100% Secure | Tamil & English Support | Register Now ✨ | MarryMe Matrimony – உங்கள் வாழ்க்கை துணையை இன்று கண்டுபிடிக்கவும் ❤️ | உறுதிப்படுத்தப்பட்ட ப்ரொஃபைல்கள் | பாதுகாப்பான சேவை | இப்போது பதிவு செய்யுங்கள் ✨</span>
        </div>
      </div>

      {/* Toast */}
      {feedbackMessage && <div className="toast">{feedbackMessage}</div>}

      <main className="main">

        <div className="section-label">{t('home.beginJourney')}</div>
        <div className="ornament">
          <div className="ornament-line" /><div className="ornament-diamond" /><div className="ornament-line" />
        </div>
        <div className="section-heading">{t('home.title')}</div>

        {/* ══ TOP ROW ══ */}
        <div className="top-row">

          {/* LEFT COLUMN */}
          <div className="col-left">
            <div className="card">
              <div className="card-header">
                <div className="card-icon">🔍</div>
                <div>
                  <div className="card-title">{t('home.quickSearch')}</div>
                  <div className="card-subtitle">{t('home.quickSearchSubtitle')}</div>
                </div>
              </div>

              <form onSubmit={handleQuickSearchSubmit}>
                <div className="field">
                  <label>{t('home.regNumber')}</label>
                  <input type="text" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} placeholder={t('home.regNumberPlaceholder')} />
                </div>
                <div className="fields-row">
                  <div className="field">
                    <label>{t('home.gender')}</label>
                    <select name="gender" value={quickSearch.gender} onChange={handleQuickSearchChange}>
                      <option value="">{t('common.select')}</option>
                      <option value="Male">{t('home.genderMale')}</option>
                      <option value="Female">{t('home.genderFemale')}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>{t('home.language')}</label>
                    <select name="language" value={quickSearch.language} onChange={handleQuickSearchChange}>
                      <option value="">{t('common.select')}</option>
                      <option value="Any">{t('home.languageAny')}</option>
                      <option value="Tamil">{t('home.languageTamil')}</option>
                      <option value="Telugu">{t('home.languageTelugu')}</option>
                      <option value="Malayalam">{t('home.languageMalayalam')}</option>
                      <option value="Hindi">{t('home.languageHindi')}</option>
                    </select>
                  </div>
                </div>
                <div className="fields-row">
                  <div className="field">
                    <label>{t('home.caste')}</label>
                    <select name="caste" value={quickSearch.caste} onChange={handleQuickSearchChange}>
                      <option value="">{t('common.select')}</option>
                      {casteOptions.map((option, index) => (
                        <option key={index} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>{t('home.subcaste')}</label>
                    <select name="subcaste" value={quickSearch.subcaste} onChange={handleQuickSearchChange}>
                      <option value="">Select</option>
                      <option value="Any">Any</option>
                      <option value="a">Option A</option>
                      <option value="b">Option B</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn-primary">
                  <span>{t('home.findProfile')}</span>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M6 12l4-4-4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="col-right">
            {/* WhatsApp Card */}
            <a href="https://wa.me/9715976299" target="_blank" rel="noopener noreferrer" className="whatsapp-card" title="Contact us on WhatsApp">
              <span className="whatsapp-card-text">{t('home.whatsappCardText')}</span>
              <img src="/assets/whatsapp_contact_edit.png" alt="WhatsApp Contact" className="whatsapp-card-image"
                onError={(e) => { e.target.style.display = 'none'; }} />
            </a>

            {/* Grooms + Brides carousels */}
            <div className="split-carousel-container">

              {/* MALE CAROUSEL */}
              <div className="vertical-carousel-wrapper">
                <div className="gender-label-bar">
                  <span className="gender-label-icon">👨</span>
                  <span className="gender-label-text" style={{ color: '#1a6ea8' }}>Grooms</span>
                  <span className="gender-label-count">{maleList.length}</span>
                </div>
                <div
                  className="profiles-scroller-vertical"
                  ref={maleScrollRef}
                  onMouseEnter={() => setIsPausedMale(true)}
                  onMouseLeave={() => setIsPausedMale(false)}
                >
                  {maleList.length === 0 ? (
                    <div className="carousel-empty-state">
                      {profilesLoading
                        ? t('home.loadingProfiles') || 'Loading profiles…'
                        : profilesError
                          ? (t('home.profilesUnavailable') || 'Profiles are temporarily unavailable.')
                          : (t('home.noGrooms') || 'No groom profiles yet.')}
                    </div>
                  ) : (
                  <div className="profiles-scroller-inner" ref={maleInnerRef}>
                    {maleLoop.map((profile, index) => {
                      const [bg, fg] = maritalColor(profile.marital);
                      return (
                        <div
                          key={`m-${profile.id}-${index}`}
                          className="profile-card-vertical"
                          onClick={() => navigate(`/detail/${profile.id}`, { state: { profile } })}
                        >
                          <img
                            src={profile.photo}
                            alt={profile.name}
                            className="profile-image-vertical"
                            onError={(e) => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=1a6ea8&color=fff&size=80`; }}
                          />
                          <div className="profile-info-vertical">
                            <div className="profile-name-vertical">{profile.name}</div>
                            <div className="profile-age-vertical">{profile.age} yrs · {profile.caste}</div>
                          </div>
                          <span className="profile-badge-vertical" style={{ background: bg, color: fg }}>
                            {profile.marital === 'Awaiting Divorce' ? 'Await.' : profile.marital}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              </div>

              {/* FEMALE CAROUSEL */}
              <div className="vertical-carousel-wrapper">
                <div className="gender-label-bar">
                  <span className="gender-label-icon">👩</span>
                  <span className="gender-label-text" style={{ color: '#c0392b' }}>Brides</span>
                  <span className="gender-label-count">{femaleList.length}</span>
                </div>
                <div
                  className="profiles-scroller-vertical"
                  ref={femaleScrollRef}
                  onMouseEnter={() => setIsPausedFemale(true)}
                  onMouseLeave={() => setIsPausedFemale(false)}
                >
                  {femaleList.length === 0 ? (
                    <div className="carousel-empty-state">
                      {profilesLoading
                        ? t('home.loadingProfiles') || 'Loading profiles…'
                        : profilesError
                          ? (t('home.profilesUnavailable') || 'Profiles are temporarily unavailable.')
                          : (t('home.noBrides') || 'No bride profiles yet.')}
                    </div>
                  ) : (
                  <div className="profiles-scroller-inner" ref={femaleInnerRef}>
                    {femaleLoop.map((profile, index) => {
                      const [bg, fg] = maritalColor(profile.marital);
                      return (
                        <div
                          key={`f-${profile.id}-${index}`}
                          className="profile-card-vertical"
                          onClick={() => navigate(`/detail/${profile.id}`, { state: { profile } })}
                        >
                          <img
                            src={profile.photo}
                            alt={profile.name}
                            className="profile-image-vertical"
                            onError={(e) => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=c0392b&color=fff&size=80`; }}
                          />
                          <div className="profile-info-vertical">
                            <div className="profile-name-vertical">{profile.name}</div>
                            <div className="profile-age-vertical">{profile.age} yrs · {profile.caste}</div>
                          </div>
                          <span className="profile-badge-vertical" style={{ background: bg, color: fg }}>
                            {profile.marital === 'Awaiting Divorce' ? 'Await.' : profile.marital}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
        {/* ══ END TOP ROW ══ */}

        {/* ══ FEATURED PROFILES GRID ══ */}
        {displayProfiles.length > 0 && (
          <div className="featured-section">
            <div className="ornament" style={{ marginTop: '8px' }}>
              <div className="ornament-line" /><div className="ornament-diamond" /><div className="ornament-line" />
            </div>
            <div className="featured-heading">{t('home.featuredProfilesTitle', { defaultValue: 'Featured Profiles' })}</div>
            <div className="featured-sub">{t('home.featuredProfilesSub', { defaultValue: 'Browse some of our recently added members' })}</div>
            <div className="featured-grid">
              {displayProfiles.slice(0, 12).map((profile) => {
                const [bg, fg] = maritalColor(profile.marital);
                const genderTag = profile.gender === 'Male'
                  ? { bg: '#e8f4fd', fg: '#1a6ea8' }
                  : { bg: '#fde8f0', fg: '#c0392b' };
                return (
                  <div
                    key={profile.id}
                    className="fp-card"
                    onClick={() => navigate(`/detail/${profile.id}`, { state: { profile } })}
                  >
                    <div className="fp-imgwrap">
                      <img
                        src={profile.photo}
                        alt={profile.name}
                        className="fp-img"
                        onError={(e) => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=${profile.gender === 'Male' ? '1a6ea8' : 'c0392b'}&color=fff&size=280`; }}
                      />
                      <span className="fp-regid">{profile.regId}</span>
                    </div>
                    <div className="fp-body">
                      <div className="fp-name">{profile.name}</div>
                      <div className="fp-meta">
                        {profile.age ? `${profile.age} yrs` : ''}{profile.age && profile.caste ? ' · ' : ''}{profile.caste}
                      </div>
                      <div className="fp-tags">
                        <span className="fp-tag" style={{ background: genderTag.bg, color: genderTag.fg }}>{getLabel(genderOptions, profile.gender) || profile.gender}</span>
                        {profile.language && <span className="fp-tag" style={{ background: '#f5f0fa', color: '#7d3c98' }}>{getLabel(languageOptions, profile.language) || profile.language}</span>}
                        <span className="fp-tag" style={{ background: bg, color: fg }}>{getLabel(maritalOptions, profile.marital) || profile.marital}</span>
                      </div>
                      <button
                        type="button"
                        className="fp-btn"
                        onClick={(e) => { e.stopPropagation(); navigate(`/detail/${profile.id}`, { state: { profile } }); }}
                      >
                        {t('home.viewContact', { defaultValue: 'View Contact' })}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* ══ END FEATURED PROFILES GRID ══ */}

        {/* ══ FULL-WIDTH AD SECTION ══ */}
        <div className="ad-section">
          <div className="ornament" style={{ marginTop: '8px' }}>
            <div className="ornament-line" /><div className="ornament-diamond" /><div className="ornament-line" />
          </div>
          <div className="ad-section-heading">{t('home.otherServicesTitle') || 'Our Other Services'}</div>

          <div className="ad-carousel">
            <div className="ad-image-container">
              {adImages.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`Advertisement ${index + 1}`}
                  className="ad-image"
                  style={{
                    opacity: index === adIndex ? 1 : 0,
                    position: index === adIndex ? 'relative' : 'absolute',
                    top: 0, left: 0,
                    transition: 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              ))}
            </div>
            <button className="ad-nav-btn prev" onClick={() => setAdIndex((prev) => (prev - 1 + adImages.length) % adImages.length)} aria-label="Previous ad">‹</button>
            <button className="ad-nav-btn next" onClick={() => setAdIndex((prev) => (prev + 1) % adImages.length)} aria-label="Next ad">›</button>
            <div className="ad-dots">
              {adImages.map((_, index) => (
                <button key={index} className={`ad-dot ${index === adIndex ? 'active' : ''}`}
                  onClick={() => setAdIndex(index)} aria-label={`Go to ad ${index + 1}`} />
              ))}
            </div>
          </div>
        </div>
        {/* ══ END AD SECTION ══ */}

        {/* Profile Scrollers - COMMENTED OUT */}
        {false && (
        <div className="scroller-section">
          <div>
            <div className="scroller-title">
              <span className="scroller-title-icon">👨</span>
              <span>{t('home.findMaleProfiles')}</span>
            </div>
            <div className="profiles-scroller">
              <div className="scroller-track">
                {loopMaleProfiles.map((profile, index) => (
                  <div key={index} className="profile-card"
                    onClick={() => navigate(`/detail/${profile.id}`, { state: { profile } })}>
                    <div className="profile-image">👤</div>
                    <div className="profile-info">
                      <div className="profile-name">{profile.name}</div>
                      <div className="profile-age">{profile.age} years</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '40px' }}>
            <div className="scroller-title">
              <span className="scroller-title-icon">👩</span>
              <span>{t('home.findFemaleProfiles')}</span>
            </div>
            <div className="profiles-scroller">
              <div className="scroller-track">
                {loopFemaleProfiles.map((profile, index) => (
                  <div key={index} className="profile-card"
                    onClick={() => navigate(`/detail/${profile.id}`, { state: { profile } })}>
                    <div className="profile-image">👤</div>
                    <div className="profile-info">
                      <div className="profile-name">{profile.name}</div>
                      <div className="profile-age">{profile.age} years</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        )}

      </main>

      {/* Registration Modal */}
      {showRegistrationModal && (
        <div className="modal-overlay" onClick={() => { setShowRegistrationModal(false); setSignupError(''); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <button className="modal-close-btn" onClick={() => { setShowRegistrationModal(false); setSignupError(''); }}>✕</button>
              <div className="modal-header-title">{t('login.headerTitle')}</div>
            </div>
            <div className="modal-body">
              <div className="modal-title">{t('login.subtitle')}</div>
              <form onSubmit={handleSignup}>
                <div className="modal-form-group">
                  <label className="modal-label">{t('login.profileCreatedFor')}</label>
                  <select className="modal-select" value={registrationData.createdFor}
                    onChange={(e) => setRegistrationData({...registrationData, createdFor: e.target.value})} required>
                    <option value="">{t('login.selectOption')}</option>
                    <option value="Myself">{t('login.myself')}</option>
                    <option value="Daughter">{t('login.daughter')}</option>
                    <option value="Son">{t('login.son')}</option>
                    <option value="Sister">{t('login.sister')}</option>
                    <option value="Brother">{t('login.brother')}</option>
                    <option value="Relative">{t('login.relative')}</option>
                    <option value="Friend">{t('login.friend')}</option>
                  </select>
                </div>
                <div className="modal-form-group">
                  <label className="modal-label">{t('login.enterName')}</label>
                  <input type="text" className="modal-input" placeholder={t('login.enterNamePlaceholder')}
                    value={registrationData.name}
                    onChange={(e) => setRegistrationData({...registrationData, name: e.target.value})} required />
                </div>
                <div className="modal-form-group">
                  <label className="modal-label">{t('login.phoneNumber')}</label>
                  <div className="modal-form-row">
                    <select className="modal-phone-code" value={registrationData.countryCode}
                      onChange={(e) => setRegistrationData({...registrationData, countryCode: e.target.value})}>
                      <option value="+91">+91</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                      <option value="+61">+61</option>
                    </select>
                    <input type="tel" className="modal-input" placeholder={t('login.enterNumber')}
                      value={registrationData.phone}
                      onChange={(e) => setRegistrationData({...registrationData, phone: e.target.value})} required />
                  </div>
                </div>
                <div className="modal-form-group">
                  <label className="modal-label">Username</label>
                  <input type="text" className="modal-input" placeholder="Choose a username"
                    value={registrationData.username}
                    onChange={(e) => setRegistrationData({...registrationData, username: e.target.value})} required />
                </div>
                <div className="modal-form-group">
                  <label className="modal-label">Password</label>
                  <input type="password" className="modal-input" placeholder="Create a password (min 6 characters)"
                    value={registrationData.password}
                    onChange={(e) => setRegistrationData({...registrationData, password: e.target.value})} required />
                </div>

                {signupError && (
                  <div style={{ color: '#c0392b', fontSize: 13, margin: '4px 0 10px', fontFamily: 'Georgia,serif' }}>
                    {signupError}
                  </div>
                )}

                <button type="submit" className="modal-button" disabled={signupBusy}
                  style={signupBusy ? { opacity: 0.7, cursor: 'not-allowed' } : undefined}>
                  <span>{signupBusy ? 'Creating account…' : t('login.registerFree')}</span>
                  {!signupBusy && (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M6 12l4-4-4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  )}
                </button>
                <div style={{ textAlign: 'center', marginTop: 12, fontSize: 13, color: '#777', fontFamily: 'Georgia,serif' }}>
                  Already have an account?{' '}
                  <span
                    onClick={() => { setShowRegistrationModal(false); setSignupError(''); navigate('/login'); }}
                    style={{ color: '#c0392b', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
                    Log in
                  </span>
                </div>
                <div className="modal-disclaimer">
                  {t('login.disclaimer')} <a href="#">{t('login.termsConditions')}</a> {t('login.and')} <a href="#">{t('login.privacyPolicy')}</a>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Search Result Modal */}
      {showSearchResultModal && searchResult && (
        <div className="modal-overlay" onClick={() => setShowSearchResultModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <button className="modal-close-btn" onClick={() => setShowSearchResultModal(false)}>✕</button>
              <div className="modal-header-title">{t('detail.profileDetails')}</div>
            </div>
            <div className="modal-body">
              <div style={{ background: "linear-gradient(135deg,#fff 0%,#fafbfc 100%)", borderRadius: 12, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", border: "2px solid rgba(201,145,58,0.15)" }}>
                <img src={searchResult.photo} alt={searchResult.name}
                  style={{ width: "100%", height: 240, objectFit: "cover" }}
                  onError={(e) => { e.target.src=`https://ui-avatars.com/api/?name=${encodeURIComponent(searchResult.name)}&background=c0392b&color=fff&size=280`; }} />
                <div style={{ padding: "16px 14px" }}>
                  <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 16, fontWeight: 700, color: "#1a1a1a", marginBottom: 4 }}>{searchResult.name}</div>
                  <div style={{ fontSize: 11, background: "#fdecea", color: "#c0392b", padding: "3px 9px", borderRadius: 4, display: "inline-block", marginBottom: 10 }}>{searchResult.regId}</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12, marginTop: 8 }}>
                    <span style={{ padding: "4px 10px", borderRadius: 16, fontSize: 11, fontWeight: 600, background: searchResult.gender==="Male" ? "#e8f4fd" : "#fde8f0", color: searchResult.gender==="Male" ? "#1a6ea8" : "#c0392b" }}>
                      {getLabel(genderOptions, searchResult.gender)}
                    </span>
                    <span style={{ padding: "4px 10px", borderRadius: 16, fontSize: 11, fontWeight: 600, background: "#f5f5f5", color: "#666" }}>{searchResult.age} {t("detail.yrs")}</span>
                    {(() => { const [bg,fg] = maritalColor(searchResult.marital); return <span style={{ padding: "4px 10px", borderRadius: 16, fontSize: 11, fontWeight: 600, background: bg, color: fg }}>{getLabel(maritalOptions, searchResult.marital)}</span>; })()}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12, fontSize: 12, color: "#666" }}>
                    <div><span style={{ fontWeight: 700, color: "#FF6347" }}>{t("search.casteLabel")}:</span> {searchResult.caste}</div>
                    <div><span style={{ fontWeight: 700, color: "#FF6347" }}>{t("search.languageLabel")}:</span> {getLabel(languageOptions, searchResult.language)}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: "1px solid #f0f0f0" }}>
                    <button onClick={() => { setShowSearchResultModal(false); navigate(`/detail/${searchResult.id}`, { state: { profile: searchResult } }); }}
                      style={{ flex: 1, padding: "8px 12px", borderRadius: 6, border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer", background: "linear-gradient(135deg,#FF6347,#9B2A40)", color: "#fff" }}>
                      {t("search.moreDetails") || "More Details"}
                    </button>
                    <button onClick={() => setShowContact(!showContact)}
                      style={{ flex: 1, padding: "8px 12px", borderRadius: 6, border: "1px solid #ddd", fontSize: 12, fontWeight: 600, cursor: "pointer", background: "#f0f0f0", color: "#333" }}>
                      {showContact ? `✕ ${t('common.hide')}` : `📞 ${t('common.contact')}`}
                    </button>
                  </div>
                  {showContact && (
                    <div style={{ background: "#fdecea", padding: "10px 12px", borderRadius: 6, marginTop: 10, textAlign: "center", border: "1px solid #e0c8c8" }}>
                      <div style={{ fontSize: 11, color: "#666", marginBottom: 4 }}>{t("search.phoneLabel") || "Phone"}</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#FF6347", fontFamily: "monospace", letterSpacing: "1px" }}>{maskPhone(searchResult.phone)}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}