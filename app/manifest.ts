import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "کافه رویال | Royal Coffee",
    short_name: "کافه رویال",
    description: "سفارش آنلاین قهوه تخصصی، دسرهای دست‌ساز و رزرو میز در کافه رویال",
    start_url: "/",
    display: "standalone",
    background_color: "#160D08",
    theme_color: "#160D08",
    lang: "fa",
    dir: "rtl",
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
