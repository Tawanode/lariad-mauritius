import { useId, type SVGProps } from "react";

export interface HibiscusLogoProps extends SVGProps<SVGSVGElement> {
  /**
   * Adapts subtle petal rim contrast and leaf visibility for dark vs. light surfaces
   * while preserving the exact same tropical hibiscus silhouette and brand palette.
   */
  variant?: "dark" | "light";
}

const PETAL_ANGLES = [0, 72, 144, 216, 288] as const;

export function HibiscusLogo({
  className,
  variant = "dark",
  ...props
}: HibiscusLogoProps) {
  const uid = useId().replace(/:/g, "");
  const petalGradId = `hibiscus-petal-${uid}`;
  const centerGradId = `hibiscus-center-${uid}`;
  const leafGradId = `hibiscus-leaf-${uid}`;

  const isLight = variant === "light";

  // Brand palette:
  // Warm sand petals: #E6D4B7 | Soft ivory highlights: #F8F5EE
  // Antique gold centre: #B69860 | Forest-green leaves: #263E32
  const petalEdgeStroke = isLight ? "#B69860" : "#C9B083";
  const petalEdgeOpacity = isLight ? 0.65 : 0.42;
  const leafFillStart = isLight ? "#263E32" : "#345746";
  const leafFillEnd = isLight ? "#1B2E24" : "#263E32";
  const leafRimStroke = isLight ? "#1B2E24" : "#E6D4B7";
  const leafRimOpacity = isLight ? 0.35 : 0.48;
  const stamenStemColor = isLight ? "#9A7D47" : "#F8F5EE";
  const antherFill = isLight ? "#B69860" : "#F8F5EE";
  const antherStroke = isLight ? "#7E6334" : "#B69860";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient
          id={petalGradId}
          x1="32"
          y1="5"
          x2="32"
          y2="33"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isLight ? "#F2E6D2" : "#F8F5EE"} />
          <stop offset="48%" stopColor="#E6D4B7" />
          <stop offset="86%" stopColor={isLight ? "#D2B78B" : "#CFAF7E"} />
          <stop offset="100%" stopColor="#B69860" />
        </linearGradient>

        <radialGradient
          id={centerGradId}
          cx="32"
          cy="32"
          r="9.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#8F713D" />
          <stop offset="55%" stopColor="#B69860" />
          <stop offset="100%" stopColor="#B69860" stopOpacity="0" />
        </radialGradient>

        <linearGradient
          id={leafGradId}
          x1="8"
          y1="42"
          x2="26"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={leafFillStart} />
          <stop offset="100%" stopColor={leafFillEnd} />
        </linearGradient>
      </defs>

      {/* Two botanical hibiscus leaves cradling the lower bloom */}
      <g>
        <path
          d="M25 40.5 C17.5 39.5 10.5 42 5.2 48.2 C11.8 53.4 19.8 51.6 26.8 45.2 Z"
          fill={`url(#${leafGradId})`}
          stroke={leafRimStroke}
          strokeOpacity={leafRimOpacity}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M23.5 43.2 C17.5 44.5 12.6 46 8 47.9"
          stroke="#E6D4B7"
          strokeOpacity={isLight ? 0.42 : 0.58}
          strokeWidth="0.85"
          strokeLinecap="round"
        />

        <path
          d="M39 40.5 C46.5 39.5 53.5 42 58.8 48.2 C52.2 53.4 44.2 51.6 37.2 45.2 Z"
          fill={`url(#${leafGradId})`}
          stroke={leafRimStroke}
          strokeOpacity={leafRimOpacity}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M40.5 43.2 C46.5 44.5 51.4 46 56 47.9"
          stroke="#E6D4B7"
          strokeOpacity={isLight ? 0.42 : 0.58}
          strokeWidth="0.85"
          strokeLinecap="round"
        />
      </g>

      {/* Five broad, rounded, slightly overlapping hibiscus petals */}
      <g>
        {PETAL_ANGLES.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 32 32)`}>
            <path
              d="M32 32 C24.6 28.4 17.2 20.8 19.2 12.4 C20.8 6.4 26.6 4.4 31.3 5.9 C31.8 6.1 32.2 6.1 32.7 5.9 C37.4 4.4 43.2 6.4 44.8 12.4 C46.8 20.8 39.4 28.4 32 32 Z"
              fill={`url(#${petalGradId})`}
              stroke={petalEdgeStroke}
              strokeOpacity={petalEdgeOpacity}
              strokeWidth={isLight ? "1.05" : "0.85"}
              strokeLinejoin="round"
            />
            {/* Soft ivory highlight along the rounded outer petal edge */}
            <path
              d="M22.8 13.6 C24.2 9.4 28.1 8 32 8.9 C35.9 8 39.8 9.4 41.2 13.6"
              fill="none"
              stroke="#F8F5EE"
              strokeOpacity={isLight ? 0.55 : 0.72}
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            {/* Restrained antique-gold petal veins radiating from the throat */}
            <path
              d="M32 29.8 C30.4 24.4 28.8 20.4 27.2 17.4 M32 29.8 L32 16.4 M32 29.8 C33.6 24.4 35.2 20.4 36.8 17.4"
              fill="none"
              stroke="#B69860"
              strokeOpacity={isLight ? 0.45 : 0.36}
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>

      {/* Deep antique gold floral throat */}
      <circle cx="32" cy="32" r="8.6" fill={`url(#${centerGradId})`} />
      <circle cx="32" cy="32" r="3.4" fill="#9A7B45" fillOpacity="0.85" />

      {/* Distinctive protruding hibiscus stamen column & pollen anthers */}
      <g>
        <path
          d="M32 32 C34.4 26.8 37.6 21.8 41.6 16.4"
          stroke="#B69860"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M32 32 C34.4 26.8 37.6 21.8 41.6 16.4"
          stroke={stamenStemColor}
          strokeOpacity="0.85"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
        {/* Golden pollen anthers clustered along the upper stamen column */}
        <circle cx="37.2" cy="22.8" r="1.35" fill={antherFill} stroke={antherStroke} strokeWidth="0.6" />
        <circle cx="40.6" cy="22.0" r="1.35" fill={antherFill} stroke={antherStroke} strokeWidth="0.6" />
        <circle cx="38.5" cy="19.6" r="1.3" fill={antherFill} stroke={antherStroke} strokeWidth="0.6" />
        <circle cx="42.1" cy="19.3" r="1.3" fill={antherFill} stroke={antherStroke} strokeWidth="0.6" />
        {/* 5-lobed hibiscus stigma tip */}
        <circle cx="41.8" cy="15.8" r="1.9" fill="#B69860" />
        <circle cx="41.8" cy="15.8" r="0.9" fill="#F8F5EE" />
      </g>
    </svg>
  );
}
