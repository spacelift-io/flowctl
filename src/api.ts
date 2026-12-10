import { getAuthHeaders, getBaseUrl } from "./auth.ts";
import { handleCancel } from "./utils.ts";

function safeParseJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function apiFetch(path: string, body: any) {
  const headers = {
    "Content-Type": "application/json",
    ...(await getAuthHeaders()),
  } as Record<string, string>;

  const baseUrl = await getBaseUrl();

  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  let errorMessage = res.ok ? null : res.statusText;

  try {
    const text = await res.text();

    const json = safeParseJson(text);

    if (json === undefined) {
      throw new Error(text);
    }

    if (json?.error) {
      throw new Error(json.error);
    }

    return json;
  } catch (err) {
    if (err instanceof Error) {
      errorMessage = err.message;
    }

    handleCancel(`Error: ${errorMessage ?? "Unknown error"}`);
  }
}

export async function getApps(projectId: string) {
  const data = await apiFetch("/cli/apps/list_apps", { projectId });

  return data.data.apps;
}

export async function createApp(
  name: string,
  description: string,
  blockColor: string,
  blockIconUrl: string,
  projectId: string,
) {
  const res = await apiFetch("/cli/apps/create_app", {
    name,
    description,
    projectId,
    blockStyle: {
      color: blockColor,
      iconUrl: blockIconUrl,
    },
  });

  return res.data.app.id;
}

export async function createVersion(
  appId: string,
  version: string,
  code: string,
  uiCode: string,
) {
  const res = await apiFetch("/cli/apps/create_version", {
    customAppId: appId,
    version,
    code,
    uiCode,
  });
  return res.data.appVersion.id;
}

export async function getVersion(appVersionId: string) {
  const data = await apiFetch("/cli/apps/get_version", { id: appVersionId });
  return data.data.appVersion;
}

export async function publishVersion(appVersionId: string) {
  await apiFetch("/cli/apps/update_version", {
    id: appVersionId,
    draft: false,
  });
}

export async function getVersions(appId: string) {
  const data = await apiFetch("/cli/apps/list_versions", {
    customAppId: appId,
  });
  return data.data.versions;
}

export async function updateVersion(
  appVersionId: string,
  code: string,
  uiCode: string,
) {
  await apiFetch("/cli/apps/update_version", {
    id: appVersionId,
    code,
    uiCode,
  });
}

export async function getProjects() {
  const data = await apiFetch("/cli/projects", {});
  return data.projects as Array<{ id: string; name: string }>;
}

export async function getFlows(projectId: string) {
  const data = await apiFetch("/cli/flows/list_flows", { projectId });
  return data.data.flows as Array<{ id: string; name: string }>;
}

export interface ExportOptions {
  omitIds?: boolean;
  omitLayout?: boolean;
  omitAppSchemas?: boolean;
}

export async function exportFlowDefinition(
  flowId: string,
  options: ExportOptions = {},
) {
  const res = await apiFetch("/cli/flows/export", { flowId, ...options });

  // The handler returns the definition in its own `data` field, which the
  // standard response envelope then nests under `data` as well.
  return res.data.data as string;
}

export interface Flow {
  name: string;
  active: boolean;
  eventLimit: number | null;
  endpointUrl: string | null;
  blocks: Record<string, { id: string }>;
}

export async function getFlow(flowId: string): Promise<Flow> {
  const res = await apiFetch("/cli/flows/get", { flowId });
  return res.data as Flow;
}

export interface TestScenario {
  id: string;
  name: string;
}

export type TestScenarioRunStatus =
  | "queued"
  | "pending"
  | "running"
  | "passed"
  | "failed"
  | "canceled";

export interface TestScenarioRun {
  id: string;
  scenarioId: string;
  status: TestScenarioRunStatus;
  error: string | null;
}

export interface TestScenarioRunAssertion {
  assertionId: string;
  status: "pending" | "passed" | "failed";
  detail: string | null;
  blockName: string | null;
  kind: "output" | "input" | "noEvents";
  outputKey: string | null;
}

export async function listTestScenarios(flowId: string) {
  const res = await apiFetch("/cli/flows/list_test_scenarios", { flowId });
  return res.data.scenarios as TestScenario[];
}

export async function startTestScenarioRun(scenarioId: string) {
  const res = await apiFetch("/cli/flows/start_test_scenario_run", {
    scenarioId,
  });
  return res.data.id as string;
}

export async function startTestScenarioRunBatch(flowId: string) {
  const res = await apiFetch("/cli/flows/start_test_scenario_run_batch", {
    flowId,
  });
  return res.data as {
    runIds: string[];
    skipped: Array<{ scenarioId: string; reason: string }>;
  };
}

export async function getTestScenarioRun(runId: string) {
  const res = await apiFetch("/cli/flows/get_test_scenario_run", {
    id: runId,
  });
  return res.data as {
    run: TestScenarioRun;
    assertions: TestScenarioRunAssertion[];
  };
}

export async function cancelTestScenarioRun(runId: string) {
  await apiFetch("/cli/flows/cancel_test_scenario_run", { id: runId });
}
