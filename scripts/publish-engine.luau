-- Runs inside Roblox through Open Cloud Luau execution, in the publishing place.
-- scripts/publish.mjs puts a `local CONFIG = ...` line above this and gives the built plugin as the binary input.
local arguments = ... :: { BinaryInput: buffer }

local AssetService = game:GetService("AssetService")
local SerializationService = game:GetService("SerializationService")

local config = CONFIG :: {
	assetId: number,
	name: string,
	description: string,
	creatorId: number,
	creatorType: string,
}

local instances = SerializationService:DeserializeInstancesAsync(arguments.BinaryInput)
assert(#instances == 1, `Expected exactly one plugin root, got {#instances}`)

local root = instances[1]
assert(root:FindFirstChild("UILabs"), "The plugin entry script is missing, this is not the plugin build")

-- The plugin is never parented or run here, the deserialized model is published as it is
local result, version = AssetService:CreateAssetVersionAsync(root, Enum.AssetType.Plugin, config.assetId, {
	Name = config.name,
	Description = config.description,
	CreatorId = config.creatorId,
	CreatorType = if config.creatorType == "Group" then Enum.AssetCreatorType.Group else Enum.AssetCreatorType.User,
})
root:Destroy()

assert(result == Enum.CreateAssetResult.Success, `Plugin publish failed: {result.Name}: {tostring(version)}`)
return `EverythingLabsPublished:{config.assetId}:{tostring(version)}`
