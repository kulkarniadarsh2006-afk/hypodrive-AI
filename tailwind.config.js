/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#10243A",
          primary: "#10243A",
          secondary: "#173B57",
          light: "#224E70",
        },
        cyan: {
          brand: "#20C7C9",
          dark: "#16A2A4",
          soft: "#E7F9F9",
        },
        surface: {
          bg: "#F4F7FA",
          card: "#FFFFFF",
          muted: "#EDF2F7",
        },
        status: {
          success: "#16A77A",
          "success-soft": "#E8F8F2",
          warning: "#F2A93B",
          "warning-soft": "#FEF5E7",
          danger: "#E34B54",
          "danger-soft": "#FDECEE",
        },
      },
      fontFamily: {
        sans: ["Inter", "Geist", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(16, 36, 58, 0.05), 0 6px 20px rgba(16, 36, 58, 0.04)",
        "card-hover": "0 4px 12px rgba(16, 36, 58, 0.08), 0 12px 28px rgba(16, 36, 58, 0.06)",
        glow: "0 0 0 3px rgba(32, 199, 201, 0.18)",
      },
      borderRadius: {
        xl2: "1rem",
        xl3: "1.25rem",
      },
    },
  },
  plugins: [],
};
