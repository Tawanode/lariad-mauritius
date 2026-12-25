import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";
import { HibiscusLogo } from "@/components/global/HibiscusLogo";

export default function NotFound() {
  return (
    <main className="min-h-[78vh] w-full bg-[#F8F5EE] flex items-center justify-center px-5 sm:px-8 py-24">
      <div className="max-w-xl w-full text-center space-y-6 rounded-[6px] border border-[#E6D4B7] bg-white px-6 sm:px-10 py-12 sm:py-14 shadow-sm">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-full bg-[#263E32] text-[#F8F5EE] flex items-center justify-center">
            <HibiscusLogo variant="dark" className="w-9 h-9" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium">
            <span translate="no" className="notranslate">
              L&apos;Escale Vanille
            </span>{" "}
            · 404 — Page Not Found · Page Introuvable
          </p>
          <h1 className="font-display text-[36px] sm:text-[46px] text-[#232923] font-normal leading-[1.1]">
            We couldn&apos;t find this page
          </h1>
          <p className="font-button text-[15px] text-[#62685F] leading-[1.7] max-w-md mx-auto">
            The page you requested may have moved or is no longer available.
            <br />
            <span className="text-[13px] italic">
              La page demandée a peut-être été déplacée ou n&apos;est plus disponible.
            </span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/rooms"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#263E32] text-[#263E32] hover:bg-[#263E32] hover:text-[#F8F5EE] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>View Apartments</span>
          </Link>
        </div>

        <div className="pt-3 border-t border-[#E6D4B7]/65">
          <Link
            href="/fr"
            className="inline-flex items-center gap-1.5 font-button text-xs uppercase tracking-[0.14em] text-[#263E32] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retour à l&apos;accueil en français</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
