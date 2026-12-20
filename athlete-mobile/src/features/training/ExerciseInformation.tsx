import { TallLandscapeColumns } from "@/common/TallLandscapeColumns";
import { TagGroups } from "@/constants/tagGroups";
import { WorkoutConstants } from "@/constants/workoutConstants";
import { getActiveMuscles, MusclesList } from "@/features/training/MusclesList";
import { type ExerciseType } from "@/schemas/exercise.schema";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { getTagValues } from "@/utils/tagUtils";
import { VideoPlayer } from "@/video/VideoPlayer";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

type ExerciseInformationProps = {
  exercise: ExerciseType | undefined;
  displayName: string;
};

export const ExerciseInformation: FC<ExerciseInformationProps> = ({
  exercise,
  displayName,
}) => {
  const video = exercise?.video;

  return (
    <TallLandscapeColumns
      fillHeight
      first={
        !!video && (
          <VideoPlayer
            title={displayName}
            source={video}
            fillColumnInTallLandscape
          />
        )
      }
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        {exercise && <ExerciseInformationLists exercise={exercise} />}
      </ScrollView>
    </TallLandscapeColumns>
  );
};

// The video stacks above the lists: next to them on a wide screen, the
// landscape video would get a portrait frame.
export const StackedExerciseInformation: FC<{
  exercise: ExerciseType | undefined;
  isVideoDisabled: boolean;
}> = ({ exercise, isVideoDisabled }) => (
  <>
    {exercise?.video ? (
      <VideoPlayer source={exercise.video} disabled={isVideoDisabled} />
    ) : null}
    {exercise && <ExerciseInformationLists exercise={exercise} />}
  </>
);

// Filter out non-equipment tags (legacy naming issues)
const getEquipment = (tags: string[]) =>
  getTagValues(tags, TagGroups.EQUIPMENT).filter(
    // KG - Exercise with body weight (Körpergewicht)
    // MED_BALL - Exercise with equipment (naming deluxe)
    // weightS - Exercise with weights (naming broke)
    (entry) => !["KG", "MED_BALL", "weightS"].includes(entry),
  );

const getDescriptions = (description: string | null) =>
  description?.split("\n").filter((line) => line.trim() !== "") ?? [];

export const hasExerciseInformation = (
  exercise: ExerciseType | undefined,
): exercise is ExerciseType =>
  !!exercise &&
  (!!exercise.video ||
    getEquipment(exercise.tags).length > 0 ||
    getDescriptions(exercise.description).length > 0 ||
    getActiveMuscles(exercise.tags).length > 0);

export const ExerciseInformationLists: FC<{ exercise: ExerciseType }> = ({
  exercise,
}) => (
  <>
    <EquipmentList tags={exercise.tags} />
    <DescriptionsList description={exercise.description} />
    <MusclesList tags={exercise.tags} />
  </>
);

type EquipmentListProps = {
  tags: string[];
};

const EquipmentList: FC<EquipmentListProps> = ({ tags }) => {
  const { t } = useTranslation();

  const equipment = getEquipment(tags);

  if (equipment.length === 0) return null;

  const equipList = equipment
    .map(
      (key) =>
        WorkoutConstants.EQUIPMENT[
          key as keyof typeof WorkoutConstants.EQUIPMENT
        ] ?? key,
    )
    .map((name) => t(`equipment.items.${name}`))
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

  return (
    <Box padding="l" borderTopWidth={1} borderTopColor="surfaceContainerLow">
      <Text variant="cardTitle" marginBottom="s">
        {t("equipment.title")}
      </Text>
      {equipList.map((eq, i) => (
        <Text key={`equipment_${i}`} variant="body" marginBottom="xs">
          {/* \u2022 is unicode for bullet point */}
          {`\u2022 ${eq}`}
        </Text>
      ))}
    </Box>
  );
};

type DescriptionsListProps = {
  description: string | null;
};

const DescriptionsList: FC<DescriptionsListProps> = ({ description }) => {
  const { t } = useTranslation();

  const descriptions = getDescriptions(description);

  if (descriptions.length === 0) return null;

  return (
    <Box padding="l" borderTopWidth={1} borderTopColor="surfaceContainerLow">
      <Text variant="cardTitle" marginBottom="s">
        {t("training.exerciseInformation.exerciseHints")}
      </Text>
      {descriptions.map((desc, i) => (
        <Text key={`description_${i}`} variant="body" marginBottom="xs">
          {/* \u2022 is unicode for bullet point */}
          {`\u2022 ${desc}`}
        </Text>
      ))}
    </Box>
  );
};
