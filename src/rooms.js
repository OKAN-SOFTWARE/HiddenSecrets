// Positions in the room diagram's 800 × 520 coordinate system.
const ROOMS = {
  bedroom: {
    title: "Bedroom",
    areas: [
      ["Bedside electronics", 615, 263, "Look at the clock, lamp and chargers from the bed. Is there a small glass opening facing you that you can’t explain?"],
      ["Pictures & mirrors", 334, 115, "Look along frame edges and at any openings facing the bed. Leave anything fixed to the wall in place."],
      ["Ceiling fixtures", 536, 48, "From the floor, look for anything unusual attached to a light or alarm. Never cover, open or disable a smoke alarm."],
      ["Outlets & adapters", 195, 268, "Check the face of plugs and adapters from a distance. Leave outlets, covers and wires alone."],
      ["Shelves & decorations", 700, 151, "Look at the objects facing the bed. A small opening in a speaker can be normal. Note anything you’d like to ask about."],
    ],
  },
  living: {
    title: "Living room",
    areas: [
      ["Side table & speakers", 615, 263, "Look at the front of the speaker and lamp. Check whether any unexplained opening faces the seating area."],
      ["TV & media equipment", 374, 147, "Look at the TV edges and the devices nearby. Some TVs have built-in cameras. If you’re unsure, check the model with the owner."],
      ["Ceiling fixtures", 536, 48, "Look from the floor for extra attachments. Leave lights, wiring and safety equipment alone."],
      ["Power adapters", 195, 268, "Look at the plugs facing the sofa. Don’t open anything or unplug someone else’s equipment."],
      ["Books & decorations", 700, 151, "Check the line of sight from shelves to the couch. Look for unfamiliar electronics among the everyday objects."],
    ],
  },
  bathroom: {
    title: "Bathroom",
    areas: [
      ["Countertop items", 595, 302, "Look over dispensers, clocks and other objects facing private areas. Leave electrical items alone, especially near water."],
      ["Mirror & frame", 335, 128, "Check the frame and nearby fixtures for unusual openings. A reflection or gap test can’t confirm a hidden camera."],
      ["Light & vent covers", 536, 48, "Look up from the floor for anything added to the vent or light. Don’t climb or remove any covers."],
      ["Hooks & rails", 162, 198, "From a comfortable distance, look at the sides of hooks and rails that face the shower or changing area."],
      ["Shelves & baskets", 700, 151, "Look at the edges of containers facing private areas. If something feels off, step outside before taking notes."],
    ],
  },
};

const GUIDE = [
  ["Where do I start?", "I’d start with the room. Pick the room you’re in, tap a number and look at the same spot around you. If an item isn’t there, choose Skip. You don’t need Wi-Fi for this part."],
  ["Can this actually find a camera?", "It can point out things worth checking. A device name might refer to a doorbell outside. A camera could save recordings to a memory card or use another network. No result here can tell you a room is clear."],
  ["How do I check devices?", "Use a list you have permission to review. On your own router, look for Devices or Connected clients. Copy the table into Devices or add one item by hand. Just visiting somewhere? Use the room check if you don’t have permission."],
  ["What does the Windows check do?", "Extract the full ZIP, then double-click Windows Check.cmd. It reads a partial list your PC already remembers. Entries can be old and many devices won’t appear. Keep its window open for a minute so it can remove a temporary copy. The helper opens a new tab. It never connects to the listed devices."],
  ["What if I’m worried?", "If you feel unsafe, leave first. If there’s immediate danger, call local emergency services. From somewhere safe, write down what you noticed. Don’t dismantle anything, touch safety equipment or confront anyone. Contact the booking platform or local authorities as appropriate."],
  ["Where do my notes go?", "The app keeps your notes in this tab until you clear it, close it or reload. Save a copy from My report before leaving. Reports hide device names, addresses and notes unless you choose to include them. Turn off print headers and footers to hide the local file path. Keep private copies somewhere safe."],
];
