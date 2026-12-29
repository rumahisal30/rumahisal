import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ScrollTopButton } from './components/ScrollTopButton';
import { AppProvider } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HomePage } from './pages/HomePage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ListingsPage } from './pages/ListingsPage';
import { SurveyPage } from './pages/SurveyPage';
import { QuizPage } from './pages/QuizPage';
import { AffordabilityPage } from './pages/AffordabilityPage';
import { ComparePage } from './pages/ComparePage';
import { PrivacyPage } from './pages/PrivacyPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // Link ber-hash (mis. /#cerita) digulirkan oleh halaman tujuannya
    if (!hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-cream text-slate-900">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/properti" element={<ListingsPage />} />
              <Route path="/properti/:slug" element={<ListingDetailPage />} />

              {/* SEO Landing Routes by Listing Type, Property Type, and City */}
              <Route path="/dijual" element={<ListingsPage forcedListingType="Dijual" />} />
              <Route
                path="/dijual/:propertyType"
                element={<ListingsPage forcedListingType="Dijual" />}
              />
              <Route
                path="/dijual/:propertyType/:city"
                element={<ListingsPage forcedListingType="Dijual" />}
              />

              <Route path="/disewa" element={<ListingsPage forcedListingType="Disewa" />} />
              <Route
                path="/disewa/:propertyType"
                element={<ListingsPage forcedListingType="Disewa" />}
              />
              <Route
                path="/disewa/:propertyType/:city"
                element={<ListingsPage forcedListingType="Disewa" />}
              />

              <Route path="/survey" element={<SurveyPage />} />
              <Route path="/kuis" element={<QuizPage />} />
              <Route path="/mampu" element={<AffordabilityPage />} />
              <Route path="/bandingkan" element={<ComparePage />} />
              <Route path="/favorit" element={<FavoritesPage />} />
              <Route path="/privasi" element={<PrivacyPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/login" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <MobileBottomNav />
          <ScrollTopButton />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
