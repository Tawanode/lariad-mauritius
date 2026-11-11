"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Check, Maximize, Wifi, Bed, User, Bath, Car, Mountain, Coffee, Utensils, ShieldCheck, Sun } from "lucide-react";
import { rooms, categorizedAmenities } from "@/data/content";
import { Button } from "@/components/ui/button";

export default function RoomsContent() {
  return (
    <div className="flex flex-col w-full bg-off-white">
      {/* Hero Section */}
      <section className="relative h-[60vh] min-h-[500px] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/junior_suite_mountain_view.jpg')" }}
        />
        <div className="absolute inset-0 bg-deep-charcoal/50" />

        <div className="container relative z-10 mx-auto px-4 text-center mt-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >

            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl text-white font-medium mb-4 drop-shadow-lg">
              Comfortable Rooms with Beautiful Mountain Views
            </h1>
            <p className="font-sans text-base sm:text-lg md:text-xl text-off-white/90 max-w-2xl mx-auto font-light drop-shadow-md leading-relaxed">
              Settle into spacious, well-ventilated accommodation designed for a restful stay in Ella.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Rooms Listing */}
      <div className="container mx-auto px-4 md:px-8 py-24 space-y-32">
        {rooms.map((room) => (
          <section key={room.id} id={room.id} className="scroll-mt-32">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-center">

              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8 }}
                className="w-full lg:w-1/2 space-y-8"
              >
                <div>
                  <span className="font-sans text-palm-green uppercase tracking-widest text-xs font-semibold block mb-1">
                    Ella Sun Star Guest House
                  </span>
                  <h2 className="font-display text-3xl md:text-5xl text-deep-charcoal mb-4">
                    {room.name}
                  </h2>
                  <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light leading-relaxed">
                    {room.description}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 border-y border-warm-sand/50 py-6">
                  <div className="flex flex-col gap-1 text-deep-charcoal">
                    <span className="font-sans text-xs text-deep-charcoal/50 uppercase tracking-wider">Occupancy</span>
                    <div className="flex items-center gap-1.5 font-medium text-xs sm:text-sm">
                      <User className="w-4 h-4 text-palm-green shrink-0" />
                      <span>{room.capacity}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 text-deep-charcoal">
                    <span className="font-sans text-xs text-deep-charcoal/50 uppercase tracking-wider">Configuration</span>
                    <div className="flex items-center gap-1.5 font-medium text-xs sm:text-sm">
                      <Maximize className="w-4 h-4 text-palm-green shrink-0" />
                      <span>{room.size}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 text-deep-charcoal">
                    <span className="font-sans text-xs text-deep-charcoal/50 uppercase tracking-wider">Sleeping</span>
                    <div className="flex items-center gap-1.5 font-medium text-xs sm:text-sm">
                      <Bed className="w-4 h-4 text-palm-green shrink-0" />
                      <span className="truncate">{room.bedConfig}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-heading text-xl text-deep-charcoal mb-4">Verified Room Features</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {room.amenities.slice(0, 5).map((amenity, i) => (
                      <li key={i} className="flex items-center gap-2 font-sans text-sm text-deep-charcoal/70">
                        <Check className="w-4 h-4 text-coral-accent shrink-0" />
                        <span>{amenity}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-4">
                  <Link href={`/contact?room=${room.id}`}>
                    <Button className="bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full px-8 py-6 font-button shadow-md cursor-pointer">
                      Enquire About This Room
                    </Button>
                  </Link>
                  <span className="font-sans text-xs sm:text-sm text-deep-charcoal/60">
                    {room.price}
                  </span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 1 }}
                className="w-full lg:w-1/2 aspect-[4/3] relative rounded-2xl overflow-hidden shadow-xl"
              >
                <Image
                  src={room.image}
                  alt={room.name}
                  fill
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />
              </motion.div>

            </div>
          </section>
        ))}
      </div>

      {/* Global Categorized Amenities Section */}
      <section id="amenities" className="bg-white pt-24 pb-14 border-t border-warm-sand/30 scroll-mt-24">
        <div className="container mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="font-sans text-palm-green uppercase tracking-widest text-sm font-semibold mb-2 block">
              Amenities & Facilities
            </span>
            <h2 className="font-display text-3xl md:text-5xl text-deep-charcoal mb-4">
              Everything for a Restful Mountain Stay
            </h2>
            <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light leading-relaxed">
              Explore the amenities and guest facilities available at Ella Sun Star Guest House, thoughtfully prepared for travelers enjoying the natural wonders of Ella.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Internet & Parking */}
            <div className="bg-off-white p-6 rounded-2xl border border-warm-sand/30 space-y-4">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-palm-green shadow-xs">
                <Wifi className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-lg font-semibold text-deep-charcoal">Internet & Parking</h3>
              <ul className="space-y-2 text-sm font-sans text-deep-charcoal/70">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Free Wi-Fi</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> On-site private parking</li>
              </ul>
            </div>

            {/* In the Bathroom */}
            <div className="bg-off-white p-6 rounded-2xl border border-warm-sand/30 space-y-4">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-palm-green shadow-xs">
                <Bath className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-lg font-semibold text-deep-charcoal">In the Bathroom</h3>
              <ul className="space-y-2 text-sm font-sans text-deep-charcoal/70">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Private en-suite bathroom</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Hot-water shower</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Fresh towels</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Free toiletries (where provided)</li>
              </ul>
            </div>

            {/* In the Rooms */}
            <div className="bg-off-white p-6 rounded-2xl border border-warm-sand/30 space-y-4">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-palm-green shadow-xs">
                <Sun className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-lg font-semibold text-deep-charcoal">In the Rooms</h3>
              <ul className="space-y-2 text-sm font-sans text-deep-charcoal/70">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Private balcony or terrace</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Seating area & outdoor furniture</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Cooling fan</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Clothes rack or wardrobe</li>
              </ul>
            </div>

            {/* Kitchen & Dining */}
            <div className="bg-off-white p-6 rounded-2xl border border-warm-sand/30 space-y-4">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-palm-green shadow-xs">
                <Coffee className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-lg font-semibold text-deep-charcoal">Dining & Services</h3>
              <ul className="space-y-2 text-sm font-sans text-deep-charcoal/70">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Electric kettle & tea making</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Fresh breakfast service</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Local Sri Lankan & Asian options</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-coral-accent shrink-0" /> Sightseeing guidance & transport help</li>
              </ul>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-warm-sand/40 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 font-sans text-sm text-deep-charcoal/80">
            <span>Have questions about room options or rates?</span>
            <a
              href="tel:+94774260499"
              className="font-semibold text-palm-green hover:text-coral-accent inline-flex items-center gap-1.5 transition-colors"
            >
              Call or WhatsApp: +94 77 426 0499
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
