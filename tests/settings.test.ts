import { afterEach, describe, expect, it } from "vitest";

import { createPluginRuntimeTestHost, type PluginRuntimeTestHost } from "@emdash-cms/plugin-test";

import { isTimeZone } from "../src/dates.js";

// UTC comes first in the list; the rest follow alphabetically.
const FIRST = ["UTC"];

let host: PluginRuntimeTestHost | undefined;

afterEach(async () => {
	await host?.dispose();
	host = undefined;
});

async function timeZoneField(): Promise<any> {
	host = await createPluginRuntimeTestHost();
	return host.manifest.admin.settingsSchema?.timeZone;
}

describe("time zone setting", () => {
	it("is a list of every time zone, defaulting to UTC", async () => {
		const field = await timeZoneField();
		expect(field).toMatchObject({ type: "select", default: "UTC" });
		const values: string[] = field.options.map((option: { value: string }) => option.value);
		expect(values.slice(0, FIRST.length)).toEqual(FIRST);
		const rest = values.slice(FIRST.length);
		expect(rest).toEqual([...rest].sort());
		expect(new Set(values).size).toBe(values.length);
		expect(values.length).toBeGreaterThan(400);
		expect(values).toEqual(expect.arrayContaining(["Asia/Tokyo", "Asia/Kolkata", "Europe/Kyiv", "America/New_York"]));
		for (const option of field.options) expect(option.label).toBe(option.value);
	});

	it("lists only names the report accepts", async () => {
		const field = await timeZoneField();
		expect(field.options.filter((option: { value: string }) => !isTimeZone(option.value))).toEqual([]);
	});

	it("saves a listed time zone and refuses anything else", async () => {
		host = await createPluginRuntimeTestHost();
		expect(await host.actions.plugin.updateSettings({ timeZone: "Asia/Tokyo" })).toMatchObject({ success: true });
		expect(await host.inspect.setting("timeZone")).toBe("Asia/Tokyo");
		expect(await host.actions.plugin.updateSettings({ timeZone: "Mars/Olympus" })).toMatchObject({ success: false });
		expect(await host.inspect.setting("timeZone")).toBe("Asia/Tokyo");
	});
});
