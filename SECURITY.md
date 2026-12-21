# Privacy and security

## What stays local

Hidden Secrets works from a local file. The page does not contact a server, request camera or microphone access, run port scans, connect to other devices, open streams or collect analytics. It uses no cookies, local storage, database or service worker. The page’s Content Security Policy blocks network requests and permits the built-in script by its build-time hash.

Use it only with information you have permission to review. The program cannot tell you that a room is safe. A camera name, label, or address can be wrong. Some cameras are offline, use different networks or are isolated from other clients.

## What can remain on your computer

The optional Windows helper opens a temporary copy of the app containing IP addresses, hardware addresses and any matching local names. Those details are encoded for transport. They are **not encrypted**. The file lives in your user temp folder for about one minute. Leave the console open until it closes. Your session can continue in the loaded tab after the file is deleted. Reloading that temporary page may fail.

If the helper is stopped early, a copy may remain. After saving your work, press **Windows + R**, type `%TEMP%`, press Enter and look for the `HiddenSecrets-` HTML file created at the time you ran the helper. Delete only your own temporary check files. If you use a shared computer, consider using the plain HTML file with manual entries instead.

The page keeps notes in memory. Use **Clear session** when you finish. That does not delete source files, temporary files, print jobs or downloaded reports. Browser recovery, history, clipboard managers, extensions and backups are outside the app's control. Print headers may include the local file path. Turn them off before sharing a PDF.

## Reporting a problem

Use GitHub’s private vulnerability reporting option if enabled. Otherwise, ask for a private channel in a new issue. Don’t post real addresses, personal information, room details or private reports. A made-up example that shows the same issue is enough.
