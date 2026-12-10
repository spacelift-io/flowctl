# Spacelift Flows CLI

The official CLI tool for building, managing, and deploying Spacelift Flows applications.

## Installation

```bash
npm install -g @useflows/flowctl
```

## Authentication

Before using most commands, you need to authenticate with the Spacelift Flows API.

### `flowctl auth login`

Interactively authenticate with the Spacelift Flows API to enable access to projects and apps.

### API Key

Alternatively you can use an API key, by setting the FLOWCTL_API_KEY and FLOWCTL_BASE_URL environment variables:

```bash
export FLOWCTL_API_KEY="sfapi_..."
export FLOWCTL_BASE_URL="https://useflows.eu"
```

#### Options

- `--base-url` (optional): API base URL (defaults to `http://localhost`)

#### Example

```bash
flowctl auth login
flowctl auth login --base-url https://my-instance.com
```

### `flowctl auth logout`

Remove stored authentication credentials.

#### Example

```bash
flowctl auth logout
```

## App Management

### `flowctl app create`

Create a new Spacelift Flows application. This command will prompt for:

- App name
- App description
- Block color (hex color for the app's blocks)
- Block icon URL (path to the icon file)

#### Options

- `-p`/`--project` (optional): Project ID to create the app in

#### Example

```bash
flowctl app create
flowctl app create --project my-project-id
```

## Flow Management

### `flowctl flow export`

Export the definition of a flow as YAML. When `--id` is omitted you are prompted
to pick a project and then a flow. By default the definition is written to
standard output so it can be piped or redirected; pass `-f` to write it to a file
instead.

Because the prompts would otherwise end up in a redirected definition, `--id` is
required when the command is not attached to a terminal (in CI, for example).

This command needs the `flows:view` scope. If you authenticated before that scope
was requested, you will see `missing capability "flows:view"` — run `flowctl auth
logout` and `flowctl auth login` again to get a token that has it.

#### Options

- `--id` (optional): ID of the flow to export (prompts for one when omitted)
- `-p`/`--project` (optional): Project ID, to skip the project prompt
- `-f`/`--file` (optional): Path to write the definition to instead of standard output
- `--no-ids` (optional): Omit app installation, data table and agent pool IDs, which are scoped to the project the flow lives in
- `--no-layout` (optional): Omit canvas positions and note styling
- `--no-app-schemas` (optional): Omit the inline app block schemas, which are only read when an app installation cannot be resolved

Note that reference keys are generated from the app name rather than carried
over from a hand-written definition, so a `slack_prod` key in your own YAML
comes back as `slack`, and any installation mapping has to use the generated
key.

#### Examples

```bash
# Pick a project and a flow interactively, printing to standard output
flowctl flow export

# Pick a flow from a known project, writing it to a file
flowctl flow export --project my-project-id -f my-flow.yaml

# Print a known flow's definition to standard output
flowctl flow export --id 2f1b0c9e-1234-4a56-b789-0123456789ab

# Redirect it to a file yourself
flowctl flow export --id 2f1b0c9e-1234-4a56-b789-0123456789ab > my-flow.yaml

# Write the definition to a file
flowctl flow export --id 2f1b0c9e-1234-4a56-b789-0123456789ab -f my-flow.yaml

# Export something portable enough to apply to another project, or pick just
# the parts you want
flowctl flow export --id 2f1b0c9e-1234-4a56-b789-0123456789ab \
  --no-ids --no-layout --no-app-schemas -f my-flow.yaml
```

### `flowctl flow get`

Print a flow's details as JSON: its `id`, `name`, whether it is `active`, its
`eventLimit` override, its `endpointUrl` and the IDs of its `blocks`. When
`--id` is omitted you are prompted to pick a project and then a flow.

`endpointUrl` is the base URL of the flow's HTTP Endpoint blocks. A block's URL
is `endpointUrl` followed by the block's `path` from the flow definition.

As with `flow export`, `--id` is required when the command is not attached to a
terminal. This command needs the `api` and `flows:view` scopes, from an API key
or `flowctl auth login`.

#### Options

- `--id` (optional): ID of the flow (prompts for one when omitted)
- `-p`/`--project` (optional): Project ID, to skip the project prompt

#### Examples

```bash
# Pick a project and a flow interactively
flowctl flow get

# Call an HTTP Endpoint block whose path is /deploy
BASE_URL=$(flowctl flow get --id "$FLOW_ID" | jq -r .endpointUrl)
curl -X POST "$BASE_URL/deploy" -d '{"ref": "main"}'
```

### `flowctl flow test`

This command is in preview and only available when the
`FLOWCTL_ENABLE_TEST_SCENARIOS` environment variable is set to `1`.

```bash
export FLOWCTL_ENABLE_TEST_SCENARIOS=1
```

Run a flow's test scenarios and wait for their results. When `--id` is omitted
you are prompted to pick a project, a flow and then the scenarios to run, with
all of them ticked.

Without `--scenario`, every scenario of the flow runs as one batch. Scenarios
that can't run, like one without triggers, are reported as skipped. With
`--scenario`, only the named scenarios run.

For each scenario that didn't pass, the command shows why the run failed and
which assertions failed, for example
`output assertion on Apply Gold Discount (default): the expression returned false`.
It exits with a non-zero status unless every scenario passed, so it can gate a
CI pipeline. Pressing Ctrl-C cancels the runs that are still active.

`--id` is required when the command is not attached to a terminal. Test
scenarios must be enabled for your organization.

This command needs the `flows:view` and `test_scenarios:run` scopes, plus the
editor role on the flow's project. An API key with only `api`, `flows:view` and
`test_scenarios:run` is enough. If you authenticated before `test_scenarios:run`
was requested, you will see `missing capability "test_scenarios:run"`. Run
`flowctl auth logout` and `flowctl auth login` again to get a token that has it.

#### Options

- `--id` (optional): ID of the flow to test (prompts for one when omitted)
- `-p`/`--project` (optional): Project ID, to skip the project prompt
- `-s`/`--scenario` (optional): Comma-separated names of the scenarios to run, matched case-insensitively (runs all of them when omitted)

#### Examples

```bash
# Pick a project, a flow and its scenarios interactively
flowctl flow test

# Run every scenario of a known flow, for example in CI
flowctl flow test --id 2f1b0c9e-1234-4a56-b789-0123456789ab

# Run only some of its scenarios
flowctl flow test --id 2f1b0c9e-1234-4a56-b789-0123456789ab \
  -s "gold member gets 15% off,standard member pays full price"
```

## Version Management

### `flowctl version create`

Create a new version of an existing app by building and uploading the app schema and UI code.

#### Options

- `-e`/`--entrypoint` (required): Path to the main app entrypoint file
- `-u`/`--uiEntrypoint` (optional): Path to the UI entrypoint file
- `-a`/`--app` (optional): App ID to create version for
- `-p`/`--project` (optional): Project ID
- `--version` (optional): Specific version number (otherwise prompts for SemVer bump)
- `-d`/`--debug` (optional): Enable debug output showing built code

#### Examples

```bash
# Create version with interactive prompts
flowctl version create -e main.ts

# Create version with UI and specific app
flowctl version create -e main.ts -u ui/index.tsx --app my-app-id

# Create version with debug output
flowctl version create -e main.ts --debug
```

### `flowctl version update`

Update an existing draft version with new code. Useful during development.

#### Options

- `-e`/`--entrypoint` (required): Path to the main app entrypoint file
- `-u`/`--uiEntrypoint` (optional): Path to the UI entrypoint file
- `--id` (optional): Version ID to update
- `-a`/`--app` (optional): App ID
- `-p`/`--project` (optional): Project ID
- `-w`/`--watch` (optional): Watch for file changes and auto-update
- `-d`/`--debug` (optional): Enable debug output

#### Examples

```bash
# Update version with interactive selection
flowctl version update -e main.ts

# Update with watch mode for development
flowctl version update -e main.ts -u ui/index.tsx --watch

# Update specific version
flowctl version update -e main.ts --id version-id
```

### `flowctl version publish`

Publish a draft version to make it available for use.

#### Options

- `--id` (optional): Version ID to publish
- `-a`/`--app` (optional): App ID
- `-p`/`--project` (optional): Project ID

#### Examples

```bash
# Publish with interactive selection
flowctl version publish

# Publish specific version
flowctl version publish --id version-id
```

### `flowctl version list`

List all versions for an app.

#### Options

- `-a`/`--app` (optional): App ID to list versions for
- `-p`/`--project` (optional): Project ID

#### Example

```bash
flowctl version list
flowctl version list --app my-app-id
```

### `flowctl version bundle`

Create a local .tar.gz bundle containing the built app schema and UI code. This command does not require authentication and works offline.

#### Options

- `-e`/`--entrypoint` (required): Path to the main app entrypoint file
- `-u`/`--uiEntrypoint` (optional): Path to the UI entrypoint file
- `-o`/`--output` (optional): Output path for bundle (defaults to `bundle.tar.gz`)
- `-d`/`--debug` (optional): Enable debug output showing built code

#### Examples

```bash
# Create bundle with default filename
flowctl version bundle -e main.ts

# Create bundle with UI and custom filename
flowctl version bundle -e main.ts -u ui/index.tsx -o my-app-v1.0.0.tar.gz

# Create bundle with debug output
flowctl version bundle -e main.ts --debug
```

The bundle contains:

- `main.js` - The built app schema code
- `ui.js` - The built UI code (if UI entrypoint provided)

## Development Workflow

### Typical Development Flow

1. **Authenticate**: `flowctl auth login`
2. **Create App**: `flowctl app create`
3. **Create Initial Version**: `flowctl version create -e main.ts`
4. **Develop with Watch Mode**: `flowctl version update -e main.ts --watch`
5. **Publish When Ready**: `flowctl version publish`

### Offline Development

Use `flowctl version bundle` to create distributable packages without requiring authentication:

```bash
# Create a bundle for distribution
flowctl version bundle -e main.ts -u ui/index.tsx -o my-app-v1.0.0.tar.gz
```

## Command Structure

All commands follow the pattern:

```
flowctl <command> <subcommand> [options]
```

Use `--help` with any command to see detailed usage information:

```bash
flowctl --help
flowctl version --help
flowctl version create --help
```
