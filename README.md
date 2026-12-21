# Hidden Secrets

A quiet way to check a room for signs of a hidden camera and make sense of unfamiliar devices on your Wi-Fi.

I wanted to answer a simple question. If I see a strange device on my Wi-Fi, what should I actually check?

A camera label might belong to the doorbell outside. A TV can show up as a streaming device. And a camera saving footage to a memory card might never show up at all. So the app shows you what caught its attention and lets you decide what to follow up on.

![The bedroom walkthrough with five numbered spots and a checklist](docs/room-check.svg)

## Try it in a minute

1. On GitHub, choose **Code → Download ZIP**, then extract the folder.
2. Double-click **HiddenSecrets.html**. It runs in your browser, even offline.
3. Pick a room and tap a number. If you want to try the device review, open **Devices → Show example**.
4. Open **My report** to save a text file or print to PDF. Save before closing or reloading the tab.

**Using Windows?** You can start with **Windows Check.cmd** instead. Keep it beside the HTML file. It asks before reading a partial list of devices your PC already remembers on connected physical networks. It opens a fresh tab. Leave the helper window open for a minute so it can delete the temporary copy. If Windows blocks it, use the HTML file and your router’s device list.

[Read the full guide](docs/GUIDE.md) · [See how the checks work](docs/DESIGN.md) · [View the example CSV](examples/fictional-devices.csv)

## What you can do

- Walk through a bedroom, living room or bathroom. Each illustration has five spots with a short explanation.
- Paste a router table, open a CSV or add a device by hand. Search by name or hardware address.
- See why a name, a manufacturer or a listed service caught the app’s attention. Mark devices you recognize and flag the ones you want to ask about.
- Keep notes and save a report. Private details stay out of the report unless you include them.

## The part I wouldn’t skip

**No result can confirm a hidden camera or tell you a room is clear.** The app doesn’t open camera feeds, actively probe devices, measure traffic or guess locations from signal strength. Use only network information you’re authorized to review. If you feel unsafe, get somewhere safe first.

No account, API key or server is required. The HTML app makes no external requests. It keeps session data in memory. The optional Windows helper temporarily writes a private HTML copy to your user temp folder. [More on privacy and cleanup](SECURITY.md).

## For developers

The runtime is plain JavaScript, CSS and inline SVG. The Windows helper uses Windows PowerShell. The checked-in HTML file is generated from `src/` and `assets/`. Node.js is only needed to rebuild and test it.

```sh
node tools/build.mjs
node --test tests/devices.test.cjs
```

For browser tests with the same Playwright version used during development, run these commands from the project folder.

```sh
npm install --ignore-scripts --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
node tests/browser.cjs
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the Windows fixture and review checklist.

## License

The code and room illustrations are available under the [MIT License](LICENSE). DM Sans and Fraunces are bundled under their respective [SIL Open Font Licenses](assets/fonts/).
