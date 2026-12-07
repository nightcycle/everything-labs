import React, { PropsWithChildren, useMemo } from "@rbxts/react";
import { Div } from "UI/Styles/Div";

import { WidgetScope, WidgetScopeContext } from "./WidgetScope";

interface DockedPanelProps extends PropsWithChildren {
	Scope: WidgetScope;
	HolderProps?: Omit<React.InstanceProps<Frame>, "Size">;
	FrameProps?: Omit<React.InstanceProps<Frame>, "Size" | "Position" | "AnchorPoint">;
}

/*
   Replaces a ResizableFrame when it is the root panel of a dock widget.
   Studio already handles resizing and closing the widget, so the panel only needs to fill it.
*/
function DockedPanel(props: DockedPanelProps) {
	// Only the root panel fills the widget, panels nested inside stay resizable
	const innerScope = useMemo(() => {
		const value: WidgetScope = { ...props.Scope, Fill: false };
		return value;
	}, [props.Scope]);

	return (
		<WidgetScopeContext.Provider value={innerScope}>
			<Div {...props.HolderProps} Size={UDim2.fromScale(1, 1)} Visible={true}>
				<Div key="Contents" {...(props.FrameProps ?? {})}>
					{props["children"] ? props["children"] : undefined}
				</Div>
			</Div>
		</WidgetScopeContext.Provider>
	);
}

export default DockedPanel;
