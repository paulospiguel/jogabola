import localFont from "next/font/local";

const inter = localFont({
  src: "../../../styles/fonts/inter/Inter.ttf",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});
const fontBody = localFont({
  src: "../../../styles/fonts/firasans/FiraSans-Regular.ttf",
  weight: "400",
  variable: "--font-body",
  display: "swap",
});
const consertOne = localFont({
  src: "../../../styles/fonts/concertone/ConcertOne-Regular.ttf",
  weight: "400",
  variable: "--font-concert-one",
  display: "swap",
});
const firaSans = localFont({
  src: "../../../styles/fonts/firasans/FiraSans-Regular.ttf",
  weight: "400",
  variable: "--font-fire-sans",
  display: "swap",
});

export const fonts = [consertOne, inter, fontBody, firaSans]
  .map(font => font.variable)
  .join(" ");
