// Publishes everything-labs.rbxm as a new version of the plugin on Roblox, with an Open Cloud API key (no cookies).
//
// The plugin file is uploaded as the binary input of an Open Cloud Luau execution task. The task
// (scripts/publish-engine.luau) deserializes it inside the publishing place and calls
// AssetService:CreateAssetVersionAsync with Enum.AssetType.Plugin. Rojo publishes its own plugin the same way.
//
//   node scripts/publish.mjs --dry-run   checks the configuration and the build without sending anything
//   node scripts/publish.mjs             publishes
//
// Configuration comes from scripts/publish.json, the environment and .env (see .env.example).

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://apis.roblox.com/cloud/v2/";
const ARTIFACT = "everything-labs.rbxm";
const MAX_INPUT_SIZE = 100 * 1024 * 1024;
const TASK_TIMEOUT_SECONDS = 300;

function fail(message) {
	console.error(`publish: ${message}`);
	process.exit(1);
}

function positiveId(value, name) {
	const text = String(value ?? "");
	if (!/^[1-9][0-9]{0,15}$/.test(text)) fail(`${name} must be a positive Roblox ID, got "${text}"`);
	return text;
}

function readConfiguration(env) {
	const file = JSON.parse(readFileSync(join(ROOT, "scripts/publish.json"), "utf8"));
	const config = {
		assetId: Number(positiveId(env.ROBLOX_PLUGIN_ASSET_ID || file.assetId, "ROBLOX_PLUGIN_ASSET_ID")),
		creatorId: Number(positiveId(env.ROBLOX_CREATOR_ID || file.creatorId, "ROBLOX_CREATOR_ID")),
		creatorType: env.ROBLOX_CREATOR_TYPE || file.creatorType,
		name: file.name,
		description: file.description
	};
	if (config.creatorType !== "User" && config.creatorType !== "Group") {
		fail(`ROBLOX_CREATOR_TYPE must be User or Group, got "${config.creatorType}"`);
	}
	if (typeof config.name !== "string" || config.name === "") fail("scripts/publish.json needs a name");
	if (typeof config.description !== "string") fail("scripts/publish.json needs a description");
	return config;
}

function readArtifact() {
	const path = join(ROOT, ARTIFACT);
	if (!existsSync(path)) fail(`${ARTIFACT} does not exist, build it first with "npm run build:rbxm"`);

	const content = readFileSync(path);
	if (content.subarray(0, 8).toString("latin1") !== "<roblox!") fail(`${ARTIFACT} is not a binary Roblox model`);
	if (content.length > MAX_INPUT_SIZE) fail(`${ARTIFACT} is larger than 100 MiB`);
	return content;
}

function checkIcons() {
	// "asphalt sync studio" generates references to local files that only exist on the machine that ran it
	const icons = readFileSync(join(ROOT, "src/Generated/PluginIcons.luau"), "utf8");
	if (icons.includes("rbxasset://")) {
		fail(
			'the plugin icons are local Studio files, upload them with "npm run icons:sync" and rebuild before publishing'
		);
	}
}

function engineScript(config) {
	const json = JSON.stringify(config);
	if (json.includes("]==]")) fail("the publish configuration can't contain ]==]");

	const engine = readFileSync(join(ROOT, "scripts/publish-engine.luau"), "utf8");
	return `local CONFIG = game:GetService("HttpService"):JSONDecode([==[${json}]==])\n${engine}`;
}

