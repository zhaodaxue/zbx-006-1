/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        "2xl": "2rem",
      },
    },
    extend: {
      colors: {
        night: {
          950: "#061226",
          900: "#0B1D3A",
          800: "#122A52",
          700: "#1A3A6E",
          600: "#244B8C",
          500: "#2F5FAB",
        },
        amber: {
          450: "#FFA94D",
          550: "#FF8C1A",
          650: "#E67300",
        },
        lamp: {
          warm: "#FFD166",
          glow: "#FFE8A3",
        },
        safe: {
          400: "#34E0A9",
          500: "#06D6A0",
          600: "#05B589",
        },
        danger: {
          400: "#F56B8E",
          500: "#EF476F",
          600: "#D63A5F",
        },
      },
      fontFamily: {
        sans: [
          "Noto Sans SC",
          "PingFang SC",
          "Microsoft YaHei",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "Noto Sans SC",
          "PingFang SC",
          "Microsoft YaHei",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 4px 24px -8px rgba(0, 0, 0, 0.4)",
        glow: "0 0 20px rgba(255, 209, 102, 0.35)",
        "amber-glow": "0 0 28px rgba(255, 140, 26, 0.45)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "night-fade":
          "linear-gradient(180deg, #0B1D3A 0%, #122A52 50%, #0B1D3A 100%)",
        "amber-alert":
          "linear-gradient(90deg, #FF8C1A 0%, #FFA94D 50%, #FF8C1A 100%)",
      },
      keyframes: {
        "alert-scroll": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(-100%)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(40px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "warn-pulse": {
          "0%, 100%": {
            filter: "drop-shadow(0 0 4px rgba(255,140,26,0.5)",
            strokeWidth: "2px",
          },
          "50%": {
            filter: "drop-shadow(0 0 14px rgba(255,255,255,0.9)",
            strokeWidth: "3.5px",
          },
        },
      },
      animation: {
        "alert-scroll": "alert-scroll 25s linear infinite",
        "pulse-soft": "pulse-soft 2.2s ease-in-out infinite",
        fadeInUp: "fadeInUp 0.5s ease-out both",
        fadeIn: "fadeIn 0.25s ease-out both",
        slideInRight: "slideInRight 0.35s cubic-bezier(0.4, 0, 0.2, 1) both",
        "warn-pulse": "warn-pulse 0.5s ease-in-out",
      },
    },
  },
  plugins: [],
};
