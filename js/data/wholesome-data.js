/**
 * ForYou — Wholesome Extras Config
 * Edit ONLY this file to personalize all 5 features.
 * Leave values empty ("") to keep a feature hidden until you're ready.
 */
export const wholesomeData = {
  // 1. Live "time since..." counter (format: "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM:SS")
  // If empty, it will automatically try `siteConfig.anniversaryDate` from js/config.js.
  startDate: "2026-08-26",
  counterLabel: "together for",

  // 2. Mood / Season background switcher
  // Options: "auto" | "rose" | "winter" | "spring" | "summer" | "autumn"
  // "auto" picks based on the current month; visitors can always switch it live.
  defaultSeason: "auto",
  showGreeting: true,

  // 3. "Reason of the day" jar — replace these placeholders with your own notes!
  reasons: [
    "You've made someone crazy for you.",
    "Where did you get this smile? i love it.",
    "la..la..la.. me and yuni forver!",
    "Yeah , if today's rough no one going to blame you to take a nap... dont forget to invite me too.",
  ],

  // 4. Voice notes — drop your audio files in assets/audio/ and list them here.
  // Each voice note appears in a cozy mini-player inside the matching "Open when..." letter,
  // or inside the floating voice notes tray if you don't assign a letterMatch.
  voiceNotes: [
    // Example (uncomment when you add a real file):
    // {
    //   id: "vn-miss-me",
    //   title: "Open when you miss me",
    //   src: "assets/audio/voice-note-1.mp3",
    //   note: "A tiny note in my voice.",
    //   letterMatch: "miss me", // optional keyword in the letter title
    // },
  ],

  // 5. Tiny secret easter eggs
  easterEggs: {
    // Triple-clicking "you." in the hero title shows this message + heart shower
    heroClickMessage: "you found a little secret. i love you.",
    // Typing this word anywhere outside an input triggers a heart shower (leave "" to disable)
    secretWord: "mo",
    secretWordMessage: "you really know the magic word.",
    // Special dates in "MM-DD" format (e.g., birthday or anniversary)
    specialDates: [
      // { monthDay: "02-14", message: "happy valentine's day, my love." },
    ],
  },
};
