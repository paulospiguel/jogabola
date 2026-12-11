import {
  Bebas_Neue,
  Concert_One,
  Exo_2,
  Fira_Sans,
  Inter,
  Sora,
} from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const fontBody = Fira_Sans({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-body",
});
const consertOne = Concert_One({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-concert-one",
});
const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-fire-sans",
});

const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-bebas-neue",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-sora",
});

const exo2 = Exo_2({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-exo2",
});

export const fonts = [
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
