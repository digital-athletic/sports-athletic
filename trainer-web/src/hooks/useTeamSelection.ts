import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { TeamWithMemberCount } from "../types/team";
import {
  getUserTeams,
  createTeam as createTeamApi,
  acceptInvitation as acceptInvitationApi,
  leaveTeam as leaveTeamApi,
  ApiError,
} from "../services/teamsApi";
import { useLoad } from "./useLoad";

export function useTeamSelection() {
  const { t } = useTranslation();
  const [teams, setTeams] = useState<TeamWithMemberCount[]>([]);

  const translateError = useCallback(
    (err: unknown, fallbackKey: string): string => {
      if (err instanceof ApiError) {
        const translated = t(`errors.${err.code}`);
        if (translated !== `errors.${err.code}`) {
          return translated;
        }
      }
      return t(fallbackKey);
    },
    [t],
  );

  const toLoadError = useCallback(
    (err: unknown) => translateError(err, "common.error"),
    [translateError],
  );

  const loadTeams = useCallback(async () => {
    setTeams(await getUserTeams());
  }, []);

  const { loading, error, setError, reload } = useLoad(loadTeams, toLoadError);

  const createTeam = async (name: string, description?: string) => {
    setError(null);
    try {
      const result = await createTeamApi(name, description);
      await reload();
      return result;
    } catch (err) {
      const message = translateError(err, "teamManagement.createTeam.error");
      setError(message);
      throw err;
    }
  };

  const joinTeam = async (code: string) => {
    setError(null);
    try {
      const result = await acceptInvitationApi(code);
      await reload();
      return result;
    } catch (err) {
      const message = translateError(err, "teamManagement.joinTeam.error");
      setError(message);
      throw err;
    }
  };

  const leaveTeam = async (teamId: string) => {
    setError(null);
    try {
      await leaveTeamApi(teamId);
      await reload();
    } catch (err) {
      setError(translateError(err, "common.error"));
      throw err;
    }
  };

  return {
    teams,
    loading,
    error,
    createTeam,
    joinTeam,
    leaveTeam,
    refresh: reload,
  };
}
