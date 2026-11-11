"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { MapPin, Phone, MessageCircle, Send, CheckCircle2, ExternalLink, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useBookingModal } from "@/components/global/BookingContext";

const FAQS = [
  {
    question: "What type of accommodation is Ella Sun Star Guest House?",
    answer: "Ella Sun Star Guest House (also known as Sun Star - Ella Hotel) is a 3-star mountain-view guest house and boutique bed-and-breakfast located in Uva Karandagolla, Ella, Sri Lanka, known for spacious rooms, private balconies, and peaceful surroundings."
  },
  {
    question: "Where is the property located?",
    answer: "The property is located at 12th Mile Post, Uva Karandagolla, Ella, Sri Lanka. It is situated in a relaxed hillside setting outside central Ella, offering a quiet alternative away from town noise, with convenient local transport to all area attractions."
  },
  {
    question: "What room configurations are available?",
    answer: "We offer spacious accommodation including our Junior Suite with Mountain View (featuring one King bed and one Queen bed, accommodating up to 4 adults with a private balcony) and Family Room options with private facilities."
  },
  {
    question: "Are private bathrooms and hot water available?",
    answer: "Yes. All rooms include private attached en-suite bathrooms equipped with hot-water showers, towels, and complimentary toiletries where provided."
  },
  {
    question: "Is Wi-Fi and parking available on-site?",
    answer: "Yes. Complimentary Wi-Fi is available for staying guests, and on-site private parking is available according to confirmed property conditions."
  },
  {
    question: "Are breakfast and dining options offered?",
    answer: "Yes. Guests can enjoy freshly prepared breakfast featuring local or Asian-inspired options. Guests can also enquire about Sri Lankan meals and dining options during their stay."
  },
  {
    question: "How far are nearby landmarks like Ella Rock, Ravana's Cave, and Nine Arch Bridge?",
    answer: "Ravana's Cave is approximately 3.1 km away; Ella Rock distance varies from approx. 2.2 km to 4.6 km depending on the hiking route; and the Demodara Nine Arch Bridge is approximately 12 km away. Local transport can be easily arranged."
  },
  {
    question: "How can I check rates and make a reservation?",
    answer: "You can enquire directly via phone or WhatsApp at +94 77 426 0499, use our online Check Availability modal, or reserve through verified partner listings on Booking.com, Agoda, and Airbnb."
  }
];

