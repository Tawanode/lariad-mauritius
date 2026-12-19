import Link from "next/link";

export default function FinalCTA() {

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="bg-[#263E32] py-16 md:py-24 lg:py-28 border-b border-[#E6D4B7]/15"
    >
      <div className="max-w-[760px] mx-auto px-6 text-center">
        <h2
          id="final-cta-heading"
          className="font-display text-[36px] sm:text-[48px] lg:text-[56px] text-[#F8F5EE] font-normal leading-[1.1] tracking-[-0.01em] mb-5"
        >
          Your Tahitian Escape Awaits
        </h2>
        <p className="font-button text-[15px] sm:text-base text-[#F8F5EE]/85 font-normal leading-[1.7] max-w-xl mx-auto mb-9">
          Choose your self-catering apartment in Fa&apos;a&apos;ā and plan a restful stay just 500 metres from Tahiti-Faa&apos;a International Airport.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 max-w-[280px] sm:max-w-none mx-auto">
          <Link
            href="/contact#enquiry-form"
            className="inline-flex items-center justify-center bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
          >
            Enquire About Your Stay
          </Link>

          <Link
            href="/contact"
            className="border border-[#E6D4B7]/70 hover:border-[#E6D4B7] text-[#F8F5EE] hover:bg-[#F8F5EE]/10 rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-medium uppercase tracking-[0.14em] transition-colors duration-300 inline-flex items-center justify-center w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
          >
            Contact Our Property
          </Link>
        </div>
      </div>
    </section>
  );
}
