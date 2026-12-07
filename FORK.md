# Everything Labs

A fork of [UI Labs](https://github.com/PepeElToro41/ui-labs) that is less tied to a single UI window.
Stories, controls, hot reloading and everything else work the same as upstream, so the
[UI Labs documentation](https://pepeeltoro41.github.io/ui-labs/) still applies.

## What is different

### Dock widgets instead of one window

The plugin is split into three Studio dock widgets. Each one has its own toolbar button that toggles it,
and Studio remembers where each one is docked, its size and whether it was open.

| Widget         | Contents                                                    |
| -------------- | ----------------------------------------------------------- |
| Stories        | The story tree, search and plugin options                   |
| Story Controls | The actions panel of the selected story (controls, summary) |
| Story Preview  | The story canvas, mounted story tabs and the toolbar        |

- While **Story Preview** is closed, mounted stories render in the viewport instead.
- The **Stop** button closes every widget and unmounts every story.
- "Mount In Widget" still gives a story its own separate widget.

### Osiris stories

[Osiris](https://github.com/nightcycle/osiris) stories are supported the same way Iris stories are: give the
library in the `osiris` key. The plugin initializes Osiris in the story frame, mocks `UserInputService`,
turns every control into an Osiris state and shuts it down when the story is unmounted, so the story
must not call `Osiris.Init` itself.

```lua
local Osiris = require(ReplicatedStorage.Packages.Osiris)

return {
	osiris = Osiris,
	controls = {
		Title = "Window",
		IsOpened = true,
	},
	story = function(props)
		Osiris:Connect(function()
			Osiris.Widget.Window({
				Arguments = {
					Title = props.controls.Title:get(),
				},
				States = {
					isOpened = props.controls.IsOpened,
				},
			}, function(_)
				Osiris.Widget.Text({
					Arguments = {
						Text = "Hello!",
					},
				})
			end)
		end)
	end,
}
```

## Building

```bash
pnpm install          # pnpm 10, the lockfile does not install with older versions
npm run build:local   # builds everything-labs.rbxm into the local Studio plugins folder
npm run build:rbxm    # builds everything-labs.rbxm in the repository
```

## Publishing

Pushing a version tag builds the plugin and creates a GitHub release with `everything-labs.rbxm` attached:

```bash
git tag v1.6.1-everything.1
git push origin v1.6.1-everything.1
```

This needs no setup. The same workflow (`.github/workflows/release.yml`) also builds every pull request.

### Publishing to Roblox

Roblox has no API key support for plugins (Open Cloud can't upload them), so the only automated way is the
cookie upload that `rojo upload` uses.

- **From your machine**: `npm run publish:roblox -- --asset_id <plugin asset id>`.
  Rojo uses the account that is logged in Studio, nothing has to be stored anywhere.
- **From the release workflow**: optional, it runs on version tags once both of these exist in the repository settings:
  - variable `ROBLOX_PLUGIN_ASSET_ID`: asset id of the plugin to update
  - secret `ROBLOSECURITY`: `.ROBLOSECURITY` cookie of an account that can edit that asset

  The cookie gives full access to the account, so use a separate account that only has access to the plugin.
  Roblox can also invalidate cookies that get used from a new location, so this upload is less reliable than
  the local one. A failed upload does not affect the GitHub release.

The plugin asset has to exist first: publish it once from Studio (right click the built model > Publish as Plugin).

## Pulling changes from UI Labs

```bash
git fetch upstream
git merge upstream/main
```

The fork is written to keep this merge small. Everything new lives in `src/Everything/`, plus the Osiris
mounter (`Mounters/OsirisLib`, `StoryCheck/Libraries/OsirisCheck.ts`). Upstream files only get the few lines
that hook those in:

| Upstream file                                       | Change                                                        |
| --------------------------------------------------- | ------------------------------------------------------------- |
| `src/UILabs.server.tsx`                             | Creates the dock widgets and toolbar buttons (largest change) |
| `src/UI/Plugin.tsx`                                 | Provides the dock widgets to the app                          |
| `src/UI/App.tsx`                                    | Story tree and preview are wrapped in a `WidgetShell`         |
| `src/UI/StoryPanel/PanelRender.tsx`                 | Imports the docked actions panel                              |
| `src/UI/StoryPanel/ActionsPanel/index.tsx`          | Hides the pin button when docked                              |
| `src/UI/Holders/ResizableFrame.tsx`                 | Fills the widget when it is the root panel of one             |
| `src/UI/Overlays/OverlayControl.tsx`                | Popups render in the widget they were opened from             |
| `src/Reflex/Overlay.ts`                             | Popups remember the widget they were opened from              |
| `src/Hooks/Utils/AppHolder.ts`                      | Positions are relative to the widget of the component         |
| `src/Context/StoryPanelContext.tsx`                 | A docked actions panel takes no space from the preview        |
| `.../PreviewController/Holders/HolderParenter.tsx`  | Stories go to the viewport while the preview is closed        |
| `.../PreviewController/Mounters/index.tsx`          | Registers the Osiris mounter                                  |
| `.../PreviewController/StoryCheck/LibraryDefine.ts` | Registers the Osiris checker                                  |
| `.../PreviewController/StoryCheck/StoryCheck.ts`    | Adds the Osiris story type                                    |
| `package.json`, `.gitignore`                        | Build output is named `everything-labs.rbxm`, publish script  |

When the app is not given dock widgets (e.g: `Stories/UILabs.story`), all of the above falls back to the
upstream single window layout.
