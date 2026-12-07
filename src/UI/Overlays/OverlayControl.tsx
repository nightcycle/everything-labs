import React from "@rbxts/react";
import { useSelector } from "@rbxts/react-reflex";
import { useIsActiveWidget, useWidgetScope } from "Everything/WidgetScope";
import { selectPopup } from "Reflex/Overlay";
import { Div } from "UI/Styles/Div";

import DescriptionDisplay from "./DescriptionDisplay";
import MouseIconActions from "./MouseIconActions";

interface OverlayControlProps {}

function setProps(props: OverlayControlProps) {
	return props as Required<OverlayControlProps>;
}

function OverlayControl(setprops: OverlayControlProps) {
	const props = setProps(setprops);
	const popup = useSelector(selectPopup);
	const widgetScope = useWidgetScope();
	const isActiveWidget = useIsActiveWidget();

	return (
		<Div key="Overlays" ZIndex={4}>
			<DescriptionDisplay key={"DescriptionDisplay"} />
			<Div key={"MouseIconActions"} Visible={isActiveWidget}>
				<MouseIconActions />
			</Div>
			{popup && popup.Owner === widgetScope?.Name ? popup.Element : undefined}
		</Div>
	);
}

export default OverlayControl;
