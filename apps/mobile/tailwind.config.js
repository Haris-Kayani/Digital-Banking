const path = require("path");
const fs = require("fs");

// Extract colors and font families directly from the single source of truth: packages/theme/src/brand.ts
const brandFile = fs.readFileSync(
  path.resolve(__dirname, "../../packages/theme/src/brand.ts"),
  "utf8",
);

function extractColorMap(source) {
  const colorsBlockMatch = source.match(/colors:\s*\{([\s\S]*?)\n\s*\},/);
  const map = {};
  if (!colorsBlockMatch) return map;
  const lineRegex = /([a-zA-Z0-9_]+):\s*"([^"]+)"/g;
  let m;
  while ((m = lineRegex.exec(colorsBlockMatch[1])) !== null) {
    map[m[1]] = m[2];
  }
  return map;
}

const brandColors = extractColorMap(brandFile);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: brandColors,
      },
      fontFamily: {
        sans: ["PlusJakartaSans_400Regular", "System"],
        "jakarta-regular": ["PlusJakartaSans_400Regular", "System"],
        "jakarta-medium": ["PlusJakartaSans_500Medium", "System"],
        "jakarta-semibold": ["PlusJakartaSans_600SemiBold", "System"],
        "jakarta-bold": ["PlusJakartaSans_700Bold", "System"],
        "jakarta-extrabold": ["PlusJakartaSans_800ExtraBold", "System"],
      },
    },
  },
  plugins: [],
};
