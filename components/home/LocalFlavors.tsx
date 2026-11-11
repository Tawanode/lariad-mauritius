"use client";

import { motion } from "framer-motion";
import { MapPin, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";
import { experiences } from "@/data/content";

export default function ExploreElla() {
  return (
    <section className="py-24 bg-white overflow-hidden">
      <div className="container mx-auto px-4 md:px-8">
        <div className="text-center mb-16">
          <span className="font-sans text-palm-green uppercase tracking-widest text-sm font-semibold mb-2 block">
            Location & Sights
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-deep-charcoal mb-4">
            Explore the Scenic Wonders of Ella
          </h2>
          <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light max-w-3xl mx-auto leading-relaxed">
            Ella Sun Star Guest House provides a peaceful base for discovering the natural beauty and cultural landmarks of Sri Lanka&apos;s hill country. Explore mountain trails, visit historic railway landmarks, discover nearby caves, and experience the local atmosphere of Ella. The property is situated away from the busiest town area in Uva Karandagolla, so local transport may be useful for reaching attractions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {experiences.slice(0, 6).map((experience, index) => (
            <motion.div
              key={experience.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group cursor-pointer"
            >
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden mb-4 shadow-md">
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                  style={{ backgroundImage: `url(${experience.image})` }}
                />
                <div className="absolute inset-0 bg-deep-charcoal/20 group-hover:bg-deep-charcoal/10 transition-colors duration-300" />
              </div>
              
              <h3 className="font-heading text-xl text-deep-charcoal font-semibold mb-1 group-hover:text-palm-green transition-colors">
                {experience.title}
              </h3>
              
              <div className="flex items-center gap-4 text-sm font-sans text-deep-charcoal/60">
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{experience.type}</span>
                </div>
                <div className="flex items-center gap-1 text-coral-accent font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{experience.distance}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Link
            href="/experiences"
            className="inline-flex items-center gap-2 font-button font-medium text-palm-green hover:text-coral-accent transition-colors text-base"
          >
            Explore All Nearby Attractions & Sightseeing Details
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
