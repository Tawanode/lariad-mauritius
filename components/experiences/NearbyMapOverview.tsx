"use client";

import { useState } from "react";
import { MapPin, ExternalLink, Clock, Map as MapIcon } from "lucide-react";
import { experiences, propertyDetails } from "@/data/content";
import { cn } from "@/lib/utils";

const MAP_QUERIES: Record<string, string> = {
  property: "2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia",
  "tahiti-faa-a-airport": "Tahiti-Faa'a International Airport, French Polynesia",
  "papeete-town-center": "Papeete Town Center, Tahiti, French Polynesia",
  "marche-de-papeete": "Marché de Papeete, Tahiti, French Polynesia",
  "vaima-shopping-center": "Centre Vaima, Papeete, Tahiti, French Polynesia",
  "point-venus": "Pointe Vénus, Mahina, Tahiti, French Polynesia",
  "fautaua-waterfall": "Cascade de Fautaua, Tahiti, French Polynesia",
};

export default function NearbyMapOverview() {
  const [selectedId, setSelectedId] = useState<string>("property");
  const [mapLoaded, setMapLoaded] = useState(false);

  const selectedDestination = experiences.find((e) => e.id === selectedId);
  const queryLabel =
    selectedId === "property"
      ? propertyDetails.name
      : selectedDestination?.title ?? propertyDetails.name;
  const mapQuery = MAP_QUERIES[selectedId] ?? MAP_QUERIES.property;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery
  )}&t=&z=${selectedId === "property" || selectedId === "tahiti-faa-a-airport" ? 15 : 13}&ie=UTF8&iwloc=&output=embed`;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapQuery
  )}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
      {/* Left: Structured Destination List (~40%) */}
      <div className="lg:col-span-5 flex flex-col bg-white border border-[#E6D4B7]/70 rounded-[6px] divide-y divide-[#E6D4B7]/60 overflow-hidden">
        {/* Property Base Row */}
        <button
          type="button"
          onClick={() => setSelectedId("property")}
          aria-pressed={selectedId === "property"}
          className={cn(
            "w-full text-left px-5 py-4 flex items-center justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#263E32]",
            selectedId === "property"
              ? "bg-[#263E32] text-[#F8F5EE]"
              : "bg-white hover:bg-[#F8F5EE] text-[#232923]"
          )}
        >
          <div className="min-w-0">
            <span className="flex items-center gap-1.5 font-button text-[11px] uppercase tracking-[0.14em] opacity-85">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Your Base
            </span>
            <span className="block font-display text-xl leading-snug mt-0.5 truncate">
              L&apos;Escale Vanille
            </span>
            <span className="block font-button text-xs opacity-80 truncate">
              {propertyDetails.shortAddress}
            </span>
          </div>
          <span
            className={cn(
              "font-button text-xs font-medium shrink-0 px-2.5 py-1 rounded-[4px]",
              selectedId === "property"
                ? "bg-[#E6D4B7] text-[#263E32]"
                : "bg-[#F8F5EE] text-[#263E32]"
            )}
          >
            Base
          </span>
        </button>

        {/* Nearby Landmarks from Authoritative data/content.ts */}
        {experiences.map((item) => {
          const isSelected = selectedId === item.id;
          return (
            <div
              key={item.id}
              className={cn(
                "flex items-center justify-between gap-2 px-5 py-3.5 transition-colors",
                isSelected ? "bg-[#F8F5EE]" : "bg-white hover:bg-[#F8F5EE]/60"
              )}
            >
              <button
                type="button"
                onClick={() => setSelectedId(item.id)}
                aria-pressed={isSelected}
                className="flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs min-w-0"
              >
                <span className="block font-button text-sm font-medium text-[#232923] leading-snug">
                  {item.title}
                </span>
                <span className="inline-flex items-center gap-1.5 font-button text-xs text-[#62685F] mt-0.5">
                  <Clock
                    className="w-3 h-3 text-[#263E32] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item.distance}</span>
                </span>
              </button>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  MAP_QUERIES[item.id] ?? item.title
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open directions to ${item.title} in Google Maps`}
                className={cn(
                  "p-2 rounded-[4px] shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]",
                  isSelected
                    ? "text-[#263E32] bg-[#E6D4B7]/50 hover:bg-[#E6D4B7]"
                    : "text-[#62685F] hover:text-[#263E32] hover:bg-[#E6D4B7]/35"
                )}
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          );
        })}
      </div>

      {/* Right: Click-to-Load Interactive Map Panel (~60%) */}
      <div className="lg:col-span-7 flex flex-col bg-white border border-[#E6D4B7]/70 rounded-[6px] overflow-hidden min-h-[340px] lg:min-h-[440px]">
        {mapLoaded ? (
          <div className="flex flex-col flex-1">
            <div className="px-5 py-3 bg-[#F8F5EE] border-b border-[#E6D4B7]/60 flex flex-wrap items-center justify-between gap-2">
              <p className="font-button text-xs text-[#232923] font-medium">
                Showing: <span className="text-[#263E32]">{queryLabel}</span>
              </p>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-button text-xs font-medium text-[#263E32] hover:underline inline-flex items-center gap-1"
              >
                Open in Google Maps
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
            <iframe
              key={mapEmbedUrl}
              src={mapEmbedUrl}
              className="w-full flex-1 min-h-[320px]"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title={`Interactive map showing ${queryLabel}`}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 sm:p-10 bg-[#F8F5EE]/65">
            <div className="w-12 h-12 rounded-full bg-white border border-[#E6D4B7]/75 flex items-center justify-center mb-4">
              <MapIcon
                className="w-5 h-5 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </div>
            <p className="font-button text-[11px] uppercase tracking-[0.2em] text-[#263E32] font-medium mb-2">
              Selected Location
            </p>
            <h3 className="font-display text-2xl sm:text-3xl text-[#232923] font-normal mb-2">
              {queryLabel}
            </h3>
            <p className="font-button text-sm text-[#62685F] max-w-md leading-relaxed mb-6">
              {selectedId === "property"
                ? `${propertyDetails.shortAddress}. Load the interactive map below to explore nearby routes, or open directions directly in Google Maps.`
                : `${selectedDestination?.distance ?? ""} from L'Escale Vanille. Load the interactive map below to view location context, or open directions in Google Maps.`}
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setMapLoaded(true)}
                className="w-full sm:w-auto bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] rounded-[4px] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
              >
                Load Interactive Map
              </button>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto border border-[#263E32]/40 hover:border-[#263E32] text-[#263E32] bg-white hover:bg-[#E6D4B7]/25 rounded-[4px] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
              >
                Get Directions
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
            <p className="font-button text-[11px] text-[#62685F] mt-4">
              Distances are approximate estimates; map tiles load only on request.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
