import type { Config } from "tailwindcss";

/**
 * Preflight dimatikan: identitas visual KitabResbob v5.4.4 memakai reset CSS sendiri
 * (src/app/legacy.css). Tailwind dipakai untuk utilitas tata letak di komponen React.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        brand: "var(--brand)",
        "text-2": "var(--text-2)",
        "text-3": "var(--text-3)",
      },
    },
  },
  plugins: [],
};

export default config;
