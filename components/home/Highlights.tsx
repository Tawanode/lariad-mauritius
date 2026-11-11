"use client";

import { motion } from "framer-motion";
import { Mountain, Sun, Coffee, Wifi, Bed, Bath } from "lucide-react";

const highlights = [
  { 
    icon: Mountain, 
    title: "Mountain Views", 
    desc: "Panoramic views of surrounding green hills" 
  },
  { 
    icon: Sun, 
    title: "Private Balcony", 
    desc: "Relax outdoors with sweeping mountain scenery" 
  },
  { 
    icon: Coffee, 
    title: "Fresh Breakfast", 
    desc: "Featuring local & Asian-inspired options" 
  },
  { 
    icon: Wifi, 
    title: "Free Wi-Fi", 
    desc: "Complimentary Wi-Fi for staying guests" 
  },
  { 
    icon: Bed, 
    title: "Spacious Rooms", 
    desc: "Configurations for couples, families & groups" 
  },
  { 
    icon: Bath, 
    title: "Private Bathrooms", 
    desc: "Attached en-suite with hot water & toiletries" 
  },
];

export default function Highlights() {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <section className="py-8 md:py-10 bg-white border-b border-warm-sand/30">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 md:gap-4"
        >
          {highlights.map((h, i) => (
            <motion.div 
              key={i} 
              variants={item}
              className="flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-off-white group-hover:bg-warm-sand/30 transition-colors duration-300">
                <h.icon className="w-5 h-5 text-palm-green" strokeWidth={1.6} />
              </div>
              <span className="font-sans text-xs md:text-sm font-semibold text-deep-charcoal leading-tight">
                {h.title}
              </span>
              <span className="font-sans text-[11px] text-deep-charcoal/60 leading-tight hidden sm:block">
                {h.desc}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
