import { useMemo } from "@rbxts/react";

import { useWidgetEnabled } from "./WidgetScope";

// Stories render in the viewport while the preview widget is closed
export function useViewportFallback(entry: PreviewEntry) {
	const previewOpen = useWidgetEnabled("Preview");

	return useMemo(() => {
		if (previewOpen || entry.OnWidget || entry.OnViewport) return entry;

		const viewportEntry: PreviewEntry = { ...entry, OnViewport: true };
		return viewportEntry;
	}, [entry, previewOpen]);
}