async function request(apiKey, method, url, body) {
	const target = new URL(url);
	if (target.protocol !== "https:" || target.username !== "" || target.password !== "") {
		fail(`refusing to send a request to ${target.origin}`);
	}

	const headers = {};
	// The API key is only ever sent to Roblox's API, never to the upload URL it hands out
	if (target.hostname === "apis.roblox.com") headers["x-api-key"] = apiKey;

	let payload = body;
	if (body !== undefined && !(body instanceof Uint8Array)) {
		payload = JSON.stringify(body);
		headers["Content-Type"] = "application/json";
	} else if (body !== undefined) {
		headers["Content-Type"] = "application/octet-stream";
	}

	// Only reads are retried. Retrying the task creation could publish a second version
	const attempts = method === "GET" ? 4 : 1;
	for (let attempt = 1; ; attempt++) {
		const response = await fetch(target, { method, headers, body: payload, redirect: "error" });
		if (response.ok) {
			const text = await response.text();
			return text === "" ? {} : JSON.parse(text);
		}
		if (attempt < attempts && [429, 500, 502, 503, 504].includes(response.status)) {
			await new Promise((resolve) => setTimeout(resolve, 2000 * 2 ** attempt));
			continue;
		}
		const detail = (await response.text()).slice(0, 500);
		fail(`${method} ${target.hostname}${target.pathname} failed with HTTP ${response.status}: ${detail}`);
	}
}

function resourceUrl(path, universe) {
	if (typeof path !== "string" || !path.startsWith(`universes/${universe}/`) || !/^[A-Za-z0-9/_-]+$/.test(path)) {
		fail(`unexpected Open Cloud resource path: ${path}`);
	}
	return BASE + path;
}

async function waitForTask(apiKey, task, universe, assetId) {
	const url = resourceUrl(task.path, universe);
	const deadline = Date.now() + (TASK_TIMEOUT_SECONDS + 120) * 1000;

	while (["QUEUED", "PROCESSING", "STATE_UNSPECIFIED"].includes(task.state)) {
		if (Date.now() > deadline) fail(`the publishing task timed out, check ${task.path} before trying again`);
		await new Promise((resolve) => setTimeout(resolve, 3000));
		task = await request(apiKey, "GET", url);
	}
	if (task.state !== "COMPLETE") {
		fail(`the publishing task ended as ${task.state}: ${JSON.stringify(task.error ?? {})}`);
	}

	const marker = new RegExp(`^EverythingLabsPublished:${assetId}:([1-9][0-9]*)$`);
	for (const result of task.output?.results ?? []) {
		const match = typeof result === "string" ? marker.exec(result) : undefined;
		if (match) return match[1];
	}
	fail(`the task finished without reporting a plugin version, check ${task.path} before trying again`);
}

async function main() {
	if (existsSync(join(ROOT, ".env"))) process.loadEnvFile(join(ROOT, ".env"));

	const dryRun = process.argv.includes("--dry-run");
	const config = readConfiguration(process.env);
	const content = readArtifact();
	checkIcons();
	const script = engineScript(config);

	const hash = createHash("sha256").update(content).digest("hex");
	console.log(`${ARTIFACT} (${content.length} bytes, sha256 ${hash})`);
	console.log(`-> plugin ${config.assetId} "${config.name}", owned by ${config.creatorType} ${config.creatorId}`);

	if (dryRun) {
		console.log("Dry run passed, nothing was sent.");
		return;
	}

	const apiKey = process.env.ROBLOX_OPEN_CLOUD_API_KEY;
	if (!apiKey) fail("ROBLOX_OPEN_CLOUD_API_KEY is not set");
	const universe = positiveId(process.env.PUBLISH_UNIVERSE_ID, "PUBLISH_UNIVERSE_ID");
	const place = positiveId(process.env.PUBLISH_PLACE_ID, "PUBLISH_PLACE_ID");

	const input = await request(
		apiKey,
		"POST",
		`${BASE}universes/${universe}/luau-execution-session-task-binary-inputs`,
		{
			size: content.length
		}
	);
	resourceUrl(input.path, universe);
	await request(apiKey, "PUT", input.uploadUri, content);

	const task = await request(
		apiKey,
		"POST",
		`${BASE}universes/${universe}/places/${place}/luau-execution-session-tasks`,
		{ script, timeout: `${TASK_TIMEOUT_SECONDS}s`, binaryInput: input.path, enableBinaryOutput: false }
	);
	console.log(`Publishing task: ${task.path}`);

	const version = await waitForTask(apiKey, task, universe, config.assetId);
	console.log(`Published plugin ${config.assetId}, new version ${version}`);
}

main().catch((error) => fail(error?.stack ?? String(error)));
