import type { SVGProps } from "react";

const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
type P = SVGProps<SVGSVGElement>;
const mk = (d: React.ReactNode) => function Icon(p: P) { return <svg {...base} width={20} height={20} {...p}>{d}</svg>; };

export const IconHeart = mk(<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z" />);
export const IconCart = mk(<><path d="M3 4h2l2.4 11h10.4L20 8H6.2" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="17" cy="19.5" r="1.4" /></>);
export const IconUser = mk(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></>);
export const IconMenu = mk(<path d="M4 7h16M4 12h16M4 17h16" />);
export const IconClose = mk(<path d="M6 6l12 12M18 6L6 18" />);
export const IconSearch = mk(<><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>);
export const IconPin = mk(<><path d="M12 21s-7-6.4-7-11.5A7 7 0 0 1 19 9.5C19 14.6 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>);
export const IconPhone = mk(<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" />);
export const IconClock = mk(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);
export const IconMail = mk(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>);
export const IconShield = mk(<><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z" /><path d="M8.500 12l2.500 2.500 4.500-5" /></>);
export const IconBill = mk(<><path d="M7 3h10v18l-2.500-1.500L12 21l-2.500-1.500L7 21z" /><path d="M10 8h4M10 12h4" /></>);
export const IconTrend = mk(<><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>);
export const IconGem = mk(<><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18" /></>);
export const IconSpark = mk(<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z" />);
export const IconUsers = mk(<><circle cx="9" cy="8" r="3.200" /><circle cx="17" cy="9" r="2.500" /><path d="M3 20c0-3.300 2.700-6 6-6s6 2.700 6 6M15 14.500c3 0 6 1.800 6 5" /></>);
export const IconCheck = mk(<path d="M5 12.500l4.500 4.500L19 7.500" />);
export const IconTrash = mk(<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>);
export const IconChevron = mk(<path d="M9 6l6 6-6 6" />);
export const IconWhatsApp = (p: P) => (
  <svg viewBox="0 0 24 24" width={20} height={20} fill="currentColor" aria-hidden {...p}>
    <path d="M12.04 2a9.9 9.9 0 0 0-8.4 15.1L2 22l5-1.600A9.900 9.900 0 1 0 12.040 2zm0 1.800a8.100 8.100 0 1 1-4.200 15l-.3-.2-2.900.9.9-2.800-.2-.3A8.100 8.100 0 0 1 12.040 3.800zM8.600 7.500c-.2 0-.5.100-.7.300-.2.300-.9.900-.9 2.200s.9 2.500 1 2.700c.1.200 1.800 2.900 4.500 3.900 2.200.9 2.700.7 3.100.6.500-.1 1.500-.6 1.700-1.200.2-.6.200-1.100.1-1.200-.1-.1-.2-.2-.5-.3l-1.600-.8c-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100-.3-.1-1.100-.4-2-1.200-.7-.7-1.200-1.500-1.300-1.800-.1-.2 0-.4.100-.5l.4-.5.2-.4c.1-.2 0-.3 0-.5l-.7-1.700c-.2-.4-.4-.4-.6-.4z" />
  </svg>
);
export const IconStar = (p: P & { filled?: boolean }) => {
  const { filled, ...r } = p;
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden {...r}>
      <path d="M12 3l2.600 5.600 6.100.600-4.600 4.100 1.300 6-5.400-3.100-5.400 3.100 1.300-6L3.300 9.200l6.100-.6z" />
    </svg>
  );
};
