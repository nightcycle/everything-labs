import React, { PropsWithChildren, useEffect, useMemo, useState } from "@rbxts/react";
import { useProducer, useSelector } from "@rbxts/react-reflex";
import { createPortal } from "@rbxts/react-roblox";
import { DescriptionProvider } from "Context/DescriptionContext";
import { UserInputProvider } from "Context/UserInputContext";
import { useInputBegan, useInputChanged } from "Hooks/Context/UserInput";
import { useTheme } from "Hooks/Reflex/Use/Theme";
import { useConnection } from "Hooks/Utils/Connection";
import { selectPopup } from "Reflex/Overlay";
import OverlayControl from "UI/Overlays/OverlayControl";
import { Div } from "UI/Styles/Div";
import Text from "UI/Styles/Text";
import ProviderStack from "UI/Utils/ProviderStack";

import type { WidgetName } from "./DockWidgets";

import { GetActiveWidget, SetActiveWidget } from "./ActiveWidget";
import { WidgetScope, WidgetScopeContext, useDockWidgets } from "./WidgetScope";

interface WidgetShellProps extends PropsWithChildren {
	Widget: WidgetName;
	// The first resizable panel inside fills the widget
	Fill?: boolean;
	// Shown behind the contents, visible when the widget has nothing to render
	Placeholder?: string;
}

/*
   Moves its children into one of the plugin dock widgets.

   Every dock widget is its own window with its own coordinate space, so each shell provides what the
   app holder provides in the single window layout: mouse/keyboard input, descriptions and an overlay layer.
   It all stays in the same React tree, so the rest of the contexts and the store keep working across widgets.

   When the app is not running in dock widgets (e.g: mounted as a story) this renders the children in place.
*/
function WidgetShell(props: WidgetShellProps) {
	const dockWidgets = useDockWidgets();

	if (dockWidgets === undefined) {
		return <React.Fragment>{props.children}</React.Fragment>;
	}

	return createPortal(
		<Shell Widget={props.Widget} Fill={props.Fill} Placeholder={props.Placeholder}>
			{props.children}
		</Shell>,
		dockWidgets[props.Widget]
	);
}

function Shell(props: WidgetShellProps) {
	const theme = useTheme();
	const popup = useSelector(selectPopup);
	const [holder, setHolder] = useState<Frame>();

	const scope = useMemo(() => {
		const value: WidgetScope = {
			Name: props.Widget,
			Holder: holder,
			Fill: props.Fill ?? false
		};
		return value;
	}, [props.Widget, props.Fill, holder]);

	const background =
		props.Widget === "Stories"
			? theme.SidePanel
			: props.Widget === "Controls"
				? theme.ActionsPanel.Color
				: theme.StoryPanel.DarkColor;

	return (
		<WidgetScopeContext.Provider value={scope}>
			<ProviderStack Providers={[UserInputProvider, DescriptionProvider]}>
				<ActiveWidgetTracker Widget={props.Widget} />
				<frame
					key={"Holder"}
					BackgroundColor3={background}
					BorderSizePixel={0}
					Size={UDim2.fromScale(1, 1)}
					ref={setHolder}
				>
					{props.Placeholder !== undefined && (
						<Text
							key={"Placeholder"}
							Text={props.Placeholder}
							TextColor3={theme.Text.Disabled}
							TextSize={13}
							TextWrapped={true}
							Size={UDim2.fromScale(1, 1)}
							ZIndex={0}
						/>
					)}
					<Div key={"Contents"} Interactable={popup === undefined}>
						{props.children}
					</Div>
					<OverlayControl />
				</frame>
			</ProviderStack>
		</WidgetScopeContext.Provider>
	);
}

interface ActiveWidgetTrackerProps {
	Widget: WidgetName;
}

// Keeps track of the widget the mouse is being used in, and closes popups that were left open in another widget
function ActiveWidgetTracker(props: ActiveWidgetTrackerProps) {
	const popup = useSelector(selectPopup);
	const { resetPopup } = useProducer<RootProducer>();
	const inputBegan = useInputBegan();
	const inputChanged = useInputChanged();

	useConnection(inputChanged, () => {
		SetActiveWidget(props.Widget);
	}, [props.Widget]);
	useConnection(
		inputBegan,
		(input) => {
			SetActiveWidget(props.Widget);

			if (popup === undefined) return;
			if (popup.Owner === props.Widget) return; // the overlay closes itself here

			const isMouse1 = input.UserInputType === Enum.UserInputType.MouseButton1;
			const isMouse2 = input.UserInputType === Enum.UserInputType.MouseButton2;
			if (isMouse1 || isMouse2) resetPopup();
		},
		[props.Widget, popup]
	);

	useEffect(() => {
		// popups always need a widget to be rendered in
		if (GetActiveWidget() === undefined) {
			SetActiveWidget(props.Widget);
		}
		return () => {
			if (GetActiveWidget() === props.Widget) {
				SetActiveWidget(undefined);
			}
		};
	}, [props.Widget]);

	return <React.Fragment></React.Fragment>;
}

export default WidgetShell;
