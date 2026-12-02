import { OnboardingHeadline } from "@/features/onboarding/OnboardingHeadline";
import { EmailInputField } from "@/form/EmailInputField";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { ScrollBox } from "@/theme/ScrollBox";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Image, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LOGO_SIZE = 72;
const FORM_MAX_WIDTH = 480;

type Props = {
  email: string;
  onEmailChange: (email: string) => void;
  onLogin: () => void;
  onSignup: () => void;
  processing: boolean;
};

/**
 * Login screen of the passwordless login: the athlete enters an email address
 * and gets a code by email. Below the login button, athletes without an
 * account find the way to the registration.
 */
export const LoginScreen: FC<Props> = ({
  email,
  onEmailChange,
  onLogin,
  onSignup,
  processing,
}) => {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Box flex={1} backgroundColor="surface" style={{ paddingTop: insets.top }}>
      <ScrollBox
        flex={1}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: spacing.l,
          paddingBottom: Math.max(insets.bottom, spacing.l),
        }}
      >
        <Box width="100%" maxWidth={FORM_MAX_WIDTH} alignSelf="center" gap="xl">
          <Image
            resizeMode="contain"
            style={{ height: LOGO_SIZE, width: LOGO_SIZE }}
            source={require("../../../assets/img/logos/SA_dark.png")}
          />

          <OnboardingHeadline
            eyebrow={t("onboarding.loginEyebrow")}
            heading={t("onboarding.loginHeading")}
            description={t("onboarding.loginDescription")}
          />

          <Box gap="m">
            <EmailInputField
              email={email}
              title={t("onboarding.emailLabel")}
              onChange={onEmailChange}
              onSubmitEditing={onLogin}
            />
            <Button onPress={onLogin} variant="cta" disabled={processing}>
              {processing ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                t("onboarding.sendCode")
              )}
            </Button>
          </Box>

          <SignupPrompt onSignup={onSignup} />
        </Box>
      </ScrollBox>
    </Box>
  );
};

/** "or" divider followed by the register button for athletes without an account. */
const SignupPrompt: FC<{ onSignup: () => void }> = ({ onSignup }) => {
  const { t } = useTranslation();

  return (
    <Box gap="xl">
      <Box flexDirection="row" alignItems="center" gap="m">
        <Box
          flex={1}
          height={StyleSheet.hairlineWidth}
          backgroundColor="outlineVariant"
        />
        <Text variant="small" color="onSurfaceVariant">
          {t("onboarding.or")}
        </Text>
        <Box
          flex={1}
          height={StyleSheet.hairlineWidth}
          backgroundColor="outlineVariant"
        />
      </Box>

      <Box gap="s">
        <Text variant="small" color="onSurfaceVariant" textAlign="center">
          {t("onboarding.noAccountYet")}
        </Text>
        <Button onPress={onSignup} variant="ctaOutline">
          {t("onboarding.register")}
        </Button>
      </Box>
    </Box>
  );
};
