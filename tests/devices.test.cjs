const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const d = require("../src/devices.js");
const vendors = require("../src/vendors.js");
const list = raw => d.parseList(raw).items;
const clue = input => d.explain(d.device(input));
test("accepts common hardware address spellings", () => {
  for (const raw of ["ec:71:db:11:ba:00", "ec-71-db-11-ba-00", "ec71.db11.ba00", "EC71DB11BA00"]) {
    assert.equal(d.macAddress(raw), "EC:71:DB:11:BA:00");
    assert.equal(d.maker(raw), "Reolink");
  }
});
test("never treats a private or multicast address as vendor evidence", () => {
  for (const raw of ["00-00-00-00-00-00", "FF:FF:FF:FF:FF:FF", "01:00:5E:00:00:01", "oops"])
    assert.equal(d.macAddress(raw), "");
  const result = clue({mac:"02:AA:8E:00:00:01"});
  assert.equal(result.registered,"");
  assert.match(result.points.join(" "),/locally assigned/);
  assert.equal(result.level,0);
});
test("matches 28-bit assignments only when the extra digit agrees", () => {
  assert.equal(d.maker("A4:DA:22:20:01:01"),"Wyze");
  assert.equal(d.maker("A4:DA:22:30:01:01"),"");
  assert.equal(d.maker("34:46:63:21:01:01"),"Amcrest");
});
test("index contains distinct, usable assignments", () => {
  assert.equal(vendors.size,142);
  for(const [block,name] of vendors) {
    assert.match(block,/^[0-9A-F]{6,7}$/);
    assert.equal(d.maker(block.padEnd(12,"0")),name);
  }
});
test("handles router exports using BOM, CRLF, quotes and commas", () => {
  const [item] = list('\uFEFFDevice Name,IP Address,MAC Address,Manufacturer\r\n"My ""new"", TV",192.168.1.11,ac-cc-8e-00-00-42,"A, B"\r\n');
  assert.equal(item.name,'My "new", TV');
  assert.equal(item.vendor,"A, B");
  assert.equal(item.ip,"192.168.1.11");
  assert.equal(item.mac,"AC:CC:8E:00:00:42");
});
test("supports pasted tabs, semicolons, pipes and multiline fields", () => {
  for (const sep of ["\t",";","|",","]) {
    const [item] = list(`Hostname${sep}Model${sep}Services\n"Porch\nlight"${sep}Lamp${sep}rtsp`);
    assert.equal(item.name,"Porch light");
    assert.equal(item.model,"Lamp");
    assert.equal(item.service,"rtsp");
  }
});
test("understands pasted IP and MAC pairs and skips unparseable rows", () => {
  const parsed = d.parseList("192.168.0.2  e8-27-25-00-01-01 dynamic\nMy TV 192.168.0.5\nnonsense\nMy TV 192.168.0.5");
  assert.equal(parsed.items.length,2);
  assert.equal(parsed.items[0].name,"");
  assert.equal(parsed.items[1].name,"My TV");
  assert.equal(parsed.duplicates,1);
  assert.equal(parsed.ignored,1);
});
test("preserves differing records when a router reuses an IP", () => {
  const parsed = d.parseList("Name,IP\nPhone,192.168.1.5\nTablet,192.168.1.5\nTablet,192.168.1.5");
  assert.equal(parsed.items.length,2);
  assert.equal(parsed.duplicates,1);
});
test("accepts valid names even if an address is malformed and discloses it", () => {
  const parsed = d.parseList("Name,IP,MAC\nPhone,192.168.0.256,zzz");
  assert.equal(parsed.invalid,1);
  assert.equal(parsed.items[0].ip,"");
  assert.equal(parsed.items[0].mac,"");
});
test("rejects invalid or non-device IPv4 entries", () => {
  for (const raw of ["", "127.0.0.1", "300.0.0.2", "224.0.0.2", "255.255.255.255","0.0.0.0","192.168.1"])
    assert.equal(d.ipAddress(raw),"");
});
test("gives honest errors for unreadable or over-limit content", () => {
  for(const raw of ["", "Name,IP\n", "a\nb", 'Name\n"missing', "\x00", "x".repeat(d.MAX_BYTES+1), "a,".repeat(85), "Name\n"+"x\n".repeat(1001)])
    assert.throws(()=>d.parseList(raw));
});
test("handles hostile field names without creating object properties", () => {
  const [item] = list("__proto__,constructor,Name\npolluted,99,Television");
  assert.equal(Object.hasOwn(item,"__proto__"),false);
  assert.equal(item.name,"Television");
  assert.equal(d.clean("\u202ePrivate\x00"),"Private");
});
test("distinguishes labels, streaming, vendors, and generic ports", () => {
  for (const name of ["Cambridge PC", "Camp speaker", "CameraRoll", "Scam", "Xiaomi hub", "Chromecast", "Tapo plug"])
    assert.equal(clue({name}).level,0,name);
  for (const name of ["Baby monitor", "Doorbell", "Front_IP-Cam", "webcam", "Cam01"])
    assert.equal(clue({name}).level,2,name);
  assert.equal(clue({name:"Office",service:"ONVIF"}).level,2);
  for (const service of ["_rtsp._tcp", "554/tcp", "8554"])
    assert.equal(clue({name:"TV",service}).level,1);
  for (const service of ["8000", "80, 443", "5554", "554 closed", "8554 filtered"])
    assert.equal(clue({name:"Hub",service,usage:"20 GB daily"}).level,0);
  assert.equal(clue({name:"Lamp",vendor:"Wyze"}).level,1);
  assert.equal(clue({mac:"3c:ef:8c:11:22:33"}).level,1);
});
test("no discovery traffic or execution policy overrides in the Windows helper", () => {
  const cmd = readFileSync("Windows Check.cmd","utf8");
  assert.match(cmd,/Get-NetNeighbor/);
  assert.match(cmd,/Get-NetIPConfiguration/);
  assert.doesNotMatch(cmd,/Invoke-WebRequest|Invoke-Expression|Test-NetConnection|Test-Connection|New-Object Net\.|ExecutionPolicy|Resolve-DnsName|curl\.exe/i);
  assert.match(cmd,/finally \{ Remove-Item -LiteralPath \$file/);
});
test("ignores disabled or closed service descriptions", () => {
  for (const service of ["554/tcp closed rtsp", "ONVIF disabled", "no RTSP", "filtered 8554"]) {
    assert.equal(clue({name:"Media server",service}).level,0,service);
  }
  assert.equal(clue({name:"TV",service:"ONVIF disabled, RTSP"}).level,1);
});
test("handles a full 1,000-entry export and realistic pasted Windows text", () => {
  const input = ["Name",...Array.from({length:1000},(_,i)=>"item "+i)].join("\n");
  assert.equal(list(input).length,1000);
  const table = "Interface: 192.168.1.2 --- 0x8\nInternet Address Physical Address Type\n192.168.1.7 00-40-8c-11-22-33 dynamic";
  assert.equal(list(table).length,1);
  assert.equal(d.maker(list(table)[0].mac),"Axis Communications");
});
test("the build embeds fonts and a matching script hash", () => {
  const page = readFileSync("HiddenSecrets.html","utf8");
  const source = page.match(/<script>([\s\S]+)<\/script>/)[1];
  const digest = require("node:crypto").createHash("sha256").update(source).digest("base64");
  assert.ok(page.includes("script-src 'sha256-" + digest + "'"));
  assert.ok(page.includes("connect-src 'none'"));
  assert.equal(page.match(/data:font\/woff;base64/g).length,4);
  assert.ok(page.includes('<template id="windows"></template>'));
});
