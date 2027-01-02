import { useLogout } from "@/auth/useAuthActions";
import { ColumnScrollBox } from "@/common/ColumnScrollBox";
import { featureFlags } from "@/config/featureFlags";
import { InfoMenuItems } from "@/features/more/InfoMenuItems";
import { ListItem } from "@/features/more/ListItem";
import { StrengthTestMenuItems } from "@/features/more/StrengthTestMenuItems";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import IconChalkboardTeacher from "@tabler/icons-react-native/IconChalkboardTeacher";
import IconChartBar from "@tabler/icons-react-native/IconChartBar";
import IconUsersGroup from "@tabler/icons-react-native/IconUsersGroup";
import IconBallBasketball from "@tabler/icons-react-native/IconBallBasketball";
import IconBook from "@tabler/icons-react-native/IconBook";
import IconHeartbeat from "@tabler/icons-react-native/IconHeartbeat";
import IconHelpCircle from "@tabler/icons-react-native/IconHelpCircle";
import IconLogout from "@tabler/icons-react-native/IconLogout";
import IconStopwatch from "@tabler/icons-react-native/IconStopwatch";
import IconUser from "@tabler/icons-react-native/IconUser";
import IconUserCog from "@tabler/icons-react-native/IconUserCog";

const MainMenuItems: FC = () => {
  const { t } = useTranslation();

  return (
    <>
      <ListItem
        title={t("more.myProfile")}
        navPath="/(more)/anamnesis/userprofile"
        icon={IconUser}
        iconBackground="brandContainer"
      />
      <ListItem
        title={t("more.mySport")}
        navPath="/(more)/anamnesis/sport"
        icon={IconBallBasketball}
        iconBackground="brandContainer"
      />
      <ListItem
        title={t("more.myEquipment")}
        navPath="/(tabs)/(more)/equipment"
        icon={IconHeartbeat}
        iconBackground="brandContainer"
      />
      <ListItem
        title={t("more.myTrainingData")}
        navPath="/(more)/anamnesis/season-phase"
        icon={IconChartBar}
        iconBackground="brandContainer"
      />
      <StrengthTestMenuItems />
      {featureFlags.performanceTestsEnabled && (
        <ListItem
          title={t("more.performanceTests.menuItem")}
          navPath="/(tabs)/(more)/performance-tests"
          icon={IconStopwatch}
          iconBackground="brandContainer"
        />
      )}
      <ListItem
        title={t("more.introductionVideos")}
        navPath="/(tabs)/(more)/tutorials"
        icon={IconChalkboardTeacher}
        iconBackground="brandContainer"
      />
      <ListItem
        title={t("more.glossary.menuItem")}
        navPath="/(tabs)/(more)/glossary"
        icon={IconBook}
        iconBackground="brandContainer"
      />
      <ListItem
        title={t("more.joinTeam.menuItem")}
        navPath="/(tabs)/(more)/join-team"
        icon={IconUsersGroup}
        iconBackground="brandContainer"
      />
      <ListItem
        title={t("more.account.menuItem")}
        navPath="/(tabs)/(more)/account"
        icon={IconUserCog}
        iconBackground="brandContainer"
        isLast
      />
    </>
  );
};

export const ProfileMenuList: FC = () => {
  const { t } = useTranslation();

  const { logout, isLoading: isLoggingOut } = useLogout();

  // Check if user has test access
  const hasTestAccess = false;

  return (
    <ColumnScrollBox
      flex={1}
      backgroundColor="surface"
      contentInsetAdjustmentBehavior="automatic"
    >
      {hasTestAccess && (
        <Box backgroundColor="surface" paddingVertical="s">
          <ListItem
            title={t("more.testPersonas")}
            navPath="/test"
            icon={IconHelpCircle}
            iconBackground="brandContainer"
            isLast
          />
        </Box>
      )}

      <Box backgroundColor="surface" paddingVertical="s">
        <MainMenuItems />
      </Box>

      {/* Separates the account actions from the menu above. */}
      <Box height={10} backgroundColor="surfaceContainerHigh" />

      <Box backgroundColor="surface" paddingVertical="s">
        <InfoMenuItems />

        <ListItem
          title={t("more.logout")}
          icon={IconLogout}
          iconBackground="onSurfaceVariant"
          onPress={logout}
          isLast
        />
      </Box>

      {isLoggingOut && (
        <Box
          position="absolute"
          top={0}
          left={0}
          right={0}
          bottom={0}
          backgroundColor="scrim"
          opacity={0.5}
          justifyContent="center"
          alignItems="center"
        >
          <Text variant="title" color="white">
            {t("more.loggingOut")}
          </Text>
        </Box>
      )}
    </ColumnScrollBox>
  );
};
