"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, User, Maximize } from "lucide-react";
import { rooms } from "@/data/content";

export default function RoomsPreview() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <span className="font-sans text-palm-green uppercase tracking-widest text-sm font-semibold mb-2 block">
              Accommodation in Ella
            </span>
            <h2 className="font-display text-4xl md:text-5xl text-deep-charcoal mb-4">
              Comfortable Rooms with Beautiful Mountain Views
            </h2>
            <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light leading-relaxed">
              Settle into spacious, well-ventilated accommodation designed for a restful stay in Ella. With comfortable furnishings, private bathrooms, and outdoor spaces overlooking the surrounding hills.
            </p>
          </div>
          <Link href="/rooms" className="group flex items-center gap-2 font-button font-medium text-palm-green hover:text-coral-accent transition-colors shrink-0">
            View All Rooms & Rates
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="space-y-12 lg:space-y-24">
          {rooms.map((room, index) => {
            const isEven = index % 2 === 0;
            return (
              <motion.div
                key={room.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8 }}
                className={`flex flex-col ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-8 lg:gap-16 items-center`}
              >
                {/* Image */}
                <div className="w-full lg:w-3/5 aspect-[4/3] lg:aspect-[16/10] relative rounded-2xl overflow-hidden group">
                  <Image
                    src={room.image}
                    alt={room.name}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-deep-charcoal/10 group-hover:bg-transparent transition-colors duration-500" />
                </div>

                {/* Content */}
                <div className="w-full lg:w-2/5 flex flex-col gap-5">
                  <h3 className="font-display text-2xl md:text-4xl text-deep-charcoal">
                    {room.name}
                  </h3>

                  <div className="flex items-center gap-6 font-sans text-xs md:text-sm text-deep-charcoal/60">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-palm-green" />
                      <span>{room.capacity}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Maximize className="w-4 h-4 text-palm-green" />
                      <span>{room.size}</span>
                    </div>
                  </div>

                  <p className="hidden md:block font-sans text-sm md:text-base text-deep-charcoal/70 font-light leading-relaxed">
                    {room.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {room.amenities.slice(0, 4).map((amenity, i) => (
                      <span key={i} className="text-xs font-sans px-3 py-1 rounded-full bg-warm-sand/20 text-deep-charcoal/80">
                        {amenity}
                      </span>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-warm-sand/50 flex flex-wrap items-center justify-between gap-4">
                    <Link
                      href={`/rooms#${room.id}`}
                      className="font-button text-sm uppercase tracking-wider text-palm-green hover:text-coral-accent font-medium transition-colors"
                    >
                      View Room Details →
                    </Link>
                    <Link
                      href={`/contact?room=${room.id}`}
                      className="font-button text-xs font-semibold uppercase tracking-wider bg-palm-green/10 text-palm-green hover:bg-palm-green hover:text-white px-4 py-2 rounded-full transition-colors"
                    >
                      Enquire About This Room
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
