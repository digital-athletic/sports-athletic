// Material 3 color roles, see https://m3.material.io/styles/color/roles
type ColorRole =
  | "primary"
  | "onPrimary"
  | "primaryContainer"
  | "onPrimaryContainer"
  | "primaryFixed"
  | "primaryFixedDim"
  | "onPrimaryFixed"
  | "onPrimaryFixedVariant"
  | "secondary"
  | "onSecondary"
  | "secondaryContainer"
  | "onSecondaryContainer"
  | "secondaryFixed"
  | "secondaryFixedDim"
  | "onSecondaryFixed"
  | "onSecondaryFixedVariant"
  | "tertiary"
  | "onTertiary"
  | "tertiaryContainer"
  | "onTertiaryContainer"
  | "tertiaryFixed"
  | "tertiaryFixedDim"
  | "onTertiaryFixed"
  | "onTertiaryFixedVariant"
  | "error"
  | "onError"
  | "errorContainer"
  | "onErrorContainer"
  | "surface"
  | "surfaceDim"
  | "surfaceBright"
  | "surfaceContainerLowest"
  | "surfaceContainerLow"
  | "surfaceContainer"
  | "surfaceContainerHigh"
  | "surfaceContainerHighest"
  | "onSurface"
  | "onSurfaceVariant"
  | "outline"
  | "outlineVariant"
  | "inverseSurface"
  | "inverseOnSurface"
  | "inversePrimary"
  | "scrim"
  | "shadow"
  // Custom colors, see https://m3.material.io/styles/color/advanced/define-new-colors
  | "success"
  | "onSuccess"
  | "successContainer"
  | "onSuccessContainer"
  | "warning"
  | "onWarning"
  | "warningContainer"
  | "onWarningContainer"
  | "info"
  | "onInfo"
  | "infoContainer"
  | "onInfoContainer"
  | "mutedRed"
  | "onMutedRed"
  | "mutedRedContainer"
  | "onMutedRedContainer"
  // Brand red for fills, borders and icons; the container is #C71B1B in both schemes
  | "brand"
  | "onBrand"
  | "brandContainer"
  | "onBrandContainer"
  // Chart series in order, generic so any chart can use them
  | "chart1"
  | "onChart1"
  | "chart1Container"
  | "onChart1Container"
  | "chart2"
  | "onChart2"
  | "chart2Container"
  | "onChart2Container"
  | "chart3"
  | "onChart3"
  | "chart3Container"
  | "onChart3Container"
  | "chart4"
  | "onChart4"
  | "chart4Container"
  | "onChart4Container"
  | "chart5"
  | "onChart5"
  | "chart5Container"
  | "onChart5Container";

type ColorRoles = Record<ColorRole, string>;

// Reuses the existing app colors; roles without one come from the
// Material Theme Builder export (seed #C71B1B, color match).
const lightRoles: ColorRoles = {
  primary: "#C71B1B",
  onPrimary: "#FFF",
  primaryContainer: "#FDF1F1",
  onPrimaryContainer: "#8F1010",
  primaryFixed: "#FFDAD5",
  primaryFixedDim: "#FFB4AA",
  onPrimaryFixed: "#410002",
  onPrimaryFixedVariant: "#930009",

  secondary: "#2ebcb8",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#2EBCB8",
  onSecondaryContainer: "#004645",
  secondaryFixed: "#77F6F2",
  secondaryFixedDim: "#56D9D5",
  onSecondaryFixed: "#00201F",
  onSecondaryFixedVariant: "#00504E",

  tertiary: "#6F4400",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#905900",
  onTertiaryContainer: "#FFDEBC",
  tertiaryFixed: "#FFDDB9",
  tertiaryFixedDim: "#FFB963",
  onTertiaryFixed: "#2B1700",
  onTertiaryFixedVariant: "#663E00",

  error: "#D70015",
  onError: "#FFF",
  errorContainer: "#D70015",
  onErrorContainer: "#FFE6E3",

  surface: "#FFF",
  surfaceDim: "#F2D3CF",
  surfaceBright: "#FFF8F7",
  surfaceContainerLowest: "#FFF",
  surfaceContainerLow: "#FAFAFA",
  surfaceContainer: "#F2F2F2",
  surfaceContainerHigh: "#E8E8E8",
  surfaceContainerHighest: "#FBDBD7",
  onSurface: "#333333",
  onSurfaceVariant: "#555555",
  outline: "#AAAAAA",
  outlineVariant: "#E8E8E8",

  inverseSurface: "#333333",
  inverseOnSurface: "#FFF",
  inversePrimary: "#FFB4AA",
  scrim: "#000000",
  shadow: "#000000",

  // Theme Builder custom colors (sources #34C759, #FF9500, #007AFF, color match)
  success: "#006E28",
  onSuccess: "#FFFFFF",
  successContainer: "#34C759",
  onSuccessContainer: "#004D1A",
  warning: "#8C5000",
  onWarning: "#FFFFFF",
  warningContainer: "#FF9500",
  onWarningContainer: "#643700",
  info: "#0058BC",
  onInfo: "#FFFFFF",
  infoContainer: "#0070EB",
  onInfoContainer: "#FEFCFF",

  // Theme Builder custom color (source #E38D8D, color match)
  mutedRed: "#90494A",
  onMutedRed: "#FFFFFF",
  mutedRedContainer: "#E38D8D",
  onMutedRedContainer: "#642629",

  // Theme Builder custom color (source #C71B1B, color match, harmonize off)
  brand: "#9F000A",
  onBrand: "#FFFFFF",
  brandContainer: "#C71B1B",
  // White instead of the builder's #FFDBD7: 5.8:1 on #C71B1B instead of 4.5:1
  onBrandContainer: "#FFFFFF",

  // Theme Builder custom colors (sources #E6B800, #9B59B6, #6DC33F, #4791DE,
  // #F46E70, color match, harmonize off)
  chart1: "#745B00",
  onChart1: "#FFFFFF",
  chart1Container: "#E6B800",
  onChart1Container: "#5E4A00",
  chart2: "#80409B",
  onChart2: "#FFFFFF",
  chart2Container: "#9B59B6",
  onChart2Container: "#FFFBFF",
  chart3: "#2A6C00",
  onChart3: "#FFFFFF",
  chart3Container: "#6DC33F",
  onChart3Container: "#1C4C00",
  chart4: "#005EA2",
  onChart4: "#FFFFFF",
  chart4Container: "#2577C3",
  onChart4Container: "#FDFCFF",
  chart5: "#A8363B",
  onChart5: "#FFFFFF",
  chart5Container: "#F46E70",
  onChart5Container: "#680212",
};

