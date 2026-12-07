import React, { useEffect } from "@rbxts/react";
import { useProducer } from "@rbxts/react-reflex";
import { WidgetStateProvider } from "Context/WidgetStateContext";
import { DockWidgets } from "Everything/DockWidgets";
import { DockWidgetsProvider } from "Everything/WidgetScope";

import App from "./App";

interface PluginProps {
	Plugin: Plugin;
	DockWidget: DockWidgetPluginGui;
	DockWidgets?: DockWidgets;
}

function Plugin(props: PluginProps) {
	const { setPlugin, setWidget } = useProducer<RootProducer>();

	useEffect(() => {
		setPlugin(props.Plugin);
		setWidget(props.DockWidget);
	}, [props.Plugin, props.DockWidget]);

	return (
		<DockWidgetsProvider Widgets={props.DockWidgets}>
			<WidgetStateProvider DockWidget={props.DockWidget}>
				<App />
			</WidgetStateProvider>
		</DockWidgetsProvider>
	);
}

export default Plugin;
