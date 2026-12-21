# Contributing

I’d rather see a small change with a test than a big rewrite I can’t check.

1. Work in `src/`. The standalone HTML file is generated.
2. Run `node tools/build.mjs`, then `node --test tests/devices.test.cjs`. Commit the rebuilt HTML with your changes.
3. Run the browser checks in the [README](README.md). The test opens a local file in an offline Chromium context. Set `CHROMIUM_PATH` if you already have a Chromium binary.
4. On Windows, run `.\tests\windows.ps1` from Windows PowerShell in the project folder if your existing settings allow it. The fixture runs an isolated copy of the launcher with fictional cached devices and a simulated browser handoff. It checks quoting and the empty and single-device cases. It does not test your actual network.
5. For a manual Windows check on your own network, test both **N** and **Y**, verify the new tab opens, and confirm the temporary file disappears after one minute. Check the standard account case without elevation.

Use fictional data in tests, issues and screenshots. Include a counterexample when adding a detection rule. A manufacturer, a streaming service or an upload number alone cannot prove recording. Keep the page functional without a network and test both keyboard and touch controls.
