"use client";

import Link from "next/link";
import { Sun, MapPin, Phone, MessageCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Footer() {
  return (
    <footer className="bg-palm-green text-off-white pt-16 pb-8">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <Sun className="w-7 h-7 text-warm-sand" />
              <span className="font-display text-2xl font-semibold tracking-wide text-white">
                Ella Sun Star <span className="text-warm-sand">Guest House</span>
              </span>
            </Link>
            <p className="font-sans text-sm text-off-white/80 leading-relaxed max-w-xs">
              A 3-star mountain-view guest house offering spacious accommodation, private balconies, and warm hospitality in Uva Karandagolla, Ella, Sri Lanka.
            </p>
            <p className="font-sans text-xs text-warm-sand/90">
              Also known as: Sun Star - Ella Hotel
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-3 font-sans text-sm text-off-white/80">
              <li><Link href="/rooms" className="hover:text-warm-sand transition-colors">Rooms and Suites</Link></li>
              <li><Link href="/rooms#amenities" className="hover:text-warm-sand transition-colors">Amenities & Facilities</Link></li>
              <li><Link href="/experiences" className="hover:text-warm-sand transition-colors">Nearby Attractions</Link></li>
              <li><Link href="/gallery" className="hover:text-warm-sand transition-colors">Photo Gallery</Link></li>
              <li><Link href="/about" className="hover:text-warm-sand transition-colors">About the Guest House</Link></li>
              <li><Link href="/contact" className="hover:text-warm-sand transition-colors">Contact & Directions</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-white mb-4">Contact Information</h4>
            <ul className="space-y-4 font-sans text-sm text-off-white/80">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-warm-sand shrink-0 mt-0.5" />
                <span>
                  12th Mile Post, Uva Karandagolla<br />
                  Ella, Sri Lanka
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-warm-sand shrink-0" />
                <a href="tel:+94774260499" className="hover:text-warm-sand transition-colors">
                  +94 77 426 0499
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MessageCircle className="w-5 h-5 text-warm-sand shrink-0" />
                <a 
                  href="https://wa.me/94774260499" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="hover:text-warm-sand transition-colors"
                >
                  WhatsApp: +94 77 426 0499
                </a>
              </li>
            </ul>

            <div className="pt-4 border-t border-white/10 mt-4">
              <span className="font-sans text-xs uppercase tracking-wider text-warm-sand/90 block mb-2">
                Booking Reference Links
              </span>
              <div className="flex flex-wrap gap-3 font-sans text-xs text-off-white/80">
                <a 
                  href="https://www.booking.com/hotel/lk/sun-star-guest-house.html" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="hover:text-warm-sand inline-flex items-center gap-1 underline underline-offset-2"
                >
                  Booking.com <ExternalLink className="w-3 h-3" />
                </a>
                <a 
                  href="https://www.airbnb.com/rooms/1514239694655668643" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="hover:text-warm-sand inline-flex items-center gap-1 underline underline-offset-2"
                >
                  Airbnb <ExternalLink className="w-3 h-3" />
                </a>
                <a 
                  href="https://www.agoda.com/sun-star-guest-house/hotel/ella-lk.html" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="hover:text-warm-sand inline-flex items-center gap-1 underline underline-offset-2"
                >
                  Agoda <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Location & Inquiries */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-white mb-4">Stay In Touch</h4>
            <p className="font-sans text-sm text-off-white/80 mb-4">
              Get in touch with us to enquire about room options, travel dates, and breakfast arrangements.
            </p>
            <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
              <Input 
                type="email" 
                placeholder="Your email address" 
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 focus-visible:ring-warm-sand rounded-full text-xs"
              />
              <Button type="button" className="bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full text-xs font-semibold px-4">
                Enquire
              </Button>
            </form>
            <div className="mt-6">
              <a
                href="https://www.google.com/search?kgmid=%2Fg%2F11zhn4frx2"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-sans text-warm-sand hover:underline"
              >
                <MapPin className="w-4 h-4" />
                View on Google Business & Map
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 font-sans text-xs text-off-white/60">
          <p>© {new Date().getFullYear()} Ella Sun Star Guest House. 12th Mile Post, Uva Karandagolla, Ella, Sri Lanka. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/contact" className="hover:text-warm-sand transition-colors">Contact Us</Link>
            <Link href="/rooms" className="hover:text-warm-sand transition-colors">Rooms & Rates</Link>
            <a href="tel:+94774260499" className="hover:text-warm-sand transition-colors">+94 77 426 0499</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