function ContactFormInner() {
  const searchParams = useSearchParams();
  const roomParam = searchParams.get("room") || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roomType, setRoomType] = useState("Junior Suite with Mountain View");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState("2");
  const [childrenCount, setChildrenCount] = useState("0");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (roomParam === "junior-suite-mountain-view") {
      setRoomType("Junior Suite with Mountain View");
    } else if (roomParam === "family-room") {
      setRoomType("Family Room");
    }
  }, [roomParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const inquiryText = `*New Stay Inquiry — Ella Sun Star Guest House*

*Guest Name:* ${name}
*Email:* ${email}
*Phone:* ${phone || "Not provided"}
*Selected Room:* ${roomType}
*Check-in Date:* ${checkIn || "Flexible"}
*Check-out Date:* ${checkOut || "Flexible"}
*Guests:* ${adults} Adults, ${childrenCount} Children

*Message / Special Requests:*
${message || "No special requests"}`;

    const encoded = encodeURIComponent(inquiryText);
    const whatsappUrl = `https://wa.me/94774260499?text=${encoded}`;

    setSubmitted(true);
    window.open(whatsappUrl, "_blank");
  };

  return (
    <div className="bg-white p-8 md:p-12 rounded-3xl shadow-sm border border-warm-sand/30">
      <h2 className="font-display text-3xl text-deep-charcoal mb-2">
        Enquire About Your Stay
      </h2>
      <p className="font-sans text-sm text-deep-charcoal/70 mb-8 font-light leading-relaxed">
        Planning a visit to Ella? Contact Ella Sun Star Guest House to enquire about room options, travel dates, breakfast arrangements, and your upcoming stay.
      </p>

      {submitted ? (
        <div className="p-6 rounded-2xl bg-palm-green/10 border border-palm-green/20 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-palm-green mx-auto" />
          <h3 className="font-heading text-xl text-deep-charcoal font-semibold">Inquiry Prepared</h3>
          <p className="font-sans text-sm text-deep-charcoal/70">
            Thank you, {name}! Your inquiry has been forwarded to Ella Sun Star Guest House (+94 77 426 0499). We will get back to you shortly regarding room options and current availability.
          </p>
          <Button
            onClick={() => setSubmitted(false)}
            variant="outline"
            className="rounded-full font-button text-xs mt-2"
          >
            Send Another Inquiry
          </Button>
        </div>
      ) : (
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-deep-charcoal font-medium">Full Name</Label>
              <Input
                id="fullName"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-deep-charcoal font-medium">Email Address</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-deep-charcoal font-medium">Phone Number (Optional)</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 7X XXX XXXX"
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="roomCategory" className="text-deep-charcoal font-medium">Preferred Room Category</Label>
              <select
                id="roomCategory"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full bg-off-white/50 border border-warm-sand/50 focus:border-palm-green focus:outline-none focus:ring-1 focus:ring-palm-green h-12 rounded-xl text-sm px-3 text-deep-charcoal"
              >
                <option value="Junior Suite with Mountain View">Junior Suite with Mountain View (King & Queen Bed)</option>
                <option value="Family Room">Family Room (Multiple Bed Layout)</option>
                <option value="General Room Inquiry">General Mountain-View Accommodation Inquiry</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="checkIn" className="text-deep-charcoal font-medium text-xs sm:text-sm">Check-in Date</Label>
              <Input
                id="checkIn"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl text-sm px-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="checkOut" className="text-deep-charcoal font-medium text-xs sm:text-sm">Check-out Date</Label>
              <Input
                id="checkOut"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl text-sm px-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adults" className="text-deep-charcoal font-medium text-xs sm:text-sm">Adults</Label>
              <Input
                id="adults"
                type="number"
                min="1"
                max="10"
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="children" className="text-deep-charcoal font-medium text-xs sm:text-sm">Children</Label>
              <Input
                id="children"
                type="number"
                min="0"
                max="8"
                value={childrenCount}
                onChange={(e) => setChildrenCount(e.target.value)}
                className="bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green h-12 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-deep-charcoal font-medium">Message or Special Requests</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your trip dates, preferred bed configuration, breakfast preferences, or transportation questions..."
              className="min-h-[140px] bg-off-white/50 border-warm-sand/50 focus-visible:ring-palm-green rounded-xl"
            />
          </div>

          <Button
            type="submit"
            className="w-full sm:w-auto bg-palm-green hover:bg-palm-green/90 text-white rounded-full px-10 py-6 text-lg font-button flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            Send Inquiry
            <Send className="w-5 h-5" />
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ContactContent() {
  const { openBookingModal } = useBookingModal();

  return (
    <div className="min-h-screen bg-off-white pt-32 pb-12">
      <div className="container mx-auto px-4 md:px-8">

        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >

            <h1 className="font-display text-4xl sm:text-6xl text-deep-charcoal">
              Contact Ella Sun Star Guest House
            </h1>
            <p className="font-sans text-base sm:text-lg text-deep-charcoal/70 max-w-3xl mx-auto font-light leading-relaxed">
              Planning a visit to Ella? Contact Ella Sun Star Guest House to enquire about room options, travel dates, breakfast arrangements, and your upcoming stay. Our peaceful hillside setting offers a relaxing place to unwind while discovering the beauty of Sri Lanka.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a href="tel:+94774260499">
                <Button className="bg-palm-green hover:bg-palm-green/90 text-white rounded-full px-6 py-2.5 font-button text-sm cursor-pointer shadow-xs inline-flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Call the Guest House
                </Button>
              </a>
              <Button
                onClick={openBookingModal}
                className="bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full px-6 py-2.5 font-button text-sm cursor-pointer shadow-xs inline-flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                Check Availability
              </Button>
              <a
                href="https://www.google.com/search?kgmid=%2Fg%2F11zhn4frx2"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" className="rounded-full px-6 py-2.5 font-button text-sm border-warm-sand bg-white text-deep-charcoal hover:bg-warm-sand/30 cursor-pointer inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-palm-green" />
                  Get Directions
                </Button>
              </a>
            </div>
          </motion.div>
        </div>

        <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 mb-6">

          {/* Contact Information & Map */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="w-full lg:w-1/3 space-y-10"
          >
            <div>
              <h2 className="font-display text-3xl text-deep-charcoal mb-6">Contact Information</h2>
              <ul className="space-y-6 font-sans text-deep-charcoal/80">
                <li className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-warm-sand/30 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-palm-green" />
                  </div>
                  <div>
                    <span className="block font-semibold mb-1 text-deep-charcoal">Address</span>
                    12th Mile Post, Uva Karandagolla<br />Ella, Sri Lanka
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-warm-sand/30 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-palm-green" />
                  </div>
                  <div>
                    <span className="block font-semibold mb-1 text-deep-charcoal">Telephone Link</span>
                    <a
                      href="tel:+94774260499"
                      className="text-palm-green hover:text-coral-accent font-medium transition-colors"
                    >
                      +94 77 426 0499
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-warm-sand/30 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5 text-palm-green" />
                  </div>
                  <div>
                    <span className="block font-semibold mb-1 text-deep-charcoal">WhatsApp Enquiries</span>
                    <a
                      href="https://wa.me/94774260499"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-palm-green hover:text-coral-accent font-medium transition-colors"
                    >
                      +94 77 426 0499
                    </a>
                  </div>
                </li>
              </ul>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-2xl text-deep-charcoal mb-4">Location & Directions</h2>
              <div className="w-full h-[320px] rounded-2xl overflow-hidden shadow-sm border border-warm-sand/30 bg-warm-sand/20 relative">
                {/* Embed Map for Karandagolla / Ella, Sri Lanka */}
                <iframe
                  src="https://maps.google.com/maps?q=Karandagolla,+Ella,+Sri+Lanka&t=&z=13&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0"
                  suppressHydrationWarning
                  title="Ella Sun Star Guest House Location Map"
                ></iframe>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <p className="font-sans text-xs text-deep-charcoal/60 font-light">
                  12th Mile Post, Uva Karandagolla, Ella
                </p>
                <a
                  href="https://www.google.com/search?kgmid=%2Fg%2F11zhn4frx2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-sans text-xs font-semibold text-palm-green hover:text-coral-accent inline-flex items-center gap-1 transition-colors"
                >
                  Get Directions <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Verified Online Partner References */}
            <div className="p-5 rounded-2xl bg-white border border-warm-sand/30 shadow-xs space-y-3">
              <h3 className="font-heading text-base font-semibold text-deep-charcoal">
                Verified Booking Channels
              </h3>
              <p className="font-sans text-xs text-deep-charcoal/70">
                You can also review guest feedback and reserve your stay on our official partner listings:
              </p>
              <div className="flex flex-col gap-2 font-sans text-xs">
                <a
                  href="https://www.booking.com/hotel/lk/sun-star-guest-house.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-palm-green hover:text-coral-accent inline-flex items-center justify-between py-1 border-b border-neutral-100"
                >
                  <span>Booking.com (Rated 10/10)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://www.airbnb.com/rooms/1514239694655668643"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-palm-green hover:text-coral-accent inline-flex items-center justify-between py-1 border-b border-neutral-100"
                >
                  <span>Airbnb (Superhost Host)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://www.agoda.com/sun-star-guest-house/hotel/ella-lk.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-palm-green hover:text-coral-accent inline-flex items-center justify-between py-1"
                >
                  <span>Agoda Listing</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

          </motion.div>

          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="w-full lg:w-2/3"
          >
            <Suspense fallback={<div className="bg-white p-12 rounded-3xl animate-pulse h-96" />}>
              <ContactFormInner />
            </Suspense>

            {/* FAQs */}
            <div className="mt-16 w-full">
              <h2 className="font-display text-3xl sm:text-4xl text-deep-charcoal mb-8">
                Frequently Asked Questions
              </h2>
              <Accordion className="w-full">
                {FAQS.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`} className="border-warm-sand/30">
                    <AccordionTrigger className="text-left font-sans text-base sm:text-lg text-deep-charcoal hover:text-palm-green hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="font-sans text-deep-charcoal/70 leading-relaxed text-sm sm:text-base">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
}
