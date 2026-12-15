# ParForge: Dry Fire Coach for USPSA & IDPA

ParForge is a free, static web app that builds a dry-fire session around your goals, draws targets at true scale for your screen, and runs a shot timer with par times that adjust as you improve.

## What it does

- **Goal-based session builder.** You pick your sport (USPSA or IDPA), your class, your goals (classify up, speed, consistency, first match, stages, carry), the skills you want to work on most (ranked), and how much time you have (15 minutes is recommended). The plan it builds has three parts:
  - a **warm-up** of slow, perfect reps
  - **focus blocks**, weighted toward your first-ranked skill
  - a **test** at the end: a classifier, stage sim or standard, run cold at par
- **"Not sure of my class."** Instead of picking a class, enter the times you know (draw to first shot, Bill Drill, reload) plus a goal for each. ParForge estimates your level, starts those drills' pars at your actual times, scales every other drill's par to match how fast you are, and shows a progress bar toward each goal on your plan and Progress page.
- **Random stage generator** (the 🎲 Stages page). It draws a full bay: sky, back berm, side berms, gravel, barrels and walls. The targets are a random mix of paper, no-shoots, black hard cover, poppers, single plates, a 6-plate rack and a Texas Star that starts spinning on the start beep. Choose short (≤12 rounds), medium (≤24) or field course (≤32), and turn each target type on or off. Each stage gets a name, a stage brief, a par time for your level, the hit factor at par, and an optional suggested target order. You shoot it from one position on the timer, and you can save the stages you like.
- **Hands-free stage series.** Choose runs per stage (1–10), how many stages (2–25) and a look-over time. The series starts with the stage on screen, then moves through brand-new random stages by itself: a look-over countdown on each new stage (read aloud if voice is on), automatic runs, and auto-advance to the next stage. You don't have to go back to the computer between stages.
- **44 drills.** These cover the draw, reloads, transitions, accuracy, strong/weak hand, entries and exits, and classic standards (Bill Drill, Blake, F.A.S.T., Failure Drill, Accelerator). It also includes Ben Stoeger's *Far Target Standards* with his published par times, **CM 99-11 El Presidente**, classifier-style tests modeled on active USPSA classifiers (24-04, 06-03, 99-46/03-18/24-01, 26-04/05), an IDPA 5×5-style classifier, and mini stage sims with steel, partials and no-shoots.
- **True-scale targets.** You calibrate once by holding a credit card against the screen (or by entering the screen's diagonal), then set how far you stand from the screen. Each target is drawn so it fills the same angle at your eye that the real target would at its real distance. If an array is too wide to fit, the app shrinks everything evenly and tells you how close to stand to get a true sight picture. Phones, laptops and TVs all work, and you can switch to "fill screen" or "timer only" (for paper targets on the wall).
- **Shot timer.** Beeps are scheduled with Web Audio. You get:
  - a random start delay
  - a start tone and a different par tone
  - optional spoken range commands
  - a screen flash on each beep, for when you're wearing ear pro
  - hands-free auto-cycling of reps
  - keyboard shortcuts
- **Par times that move.** Mark each rep ✓ clean or ✕ miss. At the end of a drill, 9–10 clean out of 10 drops the par by 0.10 s, 8 out of 10 keeps it the same, and fewer than 8 raises it by 0.10 s. Your personal pars are saved for each drill.
- **Progress tracking.** The app keeps your streak, a calendar heatmap, your session log and your current pars. Everything is stored in `localStorage`, so there's no account and nothing leaves the device.
- **Works offline.** A service worker caches the app so you can install it as a PWA.

## Run it locally

You don't need a build step. Open `index.html` directly, or serve the folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Host it on GitHub Pages

1. Create a new GitHub repository, for example `parforge`.
2. Push this folder to it:
   ```bash
   git init
   git add .
   git commit -m "ParForge dry fire coach"
   git branch -M main
   git remote add origin https://github.com/<you>/parforge.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment**. Set **Source** to *Deploy from a branch*, **Branch** to `main`, and the folder to `/ (root)`, then save.
4. After a minute or so the site is live at `https://<you>.github.io/parforge/`.

**When you deploy an update, change the `?v=` number on the CSS and JS links in `index.html`.** A CDN in front of the site (Cloudflare on a custom domain, for example) can cache `.js` and `.css` files for hours. A new `?v=` value makes browsers and the CDN fetch the new files right away.

The `.nojekyll` file stops GitHub from running Jekyll on the folder. Netlify, Vercel and Cloudflare Pages also work: point any of them at this folder and leave the build command empty.

## Project layout

```
index.html            app shell
css/styles.css        all styles
js/data.js            drills, classifiers, goals, playbook content  ← edit to add drills
js/targets.js         target drawing + true-scale layout math
js/audio.js           shot-timer beeps (Web Audio) + voice
js/planner.js         session builder, par logic, benchmarks, storage
js/stages.js          random stage generator + bay/berm renderer
js/app.js             UI, routing, session runner
sw.js                 offline cache
```

### Adding a drill

Add an object to `DF.DRILLS` in `js/data.js`:

```js
{
  id: 'my-drill', cat: 'transition', name: 'My Drill', sports: ['uspsa', 'idpa'],
  start: 'Hands relaxed at sides.', setup: 'Two targets at 7 yards.',
  how: 'Draw, two on each.', cues: ['Eyes lead'],
  targets: [{ t: 'paper', x: -1, d: 7 }, { t: 'paper', x: 1, d: 7 }],  // x = yards left/right, d = yards away
  strings: [{ par: [2.4, 1.8, 1.45] }],   // [beginner, intermediate, advanced] seconds
  reps: 10, kind: 'push',                 // push | refine | test
}
```

Target types are `paper` (drawn as a USPSA or IDPA target depending on sport), `noshoot`, `popper` and `plate`. To highlight particular targets for a string, add `focus: [0, 2]` to that string.

## Notes and sources

- Par times are dry-fire starting points. Only the drills marked *Sourced pars* use the author's published numbers, from [Ben Stoeger: Far Target Standards](https://www.benstoeger.com/dryfire-drill-far-target-standards). The progression rule follows Stoeger's par-cutting method ([Mover Sequence](https://www.benstoeger.com/dryfire-drill-mover-sequence)) and the 10/10 → −0.1 s convention used by Pistol Wizard.
- **The classifier-style drills are adaptations, not reproductions.** Only El Presidente's layout is reproduced as written. For the others, get the official stage sheets from [uspsa.org/classifiers](https://uspsa.org/classifiers/). Verify the IDPA 5×5 against the current IDPA rulebook.
- Target dimensions are close approximations. The USPSA Metric target is about 18″×30″ with an A-zone of about 6″×11″. The IDPA target is 18″×30″ with an 8″ -0 circle on the body and a 4″ -0 circle on the head. They're accurate enough for sight-picture work, not for scoring.
- Not affiliated with USPSA or IDPA.

## Safety

Keep all live ammunition out of the dry-fire room. Check that the gun is unloaded, then check again. Point it only at a backstop that would stop a round. When you're done, say "I'm done dry firing," put the gun away, and don't pick it back up for "one more rep."
