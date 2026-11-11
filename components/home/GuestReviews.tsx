"use client";

import { useRef, useEffect } from "react";
import { Star, Quote, Award } from "lucide-react";
import { reviews } from "@/data/content";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function GuestReviews() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray(".review-card");
      
      gsap.fromTo(
        cards,
        { opacity: 0, x: 40 },
        {
          opacity: 1,
          x: 0,
          stagger: 0.15,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top center+=100",
            toggleActions: "play none none reverse",
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section className="py-24 bg-off-white overflow-hidden" ref={containerRef}>
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex flex-col lg:flex-row gap-16 items-start">
          
          {/* Left Summary */}
          <div className="lg:w-1/3 space-y-6">
            <span className="font-sans text-palm-green uppercase tracking-widest text-sm font-semibold block">
              Guest Feedback
            </span>
            <h2 className="font-display text-4xl md:text-5xl text-deep-charcoal">
              Experiences at Ella Sun Star Guest House
            </h2>
            <p className="font-sans text-base md:text-lg text-deep-charcoal/70 font-light leading-relaxed">
              Explore guest feedback about the spacious accommodation, beautiful scenery, cleanliness, peaceful surroundings, and hospitality at Ella Sun Star Guest House.
            </p>

            {/* Platform score indicators */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-warm-sand/30 shadow-xs">
                <Award className="w-5 h-5 text-palm-green shrink-0" />
                <div className="font-sans text-xs">
                  <span className="font-semibold text-deep-charcoal block">Booking.com Score</span>
                  <span className="text-palm-green font-medium">10 / 10 Exceptional</span>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-warm-sand/30 shadow-xs">
                <Star className="w-5 h-5 text-coral-accent fill-coral-accent shrink-0" />
                <div className="font-sans text-xs">
                  <span className="font-semibold text-deep-charcoal block">Airbnb Hospitality</span>
                  <span className="text-deep-charcoal/70 font-medium">Superhost Recognition</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Reviews Grid */}
          <div className="lg:w-2/3 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            {reviews.map((review, i) => {
              const isLast = i === reviews.length - 1;
              return (
                <div 
                  key={i} 
                  className={`review-card bg-white p-8 rounded-2xl shadow-sm border border-warm-sand/20 flex-col justify-between ${
                    isLast ? 'hidden md:flex' : 'flex'
                  } ${
                    i === 1 ? 'md:translate-y-6' : ''
                  }`}
                >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Quote className="w-8 h-8 text-warm-sand/60" />
                    <span className="font-sans text-xs font-semibold px-2.5 py-1 rounded-full bg-warm-sand/20 text-deep-charcoal/80">
                      {review.score}
                    </span>
                  </div>
                  <div className="flex mb-4">
                    {[...Array(review.rating)].map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-palm-green text-palm-green" />
                    ))}
                  </div>
                  <p className="font-sans text-deep-charcoal/80 font-light italic leading-relaxed mb-6 text-sm sm:text-base">
                    &ldquo;{review.text}&rdquo;
                  </p>
                </div>
                <div className="flex items-center gap-4 pt-4 border-t border-warm-sand/30">
                  <div className="w-10 h-10 rounded-full bg-warm-sand/30 flex items-center justify-center font-display font-bold text-palm-green text-lg">
                    {review.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-heading font-semibold text-deep-charcoal text-sm">{review.name}</h4>
                    <p className="font-sans text-xs text-deep-charcoal/50">{review.location}</p>
                  </div>
                </div>
              </div>
            );
          })}
          </div>

        </div>
      </div>
    </section>
  );
}
