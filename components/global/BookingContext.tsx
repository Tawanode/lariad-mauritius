"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Minus, Plus, X, CheckCircle2, MapPin, ExternalLink, Mail, Phone } from "lucide-react";
import { propertyDetails } from "@/data/content";

interface BookingContextType {
  openBookingModal: (initialRoom?: string | unknown) => void;
  closeBookingModal: () => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export function useBookingModal() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBookingModal must be used within a BookingProvider");
  }
  return context;
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roomType, setRoomType] = useState("Self-Catering Studio Apartment (Sleeps 2)");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);

  const openBookingModal = (initialRoom?: string | unknown) => {
    if (typeof initialRoom === "string" && initialRoom.length > 0) {
      setRoomType(initialRoom);
    }
    setSubmitted(false);
    setIsOpen(true);
  };
  const closeBookingModal = () => setIsOpen(false);

  useEffect(() => {
    setMounted(true);
    const handleOpenEvent = () => {
      setSubmitted(false);
      setIsOpen(true);
    };
    window.addEventListener("open-booking-modal", handleOpenEvent);
    (window as any).__openBookingModal = handleOpenEvent;
    return () => {
      window.removeEventListener("open-booking-modal", handleOpenEvent);
    };
  }, []);

  // Prevent background scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const lines = [
      `*Booking Enquiry — L'Escale Vanille - 500m de l'aéroport*`,
      ``,
      `*Guest Name:* ${name || "Not specified"}`,
      `*Email Address:* ${email || "Not specified"}`,
      `*Phone Number:* ${phone || "Not specified"}`,
      `*Selected Room:* ${roomType}`,
      `*Check In:* ${checkIn || "Flexible"}`,
      `*Check Out:* ${checkOut || "Flexible"}`,
      `*Guests:* ${adults} Adult${adults > 1 ? "s" : ""}${childrenCount > 0 ? `, ${childrenCount} Child${childrenCount > 1 ? "ren" : ""}` : ""}`,
      ``,
      `Hello! I would like to enquire about apartment availability and rates at L'Escale Vanille in Faa'a, Tahiti. Thank you!`
    ];

    const message = lines.join("\n");
    const encodedMessage = encodeURIComponent(message);
    const phoneTarget = propertyDetails.phoneDigits || "68989735576";
    const whatsappUrl = `https://wa.me/${phoneTarget}?text=${encodedMessage}`;

    window.open(whatsappUrl, "_blank");
    closeBookingModal();
  };

  return (
    <BookingContext.Provider value={{ openBookingModal, closeBookingModal }}>
      {children}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={closeBookingModal}
                  className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                />

                <motion.div
                  initial={{ scale: 0.95, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0, y: 20 }}
                  transition={{ type: "spring", duration: 0.5 }}
                  className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col"
                >
                  {/* Modal Header */}
                  <div className="p-6 bg-palm-green text-white relative">
                    <button
                      onClick={closeBookingModal}
                      className="absolute top-6 right-6 text-white/80 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-6 h-6" />
                    </button>
                    <span className="font-sans text-xs uppercase tracking-widest text-warm-sand block mb-1">
                      {propertyDetails.name} • Faa&apos;a, Tahiti, French Polynesia
                    </span>
                    <h2 className="font-display text-2xl md:text-3xl font-medium">
                      Check Availability
                    </h2>
                    <p className="font-sans text-xs text-white/80 mt-1">
                      2 Aroa Aline, 98702 Faa&apos;a, Tahiti, French Polynesia
                    </p>
                  </div>

                  {/* Modal Body */}
                  <div className="p-6 overflow-y-auto flex-grow space-y-6">
                    <form onSubmit={handleSubmit} className="space-y-4">
                      {/* Name & Phone */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="b-name" className="text-xs font-semibold text-deep-charcoal">
                            Your Name
                          </Label>
                          <Input
                            id="b-name"
                            required
                            placeholder="Full name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green rounded-xl text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="b-phone" className="text-xs font-semibold text-deep-charcoal">
                            Phone / WhatsApp
                          </Label>
                          <Input
                            id="b-phone"
                            placeholder="+689 89 73 55 76"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green rounded-xl text-sm"
                          />
                        </div>
                      </div>

                      {/* Email */}
                      <div className="space-y-1.5">
                        <Label htmlFor="b-email" className="text-xs font-semibold text-deep-charcoal">
                          Email Address
                        </Label>
                        <Input
                          id="b-email"
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green rounded-xl text-sm"
                        />
                      </div>

                      {/* Room Selection */}
                      <div className="space-y-1.5">
                        <Label htmlFor="b-room" className="text-xs font-semibold text-deep-charcoal">
                          Room Category
                        </Label>
                        <select
                          id="b-room"
                          value={roomType}
                          onChange={(e) => setRoomType(e.target.value)}
                          className="w-full bg-off-white/50 border border-warm-sand/50 focus-visible:ring-palm-green h-10 rounded-xl px-3 font-sans text-xs text-deep-charcoal"
                        >
                          <option value="Self-Catering Studio Apartment (Sleeps 2)">Self-Catering Studio Apartment (Sleeps 2)</option>
                          <option value="One-Bedroom Holiday Apartment (Sleeps 4)">One-Bedroom Holiday Apartment (Sleeps 4)</option>
                          <option value="General Availability Inquiry">General Availability Inquiry</option>
                        </select>
                      </div>

                      {/* Dates */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="b-checkin" className="text-xs font-semibold text-deep-charcoal">
                            Check In
                          </Label>
                          <Input
                            id="b-checkin"
                            type="date"
                            value={checkIn}
                            onChange={(e) => setCheckIn(e.target.value)}
                            className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green rounded-xl text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="b-checkout" className="text-xs font-semibold text-deep-charcoal">
                            Check Out
                          </Label>
                          <Input
                            id="b-checkout"
                            type="date"
                            value={checkOut}
                            onChange={(e) => setCheckOut(e.target.value)}
                            className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      {/* Guests Counters */}
                      <div className="grid grid-cols-2 gap-4 pt-1">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-deep-charcoal">
                            Adults
                          </Label>
                          <div className="flex items-center gap-3 bg-off-white/50 border border-warm-sand/50 rounded-xl p-1.5 justify-between">
                            <button
                              type="button"
                              onClick={() => setAdults(Math.max(1, adults - 1))}
                              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-deep-charcoal hover:bg-warm-sand/20 transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-sans text-sm font-semibold">{adults}</span>
                            <button
                              type="button"
                              onClick={() => setAdults(Math.min(4, adults + 1))}
                              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-deep-charcoal hover:bg-warm-sand/20 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-deep-charcoal">
                            Children
                          </Label>
                          <div className="flex items-center gap-3 bg-off-white/50 border border-warm-sand/50 rounded-xl p-1.5 justify-between">
                            <button
                              type="button"
                              onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))}
                              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-deep-charcoal hover:bg-warm-sand/20 transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-sans text-sm font-semibold">{childrenCount}</span>
                            <button
                              type="button"
                              onClick={() => setChildrenCount(Math.min(3, childrenCount + 1))}
                              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-deep-charcoal hover:bg-warm-sand/20 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="pt-2">
                        <Button
                          type="submit"
                          className="w-full bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full py-5 font-button text-sm font-semibold shadow-md cursor-pointer"
                        >
                          Send Booking Enquiry via WhatsApp
                        </Button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </BookingContext.Provider>
  );
}
