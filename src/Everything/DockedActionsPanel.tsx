import React from "@rbxts/react";
import ActionsPanel from "UI/StoryPanel/ActionsPanel";

import WidgetShell from "./WidgetShell";

type ActionsPanelProps = Parameters<typeof ActionsPanel>[0];

// The actions panel (controls, summary), moved to its own dock widget
function DockedActionsPanel(props: ActionsPanelProps) {
	return (
		<WidgetShell Widget={"Controls"} Fill={true} Placeholder={"Select a story to see its controls"}>
			<ActionsPanel {...props} />
		</WidgetShell>
	);
}

export default DockedActionsPanel;
