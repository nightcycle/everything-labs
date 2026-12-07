import React, { PropsWithChildren, useContext, useEffect, useState } from "@rbxts/react";

import type { DockWidgets, WidgetName } from "./DockWidgets";

import { GetActiveWidget, OnActiveWidgetChanged } from "./ActiveWidget";

export interface WidgetScope {
	Name: WidgetName;
	// Frame that covers the entire widget, same role as the app holder in the single window layout
	Holder?: Frame;
	// When true, the first resizable panel inside the widget fills it instead of being resizable
	Fill: boolean;
}

const DockWidgetsContext = React.createContext<DockWidgets | undefined>(undefined);
export const WidgetScopeContext = React.createContext<WidgetScope | undefined>(undefined);

interface DockWidgetsProviderProps extends PropsWithChildren {
	Widgets?: DockWidgets;
}

export function DockWidgetsProvider(props: DockWidgetsProviderProps) {
	return <DockWidgetsContext.Provider value={props.Widgets}>{props.children}</DockWidgetsContext.Provider>;
}

// undefined when the app is not running in dock widgets (e.g: mounted as a story), the single window layout is used then
export function useDockWidgets() {
	return useContext(DockWidgetsContext);
}

// The dock widget that the component is rendered in, undefined in the single window layout
export function useWidgetScope() {
	return useContext(WidgetScopeContext);
}

export function useWidgetEnabled(name: WidgetName) {
	const dockWidgets = useDockWidgets();
	const widget = dockWidgets ? dockWidgets[name] : undefined;
	const [enabled, setEnabled] = useState(widget ? widget.Enabled : true);

	useEffect(() => {
		if (!widget) {
			setEnabled(true);
			return;
		}
		setEnabled(widget.Enabled);

		const connection = widget.GetPropertyChangedSignal("Enabled").Connect(() => {
			setEnabled(widget.Enabled);
		});
		return () => connection.Disconnect();
	}, [widget]);

	return enabled;
}

// True when the mouse was last used in the widget of this component. Always true in the single window layout
export function useIsActiveWidget() {
	const scope = useWidgetScope();
	const [active, setActive] = useState(GetActiveWidget);

	useEffect(() => {
		setActive(GetActiveWidget());

		const connection = OnActiveWidgetChanged.Connect(() => {
			setActive(GetActiveWidget());
		});
		return () => connection.Disconnect();
	}, []);

	return active === (scope ? scope.Name : undefined);
}
