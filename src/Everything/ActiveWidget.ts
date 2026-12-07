import { Signal } from "@rbxts/lemon-signal";

import type { WidgetName } from "./DockWidgets";

/*
   The widget the mouse was last used in.
   Each dock widget has its own coordinate space, so anything positioned from the mouse (popups, dropdowns)
   has to be rendered in the widget it was opened from. This lives outside of the store so the overlay
   reducer can read it when a popup gets created.

   It stays undefined when the app is not running in dock widgets (e.g: mounted as a story)
*/
let activeWidget: WidgetName | undefined = undefined;

export const OnActiveWidgetChanged = new Signal<[active: WidgetName | "None"]>();

export function GetActiveWidget() {
	return activeWidget;
}

export function SetActiveWidget(name: WidgetName | undefined) {
	if (activeWidget === name) return;
	activeWidget = name;
	OnActiveWidgetChanged.Fire(name ?? "None");
}
