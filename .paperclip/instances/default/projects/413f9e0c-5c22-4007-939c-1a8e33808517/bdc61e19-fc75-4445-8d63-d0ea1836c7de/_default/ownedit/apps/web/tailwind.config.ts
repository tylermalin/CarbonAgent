import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fff0f7",
          100: "#ffe0ef",
          200: "#ffb3d7",
          300: "#ff7ab8",
          400: "#f53e97",
          500: "#e91e8c",
          600: "#c4156f",
          700: "#9c1056",
          800: "#780d40",
          900: "#55092c",
          950: "#33051a",
        },
        sage: {
          100: "#eef3f1",
          200: "#d4e3de",
          300: "#a9c6bd",
          400: "#7ba699",
          500: "#5a8a7e",
          600: "#426e64",
        },
        floral: {
          100: "#faeae8",
          200: "#f3ccc9",
          300: "#e49c96",
          400: "#cf6b64",
          500: "#b84840",
          600: "#8f3530",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
