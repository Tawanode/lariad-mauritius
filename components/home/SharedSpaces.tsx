"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function SharedSpaces() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const imagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Title parallax
      gsap.to(titleRef.current, {
        y: 80,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });

      // Images stagger animation
      const images = imagesRef.current?.children;
      if (images) {
        gsap.fromTo(
          images,
          { y: 80, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.2,
            duration: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top center+=100",
              end: "center center",
              toggleActions: "play none none reverse",
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-24 bg-warm-sand/20 relative overflow-hidden">
      <div className="container mx-auto px-4 md:px-8">
        <div className="text-center mb-16 relative z-10" ref={titleRef}>
          <span className="font-sans text-palm-green uppercase tracking-widest text-sm font-semibold mb-2 block">
            Guest House Experience
          </span>
          <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-deep-charcoal mb-4">
            Why Choose Ella Sun Star Guest House?
          </h2>
          <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light max-w-2xl mx-auto leading-relaxed">
            Nestled in the scenic hills of Uva Karandagolla, enjoy spacious mountain-view accommodation, fresh breakfast, and a peaceful retreat away from the town bustle.
          </p>
        </div>

        <div ref={imagesRef} className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto relative z-20">
          
          {/* Card 1 */}
          <div className="group relative rounded-2xl overflow-hidden aspect-[4/5] md:mt-12">
            <Image
              src="/images/ella_sun_star_balcony.jpg"
              alt="Private mountain-view balcony terrace at Ella Sun Star Guest House"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/85 via-deep-charcoal/25 to-transparent opacity-85" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h3 className="font-display text-2xl text-white mb-2">Panoramic Mountain Views</h3>
              <p className="font-sans text-off-white/80 text-sm font-light transform translate-y-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                Take in sweeping vistas of the green hills of Ella from your private balcony or terrace.
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="group relative rounded-2xl overflow-hidden aspect-[4/5]">
            <Image
              src="/images/junior_suite_mountain_view.jpg"
              alt="Spacious Junior Suite accommodation at Ella Sun Star Guest House"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/85 via-deep-charcoal/25 to-transparent opacity-85" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h3 className="font-display text-2xl text-white mb-2">Spacious Suites & Rooms</h3>
              <p className="font-sans text-off-white/80 text-sm font-light transform translate-y-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                Comfortable sleeping configurations with King & Queen beds, en-suite bathrooms, and relaxing spaces.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="group relative rounded-2xl overflow-hidden aspect-[4/5] md:mt-24">
            <Image
              src="/images/cooking_classes.jpg"
              alt="Breakfast served at Ella Sun Star Guest House"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/85 via-deep-charcoal/25 to-transparent opacity-85" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h3 className="font-display text-2xl text-white mb-2">Start Your Day with Local Flavours</h3>
              <p className="font-sans text-off-white/80 text-sm font-light transform translate-y-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                Enjoy fresh breakfast featuring local Sri Lankan or Asian-inspired options before heading out to hike.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
