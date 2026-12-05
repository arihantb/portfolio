/** @type {import("tailwindcss").Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#000000",
        fg: "#ffffff",
        dim: "#a8a8a8",
        faint: "#5f574f",
        ghost: "#1f1f1f",
        // PICO-8 palette, used sparingly as accents.
        pico: {
          navy: "#1d2b53",
          plum: "#7e2553",
          forest: "#008751",
          brown: "#ab5236",
          grey: "#c2c3c7",
          red: "#ff004d",
          orange: "#ffa300",
          yellow: "#ffec27",
          green: "#00e436",
          blue: "#29adff",
          lavender: "#83769c",
          pink: "#ff77a8",
          peach: "#ffccaa",
        },
      },
      fontFamily: {
        // 8-bit display face (monospaced) for the name and window titles.
        pixel: ['"Press Start 2P"', "monospace"],
        // Pixel monospace for everything else, self-hosted from /public/fonts.
        mono: ['"Departure Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
