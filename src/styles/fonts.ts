import localFont from "next/font/local";

const inter = localFont({
  src: "./fonts/inter/Inter.ttf",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});
const fontBody = localFont({
  src: "./fonts/firasans/FiraSans-Regular.ttf",
  weight: "400",
  variable: "--font-body",
  display: "swap",
});
const consertOne = localFont({
  src: "./fonts/concertone/ConcertOne-Regular.ttf",
  weight: "400",
  variable: "--font-concert-one",
  display: "swap",
});
const firaSans = localFont({
  src: "./fonts/firasans/FiraSans-Regular.ttf",
  weight: "400",
  variable: "--font-fire-sans",
  display: "swap",
});

const bebasNeue = localFont({
  src: "./fonts/bebasneue/BebasNeue-Regular.ttf",
  weight: "400",
  variable: "--font-bebas-neue",
  display: "swap",
});

const sora = localFont({
  src: "./fonts/sora/Sora.ttf",
  weight: "700 800",
  variable: "--font-sora",
  display: "swap",
});

const exo2 = localFont({
  src: [
    { path: "./fonts/exo2/Exo2.ttf", weight: "500 900", style: "normal" },
    {
      path: "./fonts/exo2/Exo2-Italic.ttf",
      weight: "500 900",
      style: "italic",
    },
  ],
  variable: "--font-exo2",
  display: "swap",
});

const barlowCondensed = localFont({
  src: "./fonts/barlow-condensed/barlow-condensed.woff2",
  weight: "700",
  variable: "--font-barlow-condensed",
  display: "swap",
  preload: false,
});

const manrope = localFont({
  src: "./fonts/manrope/manrope.woff2",
  weight: "200 800",
  variable: "--font-manrope",
  display: "swap",
  preload: false,
});

export const fonts = [
  barlowCondensed,
  manrope,
  consertOne,
  inter,
  fontBody,
  firaSans,
  bebasNeue,
  sora,
  exo2,
]
  .map(font => font.variable)
  .join(" ");
