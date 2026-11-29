import React from 'react';
import { MessageCircle } from 'lucide-react';

interface FloatingWhatsAppProps {
  enabled: boolean;
  phoneNumber: string;
  message: string;
  label: string;
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({
  enabled,
  phoneNumber,
  message,
  label,
}) => {
  const digits = phoneNumber.replace(/\D/g, '');
  if (!enabled || !digits) return null;

  const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
    message || 'Hello, I would like to inquire about studying abroad.'
  )}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp: ${label || 'WhatsApp'}`}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2.5 h-12 px-4 sm:px-5 rounded-full bg-[#128C7E] hover:bg-[#0e7468] text-white font-semibold text-sm shadow-lg transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#081730] whitespace-nowrap"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span>{label || 'WhatsApp Us'}</span>
    </a>
  );
};
