"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Minus, Plus, X, ExternalLink } from "lucide-react";

interface BookingContextType {
  openBookingModal: () => void;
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

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roomType, setRoomType] = useState("Junior Suite with Mountain View");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);

  const openBookingModal = () => setIsOpen(true);
  const closeBookingModal = () => setIsOpen(false);

  useEffect(() => {
    setMounted(true);
    const handleOpenEvent = () => setIsOpen(true);
    window.addEventListener("open-booking-modal", handleOpenEvent);
    (window as any).__openBookingModal = () => setIsOpen(true);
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
    
    // Construct pre-filled WhatsApp message for Ella Sun Star Guest House
    const lines = [
      `Hello Ella Sun Star Guest House! I would like to enquire about room availability:`,
      ``,
      `*Guest Name:* ${name || "Not specified"}`,
      `*Email:* ${email || "Not specified"}`,
      `*Phone:* ${phone || "Not specified"}`,
      `*Selected Room:* ${roomType}`,
      `*Check In:* ${checkIn || "Flexible"}`,
      `*Check Out:* ${checkOut || "Flexible"}`,
      `*Guests:* ${adults} Adult${adults > 1 ? "s" : ""}${childrenCount > 0 ? `, ${childrenCount} Child${childrenCount > 1 ? "ren" : ""}` : ""}`,
      ``,
      `Please let me know current availability and rates in LKR / Rs. Thank you!`
    ];

    const message = lines.join("\n");
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/94774260499?text=${encodedMessage}`;
    
    window.open(whatsappUrl, "_blank");
    closeBookingModal();
  };

  return (
    <BookingContext.Provider value={{ openBookingModal, closeBookingModal }}>
      {children}
      {mounted && typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {isOpen && (
                <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 sm:p-6">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                    onClick={closeBookingModal}
                  />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
              className="relative w-full max-w-[480px] bg-white rounded-3xl shadow-2xl z-10 flex flex-col max-h-[92vh] overflow-hidden"
            >
              <button 
                type="button"
                onClick={closeBookingModal}
                className="absolute top-6 right-6 w-10 h-10 bg-neutral-100 hover:bg-neutral-200 rounded-full flex items-center justify-center text-deep-charcoal transition-colors z-20 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div 
                className="p-6 sm:p-8 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                data-lenis-prevent="true"
              >
                <div className="mb-6 pr-12">
                  <span className="font-sans text-xs uppercase tracking-wider text-palm-green font-semibold block mb-1">
                    Ella Sun Star Guest House
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl text-deep-charcoal">
                    Check Availability
                  </h2>
                  <p className="font-sans text-xs text-deep-charcoal/60 mt-1 font-light">
                    Direct booking request via host WhatsApp (+94 77 426 0499)
                  </p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="booking-name" className="text-deep-charcoal font-medium text-xs sm:text-sm">
                      Your Name
                    </Label>
                    <Input 
                      id="booking-name" 
                      required
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="bg-white border-neutral-200 focus-visible:ring-palm-green h-11 rounded-xl text-sm px-3.5"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="booking-email" className="text-deep-charcoal font-medium text-xs sm:text-sm">
                        Email Address
                      </Label>
                      <Input 
                        id="booking-email" 
                        type="email" 
                        required
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-white border-neutral-200 focus-visible:ring-palm-green h-11 rounded-xl text-sm px-3.5"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="booking-phone" className="text-deep-charcoal font-medium text-xs sm:text-sm">
                        Phone Number
                      </Label>
                      <Input 
                        id="booking-phone" 
                        type="tel" 
                        placeholder="+94 7X XXX XXXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="bg-white border-neutral-200 focus-visible:ring-palm-green h-11 rounded-xl text-sm px-3.5"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="booking-room" className="text-deep-charcoal font-medium text-xs sm:text-sm">
                      Room Selection
                    </Label>
                    <select
                      id="booking-room"
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                      className="w-full bg-white border border-neutral-200 focus:border-palm-green focus:outline-none focus:ring-1 focus:ring-palm-green h-11 rounded-xl text-xs sm:text-sm px-3 text-deep-charcoal"
                    >
                      <option value="Junior Suite with Mountain View">Junior Suite with Mountain View (King & Queen Bed)</option>
                      <option value="Family Room">Family Room (Multiple Bed Layout)</option>
                      <option value="General Room Inquiry">General Mountain-View Accommodation Inquiry</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="booking-checkIn" className="text-deep-charcoal font-medium text-xs sm:text-sm">
                        Check In
                      </Label>
                      <Input 
                        id="booking-checkIn" 
                        type="date" 
                        required
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        className="bg-white border-neutral-200 focus-visible:ring-palm-green h-11 rounded-xl text-xs sm:text-sm px-3"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="booking-checkOut" className="text-deep-charcoal font-medium text-xs sm:text-sm">
                        Check Out
                      </Label>
                      <Input 
                        id="booking-checkOut" 
                        type="date" 
                        required
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        className="bg-white border-neutral-200 focus-visible:ring-palm-green h-11 rounded-xl text-xs sm:text-sm px-3"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-deep-charcoal text-sm">Adults</span>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button" 
                          onClick={() => setAdults(Math.max(1, adults - 1))} 
                          className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-deep-charcoal hover:bg-neutral-100 transition-colors cursor-pointer"
                          aria-label="Decrease adults"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-4 text-center font-semibold text-sm">{adults}</span>
                        <button 
                          type="button" 
                          onClick={() => setAdults(adults + 1)} 
                          className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-deep-charcoal hover:bg-neutral-100 transition-colors cursor-pointer"
                          aria-label="Increase adults"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-medium text-deep-charcoal text-sm">Children</span>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button" 
                          onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))} 
                          className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-deep-charcoal hover:bg-neutral-100 transition-colors cursor-pointer"
                          aria-label="Decrease children"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-4 text-center font-semibold text-sm">{childrenCount}</span>
                        <button 
                          type="button" 
                          onClick={() => setChildrenCount(childrenCount + 1)} 
                          className="w-7 h-7 rounded-full border border-neutral-300 flex items-center justify-center text-deep-charcoal hover:bg-neutral-100 transition-colors cursor-pointer"
                          aria-label="Increase children"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3">
                    <Button 
                      type="submit" 
                      className="w-full bg-[#275950] hover:bg-[#1f4840] text-white rounded-xl h-12 text-base font-semibold shadow-md transition-colors cursor-pointer"
                    >
                      Request Availability via WhatsApp
                    </Button>
                  </div>
                </form>

                {/* Third Party Booking Links */}
                <div className="mt-6 pt-4 border-t border-neutral-200">
                  <span className="font-sans text-[11px] uppercase tracking-wider text-deep-charcoal/60 font-semibold block mb-2 text-center">
                    Or Book via Online Travel Partners
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center font-sans text-xs">
                    <a
                      href="https://www.booking.com/hotel/lk/sun-star-guest-house.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-deep-charcoal font-medium inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      Booking.com <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                    </a>
                    <a
                      href="https://www.airbnb.com/rooms/1514239694655668643"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-deep-charcoal font-medium inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      Airbnb <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                    </a>
                    <a
                      href="https://www.agoda.com/sun-star-guest-house/hotel/ella-lk.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-deep-charcoal font-medium inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      Agoda <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                    </a>
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    ) : null}
    </BookingContext.Provider>
  );
}
