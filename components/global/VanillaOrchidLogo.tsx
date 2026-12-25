import type { SVGProps } from "react";

export function VanillaOrchidLogo({
  className,
  strokeWidth = 1.65,
  ...props
}: SVGProps<SVGSVGElement> & { strokeWidth?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M12 10.5C10.3 8.2 10.2 4.8 12 2.2C13.8 4.8 13.7 8.2 12 10.5Z" />
      <path d="M11.2 11.4C8.4 11.6 5.2 10.7 2.8 8.4C5.8 7.5 8.9 8.6 11.2 11.4Z" />
      <path d="M12.8 11.4C15.6 11.6 18.8 10.7 21.2 8.4C18.2 7.5 15.1 8.6 12.8 11.4Z" />
      <path d="M11.1 13.1C9.8 15.8 7.8 18.2 5.2 19.6C5.8 16.5 7.9 14.2 11.1 13.1Z" />
      <path d="M12.9 13.1C14.2 15.8 16.2 18.2 18.8 19.6C18.2 16.5 16.1 14.2 12.9 13.1Z" />
      <path d="M12 11.8C10.2 13.4 9.7 16.4 10.6 18.6C11.1 19.8 11.6 20.6 12 21.4C12.4 20.6 12.9 19.8 13.4 18.6C14.3 16.4 13.8 13.4 12 11.8Z" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}