// Material Theme Builder export (seed #C71B1B, color match), dark scheme
const darkRoles: ColorRoles = {
  primary: "#FFB4AA",
  onPrimary: "#690004",
  primaryContainer: "#C71B1B",
  onPrimaryContainer: "#FFDBD7",
  primaryFixed: "#FFDAD5",
  primaryFixedDim: "#FFB4AA",
  onPrimaryFixed: "#410002",
  onPrimaryFixedVariant: "#930009",

  secondary: "#56D9D5",
  onSecondary: "#003736",
  secondaryContainer: "#2EBCB8",
  onSecondaryContainer: "#004645",
  secondaryFixed: "#77F6F2",
  secondaryFixedDim: "#56D9D5",
  onSecondaryFixed: "#00201F",
  onSecondaryFixedVariant: "#00504E",

  tertiary: "#FFB963",
  onTertiary: "#472A00",
  tertiaryContainer: "#905900",
  onTertiaryContainer: "#FFDEBC",
  tertiaryFixed: "#FFDDB9",
  tertiaryFixedDim: "#FFB963",
  onTertiaryFixed: "#2B1700",
  onTertiaryFixedVariant: "#663E00",

  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#D70015",
  onErrorContainer: "#FFE6E3",

  surface: "#1F0F0D",
  surfaceDim: "#1F0F0D",
  surfaceBright: "#483432",
  surfaceContainerLowest: "#190A09",
  surfaceContainerLow: "#281715",
  surfaceContainer: "#2C1B19",
  surfaceContainerHigh: "#382523",
  surfaceContainerHighest: "#43302E",
  onSurface: "#FBDBD7",
  onSurfaceVariant: "#E5BDB8",
  outline: "#AC8884",
  outlineVariant: "#5C403C",

  inverseSurface: "#FBDBD7",
  inverseOnSurface: "#3F2C29",
  inversePrimary: "#BD1115",
  scrim: "#000000",
  shadow: "#000000",

  // Theme Builder custom colors (sources #34C759, #FF9500, #007AFF, color match)
  success: "#56E472",
  onSuccess: "#003911",
  successContainer: "#34C759",
  onSuccessContainer: "#004D1A",
  warning: "#FFBD7F",
  onWarning: "#4B2800",
  warningContainer: "#FF9500",
  onWarningContainer: "#643700",
  info: "#ADC6FF",
  onInfo: "#002E69",
  infoContainer: "#4B8EFF",
  onInfoContainer: "#001435",

  // Theme Builder custom color (source #E38D8D, color match)
  mutedRed: "#FFB3B2",
  onMutedRed: "#571D1F",
  mutedRedContainer: "#E38D8D",
  onMutedRedContainer: "#642629",

  // Theme Builder custom color (source #C71B1B, color match, harmonize off)
  brand: "#FFB4AA",
  onBrand: "#690004",
  brandContainer: "#C71B1B",
  // White instead of the builder's #FFDBD7: 5.8:1 on #C71B1B instead of 4.5:1
  onBrandContainer: "#FFFFFF",

  // Theme Builder custom colors (sources #E6B800, #9B59B6, #6DC33F, #4791DE,
  // #F46E70, color match, harmonize off)
  chart1: "#FFD555",
  onChart1: "#3D2F00",
  chart1Container: "#E6B800",
  onChart1Container: "#5E4A00",
  chart2: "#EBB2FF",
  onChart2: "#500A6C",
  chart2Container: "#9B59B6",
  onChart2Container: "#FFFBFF",
  chart3: "#87E058",
  onChart3: "#133800",
  chart3Container: "#6DC33F",
  onChart3Container: "#1C4C00",
  chart4: "#A0C9FF",
  onChart4: "#00325A",
  chart4Container: "#4B94E1",
  onChart4Container: "#00284A",
  chart5: "#FFB3B1",
  onChart5: "#680112",
  chart5Container: "#F46E70",
  onChart5Container: "#680212",
};

// Colors without a matching role, identical in both schemes
const unassignedColors = {
  transparent: "transparent",
  // Content on photos, video and scrim, and the logo background
  white: "#FFF",
};

const buildColors = (roles: ColorRoles) => ({
  ...roles,
  ...unassignedColors,
});

export const colors = buildColors(lightRoles);

export const darkColors = buildColors(darkRoles);
