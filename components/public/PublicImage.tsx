import type { ComponentProps } from "react";
import manifest from "@/data/public-image-variants.json";

type Props = ComponentProps<"img"> & { src: string; alt: string };

export function PublicImage({ src, alt, sizes = "(max-width: 768px) 100vw, 50vw", ...props }: Props) {
  const variant = Object.hasOwn(manifest, src) ? manifest[src as keyof typeof manifest] : undefined;
  // CMS uploads retain their original URLs. Only advertise variants that exist.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...variant} {...props} src={src} alt={alt} sizes={variant ? sizes : undefined} />
  );
}
