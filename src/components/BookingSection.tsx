import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Phone,
  Trash2,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  BookingRecord,
  CONSULTATION_MODES,
  DestinationInfo,
  getUpcomingDates,
  ServiceItem,
  TIME_SLOTS,
} from '../data/admissionData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const STORAGE_KEY = 'admission_inn_bookings_v1';

interface BookingSectionProps {
  preselectedDestination: string;
  services: ServiceItem[];
  destinations: DestinationInfo[];
  phone: string;
  sessionDuration: string;
  officeHours: string;
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  preselectedDestination,
  services,
  destinations,
  phone: companyPhone,
  sessionDuration,
  officeHours,
}) => {
  const upcomingDates = useMemo(() => getUpcomingDates(6), []);

  const [service, setService] = useState<string>(
    services[0]?.title || 'Free Profile Assessment & Counseling'
  );
  const [destination, setDestination] = useState<string>(
    preselectedDestination || destinations[0]?.name || 'United Kingdom (UK)'
  );
  const [mode, setMode] = useState<
    'In-Office Visit' | 'Video Call' | 'Phone Call'
  >('In-Office Visit');
  const [dateLabel, setDateLabel] = useState<string>(
    upcomingDates[0]?.value || ''
  );
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [savedBookings, setSavedBookings] = useState<BookingRecord[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BookingRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (preselectedDestination) {
      setDestination(preselectedDestination);
    }
  }, [preselectedDestination]);

  useEffect(() => {
    if (services.length > 0 && !services.some((s) => s.title === service)) {
      setService(services[0].title);
    }
  }, [services, service]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedBookings));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedBookings]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    const cleanedPhone = phone.replace(/[\s-]/g, '');
    if (cleanedPhone.length < 10 || !/^\+?\d{10,15}$/.test(cleanedPhone)) {
      nextErrors.phone =
        'Enter a valid 10–15 digit phone or WhatsApp number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const docId = `bk-${Date.now()}-${randomCode}`;
    const reference = `AI-2026-${randomCode}`;

    const newRecord: BookingRecord = {
      id: docId,
      reference,
      service: service.slice(0, 160),
      destination: destination.slice(0, 160),
      mode,
      dateLabel: dateLabel.slice(0, 60),
      timeSlot: timeSlot.slice(0, 40),
      fullName: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 30),
      email: email.trim().slice(0, 160),
      notes: notes.trim().slice(0, 1000),
      status: 'Pending',
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    try {
      await setDoc(doc(db, 'bookings', docId), {
        reference: newRecord.reference,
        service: newRecord.service,
        destination: newRecord.destination,
        mode: newRecord.mode,
        dateLabel: newRecord.dateLabel,
        timeSlot: newRecord.timeSlot,
        fullName: newRecord.fullName,
        phone: newRecord.phone,
        email: newRecord.email,
        notes: newRecord.notes,
        status: 'Pending',
        createdAt: serverTimestamp(),
      });

      setSavedBookings((prev) => [newRecord, ...prev]);
      setConfirmedBooking(newRecord);
      setFullName('');
      setPhone('');
      setEmail('');
      setNotes('');
      setErrors({});
    } catch (error) {
      setSubmitError(
        'Unable to submit your booking right now. Please try again or call directly.'
      );
      handleFirestoreError(error, OperationType.CREATE, `bookings/${docId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async (record: BookingRecord) => {
    const summaryText = `Admission Inn Booking ${record.reference}\nName: ${record.fullName}\nService: ${record.service}\nDestination: ${record.destination}\nMode: ${record.mode}\nWhen: ${record.dateLabel} at ${record.timeSlot}\nContact Line: ${companyPhone}`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRemoveLocalReceipt = (id: string) => {
    setSavedBookings((prev) => prev.filter((item) => item.id !== id));
    if (confirmedBooking?.id === id) {
      setConfirmedBooking(null);
    }
  };

  const telHref = `tel:${companyPhone.replace(/[^+\d]/g, '')}`;

  return (
    <section
      id="booking"
      className="py-20 bg-[#081730] text-white border-t border-slate-800"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#F5C808] mb-2">
                Start Today / Consult Now
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance mb-4">
                Book Your Free Profile Assessment
              </h2>
              <p className="text-slate-300 text-base leading-relaxed">
                Reserve a 30-minute one-on-one session with an advisor. Choose
                in-office counseling, a video review, or a direct phone call to
                map your university and visa timeline.
              </p>
            </div>

            <div className="border-t border-white/15 pt-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-400 mb-1">
                  Direct Advisory Line
                </p>
                <a
                  href={telHref}
                  className="inline-flex items-center gap-3 font-display text-2xl font-bold text-[#F5C808] hover:text-[#fad634] tabular-nums transition-colors"
                >
                  <Phone className="w-5 h-5" />
                  <span>{companyPhone}</span>
                </a>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-2">
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-1">
                    Session Duration
                  </p>
                  <p className="text-sm font-semibold text-white tabular-nums">
                    {sessionDuration}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-1">
                    Office Hours
                  </p>
                  <p className="text-sm font-semibold text-white tabular-nums">
                    {officeHours}
                  </p>
                </div>
              </div>
            </div>

            {savedBookings.length > 0 && (
              <div className="border-t border-white/15 pt-6">
                <h3 className="text-sm font-semibold text-white mb-3">
                  Your Booking Receipts ({savedBookings.length})
                </h3>
                <div className="space-y-3">
                  {savedBookings.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#0e2447] border border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono tabular-nums text-[#F5C808]">
                          {item.reference}
                        </p>
                        <p className="text-sm font-semibold text-white truncate">
                          {item.destination}
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                          {item.dateLabel} · {item.timeSlot} · {item.mode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLocalReceipt(item.id)}
                        aria-label={`Dismiss receipt ${item.reference}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-white text-[#081730] rounded-2xl p-6 sm:p-8 border border-slate-200">
            {confirmedBooking ? (
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 mb-1">
                      Appointment Confirmed
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#081730]">
                      We look forward to speaking with you,{' '}
                      {confirmedBooking.fullName}.
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">Booking Reference</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#081730] mt-0.5">
                      {confirmedBooking.reference}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Date &amp; Time</p>
                    <p className="text-sm font-semibold tabular-nums text-[#081730] mt-0.5">
                      {confirmedBooking.dateLabel} at{' '}
                      {confirmedBooking.timeSlot}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Target Destination</p>
                    <p className="text-sm font-semibold text-[#081730] mt-0.5">
                      {confirmedBooking.destination}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Consultation Mode</p>
                    <p className="text-sm font-semibold text-[#081730] mt-0.5">
                      {confirmedBooking.mode}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-500">Advisory Service</p>
                    <p className="text-sm font-semibold text-[#081730] mt-0.5">
                      {confirmedBooking.service}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleCopySummary(confirmedBooking)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 text-[#081730] hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copiedRef ? 'Summary Copied' : 'Copy Summary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F5C808] hover:bg-[#fad634] text-[#081730] transition-colors cursor-pointer"
                  >
                    Book Another Session
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {submitError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-service"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Advisory Service
                    </label>
                    <select
                      id="booking-service"
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#081730] focus:outline-none focus:border-[#081730]"
                    >
                      {services.map((item) => (
                        <option key={item.number + item.title} value={item.title}>
                          {item.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-destination"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Preferred Study Destination
                    </label>
                    <select
                      id="booking-destination"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#081730] focus:outline-none focus:border-[#081730]"
                    >
                      {destinations.map((dest) => (
                        <option key={dest.key} value={dest.name}>
                          {dest.name}
                        </option>
                      ))}
                      <option value="Undecided — Advise Me">
                        Undecided — Advise Me
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-2">
                    Consultation Format
                  </span>
                  <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
                    {CONSULTATION_MODES.map((option) => {
                      const active = mode === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setMode(option)}
                          className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap truncate ${
                            active
                              ? 'bg-[#081730] text-white'
                              : 'text-slate-600 hover:text-[#081730]'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Select Date</span>
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {upcomingDates.map((d) => {
                        const active = dateLabel === d.value;
                        return (
                          <button
                            key={d.value}
                            type="button"
                            onClick={() => setDateLabel(d.value)}
                            className={`flex flex-col items-center justify-center min-h-[54px] px-2 py-2 rounded-lg border text-center transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#081730] border-[#081730] text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <span className="text-[11px] opacity-80">
                              {d.dayName}
                            </span>
                            <span className="text-xs font-semibold tabular-nums">
                              {d.dateLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Select Time Slot</span>
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const active = timeSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setTimeSlot(slot)}
                            className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#F5C808] border-[#F5C808] text-[#081730]'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                  <div>
                    <label
                      htmlFor="client-name"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Hamza Tariq"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#081730] placeholder:text-slate-400 focus:outline-none focus:border-[#081730]"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="client-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Phone / WhatsApp Number
                    </label>
                    <input
                      id="client-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 0300-1234567"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#081730] placeholder:text-slate-400 focus:outline-none focus:border-[#081730]"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="client-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="client-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#081730] placeholder:text-slate-400 focus:outline-none focus:border-[#081730]"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="client-notes"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Academic Background &amp; Degree Interest (Optional)
                    </label>
                    <textarea
                      id="client-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Share your latest qualification, IELTS/PTE score, or preferred intake."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#081730] placeholder:text-slate-400 focus:outline-none focus:border-[#081730]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-6 py-3 text-sm font-bold text-[#081730] bg-[#F5C808] hover:bg-[#fad634] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting Booking...'
                    : 'Confirm Free Assessment Booking'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
