// Creates the one-file distribution with no runtime dependencies.
import {readFileSync, writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
const file = path => new URL("../" + path, import.meta.url);
const read = path => readFileSync(file(path), "utf8").replaceAll("\r\n", "\n").trimEnd();
const scripts = ["vendors", "devices", "rooms", "icons", "app"].map(x => read(`src/${x}.js`));
const script = '"use strict";\n' + scripts.join("\n\n");
const hash = createHash("sha256").update(script).digest("base64");
const fonts = [
  ["DM Sans", 400, "normal", "DMSans_400Regular"],
  ["DM Sans", 700, "normal", "DMSans_700Bold"],
  ["Fraunces", 400, "normal", "Fraunces_400Regular"],
  ["Fraunces", 400, "italic", "Fraunces_400Regular_Italic"],
].map(([family, weight, style, name]) => {
  const data = readFileSync(file(`assets/fonts/${name}.woff`)).toString("base64");
  return `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};font-display:swap;src:url(data:font/woff;base64,${data}) format("woff")}`;
});
const notices = [read("LICENSE"), ...["dm-sans", "fraunces"].map(n => read(`assets/fonts/${n}-OFL.txt`))];
const entries = [
  ["__SCRIPT_HASH__", hash],
  ["/* FONT_FACES */", fonts.join("\n")],
  ["/* STYLE */", read("src/styles.css")],
  ["<!-- ROOM_SVG -->", read("src/room.svg")],
  ["<!-- FONT_NOTICES -->", "<!--\n" + notices.join("\n\n").replaceAll("--", "−−") + "\n-->"],
  ["/* SCRIPT */", script],
];
let html = read("src/index.html");
for (const [key, value] of entries) {
  if (!html.includes(key)) throw Error(`Missing placeholder ${key}`);
  html = html.replace(key, () => value);
}
if (/<\/script/i.test(script)) throw Error("Unexpected script terminator");
writeFileSync(file("HiddenSecrets.html"), html + "\n");
console.log("Built HiddenSecrets.html");

// Keep the README's illustration in sync with the bedroom checklist.
const {default:vm} = await import("node:vm");
const room = vm.runInNewContext(read("src/rooms.js") + "\nROOMS.bedroom", Object.create(null));
const pins = room.areas.map(([,x,y],i) =>
  `<g transform="translate(${x} ${y})"><circle r="23" stroke="#fff" stroke-width="3" fill="${i?"#fffef8":"#205842"}"/><text text-anchor="middle" y="7" font-size="20" font-weight="bold" fill="${i?"#205842":"#fffef8"}">${i+1}</text></g>`
).join("");
const labels = room.areas.map(([name],i) =>
  `<g transform="translate(854 ${163+i*65})"><circle r="17" fill="#205842"/><text text-anchor="middle" y="6" font-size="17" fill="white">${i+1}</text><text x="34" y="7" font-size="20" fill="#213d30">${name.replaceAll("&","&amp;")}</text></g>`
).join("");
const scene = read("src/room.svg").replace("0 0 800 520","0 0 1200 520")
  .replace("</svg>", `<style>.bathroom-only,.living-only{display:none}text{font-family:Arial,sans-serif}</style>${pins}
  <rect x="800" width="400" height="520" fill="#faf9f4"/>
  <text x="836" y="66" font-size="18" fill="#205842">HIDDEN SECRETS</text>
  <text x="834" y="108" font-size="35" fill="#203323" style="font-family:Georgia,serif">Bedroom checklist</text>${labels}
</svg>`);
writeFileSync(file("docs/room-check.svg"), scene + "\n");
