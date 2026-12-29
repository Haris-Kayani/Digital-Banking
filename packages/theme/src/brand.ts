/**
 * Single source of truth for brand identity, palette, typography, spacing, and radii.
 * Update this file to rebrand or adjust visual tokens across the mobile app and Tailwind config.
 */
export const brand = {
  identity: {
    appName: "UBank Digital",
    wordmark: "UBank",
    tagline: "Modern Digital Banking for Pakistan",
    bankCode: "UMBK",
    countryCode: "PK",
    currencyCode: "PKR",
    supportEmail: "support@ubankdigital.pk",
  },
  colors: {
    // Core brand blues
    navy: "#084070",
    navyDark: "#042340",
    navyMid: "#0B518C",
    navySoft: "#E8F1F8",

    // Accent (strictly logo dot, verified badges, pot progress, incoming credits)
    lime: "#7AC143",
    limeSoft: "#EDF7E4",
    limeDark: "#5A962D",

    // Surfaces & neutrals
    canvas: "#F4F7FA",
    surface: "#FFFFFF",
    surfaceMuted: "#F8FAFC",
    border: "#E6EEF5",
    borderStrong: "#CBD8E6",

    // Text hierarchy
    textPrimary: "#0B1F33",
    textSecondary: "#4B6278",
    textMuted: "#7E93A8",
    textOnNavy: "#FFFFFF",
    textOnNavyMuted: "#B7D0E8",

    // Semantic feedback
    danger: "#D64545",
    dangerSoft: "#FDECEC",
    warning: "#D9822B",
    warningSoft: "#FEF4E8",
    infoSoft: "#EAF3FC",

    // Translucent overlays (for glass buttons on hero & modals)
    glassBg: "rgba(255, 255, 255, 0.14)",
    glassBorder: "rgba(255, 255, 255, 0.24)",
    heroSheen: "rgba(255, 255, 255, 0.08)",
    backdrop: "rgba(4, 35, 64, 0.52)",
  },
  gradients: {
    hero: ["#084070", "#042340"] as const,
  },
  typography: {
    fontFamily: {
      regular: "PlusJakartaSans_400Regular",
      medium: "PlusJakartaSans_500Medium",
      semibold: "PlusJakartaSans_600SemiBold",
      bold: "PlusJakartaSans_700Bold",
      extrabold: "PlusJakartaSans_800ExtraBold",
    },
  },
  radii: {
    sm: 10,
    md: 16,
    lg: 22,
    xl: 28,
    pill: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
} as const;

export type Brand = typeof brand;
