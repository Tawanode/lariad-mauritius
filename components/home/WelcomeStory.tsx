"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function WelcomeStory() {
  const [showMore, setShowMore] = useState(false);

  return (
    <section className="py-24 bg-off-white overflow-hidden">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
          
          {/* Text Content */}
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex-1 space-y-6"
          >
            <div>
              <p className="font-sans text-palm-green uppercase tracking-widest text-sm font-semibold mb-3">
                Ella Sun Star Guest House
              </p>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-deep-charcoal leading-tight">
                A Peaceful Mountain Retreat in Ella
              </h2>
            </div>
            
            <div className="space-y-4 font-sans text-base md:text-lg text-deep-charcoal/75 leading-relaxed font-light">
              <p>
                Welcome to Ella Sun Star Guest House, a welcoming accommodation nestled in the scenic hills of Uva Karandagolla, Ella, Sri Lanka.
              </p>
              <p>
                Surrounded by lush greenery and panoramic highland scenery, our guest house offers a relaxing alternative to the busy atmosphere of central Ella. Spacious rooms, comfortable furnishings, and private outdoor spaces create an inviting environment for travelers looking to slow down and enjoy the natural beauty of Sri Lanka.
              </p>

              {showMore && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4 }}
                  className="space-y-4 pt-1"
                >
                  <p>
                    Wake up to beautiful mountain views, enjoy breakfast before heading out to explore, and return to a quiet setting after a day of sightseeing and hiking.
                  </p>
                  <p>
                    Whether you are traveling as a couple, with family, or with a small group of friends, Ella Sun Star Guest House offers a practical base for discovering the region&apos;s hiking trails, caves, railway landmarks, and local attractions.
                  </p>
                  <p className="font-normal text-deep-charcoal">
                    Our focus is on comfort, privacy, scenic surroundings, and friendly Sri Lankan hospitality.
                  </p>
                </motion.div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => setShowMore(!showMore)}
                className="font-sans text-sm font-medium text-palm-green hover:text-coral-accent inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {showMore ? (
                  <>
                    Show less <ChevronUp className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Read more about our retreat <ChevronDown className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="w-full sm:w-auto">
                <Link href="/about">
                  <Button className="bg-palm-green hover:bg-palm-green/90 text-white rounded-full px-8 py-5 text-sm font-button inline-flex items-center gap-2 shadow-sm">
                    Discover the Guest House
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Image Content */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="flex-1 relative w-full aspect-[4/5] md:aspect-[3/4] lg:aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl"
          >
            <Image
              src="/images/ella_sun_star_balcony.jpg"
              alt="Private balcony overlooking the green hills of Ella at Ella Sun Star Guest House"
              fill
              className="object-cover transition-transform duration-700 hover:scale-105"
            />
            {/* Decorative element */}
            <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-warm-sand rounded-full -z-10 blur-2xl opacity-60" />
            <div className="absolute -top-6 -right-6 w-40 h-40 bg-palm-green rounded-full -z-10 blur-3xl opacity-30" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
