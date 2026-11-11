"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, ZoomIn } from "lucide-react";
import { gallery } from "@/data/content";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const CATEGORIES = ["All", "Property", "Rooms", "Views", "Dining", "Experiences"];

export default function GalleryContent() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedImage, setSelectedImage] = useState<{ src: string; alt: string } | null>(null);

  const filteredGallery = activeCategory === "All" 
    ? gallery 
    : gallery.filter(img => img.category === activeCategory);

  return (
    <div className="min-h-screen bg-off-white pt-32 pb-12">
      <div className="container mx-auto px-4 md:px-8">
        
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <span className="font-sans text-palm-green uppercase tracking-widest text-xs sm:text-sm font-semibold">
              UVA KARANDAGOLLA • ELLA, SRI LANKA
            </span>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-deep-charcoal">
              A Glimpse of Ella Sun Star Guest House
            </h1>
            <p className="font-sans text-base sm:text-lg text-deep-charcoal/70 max-w-2xl mx-auto font-light leading-relaxed">
              Explore photographs of Ella Sun Star Guest House, its accommodation, mountain-view balconies, and the beautiful surroundings of Ella, Sri Lanka.
            </p>
          </motion.div>
        </div>

        {/* Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap justify-center gap-2.5 sm:gap-4 mb-16"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-5 sm:px-6 py-2 rounded-full font-button text-xs sm:text-sm transition-all duration-300 cursor-pointer ${
                activeCategory === category 
                  ? "bg-palm-green text-white shadow-md" 
                  : "bg-white text-deep-charcoal hover:bg-warm-sand/40 border border-warm-sand/30"
              }`}
            >
              {category}
            </button>
          ))}
        </motion.div>

        {/* Masonry Grid */}
        <motion.div layout className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
          <AnimatePresence>
            {filteredGallery.map((item, index) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4 }}
                key={item.src + index}
                className="relative break-inside-avoid rounded-2xl overflow-hidden group cursor-pointer shadow-sm hover:shadow-md transition-shadow"
                onClick={() => setSelectedImage({ src: item.src, alt: item.alt })}
              >
                <div className="relative w-full overflow-hidden">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={800}
                    height={600}
                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-deep-charcoal/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-6 text-center">
                    <ZoomIn className="w-10 h-10 text-white mb-2" />
                    <p className="font-sans text-xs sm:text-sm text-white font-medium drop-shadow-md">
                      {item.alt}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Lightbox Dialog */}
        <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
          <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-transparent border-none shadow-none overflow-hidden flex flex-col items-center justify-center">
            <DialogTitle className="sr-only">
              {selectedImage?.alt || "Image Viewer"}
            </DialogTitle>
            <button 
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-50 p-2 bg-black/60 text-white rounded-full hover:bg-black/80 transition-colors cursor-pointer"
              aria-label="Close image viewer"
            >
              <X className="w-6 h-6" />
            </button>
            {selectedImage && (
              <div className="relative w-full h-[85vh] flex flex-col items-center justify-center">
                <div className="relative w-full h-full">
                  <Image
                    src={selectedImage.src}
                    alt={selectedImage.alt}
                    fill
                    className="object-contain"
                    quality={100}
                  />
                </div>
                <div className="mt-2 px-4 py-2 bg-black/70 rounded-full text-white font-sans text-xs sm:text-sm max-w-lg text-center backdrop-blur-sm">
                  {selectedImage.alt}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}
