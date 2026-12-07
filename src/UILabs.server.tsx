_G.__ROACT_17_MOCK_SCHEDULER__ = undefined;

import React from "@rbxts/react";
import { ReflexProvider } from "@rbxts/react-reflex";
import { Root, createLegacyRoot } from "@rbxts/react-roblox";
import { RunService } from "@rbxts/services";
import { CreateDockWidgets } from "Everything/DockWidgets";
import PluginIcons from "Generated/PluginIcons";
import { RootProducer } from "Reflex";
import Plugin from "UI/Plugin";
import { IsLocalPlugin } from "Utils/MiscUtils";

if (!RunService.IsRunning() || RunService.IsEdit()) {
	const isLocal = IsLocalPlugin(plugin);

	const toolbar = plugin.CreateToolbar(isLocal ? "Everything Labs (DEV)" : "Everything Labs");

	// Everything Labs: the story tree, the controls and the preview are separate dock widgets,
	// each one with a toolbar button that toggles it (see Everything/DockWidgets)
	const dock = CreateDockWidgets(plugin, toolbar, isLocal);
	const stopButton = toolbar.CreateButton("Stop", "Stop Everything Labs", PluginIcons.Stop);

	stopButton.ClickableWhenViewportHidden = true;

	let pluginRoot: Root | undefined = undefined;

	const stopConnection = stopButton.Click.Connect(() => {
		stopButton.SetActive(false);
		dock.CloseAll();
		if (pluginRoot) {
			pluginRoot.unmount();
			pluginRoot = undefined;
			RootProducer.resetState();
		}
	});

	const onDockWidgetToggled = () => {
		// The app starts with the first widget that gets opened, and it keeps running until it's stopped
		if (dock.IsAnyOpen() && !pluginRoot) {
			const pluginApp = (
				<ReflexProvider producer={RootProducer}>
					<Plugin Plugin={plugin} DockWidget={dock.Widgets.Preview} DockWidgets={dock.Widgets}></Plugin>
				</ReflexProvider>
			);

			// Nothing visible is rendered here, each part of the app moves itself to its dock widget (see Everything/WidgetShell)
			pluginRoot = createLegacyRoot(new Instance("Folder"));
			pluginRoot.render(pluginApp);
		}
	};

	const dockEnableConnection = dock.Toggled.Connect(onDockWidgetToggled);
	onDockWidgetToggled();

	plugin.Unloading.Connect(() => {
		if (pluginRoot) {
			pluginRoot.unmount();
		}
		RootProducer.resetState();
		stopConnection.Disconnect();
		dockEnableConnection.Disconnect();
		dock.Destroy();
	});
}
