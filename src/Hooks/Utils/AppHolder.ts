import { useCallback } from "@rbxts/react";
import { useSelector } from "@rbxts/react-reflex";
import { useWidgetScope } from "Everything/WidgetScope";
import { selectHolder } from "Reflex/Interface";

/*
   this hook gives you a function that converts AbsolutePosition to relative position
   based on the main frame that holds the entire plugin UI
   this is needed because when I visualize the plugin in a story the main frame is not at [0, 0]
*/
export function usePosition() {
	const holder = useAppHolder();

	const PositionSet = useCallback(
		(mousePos: Vector2) => {
			if (!holder) return mousePos;

			const anchor = holder.AbsolutePosition;
			return mousePos.sub(anchor);
		},
		[holder]
	);
	return PositionSet;
}

export function useAppHolder() {
	const widgetScope = useWidgetScope();
	const holder = useSelector(selectHolder);

	// each dock widget has its own holder
	return widgetScope ? widgetScope.Holder : holder;
}
