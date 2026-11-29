/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Phone } from 'lucide-react';
import { User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Header } from './components/Header';
import { PortfolioGallery } from './components/PortfolioGallery';
import { BookingSection } from './components/BookingSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { HiddenAdminPanel } from './components/HiddenAdminPanel';
import {
  DEFAULT_SITE_CONFIG,
  PortfolioCategory,
  sanitizeSiteConfig,
  SiteConfig,
} from './data/admissionData';
import {
  db,
  handleFirestoreError,
  initAuth,
  OperationType,
  testConnection,
} from './lib/firebase';

export default function App() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [activePortfolioCategory, setActivePortfolioCategory] =
    useState<PortfolioCategory>('all');
  const [preselectedDestination, setPreselectedDestination] = useState<string>(
    DEFAULT_SITE_CONFIG.destinations[0]?.name || 'United Kingdom (UK)'
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.location.hash === '#admin';
    }
    return false;
  });
  const [user, setUser] = useState<User | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  // Startup connection check & live siteConfig listener
  useEffect(() => {
    testConnection();

    const unsubscribeAuth = initAuth((authUser, token) => {
      setUser(authUser);
      setDriveAccessToken(token);
    });

    const configPath = 'siteConfig/main';
    const unsubscribeConfig = onSnapshot(
      doc(db, 'siteConfig', 'main'),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as Partial<SiteConfig>;
          setSiteConfig(sanitizeSiteConfig(data));
          setHeroImgFailed(false);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, configPath);
      }
    );

    return () => {
      unsubscribeAuth();
      unsubscribeConfig();
    };
  }, []);

  // Hidden Admin Panel triggers: Ctrl+Shift+A / Cmd+Shift+A and #admin URL hash
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminOpen((prev) => !prev);
      }
    };
    const handleHashChange = () => {
      if (window.location.hash === '#admin') {
        setAdminOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const handleCloseAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  // Hidden 5-click trigger on footer company wordmark
  const handleSecretFooterTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setAdminOpen(true);
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 1800);
  };

  const scrollToBooking = (destinationName?: string) => {
    if (destinationName) {
      setPreselectedDestination(destinationName);
    }
    const el = document.getElementById('booking');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleExploreDestinationPortfolio = (
    category: PortfolioCategory,
    destinationName: string
  ) => {
    setActivePortfolioCategory(category);
    setPreselectedDestination(destinationName);
    const el = document.getElementById('portfolio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const telHref = `tel:${siteConfig.phone.replace(/[^+\d]/g, '')}`;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#081730]">
      <Header
        companyName={siteConfig.companyName}
        onBookClick={() => scrollToBooking()}
      />

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="py-12 sm:py-16 lg:py-20 bg-[#F8FAFC]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2">
                <div>
                  {siteConfig.heroKicker && (
                    <p className="text-xs font-semibold tracking-wide text-slate-600 mb-4">
                      {siteConfig.heroKicker}
                    </p>
                  )}
                  <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight text-[#081730] leading-[1.08] text-balance mb-6">
                    {siteConfig.heroHeadline}
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                    {siteConfig.heroDescription}
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => scrollToBooking()}
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-bold text-[#081730] bg-[#F5C808] hover:bg-[#fad634] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Book Free Assessment</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <a
                      href={telHref}
                      className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold text-[#081730] bg-white border border-slate-300 hover:border-[#081730] rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{siteConfig.phone}</span>
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                    {siteConfig.destinations.map((dest, idx) => (
                      <React.Fragment key={dest.key}>
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span>{dest.shortName}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[340px] sm:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-[#081730]">
                  {siteConfig.heroImage && !heroImgFailed ? (
                    <img
                      src={siteConfig.heroImage}
                      alt={`${siteConfig.companyName} study abroad showcase`}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                      <p className="font-display text-2xl font-bold text-[#F5C808] mb-2">
                        {siteConfig.companyName}
                      </p>
                      <p className="text-sm text-slate-300 max-w-xs">
                        {siteConfig.tagline}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Overview Strip */}
            <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="p-5 sm:p-6">
                <p className="font-display text-2xl font-bold text-[#081730] tabular-nums">
                  {siteConfig.destinations.length} Countries
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {siteConfig.destinations.map((d) => d.shortName).join(', ')}
                </p>
              </div>
              <div className="p-5 sm:p-6">
                <p className="font-display text-2xl font-bold text-[#081730] tabular-nums">
                  100% Free
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Initial academic profile assessment &amp; counseling
                </p>
              </div>
              <div className="p-5 sm:p-6">
                <p className="font-display text-2xl font-bold text-[#081730] tabular-nums">
                  4-Stage Audit
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  University selection through visa interview readiness
                </p>
              </div>
              <div className="p-5 sm:p-6">
                <p className="font-display text-2xl font-bold text-[#081730] tabular-nums">
                  {siteConfig.phone}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Direct advisor hotline for immediate guidance
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Services Section */}
        <section id="services" className="py-20 bg-white border-t border-slate-200">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold tracking-wide text-slate-500 mb-2">
                  Why Choose {siteConfig.companyName}
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#081730] text-balance mb-4">
                  Structured Guidance From Assessment to Visa Approval
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Every applicant receives a clear, documented admission plan
                  before submitting a single university or embassy form.
                </p>
                <button
                  type="button"
                  onClick={() => scrollToBooking()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#081730] hover:bg-[#0e2447] rounded-lg transition-colors cursor-pointer"
                >
                  <span>Schedule Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {siteConfig.services.map((service, idx) => (
                  <div
                    key={`${service.number}-${idx}`}
                    className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between"
                  >
                    <div>
                      <span className="font-display text-sm font-bold text-slate-500 tabular-nums">
                        {service.number}
                      </span>
                      <h3 className="font-display text-xl font-bold text-[#081730] mt-2 mb-2.5">
                        {service.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {service.description}
                      </p>
                    </div>
                    <p className="pt-4 mt-5 border-t border-slate-200 text-xs font-semibold text-[#081730]">
                      {service.deliverable}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Destinations We Offer */}
        <section
          id="destinations"
          className="py-20 bg-[#F8FAFC] border-t border-slate-200"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 mb-2">
                  Destinations We Offer
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#081730] text-balance">
                  Global Study Corridors
                </h2>
              </div>
              <p className="text-sm text-slate-600 max-w-md">
                Select any destination to filter matching case studies in our
                portfolio gallery or reserve an assessment tailored to that
                country.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {siteConfig.destinations.map((dest, index) => (
                <div
                  key={`${dest.key}-${index}`}
                  className={`p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between ${
                    index === 0 ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-3">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {dest.flagCode} · {dest.intake}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-[#081730] mb-1.5">
                      {dest.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500 mb-3">
                      {dest.focus}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {dest.summary}
                    </p>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-200 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        handleExploreDestinationPortfolio(dest.key, dest.name)
                      }
                      className="text-xs font-semibold text-[#081730] hover:underline cursor-pointer"
                    >
                      View Portfolio Showcase
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToBooking(dest.name)}
                      className="text-xs font-semibold text-slate-600 hover:text-[#081730] cursor-pointer"
                    >
                      Book {dest.shortName} Counseling
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Portfolio & Destination Gallery */}
        <PortfolioGallery
          items={siteConfig.portfolioItems}
          destinations={siteConfig.destinations}
          activeCategory={activePortfolioCategory}
          onCategoryChange={setActivePortfolioCategory}
          onSelectForBooking={(destName) => scrollToBooking(destName)}
        />

        {/* Client Consultation Booking */}
        <BookingSection
          preselectedDestination={preselectedDestination}
          services={siteConfig.services}
          destinations={siteConfig.destinations}
          phone={siteConfig.phone}
          sessionDuration={siteConfig.sessionDuration}
          officeHours={siteConfig.officeHours}
        />
      </main>

      {/* Quiet Footer (5-tap on company name opens hidden admin panel) */}
      <footer className="bg-[#061224] text-slate-400 border-t border-white/10 py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <button
              type="button"
              onClick={handleSecretFooterTap}
              className="font-display text-lg font-bold text-white text-left select-none cursor-default"
            >
              {siteConfig.companyName}
            </button>
            <p className="text-xs text-slate-400 mt-1">
              {siteConfig.footerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <a href="#services" className="hover:text-white transition-colors">
              Services
            </a>
            <a
              href="#destinations"
              className="hover:text-white transition-colors"
            >
              Destinations
            </a>
            <a href="#portfolio" className="hover:text-white transition-colors">
              Portfolio
            </a>
            <a href="#booking" className="hover:text-white transition-colors">
              Book Session
            </a>
            <a
              href={telHref}
              className="text-[#F5C808] hover:text-[#fad634] font-semibold tabular-nums transition-colors"
            >
              {siteConfig.phone}
            </a>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Action Button */}
      <FloatingWhatsApp
        enabled={siteConfig.whatsappEnabled}
        phoneNumber={siteConfig.whatsappNumber}
        message={siteConfig.whatsappMessage}
        label={siteConfig.whatsappLabel}
      />

      {/* Hidden Admin Control Center */}
      <HiddenAdminPanel
        isOpen={adminOpen}
        onClose={handleCloseAdmin}
        user={user}
        driveAccessToken={driveAccessToken}
        onDriveTokenUpdated={setDriveAccessToken}
        liveSiteConfig={siteConfig}
      />
    </div>
  );
}
