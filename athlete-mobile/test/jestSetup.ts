/**
 * Jest setup file
 * This file runs before each test suite
 */

import { Dimensions } from "react-native";

// Set up environment variables for tests
process.env.EXPO_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

// Clear dev-only feature flags so tests don't inherit shell environment
delete process.env.EXPO_PUBLIC_SERVER_SYNC_ENABLED;
delete process.env.EXPO_PUBLIC_REVIEW_EMAIL;
delete process.env.EXPO_PUBLIC_REVIEW_OTP;
delete process.env.EXPO_PUBLIC_PLAN_GENERATOR_ENABLED;

// Mock AsyncStorage for testing
jest.mock("@react-native-async-storage/async-storage", () =>
  // CommonJS require is needed for Jest mocks
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// React Native's mock window reports twice the default text size, which the
// app treats as large text. Tests start at the default size and set a larger
// one where they need it.
const defaultWindow = { width: 750, height: 1334, scale: 2, fontScale: 1 };
Dimensions.set({ window: defaultWindow, screen: defaultWindow });
