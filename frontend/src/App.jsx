import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuthProvider } from './context/AuthContext';
import { BagProvider } from './context/BagContext';
import { CATALOG_FALLBACK } from './data/catalogFallback';
import { getApiBaseUrl, getLocalCatalogWithStock } from './utils/apiClient';
import FloatingNav from './components/FloatingNav';
import HeroWebGL from './components/HeroWebGL';
import HangRailShowcase from './components/HangRailShowcase';
import ProductCatalog from './components/ProductCatalog';
import Newsletter from './components/Newsletter';
import Footer from './components/Footer';
import ArchivalPDP from './components/ArchivalPDP';
import CartDrawer from './components/CartDrawer';
import CheckoutWizard from './components/CheckoutWizard';
import AuthModal from './components/AuthModal';
import OrderHistoryModal from './components/OrderHistoryModal';

gsap.registerPlugin(ScrollTrigger);

function StorefrontShell() {
  const [products, setProducts] = useState(CATALOG_FALLBACK);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeProduct, setActiveProduct] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrderHistoryOpen, setIsOrderHistoryOpen] = useState(false);
  const lenisRef = useRef(null);

  const loadProducts = useCallback(() => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      const localProducts = getLocalCatalogWithStock();
      setProducts(localProducts);
      setActiveProduct((curr) =>
        curr ? localProducts.find((p) => p.id === curr.id) || curr : null
      );
      return;
    }

    fetch(`${apiBase}/api/products`)
      .then((res) => res.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          setProducts(res.data);
          setActiveProduct((curr) =>
            curr ? res.data.find((p) => p.id === curr.id) || curr : null
          );
        }
      })
      .catch((err) => {
        console.warn('Backend API offline, using Thrift Dakaits archival fallback catalog.', err);
      });
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Lenis smooth scroll synchronized with GSAP ticker
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest?.('[data-lenis-prevent]')),
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis while overlays (PDP, Checkout, Order History) are open
  useEffect(() => {
    if (!lenisRef.current) return;
    if (activeProduct || isCheckoutOpen || isOrderHistoryOpen) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [activeProduct, isCheckoutOpen, isOrderHistoryOpen]);

  const handleNavigateSection = useCallback((selector) => {
    setActiveProduct(null);
    requestAnimationFrame(() => {
      if (lenisRef.current) {
        lenisRef.current.start();
        lenisRef.current.scrollTo(selector, { duration: 1.05, force: true });
      } else {
        const target = document.querySelector(selector);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }, []);

  const handleGoHome = useCallback(() => {
    handleNavigateSection('#view-hero');
  }, [handleNavigateSection]);

  return (
    <div className="min-h-screen bg-white text-[#0d1943] selection:bg-[#1226aa]/15 selection:text-[#0d1943]">
      <FloatingNav
        onNavigateSection={handleNavigateSection}
        onOpenOrderHistory={() => setIsOrderHistoryOpen(true)}
        isPdpOpen={Boolean(activeProduct)}
      />

      <main id="main-scroll">
        {/* View 1: Noah Gray-inspired Royal Blue 3D WebGL Storefront Hero */}
        <HeroWebGL onNavigateSection={handleNavigateSection} />

        {/* View 2: Hang Rail Showcase with Damped Harmonic Pendulum Physics */}
        <HangRailShowcase products={products} onOpenPDP={setActiveProduct} />

        {/* View 3: Full Thrift Dakaits Archival Catalog Grid */}
        <ProductCatalog
          products={products}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          onOpenQuickView={setActiveProduct}
        />

        {/* Drop Circle Newsletter */}
        <Newsletter />
      </main>

      <Footer onFilterCategory={setSelectedCategory} />

      {/* View 4: 50/50 Split-Screen Archival PDP */}
      <ArchivalPDP
        product={activeProduct}
        allProducts={products}
        onSelectProduct={setActiveProduct}
        onClose={() => setActiveProduct(null)}
        onGoHome={handleGoHome}
      />

      {/* View 5: Slide-Out Cart Drawer */}
      <CartDrawer onOpenCheckout={() => setIsCheckoutOpen(true)} />

      {/* Multi-Step Checkout Wizard */}
      <CheckoutWizard
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderComplete={loadProducts}
      />

      {/* Collector Login / Sign Up Modal */}
      <AuthModal />

      {/* Collector Order History Modal */}
      <OrderHistoryModal
        isOpen={isOrderHistoryOpen}
        onClose={() => setIsOrderHistoryOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BagProvider>
        <StorefrontShell />
      </BagProvider>
    </AuthProvider>
  );
}
