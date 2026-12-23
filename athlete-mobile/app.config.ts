import { ExpoConfig } from "expo/config";
import {
  AndroidConfig,
  type ConfigPlugin,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} from "expo/config-plugins";

const ACCENT_COLOR_NAME = "colorAccent";

/**
 * Sets colorAccent on the Android app theme, with a night variant. Native
 * dialogs such as the date and time pickers take their accent from it.
 */
const withAndroidAccentColor: ConfigPlugin<{ light: string; dark: string }> = (
  config,
  { light, dark },
) => {
  config = withAndroidColors(config, (colorsConfig) => {
    colorsConfig.modResults = AndroidConfig.Colors.assignColorValue(
      colorsConfig.modResults,
      { name: ACCENT_COLOR_NAME, value: light },
    );
    return colorsConfig;
  });
  config = withAndroidColorsNight(config, (colorsConfig) => {
    colorsConfig.modResults = AndroidConfig.Colors.assignColorValue(
      colorsConfig.modResults,
      { name: ACCENT_COLOR_NAME, value: dark },
    );
    return colorsConfig;
  });
  return withAndroidStyles(config, (stylesConfig) => {
    stylesConfig.modResults = AndroidConfig.Styles.assignStylesValue(
      stylesConfig.modResults,
      {
        add: true,
        parent: AndroidConfig.Styles.getAppThemeGroup(),
        name: ACCENT_COLOR_NAME,
        value: `@color/${ACCENT_COLOR_NAME}`,
      },
    );
    return stylesConfig;
  });
};

const variant =
  (process.env.APP_VARIANT as
    "development" | "production" | "preview" | undefined) ?? "development";

const baseName = "Digital Athletic";

const name = {
  development: baseName + " (dev)",
  preview: baseName + " (preview)",
  production: baseName,
}[variant];
const icon = {
  development: "./assets/img/logos/app-icon/dev-icon.png",
  preview: "./assets/img/logos/app-icon/preview-icon.png",
  production: "./assets/img/logos/app-icon/app-icon.png",
}[variant];
const bundleIdentifier = {
  development: "de.digital-athletic.app.development",
  preview: "de.digital-athletic.app.preview",
  production: "de.digital-athletic.app",
}[variant];
const packageName = {
  development: "de.digital_athletic.app.development",
  preview: "de.digital_athletic.app.preview",
  production: "de.digital_athletic.app",
}[variant];

const config: ExpoConfig = {
  name,
  slug: "digital-athletic",
  scheme: "digitalathletic",
  version: "0.0.1",
  primaryColor: "#C71B1B",
  orientation: "default",
  icon,
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleLocalizations: ["en", "de"],
    },
  },
  android: {
    predictiveBackGestureEnabled: false,
    package: packageName,
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.FOREGROUND_SERVICE",
      "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    ],
  },
  updates: {
    url: "https://u.expo.dev/c864ab15-691c-429b-9dc9-eb920db5358d",
    checkAutomatically: "ON_LOAD",
  },
  runtimeVersion: {
    policy: "appVersion",
  },
  plugins: [
    "expo-asset",
    [
      "expo-audio",
      {
        microphonePermission: false,
      },
    ],
    "expo-video",
    "expo-image",
    "expo-router",
    [
      "expo-splash-screen",
      {
        image: "./assets/img/logos/SA_dark.png",
        imageWidth: 150,
        resizeMode: "contain",
        backgroundColor: "#ffffff",
      },
    ],
    "expo-localization",
    "expo-dev-client",
    "expo-system-ui",
    "expo-sharing",
    "expo-status-bar",
    "@react-native-community/datetimepicker",
  ],
  extra: {
    eas: {
      projectId: "c864ab15-691c-429b-9dc9-eb920db5358d",
    },
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

/**
 * primary of the light and dark color schemes in src/theme/colors.ts. The
 * config loader cannot import that file, a spec keeps both in sync.
 */
export const androidAccentColor = { light: "#C71B1B", dark: "#FFB4AA" };

export default (): ExpoConfig =>
  withAndroidAccentColor(config, androidAccentColor);
