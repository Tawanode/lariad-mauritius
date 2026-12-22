import {
  getPublishedBrandSettings,
  getPublishedProperties,
} from "@/lib/repositories";
import { getPublicSiteOrigin } from "@/lib/public-url";

export const revalidate = 3600;

/**
 * Dynamic, CMS-backed bilingual `llms.txt` (Markdown-compatible plain text).
 * Contains strictly published public facts — never customer records,
 * reservations, credentials, prices, availability, or private endpoints.
 */
export async function GET(): Promise<Response> {
  const origin = getPublicSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, {
    allowLocalDev: false,
  });

  const [{ properties }, brand] = await Promise.all([
    getPublishedProperties(),
    getPublishedBrandSettings(),
  ]);

  const primary = properties[0] ?? null;
  const businessName = primary?.legalName ?? brand.siteName ?? "L'Escale Vanille";
  const addressParts = primary
    ? [
        primary.addressLine,
        [primary.postalCode, primary.city].filter(Boolean).join(" "),
        primary.region,
      ].filter(Boolean)
    : ["2 Aroa Aline", "98702 Faa'a", "Tahiti, French Polynesia"];

  const lines: string[] = [
    `# ${businessName}`,
    "",
    `> ${
      primary?.shortDescription ??
      brand.tagline ??
      "Self-catering holiday apartments in Fa'a'ā, Tahiti, French Polynesia."
    }`,
    "",
    "## Verified Business Information",
    `- Name: ${businessName}`,
    `- Location: ${addressParts.join(", ")}`,
    ...(primary?.phone ? [`- Telephone: ${primary.phone}`] : []),
    ...(primary?.whatsAppUrl ? [`- WhatsApp: ${primary.whatsAppUrl}`] : []),
    ...(brand.languagesLabel ? [`- Languages: ${brand.languagesLabel}`] : []),
    ...(primary?.googleMapsUrl ? [`- Map: ${primary.googleMapsUrl}`] : []),
    `- Sitemap: ${origin}/sitemap.xml`,
    `- Booking (EN): ${origin}/booking`,
    `- Booking (FR): ${origin}/fr/booking`,
    "",
    "## Properties & Apartments",
  ];

  for (const prop of properties) {
    lines.push(
      `### ${prop.name}`,
      `- EN: ${origin}/properties/${prop.slug}`,
      `- FR: ${origin}/fr/properties/${prop.slug}`
    );
    if (prop.shortDescription) {
      lines.push(`- Summary: ${prop.shortDescription}`);
    }
    for (const room of prop.rooms) {
      const specs = [
        `up to ${room.maxGuests} guests`,
        typeof room.bedroomCount === "number" && room.bedroomCount > 0
          ? `${room.bedroomCount} bedroom${room.bedroomCount === 1 ? "" : "s"}`
          : null,
        typeof room.bathroomCount === "number" && room.bathroomCount > 0
          ? `${room.bathroomCount} bathroom${room.bathroomCount === 1 ? "" : "s"}`
          : null,
        room.bedConfiguration ? room.bedConfiguration : null,
      ]
        .filter(Boolean)
        .join(", ");

      lines.push(
        `- **${room.name}** (${specs}): ${origin}/properties/${prop.slug}/rooms/${room.slug} | FR: ${origin}/fr/properties/${prop.slug}/rooms/${room.slug}`
      );
    }
    lines.push("");
  }

  lines.push(
    "## Public Pages (English)",
    `- [Home](${origin}/)`,
    `- [Our Properties](${origin}/properties)`,
    `- [Rooms & Accommodation](${origin}/rooms)`,
    `- [Island Experiences](${origin}/experiences)`,
    `- [Gallery](${origin}/gallery)`,
    `- [About](${origin}/about)`,
    `- [Contact & Reservations](${origin}/contact)`
  );

  for (const prop of properties) {
    lines.push(
      `- [${prop.name}](${origin}/properties/${prop.slug})`,
      `- [${prop.name} — Rooms](${origin}/properties/${prop.slug}/rooms)`
    );
    for (const room of prop.rooms) {
      lines.push(
        `- [${room.name}](${origin}/properties/${prop.slug}/rooms/${room.slug})`
      );
    }
  }

  lines.push(
    "",
    "## Pages publiques (Français)",
    `- [Accueil](${origin}/fr)`,
    `- [Nos Hébergements](${origin}/fr/properties)`,
    `- [Appartements](${origin}/fr/rooms)`,
    `- [Expériences](${origin}/fr/experiences)`,
    `- [Galerie](${origin}/fr/gallery)`,
    `- [À propos](${origin}/fr/about)`,
    `- [Contact et réservations](${origin}/fr/contact)`
  );

  for (const prop of properties) {
    lines.push(
      `- [${prop.name} (FR)](${origin}/fr/properties/${prop.slug})`,
      `- [${prop.name} — Appartements (FR)](${origin}/fr/properties/${prop.slug}/rooms)`
    );
    for (const room of prop.rooms) {
      lines.push(
        `- [${room.name} (FR)](${origin}/fr/properties/${prop.slug}/rooms/${room.slug})`
      );
    }
  }

  lines.push("");

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
