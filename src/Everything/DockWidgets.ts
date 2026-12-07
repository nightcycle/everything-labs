import { Signal } from "@rbxts/lemon-signal";

/*
   Everything Labs splits the plugin into separate Studio dock widgets instead of one window.
   This file owns the widgets and their toolbar buttons. Nothing in here touches React.
*/

export type WidgetName = "Stories" | "Controls" | "Preview";
export type DockWidgets = Record<WidgetName, DockWidgetPluginGui>;

interface WidgetDefinition {
	// Studio saves the dock position, size and open state of a widget under this id.
	// Changing an id makes every user lose their saved layout for that widget.
	Id: string;
	Title: string;
	ButtonText: string;
	Tooltip: string;
	Icon: string;
	DockState: Enum.InitialDockState;
	Size: Vector2;
	MinSize: Vector2;
}

// Toolbar buttons are created in this order
export const WidgetOrder: WidgetName[] = ["Stories", "Controls", "Preview"];

// TODO: the three buttons share the UI Labs logo until they get their own icons
const PLACEHOLDER_ICON = "rbxassetid://13858107432";
const PLACEHOLDER_ICON_DEV = "rbxassetid://16652065460";

export const WidgetDefinitions: Record<WidgetName, WidgetDefinition> = {
	Stories: {
		Id: "EverythingLabs_Stories",
		Title: "Stories",
		ButtonText: "Stories",
		Tooltip: "Toggle the story tree",
		Icon: PLACEHOLDER_ICON,
		DockState: Enum.InitialDockState.Left,
		Size: new Vector2(280, 500),
		MinSize: new Vector2(160, 200)
	},
	Controls: {
		Id: "EverythingLabs_Controls",
		Title: "Story Controls",
		ButtonText: "Controls",
		Tooltip: "Toggle the story control panel",
		Icon: PLACEHOLDER_ICON,
		DockState: Enum.InitialDockState.Bottom,
		Size: new Vector2(500, 260),
		MinSize: new Vector2(220, 120)
	},
	Preview: {
		Id: "EverythingLabs_Preview",
		Title: "Story Preview",
		ButtonText: "Preview",
		Tooltip: "Toggle the story preview. Stories render in the viewport while it is closed",
		Icon: PLACEHOLDER_ICON,
		DockState: Enum.InitialDockState.Float,
		Size: new Vector2(800, 500),
		MinSize: new Vector2(300, 200)
	}
};

export interface DockController {
	Widgets: DockWidgets;
	Buttons: Record<WidgetName, PluginToolbarButton>;
	// Fires when a widget opens or closes, whatever caused it (toolbar button, the widget's close button, Studio restoring the layout)
	Toggled: Signal<[name: WidgetName, enabled: boolean]>;

	IsAnyOpen(): boolean;
	CloseAll(): void;
	Destroy(): void;
}

export function CreateDockWidgets(plugin: Plugin, toolbar: PluginToolbar, isLocal: boolean): DockController {
	const widgets = {} as DockWidgets;
	const buttons = {} as Record<WidgetName, PluginToolbarButton>;
	const toggled = new Signal<[name: WidgetName, enabled: boolean]>();
	const connections: RBXScriptConnection[] = [];

	for (const name of WidgetOrder) {
		const definition = WidgetDefinitions[name];

		// InitialEnabled is false and it does not override the restore, so Studio reopens whatever was open last session
		const widget = plugin.CreateDockWidgetPluginGui(
			isLocal ? `${definition.Id}_DEV` : definition.Id,
			new DockWidgetPluginGuiInfo(
				definition.DockState,
				false,
				false,
				definition.Size.X,
				definition.Size.Y,
				definition.MinSize.X,
				definition.MinSize.Y
			)
		);
		widget.Title = definition.Title;
		widget.Name = isLocal ? `${definition.Id}(DEV)` : definition.Id;
		widget.ZIndexBehavior = Enum.ZIndexBehavior.Sibling;

		const button = toolbar.CreateButton(
			definition.ButtonText,
			definition.Tooltip,
			isLocal ? PLACEHOLDER_ICON_DEV : definition.Icon
		);
		button.ClickableWhenViewportHidden = true;
		button.SetActive(widget.Enabled);

		connections.push(
			button.Click.Connect(() => {
				widget.Enabled = !widget.Enabled;
			}),
			widget.GetPropertyChangedSignal("Enabled").Connect(() => {
				button.SetActive(widget.Enabled);
				toggled.Fire(name, widget.Enabled);
			})
		);
		widget.BindToClose(() => {
			widget.Enabled = false;
		});

		widgets[name] = widget;
		buttons[name] = button;
	}

	return {
		Widgets: widgets,
		Buttons: buttons,
		Toggled: toggled,

		IsAnyOpen() {
			for (const name of WidgetOrder) {
				if (widgets[name].Enabled) return true;
			}
			return false;
		},
		CloseAll() {
			for (const name of WidgetOrder) {
				widgets[name].Enabled = false;
			}
		},
		Destroy() {
			connections.forEach((connection) => connection.Disconnect());
			toggled.Destroy();
		}
	};
}
