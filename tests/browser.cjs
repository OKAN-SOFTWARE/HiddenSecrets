/* Run after building. Uses a real browser in offline mode and only fictional data. */
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const {mkdtempSync, readFileSync, writeFileSync, rmSync} = require("node:fs");
const {tmpdir} = require("node:os");
const {resolve, join} = require("node:path");
const {pathToFileURL} = require("node:url");
const main = resolve("HiddenSecrets.html");
const file = path => pathToFileURL(path).href;
const output = process.env.HS_QA_DIR;
const temp = mkdtempSync(join(tmpdir(),"hidden-secrets-test-"));
async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const p = await browser.newPage({viewport:{width:1366,height:900},offline:true});
    const errors = [];
    p.setDefaultTimeout(4000);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{ if(m.type()==="error") errors.push(m.text()); });
    p.on("request",r=>{if (/^(https?|wss?):/.test(r.url())) errors.push("Network request " + r.url());});
    const click = action => p.locator(`[data-act="${action}"]:visible`).first().click();
    const go = async id => {
      await p.locator(`nav [href="#${id}"]`).click();
      await p.locator("#"+id).waitFor({state:"visible"});
    };
    const screenshot = async key => {
      if (output) await p.screenshot({path:join(output,key+".png"),fullPage:true});
    };
    const fit = async label => {
      const overflow = await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow<=1, `${label} overflows by ${overflow}px`);
    };
    const savedReport = async () => {
      const download = p.waitForEvent("download");
      await click("download");
      return readFileSync(await (await download).path(),"utf8");
    };
    await p.goto(file(main));
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator(".pin").count(),5);
    assert.equal(await p.evaluate(()=>Array.from(document.fonts).some(f=>f.status==="loaded" && f.family.includes("Fraunces"))),true);
    await screenshot("desktop");
    for(const width of [320,390,540,760,900,945,1024,1120,1440]) {
      await p.setViewportSize({width,height:850});
      await fit("Bedroom at "+width);
      const bounds = await p.locator(".figure").boundingBox();
      for (const pin of await p.locator(".pin").all()) {
        const rect = await pin.boundingBox();
        assert.ok(rect.x>=bounds.x && rect.x+rect.width<=bounds.x+bounds.width && rect.y>=bounds.y && rect.y+rect.height<=bounds.y+bounds.height,"spot bounds "+width);
      }
    }
    await click("guide");
    await p.keyboard.press("Escape");
    await p.locator(".pin").nth(2).click();
    assert.equal(await p.locator("#row-2").getAttribute("aria-expanded"),"true");
    await click("checked");
    await click("skipped");
    await click("note");
    await p.locator("dialog textarea").fill("Private note on the shelf");
    await p.locator("#spot-form .btn").click();
    assert.match(await p.locator("#tally").innerText(),/^3 of 5/);
    await click("checked"); await click("checked");
    await p.locator("#review-result").waitFor();
    await click("next-room");
    assert.equal(await p.locator("#room-kind").inputValue(),"living");
    await screenshot("living");
    await p.selectOption("#room-kind","bathroom");
    await click("theme"); await screenshot("bathroom-dark"); await click("theme");
    await p.selectOption("#room-kind","bedroom");
    assert.match(await p.locator("#tally").innerText(),/^5 of 5/);
    console.log("✓ Room controls, notes, keyboard, progress, dark mode, nine widths");
    await go("devices");
    await screenshot("devices");
    await click("sample");
    await screenshot("example");
    assert.equal(await p.locator(".device").count(),3);
    await go("report");
    assert.doesNotMatch(await p.locator("#sheet").innerText(),/Porch-Cam|Private note|192\.0\.2/);
    await go("devices"); await click("end-sample");
    await click("import");
    await p.locator("#import-form textarea").fill("This is not a device list");
    await p.locator("#import-form .btn:not(label)").click();
    assert.match(await p.locator("#import-form .error").innerText(),/couldn’t find/);
    await p.setInputFiles("#local-file",{name:"example.csv",mimeType:"text/csv",
      buffer:Buffer.from("Name,IP,MAC,Services\nPrivate-doorbell,192.0.2.78,EC:71:DB:03:04:05,RTSP\n<img src=x onerror=alert(1)>,192.0.2.2,,\n")});
    await p.waitForFunction(()=>document.querySelector("#import-form textarea").value.includes("doorbell"));
    await p.locator("#import-form .btn:not(label)").click();
    assert.equal(await p.locator(".device").count(),2);
    assert.equal(await p.locator("img").count(),0);
    assert.match(await p.locator("#detail-0").innerText(),/Reolink/);
    await click("device-note");
    await p.selectOption("#follow-form select", "Outside");
    await p.locator("#follow-form textarea").fill("My private device note");
    await p.locator("#follow-form .btn").click();
    await p.fill("#search","private-doorbell");
    assert.equal(await p.locator(".device").count(),1);
    await p.fill("#search","");
    await click("add");
    await p.locator('#device-form [name="name"]').fill("Tablet 123");
    await p.locator("#device-form .btn").click();
    await click("know");
    assert.match(await p.locator("#device-2").innerText(),/Recognized/);
    console.log("✓ Sample isolation, invalid input, hostile labels, CSV, search, matching and recognition");
    await go("report"); await screenshot("report");
    const hidden = await savedReport();
    assert.match(hidden,/2 items flagged/);
    assert.doesNotMatch(hidden,/192\.0\.2|Private-doorbell|Private note|device note|EC:71|Outside|Reolink|<img|Tablet 123/i);
    if(output) await p.pdf({path:join(output,"redacted.pdf"),format:"A4"});
    await p.check("#private-copy");
    const full = await savedReport();
    for(const s of ["Private-doorbell","Private note","My private device note","Outside","Tablet 123","192.0.2.78"]) assert.ok(full.includes(s));
    await p.setViewportSize({width:340,height:740});
    await fit("Private report");
    await go("devices"); await fit("Devices");
    await click("import"); await fit("Import");
    await p.keyboard.press("Escape");
    await click("clear"); await click("clear-confirm");
    await go("report");
    assert.match(await p.locator("#sheet").innerText(),/Nothing recorded/);
    console.log("✓ Redacted and full text downloads, reset, mobile forms");
    const template = readFileSync(main,"utf8");
    for(const [name, data] of [
      ["single",[{name:"Front-camera.local",ip:"192.168.1.19",mac:"00-40-8C-01-02-03"}]],
      ["empty",[]],
      ["malformed","not an array"]
    ]) {
      const encoded = Buffer.from(JSON.stringify(data)).toString("base64");
      const html = template.replace('<template id="windows"></template>',`<template id="windows">${encoded}</template>`);
      const path = join(temp,name + ".html");
      writeFileSync(path,html);
      await p.goto(file(path));
      await p.locator("#devices").waitFor({state:"visible"});
      if(name==="single") {
        assert.match(await p.locator("#entries").innerText(),/Front-camera\.local/);
        await screenshot("windows-mobile");
      } else assert.match(await p.locator("#devices").innerText(),/no matching|couldn’t be read/);
    }
    assert.deepEqual(errors,[]);
    console.log("✓ Simulated Windows data, errors, no external requests or browser errors");
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e); process.exitCode=1;}).finally(()=>rmSync(temp,{force:true,recursive:true}));
