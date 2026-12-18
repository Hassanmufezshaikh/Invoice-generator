import { OG_SIZE, ogImage } from "@/lib/ogImage";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME}: ${SITE_TAGLINE}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ eyebrow: "Free AI invoice generator", title: SITE_TAGLINE, footer: "for freelancers and small businesses" });
}
