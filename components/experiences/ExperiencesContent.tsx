"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Map, Compass, Utensils, Coffee, Mountain, ArrowRight, Phone } from "lucide-react";
import { experiences } from "@/data/content";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import WeatherWidget from "./WeatherWidget";

export default function ExperiencesContent() {
  return (
    <div className="min-h-screen bg-off-white pt-32 pb-0">
      
      {/* Hero Section */}
      <section className="container mx-auto px-4 md:px-8 mb-24">
        <div className="flex flex-col lg:flex-row gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="lg:w-1/2 space-y-6"
          >
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs sm:text-sm font-semibold">
              UVA KARANDAGOLLA • ELLA, SRI LANKA
            </span>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl text-deep-charcoal leading-tight">
              Explore the Scenic Wonders of Ella
            </h1>
            <p className="font-sans text-base sm:text-lg md:text-xl text-deep-charcoal/70 font-light leading-relaxed">
              Ella Sun Star Guest House provides a peaceful base for discovering the natural beauty and cultural landmarks of Sri Lanka&apos;s hill country. Explore mountain trails, visit historic railway landmarks, discover nearby caves, and experience the local atmosphere of Ella. The property is situated away from the busiest town area in Uva Karandagolla, so local transport may be useful for reaching attractions.
            </p>
            <WeatherWidget />
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="lg:w-1/2 w-full aspect-[4/3] relative rounded-3xl overflow-hidden shadow-2xl"
          >
            <Image
              src="/images/tea_plantations_ella.jpg"
              alt="Scenic tea plantations and hill-country landscapes around Ella"
              fill
              className="object-cover"
              priority
            />
          </motion.div>
        </div>
      </section>

      {/* Activities Grid */}
      <section className="bg-warm-sand/20 py-24">
        <div className="container mx-auto px-4 md:px-8">
          <div className="text-center mb-16">
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs sm:text-sm font-semibold mb-2 block">
              Nearby Attractions
            </span>
            <h2 className="font-display text-4xl md:text-5xl text-deep-charcoal mb-4">What to See & Do</h2>
            <p className="font-sans text-base md:text-lg text-deep-charcoal/70 max-w-2xl mx-auto leading-relaxed">
              Make Ella Sun Star Guest House your base for discovering Ella&apos;s most loved attractions and hiking trails at your own pace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {experiences.map((exp, idx) => (
              <motion.div
                key={exp.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
              >
                <Card className="overflow-hidden border-none shadow-md group h-full p-0 bg-white">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image
                      src={exp.image}
                      alt={exp.title}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute top-4 left-4">
                      <Badge className="bg-white/90 text-deep-charcoal hover:bg-white backdrop-blur-sm">
                        {exp.type}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-6">
                    <h3 className="font-heading text-2xl text-deep-charcoal mb-2 group-hover:text-palm-green transition-colors">
                      {exp.title}
                    </h3>
                    <p className="font-sans text-sm text-deep-charcoal/50 mb-0 md:mb-4 font-medium flex items-center gap-1">
                      <Map className="w-4 h-4 text-coral-accent" /> {exp.distance}
                    </p>
                    <p className="hidden md:block font-sans text-deep-charcoal/70 font-light leading-relaxed text-sm sm:text-base">
                      {exp.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Suggested Itinerary */}
      <section className="py-24 container mx-auto px-4 md:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs sm:text-sm font-semibold mb-2 block">
              Suggested Day Plan
            </span>
            <h2 className="font-display text-3xl md:text-5xl text-deep-charcoal mb-4">A Day in Ella</h2>
            <p className="font-sans text-base md:text-lg text-deep-charcoal/70">
              Suggestions for making the most of your hill-country visit while staying at Ella Sun Star Guest House.
            </p>
          </div>

          <div className="space-y-12 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-warm-sand before:to-transparent">
            
            {/* Morning */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-palm-green text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                <Coffee className="w-4 h-4" />
              </div>
              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 md:p-6 bg-white rounded-2xl shadow-sm border border-warm-sand/20">
                <div className="font-sans font-semibold text-palm-green mb-1 text-xs md:text-sm uppercase tracking-wider">Morning</div>
                <h3 className="font-heading text-lg md:text-xl text-deep-charcoal mb-2">Breakfast & Mountain Views</h3>
                <p className="font-sans text-deep-charcoal/70 font-light text-xs md:text-sm leading-relaxed">
                  Start your day with freshly prepared local or Asian-inspired breakfast on the balcony terrace overlooking the mountains, then head out early for the hike up Ella Rock (approx. 2.2 – 4.6 km depending on trail point).
                </p>
              </div>
            </motion.div>

            {/* Afternoon */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-lagoon-blue text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                <Compass className="w-4 h-4" />
              </div>
              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 md:p-6 bg-white rounded-2xl shadow-sm border border-warm-sand/20">
                <div className="font-sans font-semibold text-lagoon-blue mb-1 text-xs md:text-sm uppercase tracking-wider">Afternoon</div>
                <h3 className="font-heading text-lg md:text-xl text-deep-charcoal mb-2">Ravana&apos;s Cave & Nine Arch Bridge</h3>
                <p className="font-sans text-deep-charcoal/70 font-light text-xs md:text-sm leading-relaxed">
                  Explore nearby Ravana&apos;s Cave (approx. 3.1 km) steeped in Sri Lankan legend, then visit the iconic Demodara Nine Arch Bridge to watch the scenic hill-country trains passing through tea estates.
                </p>
              </div>
            </motion.div>

            {/* Evening */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-coral-accent text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                <Utensils className="w-4 h-4" />
              </div>
              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 md:p-6 bg-white rounded-2xl shadow-sm border border-warm-sand/20">
                <div className="font-sans font-semibold text-coral-accent mb-1 text-xs md:text-sm uppercase tracking-wider">Evening</div>
                <h3 className="font-heading text-lg md:text-xl text-deep-charcoal mb-2">Ella Town & Quiet Hillside Rest</h3>
                <p className="font-sans text-deep-charcoal/70 font-light text-xs md:text-sm leading-relaxed">
                  Explore local cafes and restaurants in Ella town, then return to the tranquil, peaceful hillside atmosphere of Ella Sun Star Guest House in Uva Karandagolla.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Inquiry CTA Section */}
      <section className="bg-palm-green text-white py-20 border-b border-white/10">
        <div className="container mx-auto px-4 md:px-8 text-center max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <span className="font-sans text-warm-sand uppercase tracking-widest text-xs sm:text-sm font-semibold block">
              Ella Sun Star Guest House
            </span>
            <h2 className="font-display text-4xl md:text-5xl text-white">
              Make Ella Part of Your Next Journey
            </h2>
            <p className="font-sans text-base sm:text-lg text-off-white/80 font-light leading-relaxed">
              Experience the natural beauty and warm hospitality of Ella Sun Star Guest House in Uva Karandagolla. Contact us to plan your visit and check room options.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/contact">
                <Button className="bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full px-10 py-6 text-lg font-button shadow-lg cursor-pointer">
                  Enquire About Your Stay
                </Button>
              </Link>
              <a
                href="tel:+94774260499"
                className="font-sans text-sm font-semibold text-warm-sand hover:underline inline-flex items-center gap-1.5"
              >
                <Phone className="w-4 h-4" />
                Direct Call & WhatsApp: +94 77 426 0499
              </a>
            </div>
          </motion.div>
        </div>
      </section>

    </div>
  );
}
