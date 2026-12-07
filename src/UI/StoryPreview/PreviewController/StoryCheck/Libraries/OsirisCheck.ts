import { t } from "@rbxts/t";

import { LibCheckReturn } from "../LibraryDefine";

// Osiris (https://github.com/nightcycle/osiris) is a strict wrapper around Iris
export const OsirisKeys: string[] = ["osiris"];

export function OsirisChecker(value: Record<string, unknown>): LibCheckReturn {
	if (value["osiris"] === undefined) return "pass";
	if (!t.table(value["osiris"])) {
		return { Sucess: false, Error: "Osiris library is not valid" };
	}
	if (value["iris"] !== undefined) {
		return { Sucess: false, Error: "Iris and Osiris keys were both given" };
	}

	return "valid";
}
