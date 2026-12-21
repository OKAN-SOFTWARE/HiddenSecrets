/* Pure data operations. Device data is untrusted, even when it came from a router. */
const Devices = (() => {
  const blocks = typeof module === "undefined" ? VENDOR_BLOCKS : require("./vendors.js");
  const MAX_BYTES = 1_048_576;
  const MAX_ROWS = 1000;
  const fields = {
    name: ["name", "device", "devicename", "client", "clientname", "hostname", "dhcpname", "label", "nickname", "friendlyname", "alias"],
    ip: ["ip", "ipaddress", "localip", "ipv4", "ipv4address", "address", "ipaddr", "clientip", "lanip"],
    mac: ["mac", "macaddress", "physicaladdress", "linklayeraddress", "hwaddr", "hwaddress", "hardwareaddress", "clientmac"],
    vendor: ["vendor", "brand", "manufacturer", "make", "company", "manufacturername"],
    model: ["model", "product", "devicetype", "type", "description", "modelname", "category"],
    service: ["service", "services", "ports", "openports", "protocol", "protocols", "advertisedservices"],
    usage: ["upload", "uploaded", "uploads", "upstream", "uploadrate", "datasent", "sent"],
  };
  const aliases = new Map(Object.entries(fields).flatMap(([key, names]) => names.map(n => [n, key])));
  const macPattern = /^(?:[\da-f]{2}[:-]){5}[\da-f]{2}$|^[\da-f]{12}$|^(?:[\da-f]{4}\.){2}[\da-f]{4}$/i;
  const clean = (s, size = 100) => String(s ?? "").replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, size);
  const header = name => aliases.get(name.toLowerCase().replace(/[^a-z0-9]/g, ""));

  function macAddress(raw) {
    if (!macPattern.test(raw)) return "";
    const h = raw.replace(/[-:.]/g, "").toUpperCase();
    if (h === "000000000000" || (parseInt(h.slice(0, 2), 16) & 1)) return "";
    return h.match(/../g).join(":");
  }

  function ipAddress(raw) {
    if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(raw)) return "";
    const octets = raw.split(".").map(Number);
    if (octets.some(x => x > 255) || !octets[0] || octets[0] === 127 || octets[0] >= 224) return "";
    return octets.join(".");
  }

  function maker(mac) {
    const value = macAddress(mac).replaceAll(":", "");
    if (!value || parseInt(value.slice(0, 2), 16) & 2) return "";
    return blocks.get(value.slice(0, 7)) || blocks.get(value.slice(0, 6)) || "";
  }

  function device(input) {
    const out = {};
    for (const field of Object.keys(fields)) out[field] = clean(input[field], field === "service" ? 240 : 100);
    out.ip = ipAddress(out.ip);
    out.mac = macAddress(out.mac);
    if (/^(?:[-?*]|n\/?a|null|\(none\))$/i.test(out.name)) out.name = "";
    return out.name || out.ip || out.mac || out.model ? out : null;
  }

  // One pass over bounded input, including quoted delimiters and embedded newlines.
  function rowsOf(text, sep) {
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i] ?? "\n";
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += c; i++; }
        else quoted = false;
      } else if (c === '"' && !cell.trim()) {
        cell = "";
        quoted = true;
      } else if (c === sep || c === "\n") {
        row.push(cell.trim());
        cell = "";
        if (row.length > 80) throw Error("That list has too many columns. Keep just the device details.");
        if (c === "\n") {
          if (row.some(Boolean)) rows.push(row);
          row = [];
          if (rows.length > MAX_ROWS + 1) throw Error("Please import up to 1,000 rows at a time.");
        }
      } else cell += c;
    }
    if (quoted) throw Error("One of the quotes is missing. Check the last few lines of your list.");
    return rows;
  }

  function parseList(raw) {
    if (typeof raw !== "string" || raw.length > MAX_BYTES || new Blob([raw]).size > MAX_BYTES)
      throw Error("Choose a text or CSV file up to 1 MB.");
    const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
    if (!text || text.includes("\0")) throw Error("Paste device details or choose a UTF-8 text file.");
    const first = text.split("\n", 1)[0].replace(/"(?:[^"]|"")*"/g, "");
    const sep = ["\t", ";", ",", "|"].find(s => first.includes(s)) || ",";
    const rows = rowsOf(text, sep);
    const keys = (rows[0] || []).map(header);
    const titled = keys.some(k => ["name", "ip", "mac", "model"].includes(k));
    if (titled) rows.shift();
    if (rows.length > MAX_ROWS) throw Error("Please import up to 1,000 rows at a time.");
    const results = [];
    let ignored = 0, duplicates = 0, invalid = 0;
    const seen = new Set();
    for (const cells of rows) {
      const record = {};
      if (titled) {
        cells.forEach((value, i) => {
          const key = keys[i];
          if (key && value) record[key] = record[key] ? record[key] + " " + value : value;
        });
      } else {
        // Headerless lists must contain an address. Plain words belong in manual entry.
        if (/^(?:interface|internet address)\b/i.test(cells[0])) { ignored++; continue; }
        const rest = [];
        for (const value of cells.join(" ").split(/\s+/)) {
          if (ipAddress(value)) record.ip = value;
          else if (macAddress(value)) record.mac = value;
          else if (!/^(?:dynamic|static|reachable|stale|\?|\(incomplete\))$/i.test(value)) rest.push(value);
        }
        if (record.ip || record.mac) record.name = rest.join(" ");
      }
      const item = device(record);
      if (!item) { ignored++; continue; }
      if ((record.ip && !item.ip) || (record.mac && !item.mac)) invalid++;
      const signature = JSON.stringify(item);
      if (seen.has(signature)) { duplicates++; continue; }
      seen.add(signature);
      results.push(item);
    }
    if (!results.length) throw Error("I couldn’t find a device. Include a Name column, an IPv4 address or a Wi-Fi address. You can also add one by hand.");
    return {items: results, ignored, duplicates, invalid};
  }

  function explain(d) {
    const registered = maker(d.mac);
    const privateAddress = Boolean(d.mac && (parseInt(d.mac.slice(0, 2), 16) & 2));
    const label = [d.name, d.model, d.vendor].join(" ").replace(/[_./-]/g, " ");
    const service = d.service.replace(/[_./-]/g, " ").split(/[,;|]/)
      .filter(part => !/\b(?:closed|filtered|blocked|disabled|unavailable|unsupported|off|none|no)\b/i.test(part))
      .join(" ");
    const points = [];
    const cameraName = /\b(?:camera|webcam|web cam|cam|ip ?cam(?:era)?|cctv|doorbell|baby monitor|nvr|dvr|network video recorder|videocam|netcam|dashcam|wyzecam|nestcam)s?\d*\b/i.test(label);
    const cameraVendor = !!registered || /\b(?:reolink|hikvision|dahua|wyze|amcrest|arlo|axis communications|ring llc|ezviz|foscam)\b/i.test(label);
    const video = /\bonvif\b/i.test(service);
    const media = /\brtsp[s]?\b/i.test(service);
    // A number on its own cannot establish the application using a port.
    const portHint = /\b(?:554|8554)\b/.test(service);
    if (cameraName) points.push("The name or model mentions camera or recording equipment. A label can be wrong or refer to a device outside.");
    if (video) points.push("The list mentions ONVIF. Cameras, video recorders and other equipment can use it.");
    if (media) points.push("RTSP can control video or audio playback, including saved clips. It doesn’t tell you what’s playing.");
    else if (portHint) points.push("A listed port is sometimes used for streaming. A port number alone can’t identify the service.");
    if (registered) points.push(`Part of the hardware address is registered to ${registered}. This company makes camera products. The exact model is unknown.`);
    else if (cameraVendor) points.push("A name in these details matches a brand that sells cameras. Check the model, since it may be another product.");
    if (!points.length) points.push("These details don’t tell us whether this device can record. Match the name and address with a device you own.");
    if (privateAddress) points.push("This address is locally assigned. Phones and laptops often use a private address that can change.");
    if (d.usage) points.push("Upload figures can include calls or backups. This figure came from your list and doesn’t prove recording.");
    const level = cameraName || video ? 2 : media || portHint || cameraVendor ? 1 : 0;
    return {
      level, points, registered,
      label: level === 2 ? "Camera clue" : level === 1 ? "Worth a look" : "Unidentified",
    };
  }

  // A sample is deliberately kept out of a real session.
  const sample = [
    device({name:"Porch-Cam", model:"Video doorbell", service:"ONVIF, RTSP", ip:"192.0.2.12"}),
    device({name:"Living room TV", service:"RTSP", ip:"192.0.2.21"}),
    device({name:"My phone", mac:"02:00:00:00:00:07", ip:"192.0.2.37"}),
  ];
  return {MAX_BYTES, MAX_ROWS, macAddress, ipAddress, maker, parseList, device, explain, sample, clean};
})();
if (typeof module !== "undefined") module.exports = Devices;
