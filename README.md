# Xhale

X (Twitter) without the anxiety, made with ADHD brains in mind. An extension for Chrome and Firefox that asks how long you want when you open X, tells you when that's up, and keeps the feed quiet during your work hours. Inspired by [Larry](https://github.com/dunkedtoast/larry), which does this for Android. No code is shared with it.

## Try it

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. The setup opens by itself. Later, click the Xhale icon for quick switches or all settings.

## What it does

- Asks "Just scrolling?" when you open X: 2, 5 or 10 minutes, or no timer. A small countdown runs in the corner, and when it ends a card offers to close the tab. Time only counts while X is in front, all X tabs share it, and after 5 minutes away the next visit is a new one.
- Says what it hid when time is up: how many bait posts, AI posts and ads. Only the numbers are kept, never which posts
- Offers a breather when time is up: a minute of slow breathing along with an X that opens and closes. It can also start by itself, or stay away
- Lets you just write: X's composer on an empty page, from the question or the popup. No feed behind it, none when it closes, and no clock
- Has a Writer level: home is just the box to post in, no feed, and a click makes it full screen
- Keeps to your hours, 9 to 18 on weekdays unless you change it. Outside them X is back to normal, except that ads, Grok and Premium prompts can stay hidden at any hour. The popup turns it on or off for today.
- Hides ads, Grok, Premium prompts, engagement bait, emotional bait ("BREAKING:", 🚨), posts labelled "Made with AI", posts with a Community Note, reposts, the For you tab, like and view counts
- Stops videos and GIFs from playing until you press play
- Hides Today's News, trends, Who to follow, footer, floating chat, unread badges and menu items you don't use
- Hides posts with words you choose
- Leaves a line where it hid a guess: open the post, or always show that account
- Tells you when you have been on X for as long as you wanted today, if you set a daily limit
- Swaps the X for the bird, Xhale's own, or nothing, if you want

It asks for one permission, storage. Settings sync with your Chrome profile. Nothing is sent anywhere.

## How it works

| File | Job |
| --- | --- |
| `src/settings.js` | The list of options, presets and defaults. Add an option here first. |
| `src/rules.js` | Turns settings into one stylesheet |
| `src/content.js` | Hides posts that have to be read first, fixes tab, title and icon |
| `src/title.js` | Runs inside the page and keeps the unread number out of the tab title |
| `src/autoplay.js` | Runs inside the page and refuses `play()` calls that no click asked for |
| `src/bait.js` | Guesses engagement and emotional bait (English only) and matches muted words |
| `src/labels.js` | X's own words for "Ad" and "Made with AI" in all its languages |
| `src/schedule.js` | Works out from the clock whether Xhale is on, and what stays hidden when it is not |
| `src/visit.js` | The sums for one visit: how long you said, how much is gone |
| `src/timer.js` | Counts time per look and per day, and covers the page when either is up |
| `src/write.js` | Writing mode: hides the page behind X's composer, and notices when it closes. Also the Writer level's home |
| `src/sheet.js` | Puts a stylesheet on the page |
| `src/card.js` | Draws that card, the countdown and the breather. Setup and the trailer use the same one |
| `src/background.js` | Opens setup after install, closes the tab for "Leave X" |
| `pages/` | Setup, popup and the fake X used as a live preview |
| `brand/` | The logo and the character (`mark`) as SVG, and the sketches the character was picked from |
| `publish/` | Everything the store and the website need, see its README. `scripts/release.js` fills it |
| `scripts/firefox.js` | Makes the Firefox version. Only the manifest differs |
| `trailer/` | The announcement video, `trailer/index.html?play` to watch it in a browser. The name in it is `BRAND` in `trailer.js` |

X rebuilt its web app in 2026 and the old `data-testid` names are gone. The rules use links, icon names and data attributes instead. X also serves more than one version of the feed, so test on a real account after changes. Hidden posts shrink to 1px on purpose: X's feed ignores rows of height 0 and would leave a hole.

## Commands

```
npm i && npx playwright install chromium
npm test                    # bait, words, settings, schedule, time limit
npm run test:browser        # the real extension on a copy of X's markup
npm run test:firefox        # the main things again, in Firefox
npm run release             # refill publish/: zip, store text and images, website
node trailer/render.js 60   # needs ffmpeg, python3 with numpy, and the sounds and clips below
```

The trailer's music and effects come from [Epidemic Sound](https://www.epidemicsound.com). The finished video may be shared, the files themselves may not, so `trailer/sounds/` is not in the repo. To render it again, download the stems of "Trick Shot Trap" by Bonkers Beat Club and "A Little More Shine to That" by Auxjack, and the effects named in `trailer/sound.py`, and keep their file names.

The filmed part is a stock clip, named in `trailer/footage.js`. It is not in the repo either. `node trailer/footage.js <folder with the clip>` turns it into frames in `trailer/footage/`, and cuts the man out so the posts can go around him. That step needs a Mac.

## Before publishing

The bird is a trademark of X Corp., and a store reviewer can reject the extension for it. It is off unless someone picks it, and it is in no store text or image. To take it out, remove `bird` from `src/logos.js` and `pages/setup.js`. The extension's own logo, two X's that open as you breathe in, and its character, an X with a finger on its lips, are original drawings (`brand/`).

Not affiliated with X Corp.
