const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const esc = value => String(value ?? "").replace(/[&<>"']/g, c =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const names = {room:"Room check", devices:"Devices", report:"My report"};
const statusNames = {checked:"Checked", flagged:"Follow up", skipped:"Skipped", pending:"To check"};
const statusIcons = {checked:"check", flagged:"flag", skipped:"minus"};
function emptySession() {
  return {
    room:"bedroom", area:0, checks:{}, devices:[], source:"", warning:"",
    privateCopy:false, sample:false, deviceIndex:-1, filter:"", started:new Date(),
  };
}
let state = emptySession();
const dialog = $("dialog");
const feedback = text => { $("#announce").textContent = text; };
const currentPage = () => Object.hasOwn(names, location.hash.slice(1)) ? location.hash.slice(1) : "room";
const activeRoom = () => ROOMS[state.room];
function roomEntry(room, index) {
  return state.checks[room + index] || {status:"pending", note:""};
}
function modal(title, content) {
  $("#modal").innerHTML = `<div class="modalhead"><h2 id="modal-title">${esc(title)}</h2>
    <button class="square" aria-label="Close" data-act="close">${icon("close")}</button></div>${content}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("[autofocus], input:not([type=hidden]):not([type=file]), textarea")?.focus();
}
function showGuide() {
  modal("Quick guide", GUIDE.map(([q,a],i)=>`<details ${!i?"open":""}>
    <summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("") +
    `<div class="actions"><button class="btn" data-act="close">Got it ${icon("check")}</button></div>`);
}
function areaAction(index, status, note = "") {
  const areas = activeRoom().areas;
  if (status === "pending" && !note) delete state.checks[state.room + index];
  else state.checks[state.room + index] = {status, note};
  const todo = areas.map((_,i) => roomEntry(state.room,i).status === "pending");
  let next = todo.findIndex((x,i) => x && i > index);
  if (next < 0) next = todo.indexOf(true);
  state.area = status === "pending" ? index : next;
  feedback(`${areas[index][0]}. ${statusNames[status]}. ${todo.filter(Boolean).length} left.`);
  renderRoom();
  ($(`#row-${state.area}`) || $("#review-result"))?.focus({preventScroll:true});
}
function noteDialog(index) {
  const current = roomEntry(state.room,index);
  modal(activeRoom().areas[index][0], `<p>What caught your eye? A short description is enough. Leave out names and private details.</p>
    <form id="spot-form" data-index="${index}" autocomplete="off">
      <label class="field">My note <small>(optional)</small><textarea name="note" maxlength="600" spellcheck="false" rows="4" placeholder="I noticed a small opening on the clock facing the bed.">${esc(current.note)}</textarea></label>
      <label class="choice"><input type="checkbox" name="flag" ${current.status !== "checked"?"checked":""}>Flag this spot for follow-up</label>
      <div class="actions"><button type="button" class="bare" data-act="close">Cancel</button><button class="btn">Save to report</button></div>
    </form>`);
}
function renderRoom() {
  const {title, areas} = activeRoom();
  $("#figure").dataset.kind = state.room;
  $("#figure").setAttribute("aria-label", title + " illustration");
  $("#room-kind").value = state.room;
  const kindIcon = {bedroom:"bed", living:"sofa", bathroom:"bath"}[state.room];
  $("#room-select .icon").outerHTML = icon(kindIcon);
  const entries = areas.map((_,i) => roomEntry(state.room,i));
  const done = entries.filter(e => e.status !== "pending").length;
  $("#tally").textContent = `${done} of ${areas.length} reviewed`;
  $(".meter").innerHTML = entries.map(e => `<span class="${e.status}"></span>`).join("");
  const badge = i => statusIcons[entries[i].status] ? icon(statusIcons[entries[i].status]) : i + 1;
  $("#spots").innerHTML = areas.map(([label,x,y],i) => `<button class="pin" data-act="spot" data-index="${i}"
      style="left:${x/8}%;top:${y/5.2}%" data-state="${entries[i].status}" title="${esc(label)}"
      aria-label="Spot ${i+1}, ${esc(label)}, ${statusNames[entries[i].status]}" aria-controls="row-${i}" aria-pressed="${state.area === i}">${badge(i)}</button>`).join("");
  $("#list").innerHTML = areas.map(([label,,,guide], i) => {
    const active = state.area === i;
    const {status,note} = entries[i];
    const pending = status === "pending";
    return `<div class="checkrow">
      <button class="row-title" id="row-${i}" data-act="row" data-index="${i}" aria-expanded="${active}" aria-controls="tip-${i}">
        <span class="number ${status}" aria-hidden="true">${badge(i)}</span>${esc(label)}
        <span class="sr-only">${statusNames[status]}</span>${icon(active?"up":"down")}</button>
      <div id="tip-${i}" class="instructions" ${active?"":"hidden"}><p>${esc(guide)}</p>
        ${note?`<p class="note">${esc(note)}</p>`:""}
        <div class="actions" data-index="${i}">
          ${pending?`<button class="btn small" data-act="checked">${icon("check")}Mark checked</button>`:
            `<button class="btn light small" data-act="pending">Undo</button>`}
          <button class="bare" data-act="note">${icon("flag")}${note || status==="flagged" ? "Edit note" : "Flag"}</button>
          ${pending?`<button class="bare" data-act="skipped">Skip</button>`:""}
        </div>
      </div></div>`;
  }).join("") + (done === areas.length && state.area < 0 ? `<div class="actions complete">
     <a id="review-result" class="btn small" href="#report">View report ${icon("arrow")}</a>
     <button class="bare" data-act="next-room">Next room</button></div>` : "");
}
function importDialog() {
  modal("Bring in a device list", `<p>Copy the list from your router’s <strong>Devices</strong> or <strong>Connected clients</strong> screen. Use only information you’re allowed to review.</p>
    <form id="import-form" autocomplete="off">
      <label class="btn light file-label" for="local-file">${icon("import")}Choose a file</label>
      <input id="local-file" type="file" class="sr-only" accept=".csv,.tsv,.txt,text/csv,text/plain">
      <label class="field">Or paste a table <small>· CSV, TSV or text up to 1 MB</small>
        <textarea name="raw" rows="5" placeholder="Name, IP, Model&#10;Kitchen TV, 192.0.2.8, Smart TV" spellcheck="false" maxlength="1048576"></textarea>
      </label>
      <p class="error" role="alert"></p>
      <details><summary>Which columns work?</summary><p>Name, IP, MAC, Vendor, Model, Services and Upload. Only one of Name, Model, IP or MAC is needed. For a list without headings, include an IPv4 or hardware address in each row.</p></details>
      <div class="actions"><button type="button" data-act="close" class="bare">Cancel</button>
        <button class="btn">Review list ${icon("arrow")}</button></div></form>`);
}
function addDialog() {
  modal("Add one device", `<p>Enter what you can see in your own router app. If you only know the name, that’s fine.</p>
    <form id="device-form" autocomplete="off">
      <label class="field">Device name<input name="name" maxlength="100" placeholder="e.g. Hallway speaker"></label>
      <div class="field-row"><label class="field">Brand<input name="vendor" maxlength="100"></label>
        <label class="field">Model or type<input name="model" maxlength="100"></label></div>
      <details style="margin-top:18px"><summary>More details (optional)</summary>
        <div class="field-row"><label class="field">IP address<input name="ip" placeholder="192.0.2.10" maxlength="15"></label>
          <label class="field">Wi-Fi address (MAC)<input name="mac" placeholder="02:00:00:00:00:07" maxlength="17"></label></div>
        <label class="field">Listed services<input name="service" maxlength="240"></label>
        <label class="field">Upload <small>(include units and time period)</small><input name="usage" maxlength="100"></label>
      </details><p class="error" role="alert"></p>
      <div class="actions"><button type="button" data-act="close" class="bare">Cancel</button><button class="btn">Add device</button></div>
    </form>`);
}
function storeDevices(items, source, warning = "") {
  const signatures = new Set(state.devices.map(x => JSON.stringify(x.data)));
  const fresh = items.filter(d => !signatures.has(JSON.stringify(d)));
  if (!fresh.length) throw Error("Those details are already in your list.");
  if (fresh.length + state.devices.length > Devices.MAX_ROWS) throw Error("This session can hold 1,000 devices. Save a report before starting another one.");
  const entries = fresh.map(data => ({data, clue:Devices.explain(data), status:"open", note:"", room:"", source}));
  entries.sort((a,b) => b.clue.level - a.clue.level);
  state.deviceIndex = state.devices.length ? state.devices.length : 0;
  state.devices.push(...entries);
  state.sample = false;
  state.filter = "";
  if (source === "Windows") state.source = "Windows";
  const repeated = items.length - fresh.length;
  state.warning = warning + (repeated ? ` ${repeated} already on your list.` : "");
  feedback(`Added ${entries.length} device entries.`);
}
const examples = Devices.sample.map(data => ({data, clue:Devices.explain(data), source:"Sample", status:"open", room:"", note:""}));
function deviceTitle(d,i) {
  return d.name || d.model || d.vendor || `Device ${i+1}`;
}
function displayStatus(entry) {
  if (entry.status === "known") return ["ok", "Recognized"];
  if (entry.status === "flagged") return ["warm", "Follow up"];
  return [entry.clue.level ? "warm" : "", entry.clue.label];
}
function deviceRow(entry,i) {
  const {data, clue, status, note, room, source} = entry;
  const [tone, label] = displayStatus(entry);
  const title = deviceTitle(data,i);
  const visible = state.deviceIndex === i;
  const attrs = [["Source", source],["IP address",data.ip],["Hardware address",data.mac],["Brand",data.vendor],["Model",data.model],["Services",data.service],["Reported upload",data.usage],["Room you chose",room]];
  const subtitle = [data.ip, data.vendor || clue.registered || data.model].filter(x => x && x!==title).join(" · ") || source;
  return `<article class="panel device" data-index="${i}">
    <button class="device-summary" id="device-${i}" data-act="explain" aria-expanded="${visible}" aria-controls="detail-${i}">
      ${icon("laptop")}<span class="device-name"><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></span>
      <span class="status ${tone}">${label}</span>${icon(visible?"up":"down")}</button>
    <div id="detail-${i}" class="info" ${visible?"":"hidden"}>
      ${visible?`<ul>${clue.points.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>
      <dl>${attrs.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      ${note?`<p class="note">${esc(note)}</p>`:""}
      ${state.sample?'<p>Sample only. Real entries let you mark devices you recognize or flag them for follow-up.</p>':
        `<div class="actions">
          <button class="btn small" data-act="know">${icon("check")}${status==="known"?"Undo recognition":"I recognize this"}</button>
          <button class="btn light small" data-act="device-note">${icon("flag")}${status==="flagged"||note?"Edit follow-up":"Flag for follow-up"}</button>
          <button class="bare" data-act="remove-device">${icon("trash")}Remove</button>
        </div>`}`:""}
    </div></article>`;
}
function renderEntries() {
  const entries = state.sample ? examples : state.devices;
  const query = state.filter.toLowerCase().trim();
  const address = query.replace(/[-:. ]/g, "");
  const hardwareQuery = /^[a-f\d]{4,12}$/.test(address);
  $("#entries").innerHTML = entries.map((d,i) =>
    (!query || (hardwareQuery && d.data.mac.replaceAll(":", "").toLowerCase().includes(address)) || [...Object.values(d.data), d.clue.registered, d.room, displayStatus(d)[1]].join(" ").toLowerCase().includes(query))
      ? deviceRow(d,i) : "").join("") || "<p>No matches. Try a shorter name or clear the search.</p>";
}
function renderDevices() {
  const loaded = state.sample || state.devices.length > 0;
  const windows = state.source === "Windows";
  const subtitle = state.sample ? "These three made-up devices won’t appear in your report." :
    windows ? "Your Windows list can be incomplete or out of date. Add your router’s list for more context." :
    "Check a list you’re allowed to review. Nothing gets sent to a server.";
  const intro = `<div class="intro"><div><h1>${state.sample?"Sample": "Check your"} <em>devices.</em></h1><p>${subtitle}</p></div>
    ${loaded ? state.sample ? '<button class="btn" data-act="end-sample">Leave sample</button>' :
    `<div class="actions"><button class="btn light" data-act="add">${icon("plus")}Add one</button><button class="btn" data-act="import">${icon("import")}Import list</button></div>` : ""}</div>`;
  $("#devices").innerHTML = intro +
    (state.warning && !state.sample ? `<p class="ribbons warm" role="status">${esc(state.warning)}</p>` : "") +
    (loaded ? `<div class="toolbar"><h2>${state.sample?"Example list":`${state.devices.length} ${state.devices.length===1?"entry":"entries"} · ${state.devices.filter(d=>d.status==="known").length} recognized`}</h2>
      <input type="search" id="search" aria-label="Search devices" placeholder="Name or Wi-Fi address" value="${esc(state.filter)}" autocomplete="off"></div>
      <div id="entries"></div>
      <div class="ribbon"><div><h3>What’s next?</h3><p>These clues can’t tell you where a device is or whether it’s recording.</p></div>
      <a class="btn border" href="${state.sample?"#room":"#report"}">${state.sample?"Room check":"View report"} ${icon("arrow")}</a></div>` :
    `<div class="cards">
      <div class="panel card"><div class="tile-icon">${icon("import")}</div><h2>Use your router’s list</h2>
        <p>Paste a table or open a file. Look for “Connected devices” in your Wi-Fi app.</p>
        <button class="btn" data-act="import">Import list ${icon("arrow")}</button></div>
      <div class="panel card"><div class="tile-icon">${icon("plus")}</div><h2>Check one device</h2>
        <p>Spotted a name you don’t recognize? Type it in along with any details you have.</p>
        <button class="btn border" data-act="add">Add a device</button></div>
      <div class="panel card"><div class="tile-icon">${icon("eye")}</div><h2>Try a sample</h2>
        <p>See why a doorbell and a TV can both show up when you look for camera clues.</p>
        <button class="btn border" data-act="sample">Show example</button></div>
    </div>
    <div class="ribbons"><h3>Using Windows?</h3><p>Open <strong>Windows Check.cmd</strong> from the extracted project ZIP to review what your PC already remembers. It opens a new session. This page can’t read your Wi-Fi by itself.</p>
    <button class="bare" data-act="guide">How it works</button></div>
    <p class="hint">A list can miss devices on other networks and cameras that record offline.</p>`);
  if (loaded) renderEntries();
}
function deviceNote(i) {
  const d = state.devices[i];
  modal("Follow up on this device", `<p>Only choose a room if you have a reason to place the device there.</p>
    <form id="follow-form" data-index="${i}" autocomplete="off">
      <label class="field">Room<select name="room" class="control"><option value="">I’m not sure</option>
      ${[...Object.values(ROOMS).map(r=>r.title),"Outside","Other"].map(n=>`<option ${n===d.room?"selected":""}>${n}</option>`).join("")}</select></label>
      <label class="field">My note <small>(optional)</small><textarea name="note" spellcheck="false" maxlength="600" rows="4">${esc(d.note)}</textarea></label>
      <div class="actions">${d.status==="flagged"?`<button type="button" class="bare" data-act="unflag" data-index="${i}">Remove flag</button>`:""}
      <button class="btn">Save to report</button></div></form>`);
}

function reportRows() {
  const show = state.privateCopy;
  const sections = [];
  for (const [key, room] of Object.entries(ROOMS)) {
    const entries = room.areas.map((a,i) => roomEntry(key,i));
    if (entries.every(e => e.status === "pending" && !e.note)) continue;
    sections.push({name:room.title, rows:room.areas.map(([name],i) => {
      const {status,note} = entries[i];
      return {name, label:statusNames[status], lines:note ? [show ? note : "Note hidden"] : []};
    })});
  }
  if (state.devices.length) {
    sections.push({name:"Devices", rows:state.devices.map((entry,i) => {
      const {data, note, room, source, clue} = entry;
      const name = show ? deviceTitle(data,i) : `Device ${i+1}`;
      const label = displayStatus(entry)[1];
      const lines = [label === clue.label ? source : source + " · " + clue.label];
      if (show) {
        const details = [data.vendor, data.model, data.ip, data.mac, data.service, data.usage].filter(Boolean);
        if (details.length) lines.push(details.join(" · "));
        lines.push(...clue.points);
        if (room) lines.push("Room selected by you — " + room);
      }
      if (note) lines.push(show ? note : "Note hidden");
      return {name, label, lines};
    })});
  }
  const flags = sections.flatMap(s=>s.rows).filter(r=>r.label === "Follow up").length;
  const heading = `${state.started.toLocaleString()} · ${flags} ${flags===1?"item":"items"} flagged for follow-up`;
  const privacy = show ? "Private copy. Includes any device details and notes you entered." : "Device names, addresses, locations and personal notes are hidden.";
  const notice = "This is a record of observations. It can’t confirm or rule out a hidden camera. A device list may be incomplete or out of date.";
  return {sections, heading, privacy, notice};
}
function renderReport() {
  const {sections, heading, privacy, notice} = reportRows();
  const empty = !sections.length;
  $("#report").innerHTML = `<div class="intro"><div><h1>My <em>report.</em></h1><p>Save what you saw while it’s fresh in your mind.</p></div>
    ${empty ? "" : `<div class="actions"><button class="btn light" data-act="download">${icon("download")}Save text</button><button class="btn" data-act="print">${icon("print")}Print or save PDF</button></div>`}</div>
    ${empty?"":`<label class="choice"><input type="checkbox" id="private-copy" ${state.privateCopy?"checked":""}>Include private device details and notes in the preview and saved copy</label>`}
    <div id="sheet" class="panel">
      <h2>${empty ? "Nothing recorded yet" : "Hidden Secrets · Privacy check"}</h2>
      ${empty?`<p>Check a spot, flag a concern or add a device to get started.</p>
        <div class="actions"><a href="#room" class="btn small">Check a room</a><a href="#devices" class="btn light small">Review devices</a></div>`:
        `<p>${esc(heading)}</p><p class="overline">${esc(privacy)}</p>
        ${sections.map(s => `<h3>${esc(s.name)}</h3>
          ${s.rows.map(item => `<div class="report-row"><div class="pair"><strong>${esc(item.name)}</strong>
          <span class="status ${item.label==="Follow up"?"warm":""}">${esc(item.label)}</span></div>
          ${item.lines.map(v=>`<p>${esc(v)}</p>`).join("")}</div>`).join("")}`).join("")}`}
      <p class="footnote">${esc(notice)}</p></div>
    <div class="ribbons"><h3>Something doesn’t feel right?</h3>
    <p>If you feel unsafe, leave first. Contact local emergency services if you’re in immediate danger. Leave equipment in place and report your concern from somewhere safe.</p></div>`;
}
function saveText() {
  const {heading, sections, privacy, notice} = reportRows();
  const lines = ["Hidden Secrets · Privacy check", heading, privacy];
  for (const s of sections) {
    lines.push("", s.name);
    for (const r of s.rows) lines.push("• " + r.name + " — " + r.label, ...r.lines.map(l=>"  " + l));
  }
  lines.push("", notice, "");
  const blob = new Blob([lines.join("\r\n")], {type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = `HiddenSecrets-${state.privateCopy?"private-":""}report.txt`;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 30000);
}
function navigate() {
  const page = currentPage();
  if (dialog.open) dialog.close();
  for (const el of $$("nav a")) {
    if (el.dataset.page === page) el.setAttribute("aria-current","page");
    else el.removeAttribute("aria-current");
  }
  for (const key of Object.keys(names)) $("#" + key).hidden = key !== page;
  document.title = `Hidden Secrets · ${names[page]}`;
  if (page !== "report") state.privateCopy = false;
  if (page === "room") renderRoom();
  if (page === "devices") renderDevices();
  if (page === "report") renderReport();
  else $("#report").replaceChildren();
  $("#main").focus({preventScroll:true});
  window.scrollTo(0,0);
}
function changeRoom(key) {
  state.room = key;
  state.area = activeRoom().areas.findIndex((_,i) => roomEntry(key,i).status === "pending");
  renderRoom();
  feedback(activeRoom().title);
}
function setTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("#theme").innerHTML = icon(dark?"sun":"moon");
  $("#theme").setAttribute("aria-label", dark?"Switch to light mode":"Switch to dark mode");
}
function updateDevice(i, values) {
  Object.assign(state.devices[i], values);
  renderDevices();
  $(`#device-${i}`)?.focus({preventScroll:true});
  feedback("Device updated.");
}
function confirmAction(title, message, action, label, index = "") {
  modal(title, `<p>${esc(message)}</p><div class="actions"><button class="btn light" data-act="close">Cancel</button>
    <button class="btn danger" data-act="${action}" data-index="${index}">${esc(label)}</button></div>`);
}

document.addEventListener("click", e => {
  const button = e.target.closest("[data-act]");
  if (!button) return;
  const i = Number(button.closest("[data-index]")?.dataset.index);
  const action = button.dataset.act;
  switch (action) {
    case "theme": setTheme(!document.documentElement.classList.contains("dark")); break;
    case "guide": showGuide(); break;
    case "close": dialog.close(); break;
    case "spot":
    case "row": {
      state.area = action === "row" && state.area === i ? -1 : i;
      renderRoom();
      const target = $("#row-" + i);
      const focusEl = action === "spot" ? $(`.pin[data-index="${i}"]`) : target;
      focusEl.focus({preventScroll:true});
      if (target.parentElement.getBoundingClientRect().bottom > window.innerHeight)
        target.parentElement.scrollIntoView({block:"nearest"});
      feedback(activeRoom().areas[i][3]);
      break;
    }
    case "pending": case "checked": case "skipped":
      if (action === "pending" && roomEntry(state.room,i).note) {
        confirmAction("Undo this entry?", "This removes the note you saved for this spot.", "reset-spot", "Remove entry", i);
      } else areaAction(i, action);
      break;
    case "reset-spot": dialog.close(); areaAction(i,"pending"); break;
    case "note": noteDialog(i); break;
    case "next-room": {
      const keys = Object.keys(ROOMS);
      changeRoom(keys[(keys.indexOf(state.room)+1) % keys.length]);
      $("#room-kind").focus();
      break;
    }
    case "add": addDialog(); break;
    case "import": importDialog(); break;
    case "sample": case "end-sample":
      state.sample = action === "sample";
      state.filter = ""; state.deviceIndex = 0;
      renderDevices(); $("#main").focus(); break;
    case "explain":
      state.deviceIndex = state.deviceIndex === i ? -1 : i;
      renderEntries();
      $("#device-"+i).focus({preventScroll:true}); break;
    case "know": updateDevice(i,{status:state.devices[i].status==="known"?"open":"known"}); break;
    case "device-note": deviceNote(i); break;
    case "unflag": dialog.close(); updateDevice(i,{status:"open"}); break;
    case "remove-device": confirmAction("Remove device?", "This removes the entry and its note from this session.", "remove-confirm", "Remove", i); break;
    case "remove-confirm":
      dialog.close(); state.devices.splice(i,1);
      state.filter = ""; state.deviceIndex = -1;
      if (!state.devices.length) { state.warning=""; state.source=""; }
      renderDevices(); $("#main").focus({preventScroll:true}); break;
    case "download": saveText(); break;
    case "print": window.print(); break;
    case "clear": confirmAction("Clear this session?", "All checks, device details and notes in this tab will be removed. Copies you already saved will stay on your computer.", "clear-confirm", "Clear session"); break;
    case "clear-confirm":
      dialog.close(); state = emptySession();
      $("#devices").replaceChildren(); $("#report").replaceChildren();
      renderRoom();
      if (location.hash === "#room") navigate();
      else location.hash = "room";
      feedback("Session cleared."); break;
  }
});
dialog.addEventListener("close", () => { if (!dialog.open) $("#modal").replaceChildren(); });
document.addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  const i = Number(form.dataset.index);
  const values = Object.fromEntries(new FormData(form));
  try {
    switch (form.id) {
      case "spot-form":
        dialog.close(); areaAction(i,values.flag?"flagged":"checked",values.note.trim()); return;
      case "follow-form":
        dialog.close(); updateDevice(i,{status:"flagged",room:values.room,note:values.note.trim()}); return;
      case "device-form": {
        const d = Devices.device(values);
        if (values.ip.trim() && !Devices.ipAddress(values.ip.trim())) throw Error("Check the IPv4 address or leave it blank.");
        if (values.mac.trim() && !Devices.macAddress(values.mac.trim())) throw Error("Check the hardware address or leave it blank.");
        if (!d) throw Error("Add a name, model or address so you can identify this device.");
        storeDevices([d], "Added by hand"); break;
      }
      case "import-form": {
        const {items,ignored,duplicates,invalid} = Devices.parseList(values.raw);
        const notes = [];
        if (ignored) notes.push(`Skipped ${ignored} unreadable rows.`);
        if (duplicates) notes.push(`Skipped ${duplicates} repeated rows.`);
        if (invalid) notes.push(`Omitted invalid addresses in ${invalid} rows.`);
        storeDevices(items, "Imported", notes.join(" ")); break;
      }
    }
    dialog.close();
    renderDevices();
    $("#main").focus();
  } catch (err) {
    const error = form.querySelector(".error");
    if (!error) throw err;
    error.textContent = err.message;
  }
});
document.addEventListener("input", e => {
  if (e.target.id === "search") { state.filter=e.target.value; renderEntries(); }
});
document.addEventListener("change", async e => {
  const input = e.target;
  if (input.id === "room-kind") changeRoom(input.value);
  if (input.id === "private-copy") {
    state.privateCopy=input.checked; renderReport(); $("#private-copy").focus({preventScroll:true});
  }
  if (input.id === "local-file") {
    const file = input.files[0];
    if (!file) return;
    const form = input.form;
    const raw = form.elements.raw;
    const error = form.querySelector(".error");
    error.textContent = ""; raw.value = "";
    if (file.size > Devices.MAX_BYTES) { error.textContent="Choose a file up to 1 MB."; return; }
    try {
      const result = await file.text();
      if (input.files[0] === file) raw.value = result;
    } catch { error.textContent="I couldn’t open that file. Try copying the table instead."; }
  }
});
function loadWindows() {
  const data = $("#windows").content.textContent.trim();
  $("#windows").remove();
  if (!data || performance.getEntriesByType("navigation")[0]?.type === "reload") return;
  try {
    if (data.length > 2 * Devices.MAX_BYTES) throw Error("Size");
    const snap = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data), c=>c.charCodeAt(0))));
    if (!Array.isArray(snap) || snap.length>Devices.MAX_ROWS) throw Error("Format");
    const devices = snap.map(d => Devices.device({ip:d.ip, mac:d.mac, name:d.name})).filter(d => d?.ip && d.mac);
    state.source="Windows";
    if (devices.length) storeDevices(devices,"Windows");
    else state.warning="Windows had no matching entries to show. That doesn’t mean there are no cameras. Try your router’s list.";
  } catch {
    state.warning="The Windows list couldn’t be read. Use your router’s list or add one device by hand.";
  }
  history.replaceState(null,"","#devices");
}
for (const el of $$("[data-icon]")) el.outerHTML = icon(el.dataset.icon);
setTheme(false);
loadWindows();
$(".skip").addEventListener("click", event => {
  event.preventDefault();
  $("#main").focus();
});
window.addEventListener("hashchange", navigate);
window.addEventListener("beforeprint",renderReport);
window.addEventListener("afterprint",()=>{ if (currentPage()!=="report") $("#report").replaceChildren(); });
navigate();
