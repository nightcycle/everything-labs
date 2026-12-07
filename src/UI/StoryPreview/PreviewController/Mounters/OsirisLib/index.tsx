import type Iris from "@rbxts/iris";

import React, { useMemo } from "@rbxts/react";
import { IrisStory } from "@rbxts/ui-labs";
import { StoryInfo } from "@rbxts/ui-labs/src/Typing/Typing";

import { MounterProps } from "..";
import IrisLib from "../IrisLib";

/*
   Osiris re-exports the parts of Iris that are needed to run it inside a story
   (Init, Shutdown, State, UpdateGlobalConfig, Internal), so an Osiris story is mounted as an Iris story.
   Controls are given to the story as Osiris states, and the UserInputService mock is set up in the same way.
*/
export type OsirisStory<T extends StoryInfo> = Omit<IrisStory<T>, "iris" | "use"> & {
	use?: "osiris";
	osiris: typeof Iris;
};

function OsirisLib(props: MounterProps<"OsirisLib">) {
	const result = useMemo(() => {
		const irisResult = { ...props.Result, iris: props.Result.osiris };
		return irisResult as never as MountResults["IrisLib"];
	}, [props.Result]);

	return <IrisLib {...props} Result={result} />;
}

export default OsirisLib;
