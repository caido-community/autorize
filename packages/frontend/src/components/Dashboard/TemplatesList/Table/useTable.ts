import { storeToRefs } from "pinia";
import type { JobResult, MutationType, Template } from "shared";
import { computed } from "vue";

import { useConfigStore } from "@/stores/config";
import { useTemplatesStore } from "@/stores/templates";

const ACCESS_STATE_COLORS = {
  unauthorized:
    "color-mix(in srgb, var(--color-fill-danger-strong) 60%, transparent)",
  authorized:
    "color-mix(in srgb, var(--color-fill-success-strong) 60%, transparent)",
  uncertain:
    "color-mix(in srgb, var(--color-fill-warn-strong) 60%, transparent)",
  expired:
    "color-mix(in srgb, var(--color-category-violet-line) 60%, transparent)",
  reAuthing:
    "color-mix(in srgb, var(--color-fill-info-strong) 60%, transparent)",
} as const;

export const useTable = () => {
  const configStore = useConfigStore();
  const templatesStore = useTemplatesStore();
  const { sortColumn, sortDirection } = storeToRefs(templatesStore);

  const parseURL = (url: string) => {
    const parsed = new URL(url);
    return {
      host: parsed.host,
      pathWithQuery: parsed.pathname + parsed.search,
    };
  };

  const getResultByType = <T extends MutationType>(
    template: Template,
    type: T,
  ): (JobResult & { kind: "Ok"; type: T }) | undefined => {
    return template.results.find(
      (r): r is JobResult & { kind: "Ok"; type: T } =>
        r.kind === "Ok" && r.type === type,
    );
  };

  const getMutatedResultByProfile = (
    template: Template,
    userProfileId: string | undefined,
  ): (JobResult & { kind: "Ok"; type: "mutated" }) | undefined => {
    return template.results.find(
      (r): r is JobResult & { kind: "Ok"; type: "mutated" } =>
        r.kind === "Ok" &&
        r.type === "mutated" &&
        r.userProfileId === userProfileId,
    );
  };

  const getFirstMutatedResult = (
    template: Template,
  ): (JobResult & { kind: "Ok"; type: "mutated" }) | undefined => {
    return template.results.find(
      (r): r is JobResult & { kind: "Ok"; type: "mutated" } =>
        r.kind === "Ok" && r.type === "mutated",
    );
  };

  const getBaselineCode = (template: Template) => {
    const result = getResultByType(template, "baseline");
    return result?.response.code;
  };

  const getBaselineRespLen = (template: Template) => {
    const result = getResultByType(template, "baseline");
    return result?.response.length;
  };

  const getNoAuthCode = (template: Template) => {
    const result = getResultByType(template, "no-auth");
    return result?.response.code;
  };

  const getNoAuthRespLen = (template: Template) => {
    const result = getResultByType(template, "no-auth");
    return result?.response.length;
  };

  const getMutatedCode = (template: Template, userProfileId?: string) => {
    const result =
      userProfileId !== undefined
        ? getMutatedResultByProfile(template, userProfileId)
        : getFirstMutatedResult(template);
    return result?.response.code;
  };

  const getMutatedRespLen = (template: Template, userProfileId?: string) => {
    const result =
      userProfileId !== undefined
        ? getMutatedResultByProfile(template, userProfileId)
        : getFirstMutatedResult(template);
    return result?.response.length;
  };

  const getAccessStateLabel = (kind: string): string | undefined => {
    const labels = configStore.data?.ui.accessStateLabels;
    if (kind === "unauthorized") return labels?.unauthorized ?? "DENY";
    if (kind === "authorized") return labels?.authorized ?? "ALLOW";
    if (kind === "uncertain") return labels?.uncertain ?? "UNCERTAIN";
    if (kind === "expired") return labels?.expired ?? "RE-AUTH FAILED";
    if (kind === "re-authing") return labels?.reAuthing ?? "RE-AUTHING";
    return undefined;
  };

  const getNoAuthAccessState = (template: Template) => {
    const result = getResultByType(template, "no-auth");
    if (result === undefined) return undefined;
    return getAccessStateLabel(result.accessState.kind);
  };

  const getMutatedAccessState = (
    template: Template,
    userProfileId?: string,
  ) => {
    const result =
      userProfileId !== undefined
        ? getMutatedResultByProfile(template, userProfileId)
        : getFirstMutatedResult(template);
    if (result === undefined) return undefined;
    return getAccessStateLabel(result.accessState.kind);
  };

  const getMutatedSessionRetryReason = (
    template: Template,
    userProfileId?: string,
  ): string | undefined => {
    const result =
      userProfileId !== undefined
        ? getMutatedResultByProfile(template, userProfileId)
        : getFirstMutatedResult(template);
    return result?.sessionRetryReason;
  };

  const getAccessStateColor = (state: string | undefined) => {
    if (state === undefined) return undefined;

    const labels = configStore.data?.ui.accessStateLabels;
    if (state === (labels?.unauthorized ?? "DENY"))
      return ACCESS_STATE_COLORS.unauthorized;
    if (state === (labels?.authorized ?? "ALLOW"))
      return ACCESS_STATE_COLORS.authorized;
    if (state === (labels?.uncertain ?? "UNCERTAIN"))
      return ACCESS_STATE_COLORS.uncertain;
    if (state === (labels?.expired ?? "RE-AUTH FAILED"))
      return ACCESS_STATE_COLORS.expired;
    if (state === (labels?.reAuthing ?? "RE-AUTHING"))
      return ACCESS_STATE_COLORS.reAuthing;
    return undefined;
  };

  const getStatusCodeColor = (code: number | undefined) => {
    if (code === undefined) return undefined;

    if (code >= 200 && code < 300) return "var(--color-fg-success)";
    if (code >= 300 && code < 400) return "var(--color-fg-info)";
    if (code >= 400 && code < 500) return "var(--color-fg-warn)";
    if (code >= 500) return "var(--color-fg-danger)";
    return undefined;
  };

  const codeAndLengthColumns = computed(() => {
    const showOnlyLengths = configStore.data?.ui?.showOnlyLengths ?? false;
    const testNoAuth = configStore.data?.testNoAuth ?? true;
    const userProfiles = configStore.data?.userProfiles ?? [];
    const enabledProfiles = userProfiles.filter((p) => p.enabled);

    const columns: {
      field: string;
      header: string;
      getter: (template: Template) => number | undefined;
      colorGetter?: (template: Template) => string | undefined;
    }[] = [];

    if (testNoAuth) {
      if (!showOnlyLengths) {
        columns.push({
          field: "noAuthCode",
          header: "Unauth. Code",
          getter: getNoAuthCode,
          colorGetter: (template: Template) =>
            getStatusCodeColor(getNoAuthCode(template)),
        });
      }
      columns.push({
        field: "noAuthRespLen",
        header: "Unauth. Len",
        getter: getNoAuthRespLen,
      });
    }

    // Dynamic columns for each user profile
    if (enabledProfiles.length > 0) {
      for (const profile of enabledProfiles) {
        if (!showOnlyLengths) {
          columns.push({
            field: `mutatedCode_${profile.id}`,
            header: `${profile.name} Code`,
            getter: (template: Template) =>
              getMutatedCode(template, profile.id),
            colorGetter: (template: Template) =>
              getStatusCodeColor(getMutatedCode(template, profile.id)),
          });
        }
        columns.push({
          field: `mutatedRespLen_${profile.id}`,
          header: `${profile.name} Len`,
          getter: (template: Template) =>
            getMutatedRespLen(template, profile.id),
        });
      }
    } else {
      // Legacy: single mutated column
      if (!showOnlyLengths) {
        columns.push({
          field: "mutatedCode",
          header: "Mutated Code",
          getter: (template: Template) => getMutatedCode(template),
          colorGetter: (template: Template) =>
            getStatusCodeColor(getMutatedCode(template)),
        });
      }
      columns.push({
        field: "mutatedRespLen",
        header: "Mutated Len",
        getter: (template: Template) => getMutatedRespLen(template),
      });
    }

    return columns;
  });

  const accessColumns = computed(() => {
    const testNoAuth = configStore.data?.testNoAuth ?? true;
    const userProfiles = configStore.data?.userProfiles ?? [];
    const enabledProfiles = userProfiles.filter((p) => p.enabled);

    const columns: {
      field: string;
      header: string;
      getter: (template: Template) => string | undefined;
      colorGetter: (template: Template) => string | undefined;
      tooltipGetter?: (template: Template) => string | undefined;
    }[] = [];

    if (testNoAuth) {
      columns.push({
        field: "noAuthAccessState",
        header: "Unauth. Access",
        getter: getNoAuthAccessState,
        colorGetter: (template: Template) =>
          getAccessStateColor(getNoAuthAccessState(template)),
      });
    }

    // Dynamic access columns for each user profile
    if (enabledProfiles.length > 0) {
      for (const profile of enabledProfiles) {
        columns.push({
          field: `mutatedAccessState_${profile.id}`,
          header: `${profile.name}`,
          getter: (template: Template) =>
            getMutatedAccessState(template, profile.id),
          colorGetter: (template: Template) =>
            getAccessStateColor(getMutatedAccessState(template, profile.id)),
          tooltipGetter: (template: Template) =>
            getMutatedSessionRetryReason(template, profile.id),
        });
      }
    } else {
      // Legacy: single mutated access column
      columns.push({
        field: "mutatedAccessState",
        header: "Mutated Access",
        getter: (template: Template) => getMutatedAccessState(template),
        colorGetter: (template: Template) =>
          getAccessStateColor(getMutatedAccessState(template)),
        tooltipGetter: (template: Template) =>
          getMutatedSessionRetryReason(template),
      });
    }

    return columns;
  });

  const toggleSort = (column: string) => {
    if (sortColumn.value === column) {
      if (sortDirection.value === "asc") {
        sortDirection.value = "desc";
      } else if (sortDirection.value === "desc") {
        sortColumn.value = undefined;
        sortDirection.value = undefined;
      } else {
        sortDirection.value = "asc";
      }
    } else {
      sortColumn.value = column;
      sortDirection.value = "asc";
    }
  };

  const sortData = (data: Template[]) => {
    if (sortColumn.value === undefined || sortDirection.value === undefined) {
      return data;
    }

    const sorted = [...data];
    const direction = sortDirection.value === "asc" ? 1 : -1;

    sorted.sort((a, b) => {
      let aVal: string | number | undefined;
      let bVal: string | number | undefined;

      if (sortColumn.value === "id") {
        aVal = a.id;
        bVal = b.id;
      } else if (sortColumn.value === "method") {
        aVal = a.request.method;
        bVal = b.request.method;
      } else if (sortColumn.value === "host") {
        aVal = parseURL(a.request.url).host;
        bVal = parseURL(b.request.url).host;
      } else if (sortColumn.value === "path") {
        aVal = parseURL(a.request.url).pathWithQuery;
        bVal = parseURL(b.request.url).pathWithQuery;
      } else if (sortColumn.value === "baselineCode") {
        aVal = getBaselineCode(a);
        bVal = getBaselineCode(b);
      } else if (sortColumn.value === "baselineLength") {
        aVal = getBaselineRespLen(a);
        bVal = getBaselineRespLen(b);
      } else if (sortColumn.value === "noAuthCode") {
        aVal = getNoAuthCode(a);
        bVal = getNoAuthCode(b);
      } else if (sortColumn.value === "noAuthRespLen") {
        aVal = getNoAuthRespLen(a);
        bVal = getNoAuthRespLen(b);
      } else if (sortColumn.value === "mutatedCode") {
        aVal = getMutatedCode(a);
        bVal = getMutatedCode(b);
      } else if (sortColumn.value === "mutatedRespLen") {
        aVal = getMutatedRespLen(a);
        bVal = getMutatedRespLen(b);
      }

      if (aVal === undefined && bVal === undefined) return 0;
      if (aVal === undefined) return 1;
      if (bVal === undefined) return -1;

      if (typeof aVal === "number" && typeof bVal === "number") {
        return (aVal - bVal) * direction;
      }

      return aVal.toString().localeCompare(bVal.toString()) * direction;
    });

    return sorted;
  };

  return {
    parseURL,
    getBaselineCode,
    getBaselineRespLen,
    getStatusCodeColor,
    codeAndLengthColumns,
    accessColumns,
    sortColumn,
    sortDirection,
    toggleSort,
    sortData,
  };
};
