"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Heart, MapPin, Coffee, Bed, ArrowRight, Mountain, Sun, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AboutContent() {
  return (
    <div className="min-h-screen bg-off-white pt-32 pb-0">
      
      {/* Header / Hero */}
      <div className="container mx-auto px-4 md:px-8 text-center mb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <span className="font-sans text-palm-green uppercase tracking-widest text-xs sm:text-sm font-semibold">
            UVA KARANDAGOLLA • ELLA, SRI LANKA
          </span>
          <h1 className="font-display text-4xl sm:text-6xl text-deep-charcoal">
            A Peaceful Mountain Retreat in Ella
          </h1>
          <p className="font-sans text-base sm:text-lg md:text-xl text-deep-charcoal/70 max-w-3xl mx-auto font-light leading-relaxed">
            Welcome to Ella Sun Star Guest House, a welcoming accommodation nestled in the scenic hills of Uva Karandagolla, Ella, Sri Lanka.
          </p>
        </motion.div>
      </div>

      {/* Our Hospitality & Philosophy Section */}
      <section className="container mx-auto px-4 md:px-8 mb-32">
        <div className="flex flex-col md:flex-row gap-12 lg:gap-24 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-full md:w-1/2 aspect-[4/5] relative rounded-3xl overflow-hidden shadow-xl"
          >
            <Image
              src="/images/ella_sun_star_balcony.jpg"
              alt="Private balcony overlooking the green hills of Ella at Ella Sun Star Guest House"
              fill
              className="object-cover"
              priority
            />
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-full md:w-1/2 space-y-6"
          >
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs font-semibold block">
              Our Setting & Hospitality
            </span>
            <h2 className="font-display text-3xl md:text-5xl text-deep-charcoal">
              Wake Up to Mountain Serenity
            </h2>
            <div className="space-y-4 font-sans text-base md:text-lg text-deep-charcoal/75 font-light leading-relaxed">
              <p>
                Surrounded by lush greenery and panoramic highland scenery, our guest house offers a relaxing alternative to the busy atmosphere of central Ella. Spacious rooms, comfortable furnishings, and private outdoor spaces create an inviting environment for travelers looking to slow down and enjoy the natural beauty of Sri Lanka.
              </p>
              <p>
                Wake up to beautiful mountain views, enjoy breakfast before heading out to explore, and return to a quiet setting after a day of sightseeing and hiking.
              </p>
              <p>
                Whether you are traveling as a couple, with family, or with a small group of friends, Ella Sun Star Guest House offers a practical base for discovering the region&apos;s hiking trails, caves, railway landmarks, and local attractions. Our focus is on comfort, privacy, scenic surroundings, and friendly Sri Lankan hospitality.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Core Values / Features */}
      <section className="bg-warm-sand/20 py-24 mb-32">
        <div className="container mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col items-center gap-4"
            >
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
                <Mountain className="w-8 h-8 text-palm-green" />
              </div>
              <h3 className="font-heading text-2xl text-deep-charcoal">Mountain Views & Balconies</h3>
              <p className="font-sans text-deep-charcoal/70 font-light text-sm sm:text-base leading-relaxed">
                Enjoy panoramic views of the surrounding green hills from our private balconies and outdoor relaxation spaces.
              </p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
                <Bed className="w-8 h-8 text-coral-accent" />
              </div>
              <h3 className="font-heading text-2xl text-deep-charcoal">Spacious Accommodation</h3>
              <p className="font-sans text-deep-charcoal/70 font-light text-sm sm:text-base leading-relaxed">
                Junior Suites with King & Queen beds, en-suite bathrooms with hot water, free Wi-Fi, and fans for optimal comfort.
              </p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
                <MapPin className="w-8 h-8 text-lagoon-blue" />
              </div>
              <h3 className="font-heading text-2xl text-deep-charcoal">Uva Karandagolla Setting</h3>
              <p className="font-sans text-deep-charcoal/70 font-light text-sm sm:text-base leading-relaxed">
                Situated at 12th Mile Post, outside central Ella, offering a quiet hillside escape with convenient transport to sights.
              </p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* Accommodation & Dining Section */}
      <section className="container mx-auto px-4 md:px-8 mb-32">
        <div className="flex flex-col md:flex-row-reverse gap-12 lg:gap-24 items-center">
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-full md:w-1/2 aspect-[4/3] relative rounded-3xl overflow-hidden shadow-xl"
          >
            <Image
              src="/images/junior_suite_mountain_view.jpg"
              alt="Junior suite with King and Queen beds at Ella Sun Star Guest House"
              fill
              className="object-cover"
            />
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-full md:w-1/2 space-y-6"
          >
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs font-semibold block">
              Start Your Day with Local Flavours
            </span>
            <h2 className="font-display text-3xl md:text-5xl text-deep-charcoal">
              Breakfast & Dining
            </h2>
            <div className="space-y-4 font-sans text-base md:text-lg text-deep-charcoal/75 font-light leading-relaxed">
              <p>
                Discover the flavors of Sri Lanka during your stay at Ella Sun Star Guest House. Begin the morning with a freshly prepared breakfast featuring local or Asian-inspired dishes, with available options depending on the property&apos;s current menu and booking arrangements.
              </p>
              <p>
                Guests can ask about Sri Lankan meals and available dining options while planning their stay. Enjoy a relaxed meal on the terrace before setting out to explore Ella&apos;s scenic hiking trails, waterfalls, and surrounding attractions.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Our Location Section */}
      <section className="container mx-auto px-4 md:px-8 mb-32">
        <div className="bg-white p-8 md:p-14 rounded-3xl shadow-sm border border-warm-sand/30">
          <div className="max-w-3xl space-y-4">
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs font-semibold">
              OUR VERIFIED LOCATION
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-deep-charcoal">
              12th Mile Post, Uva Karandagolla, Ella
            </h2>
            <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light leading-relaxed">
              Ella Sun Star Guest House is located at 12th Mile Post in Uva Karandagolla, Ella, Sri Lanka. Our peaceful hillside setting is positioned away from the busiest town area, offering a quiet alternative surrounded by nature. Top regional highlights including Ravana&apos;s Cave (approx. 3.1 km), Ella Rock (published distances vary from 2.2 to 4.6 km), Ravana Falls, and Demodara Nine Arch Bridge (approx. 12 km) can be easily reached using convenient local transport.
            </p>
            <div className="pt-2">
              <a
                href="https://www.google.com/search?kgmid=%2Fg%2F11zhn4frx2"
                target="_blank"
                rel="noopener noreferrer"
                className="font-button text-sm font-semibold text-palm-green hover:text-coral-accent inline-flex items-center gap-1.5 transition-colors"
              >
                <MapPin className="w-4 h-4" />
                View Google Location & Directions →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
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
              Let Us Help You Plan Your Stay
            </h2>
            <p className="font-sans text-base sm:text-lg text-off-white/80 font-light leading-relaxed">
              Whether you are traveling as a couple, family, or small group, we are happy to assist with your room inquiries, travel dates, and breakfast arrangements.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/contact">
                <Button className="bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full px-10 py-6 text-lg font-button shadow-lg cursor-pointer">
                  Contact Ella Sun Star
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
