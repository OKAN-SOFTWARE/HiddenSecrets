# How Hidden Secrets works

## From a list to a clue

1. `src/devices.js` reads selected text, validates IPv4 and hardware addresses, strips control characters and keeps supported fields. The parser caps inputs at 1 MiB, 1,000 entries and 80 columns. Exact duplicate rows are skipped. Different devices can share a recycled IP, so an IP match alone never merges records.
2. The local vendor index tries a 28-bit assignment before a 24-bit one. Multicast and locally assigned addresses don’t produce a manufacturer hint.
3. A camera-related name, model or ONVIF label gets **Camera clue**. A matching manufacturer, RTSP label or possible streaming port gets **Worth a look**. Other entries remain **Unidentified**. These are review prompts. There is no probability score. Upload amounts alone never change a label.
4. `src/app.js` escapes device details and notes before inserting them in the page. Examples stay outside the real session. Redacted and private reports share the same data selection function for text and print.
5. `src/room.svg` is a local illustration. `src/rooms.js` supplies its checklist and marker coordinates. Room assignments only come from the person reviewing the list.

The Windows helper gets the connected physical interfaces, then reads existing neighbor entries with usable hardware addresses in private IPv4 ranges. It can include stale entries. Matching DNS cache names are restricted to single local labels under `.local`, `.lan` and `.home.arpa`. No active probes, packet capture or router login are involved. An isolated device, an IPv6-only network or a camera using a memory card can be completely absent.

## Design choices

The [File API](https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications) handles user-selected input. A small bounded parser covers the supported local formats. [Papa Parse](https://www.papaparse.com/docs) is worth revisiting if the project adds large or streaming datasets. Currently the app ships without a third-party JavaScript runtime dependency. [CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src) disables outbound connections. [Playwright](https://playwright.dev/docs/ci) is used only for development.

The fonts are full WOFF conversions of the corresponding regular and italic or bold faces. DM Sans and Fraunces retain their original copyright and license notices in `assets/fonts` and the standalone HTML.

## Sources and limits

- Microsoft documents the [connected interfaces](https://learn.microsoft.com/powershell/module/nettcpip/get-netipconfiguration), [neighbor cache](https://learn.microsoft.com/powershell/module/nettcpip/get-netneighbor) and [DNS cache](https://learn.microsoft.com/powershell/module/dnsclient/get-dnsclientcache).
- [ONVIF Profile S](https://www.onvif.org/profiles/profile-s/) includes both video sources and clients. A generic ONVIF label does not establish profile, model or recording activity. [RFC 7826](https://www.rfc-editor.org/rfc/rfc7826.html) describes RTSP uses including stored content and audio.
- [Apple’s private address documentation](https://support.apple.com/en-us/102509) explains why a phone may appear under different hardware addresses.
- [USENIX research on consumer detectors](https://www.usenix.org/publications/loginonline/sneaky-spy-devices-and-defective-detectors) and [UCL’s usability findings](https://www.ucl.ac.uk/news/2026/aug/spy-device-detectors-fail-users-most-reliant-them) informed the decision to avoid a room safety score.

### Offline address hints

The [IEEE Registration Authority](https://standards.ieee.org/products-programs/regauth/) manages assignments. The bundled index has 142 selected prefixes across eight organizations, checked against the following public registry listings on December 20, 2026. It is intentionally incomplete. An assignment identifies the registrant of an address block. It cannot distinguish a camera from a hub, accessory or another device using that block.

| Organization | Prefixes |
| --- | ---: |
| [Ring](https://maclookup.app/vendors/ring-llc) | 13 |
| [Amcrest](https://maclookup.app/vendors/amcrest-technologies) | 4 |
| [Hikvision](https://maclookup.app/vendors/hangzhou-hikvision-digital-technology-co-ltd) | 84 |
| [Dahua](https://maclookup.app/vendors/zhejiang-dahua-technology-co-ltd) | 27 |
| [Arlo](https://maclookup.app/vendors/arlo-technology) | 3 |
| [Wyze](https://maclookup.app/vendors/wyze-labs-inc) | 6 |
| [Axis Communications](https://maclookup.app/vendors/axis-communications-ab) | 4 |
| [Reolink](https://maclookup.app/vendors/reolink-innovation-limited) | 1 |

The app does not send hardware addresses to lookup sites. When updating the index, verify registration, preserve the assignment length and extend the positive and negative tests.
