/* ParForge — drill, classifier and coaching data.
 *
 * Par times are DRY-FIRE pars in seconds as [beginner, intermediate, advanced].
 *   beginner     ≈ USPSA U/D/C  · IDPA NV/MM
 *   intermediate ≈ USPSA B/A    · IDPA SS/EX
 *   advanced     ≈ USPSA M/GM   · IDPA MA/DM
 * Pars marked `sourced` come straight from the cited author. Everything else is a
 * starting point; the app moves the par for you as you log clean / missed reps.
 *
 * Targets: { t: 'paper'|'noshoot'|'popper'|'plate', x: lateral offset in yards
 *            (+ is right), d: distance in yards, aim: 'head' (optional) }
 * Strings: { label, par:[b,i,a] | null, focus:[target indexes] (optional) }
 *          par null = refinement drill, timer just paces the rep.
 */
window.DF = window.DF || {};

DF.CATEGORIES = {
  draw:       { label: 'Draw',              icon: '⇡', blurb: 'Grip, clear, drive to the target, first shot.' },
  reload:     { label: 'Reloads',           icon: '⟳', blurb: 'Speed, slide-lock and retention reloads.' },
  transition: { label: 'Transitions',       icon: '⇄', blurb: 'Eyes lead, gun follows, stop on the target.' },
  accuracy:   { label: 'Accuracy & Trigger', icon: '◎', blurb: 'Small / far / partial targets, clean presses.' },
  onehand:    { label: 'Strong / Weak Hand', icon: '✋', blurb: 'SHO, WHO and the transfer.' },
  movement:   { label: 'Entries & Exits',   icon: '➜', blurb: 'Get in shooting, get out moving.' },
  standards:  { label: 'Classic Standards', icon: '★', blurb: 'Bill Drill, Blake, FAST, Doubles and friends.' },
  classifier: { label: 'Classifiers',       icon: '◆', blurb: 'El Presidente and classifier-style tests.' },
  stage:      { label: 'Stage Sims',        icon: '▦', blurb: 'Mini stages with arrays, steel, partials.' },
};

const P = (b, i, a) => [b, i, a];

DF.DRILLS = [
  /* ───────────── DRAW ───────────── */
  {
    id: 'draw-7', cat: 'draw', name: 'Draw to A-Zone', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides, facing the target.',
    setup: 'One target at 7 yards.',
    how: 'On the beep, draw and break one clean, called shot in the A-zone / -0.',
    cues: ['Get the full firing grip before the gun leaves the holster', 'Drive the gun straight to your eye-target line', 'Press as the sights / dot arrive, not after'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(1.6, 1.2, 0.95) }], reps: 10, kind: 'push',
  },
  {
    id: 'draw-surrender', cat: 'draw', name: 'Surrender Draw', sports: ['uspsa'],
    start: 'Wrists above shoulders (classic USPSA start).',
    setup: 'One target at 10 yards.',
    how: 'On the beep, drop the hands to the grip and fire one shot. Same draw, different start.',
    cues: ['Drop the hands fast, don\'t reach out', 'Strong hand hits the grip, support hand travels to the meeting point'],
    targets: [{ t: 'paper', x: 0, d: 10 }],
    strings: [{ par: P(1.6, 1.2, 0.95) }], reps: 10, kind: 'push',
  },
  {
    id: 'draw-far', cat: 'draw', name: 'Far Target Draw (25 yd)', sports: ['uspsa', 'idpa'],
    sourced: true, src: 'Ben Stoeger — Far Target Standards',
    srcUrl: 'https://www.benstoeger.com/dryfire-drill-far-target-standards',
    start: 'Wrists above shoulders.',
    setup: 'One target at 25 yards.',
    how: 'Draw and fire one shot with a perfect sight picture for the distance.',
    cues: ['Same speed draw — the extra time is spent confirming the sights', 'Let the dot / front sight settle before you press'],
    targets: [{ t: 'paper', x: 0, d: 25 }],
    strings: [{ par: P(2.0, 1.5, 1.1) }], reps: 10, kind: 'push',
  },
  {
    id: 'draw-doubles', cat: 'draw', name: 'Draw + Doubles', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'One target at 7 yards.',
    how: 'Draw and fire two shots. See the sights lift and return between shots.',
    cues: ['Second shot is called just like the first', 'Grip pressure constant through both presses'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(1.9, 1.45, 1.15) }], reps: 10, kind: 'push',
  },
  {
    id: 'draw-conceal', cat: 'draw', name: 'Concealment Draw', sports: ['idpa'],
    start: 'Hands relaxed at sides, wearing your cover garment.',
    setup: 'One target at 7 yards.',
    how: 'Clear the garment, draw and fire two shots to the -0.',
    cues: ['Support hand clears the garment hard and high', 'Don\'t rush the grip because of the garment'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(2.2, 1.7, 1.35) }], reps: 10, kind: 'push',
  },
  {
    id: 'draw-head', cat: 'draw', name: 'Draw to Headshot', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'One target at 7 yards, head box only.',
    how: 'Draw and fire one shot into the head A-zone / -0.',
    cues: ['Precise aim, not slow aim', 'Treat it like a 25-yard body shot'],
    targets: [{ t: 'paper', x: 0, d: 7, aim: 'head' }],
    strings: [{ par: P(2.0, 1.5, 1.2) }], reps: 10, kind: 'push',
  },
  {
    id: 'draw-slow', cat: 'draw', name: 'Slow-Motion Perfect Draws', sports: ['uspsa', 'idpa'],
    start: 'Hands at sides.',
    setup: 'One target at 10 yards.',
    how: 'Refinement. Draw deliberately and perfectly; the beep paces each rep. Watch for wasted motion.',
    cues: ['Same path every time', 'Grip, clear, rotate, join, extend, press'],
    targets: [{ t: 'paper', x: 0, d: 10 }],
    strings: [{ par: null, pace: 4 }], reps: 8, kind: 'refine',
  },

  /* ───────────── RELOADS ───────────── */
  {
    id: 'reload-1r1', cat: 'reload', name: 'Shot – Reload – Shot', sports: ['uspsa', 'idpa'],
    start: 'Gun on target at full extension, finger in the trigger guard.',
    setup: 'One target at 7 yards. Use empty magazines / dummy rounds.',
    how: 'On the beep press one shot, reload, press one more.',
    cues: ['Eyes stay on the target', 'Bring the gun back to your "workspace", not down to your belt', 'Mag goes in on the same angle every time'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(2.2, 1.6, 1.25) }], reps: 10, kind: 'push',
  },
  {
    id: 'reload-far', cat: 'reload', name: 'Draw 2 – Reload – 2 (25 yd)', sports: ['uspsa', 'idpa'],
    sourced: true, src: 'Ben Stoeger — Far Target Standards',
    srcUrl: 'https://www.benstoeger.com/dryfire-drill-far-target-standards',
    start: 'Wrists above shoulders.',
    setup: 'One target at 25 yards.',
    how: 'Draw and fire two, reload, fire two more.',
    cues: ['Reload starts as the last shot breaks', 'Re-acquire a precise sight picture at distance'],
    targets: [{ t: 'paper', x: 0, d: 25 }],
    strings: [{ par: P(5.0, 4.0, 3.5) }], reps: 10, kind: 'push',
  },
  {
    id: 'reload-double', cat: 'reload', name: 'Double Reload Standards', sports: ['uspsa', 'idpa'],
    sourced: true, src: 'Ben Stoeger — Far Target Standards',
    srcUrl: 'https://www.benstoeger.com/dryfire-drill-far-target-standards',
    start: 'Wrists above shoulders.',
    setup: 'One target at 25 yards. Three magazines.',
    how: 'Draw, fire two, reload, fire two, reload, fire two.',
    cues: ['Two identical reloads', 'Don\'t look at the mag pouch'],
    targets: [{ t: 'paper', x: 0, d: 25 }],
    strings: [{ par: P(8.0, 5.5, 4.5) }], reps: 8, kind: 'push',
  },
  {
    id: 'reload-slidelock', cat: 'reload', name: 'Slide-Lock Reload', sports: ['idpa', 'uspsa'],
    start: 'Gun on target, slide locked back on an empty magazine.',
    setup: 'One target at 7 yards.',
    how: 'On the beep: recognize, drop the empty, seat a fresh mag, release the slide, fire one.',
    cues: ['Slide release or slingshot — same choice every time', 'Fresh mag already moving as the empty drops'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(2.6, 2.0, 1.6) }], reps: 10, kind: 'push',
  },
  {
    id: 'reload-retention', cat: 'reload', name: 'Reload with Retention', sports: ['idpa'],
    start: 'Gun on target.',
    setup: 'One target at 7 yards.',
    how: 'Fire one, perform a reload with retention (stow the partial mag), fire one.',
    cues: ['Stow the partial in a pocket / pouch, not dropped', 'Gun stays pointed downrange in your workspace'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(3.4, 2.7, 2.2) }], reps: 8, kind: 'push',
  },
  {
    id: 'reload-transition', cat: 'reload', name: 'Reload Between Targets', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Two targets at 7 yards, 2 yards apart.',
    how: 'Draw, two on the left target, reload while driving to the right target, two on it.',
    cues: ['Eyes move to the next target while the mag is seating', 'Gun arrives on target already reloaded'],
    targets: [{ t: 'paper', x: -1, d: 7 }, { t: 'paper', x: 1, d: 7 }],
    strings: [{ par: P(3.8, 2.9, 2.3) }], reps: 10, kind: 'push',
  },

  /* ───────────── TRANSITIONS ───────────── */
  {
    id: 'trans-3', cat: 'transition', name: '3-Target Transition', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Three targets at 7 yards, 1 yard apart.',
    how: 'Draw and fire one shot on each target, left to right. Alternate directions each rep.',
    cues: ['Eyes snap to the next target before the gun moves', 'Stop the gun on the target — don\'t swing through'],
    targets: [{ t: 'paper', x: -1, d: 7 }, { t: 'paper', x: 0, d: 7 }, { t: 'paper', x: 1, d: 7 }],
    strings: [{ par: P(2.3, 1.75, 1.4) }], reps: 10, kind: 'push',
  },
  {
    id: 'trans-wide', cat: 'transition', name: 'Wide Transitions', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Three targets at 7 yards, spread wide.',
    how: 'Draw, one shot on the far left, one on the far right, one on the center.',
    cues: ['Drive with the hips on the long swing', 'Decelerate early so the gun stops on the A-zone'],
    targets: [{ t: 'paper', x: -3, d: 7 }, { t: 'paper', x: 0, d: 7 }, { t: 'paper', x: 3, d: 7 }],
    strings: [{ par: P(2.7, 2.05, 1.65) }], reps: 10, kind: 'push',
  },
  {
    id: 'trans-nearfar', cat: 'transition', name: 'Near / Far Change-Up', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'A close target (5 yd) and a far target (20 yd).',
    how: 'Draw, two on the close target, two on the far target. Change your aiming standard, not your speed.',
    cues: ['Fast on close — accept a "good enough" sight picture', 'Wait for the precise picture on the far target'],
    targets: [{ t: 'paper', x: -1, d: 5 }, { t: 'paper', x: 1.5, d: 20 }],
    strings: [{ par: P(2.9, 2.2, 1.75) }], reps: 10, kind: 'push',
  },
  {
    id: 'trans-steel', cat: 'transition', name: 'Paper – Steel – Paper', sports: ['uspsa'],
    start: 'Wrists above shoulders.',
    setup: 'Two paper targets at 7 yards with a popper at 12 yards between them.',
    how: 'Draw, two on the left paper, one on the popper, two on the right paper.',
    cues: ['One well-called shot on steel', 'Don\'t wait to "see" the steel fall in dry fire — call it'],
    targets: [{ t: 'paper', x: -1.5, d: 7 }, { t: 'popper', x: 0, d: 12 }, { t: 'paper', x: 1.5, d: 7 }],
    strings: [{ par: P(3.0, 2.3, 1.85) }], reps: 10, kind: 'push',
  },
  {
    id: 'trans-eyes', cat: 'transition', name: 'Eyes-Lead Refinement', sports: ['uspsa', 'idpa'],
    start: 'Gun on the center target at extension.',
    setup: 'Five targets at 10 yards.',
    how: 'Refinement. On the beep, move your eyes to a target, let the gun follow, press. Smooth, not fast.',
    cues: ['Look at the exact spot you want to hit', 'Gun should arrive with no overshoot'],
    targets: [{ t: 'paper', x: -2, d: 10 }, { t: 'paper', x: -1, d: 10 }, { t: 'paper', x: 0, d: 10 }, { t: 'paper', x: 1, d: 10 }, { t: 'paper', x: 2, d: 10 }],
    strings: [{ par: null, pace: 5 }], reps: 8, kind: 'refine',
  },

  /* ───────────── ACCURACY ───────────── */
  {
    id: 'acc-wall', cat: 'accuracy', name: 'Wall Drill', sports: ['uspsa', 'idpa'],
    start: 'Gun at extension, a few inches from a blank wall / small dot.',
    setup: 'Uses the small aim point shown.',
    how: 'Refinement. Press the trigger without the dot / front sight moving. The beep paces each press.',
    cues: ['Watch the sights through the break', 'Grip pressure doesn\'t change as you press'],
    targets: [{ t: 'plate', x: 0, d: 15 }],
    strings: [{ par: null, pace: 3 }], reps: 15, kind: 'refine',
  },
  {
    id: 'acc-partial', cat: 'accuracy', name: 'Partial Behind No-Shoot', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'One target at 10 yards partially covered by a no-shoot.',
    how: 'Draw and fire two shots on the exposed A-zone.',
    cues: ['Confirm the dot is on the scoring target, not the no-shoot', 'Speed comes from the draw, not the aiming'],
    targets: [{ t: 'paper', x: 0, d: 10 }, { t: 'noshoot', x: 0.28, d: 10 }],
    strings: [{ par: P(2.3, 1.75, 1.4) }], reps: 10, kind: 'push',
  },
  {
    id: 'acc-far6', cat: 'accuracy', name: '6 Rounds at 25', sports: ['uspsa', 'idpa'],
    sourced: true, src: 'Ben Stoeger — Far Target Standards',
    srcUrl: 'https://www.benstoeger.com/dryfire-drill-far-target-standards',
    start: 'Wrists above shoulders.',
    setup: 'One target at 25 yards.',
    how: 'Draw and fire six shots. Call every one.',
    cues: ['Each shot gets the picture it needs', 'Don\'t let the cadence get ahead of the sights'],
    targets: [{ t: 'paper', x: 0, d: 25 }],
    strings: [{ par: P(3.5, 2.3, 2.0) }], reps: 10, kind: 'push',
  },
  {
    id: 'acc-plates', cat: 'accuracy', name: 'Plate Rack', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Six 8" plates at 10 yards.',
    how: 'Draw and fire one shot on each plate, left to right.',
    cues: ['Short, crisp transitions', 'Each plate is its own aimed shot'],
    targets: [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map(x => ({ t: 'plate', x, d: 10 })),
    strings: [{ par: P(4.0, 3.0, 2.4) }], reps: 8, kind: 'push',
  },
  {
    id: 'acc-headbody', cat: 'accuracy', name: 'Head / Body Mix', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Two targets at 7 yards.',
    how: 'Draw, one head shot on the left target, two body shots on the right target.',
    cues: ['Change aiming standard between targets', 'Don\'t slow the transition, slow the last inch'],
    targets: [{ t: 'paper', x: -1, d: 7, aim: 'head' }, { t: 'paper', x: 1, d: 7 }],
    strings: [{ par: P(2.6, 2.0, 1.6) }], reps: 10, kind: 'push',
  },

  /* ───────────── ONE HAND ───────────── */
  {
    id: 'sho-2', cat: 'onehand', name: 'Strong Hand Only', sports: ['uspsa', 'idpa'],
    start: 'Gun at low ready, strong hand only.',
    setup: 'One target at 7 yards.',
    how: 'Raise the gun and fire two shots strong hand only.',
    cues: ['Lock the wrist, slight cant is fine', 'Squeeze the whole hand, not just the trigger finger'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(2.0, 1.5, 1.2) }], reps: 10, kind: 'push',
  },
  {
    id: 'who-2', cat: 'onehand', name: 'Weak Hand Transfer', sports: ['uspsa', 'idpa'],
    start: 'Gun at low ready, freestyle grip.',
    setup: 'One target at 7 yards.',
    how: 'Transfer the gun to your weak hand and fire two shots.',
    cues: ['Weak hand takes a full, high grip before the strong hand leaves', 'Close your strong-side eye if needed — be consistent'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(3.0, 2.3, 1.8) }], reps: 10, kind: 'push',
  },
  {
    id: 'sho-who-far', cat: 'onehand', name: 'Freestyle / SHO / WHO', sports: ['uspsa', 'idpa'],
    sourced: true, src: 'Ben Stoeger — Far Target Standards',
    srcUrl: 'https://www.benstoeger.com/dryfire-drill-far-target-standards',
    start: 'Wrists above shoulders.',
    setup: 'One target at 25 yards.',
    how: 'Draw, two freestyle, two strong hand only, two weak hand only.',
    cues: ['Clean transfer', 'Accept the slower one-handed picture'],
    targets: [{ t: 'paper', x: 0, d: 25 }],
    strings: [{ par: P(8.0, 5.2, 4.5) }], reps: 8, kind: 'push',
  },

  /* ───────────── MOVEMENT ───────────── */
  {
    id: 'mv-entry', cat: 'movement', name: 'Position Entry', sports: ['uspsa', 'idpa'],
    start: 'One big step to the left of your shooting spot, hands at sides.',
    setup: 'Two targets at 10 yards.',
    how: 'On the beep, draw while stepping into position and fire two on each target the moment your feet settle.',
    cues: ['Gun is up and on target before the last step lands', 'Lower your center of gravity to stop'],
    targets: [{ t: 'paper', x: -0.75, d: 10 }, { t: 'paper', x: 0.75, d: 10 }],
    strings: [{ par: P(3.0, 2.35, 1.9) }], reps: 10, kind: 'push',
  },
  {
    id: 'mv-exit', cat: 'movement', name: 'Position Exit', sports: ['uspsa', 'idpa'],
    start: 'In position, hands at sides.',
    setup: 'Two targets at 7 yards.',
    how: 'Draw, two on each target, then explode two steps out of position. Par is when your feet should be moving.',
    cues: ['Start moving as the last shot breaks — not after', 'Push off the outside foot'],
    targets: [{ t: 'paper', x: -0.75, d: 7 }, { t: 'paper', x: 0.75, d: 7 }],
    strings: [{ par: P(2.9, 2.2, 1.75) }], reps: 10, kind: 'push',
  },
  {
    id: 'mv-reload', cat: 'movement', name: 'Reload on the Move', sports: ['uspsa', 'idpa'],
    start: 'In position, gun on target.',
    setup: 'Two targets at 10 yards. Room for 3 steps.',
    how: 'Fire two on the left target, reload while taking three steps, fire two on the right target.',
    cues: ['Reload happens during the steps, not after', 'Gun up and ready as you arrive'],
    targets: [{ t: 'paper', x: -1, d: 10 }, { t: 'paper', x: 1, d: 10 }],
    strings: [{ par: P(4.5, 3.6, 3.0) }], reps: 8, kind: 'push',
  },
  {
    id: 'mv-lean', cat: 'movement', name: 'Barricade Lean (Doorframe)', sports: ['uspsa', 'idpa'],
    start: 'Standing behind a doorframe, hands at sides.',
    setup: 'Two targets at 10 yards; use a doorframe as the barricade.',
    how: 'Lean out to the right, two on each target. Next rep, lean left.',
    cues: ['Lean from the hips, keep the head level', 'Stay off the barricade with the gun'],
    targets: [{ t: 'paper', x: -0.75, d: 10 }, { t: 'paper', x: 0.75, d: 10 }],
    strings: [{ par: P(3.1, 2.4, 1.95) }], reps: 8, kind: 'push',
  },

  /* ───────────── STANDARDS ───────────── */
  {
    id: 'bill', cat: 'standards', name: 'Bill Drill', sports: ['uspsa', 'idpa'],
    src: 'Bill Wilson',
    start: 'Hands relaxed at sides.',
    setup: 'One target at 7 yards.',
    how: 'Draw and fire six shots into the A-zone as fast as you can see the sights return.',
    cues: ['Watch the sights for every shot', 'Hold the gun the same way for shot 1 and shot 6'],
    targets: [{ t: 'paper', x: 0, d: 7 }],
    strings: [{ par: P(2.9, 2.2, 1.8) }], reps: 10, kind: 'push',
  },
  {
    id: 'blake', cat: 'standards', name: 'Blake Drill', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Three targets at 7 yards, 1 yard apart.',
    how: 'Draw and fire two shots on each target.',
    cues: ['Doubles stay the same speed on every target', 'Eyes leave the target as the second shot breaks'],
    targets: [{ t: 'paper', x: -1, d: 7 }, { t: 'paper', x: 0, d: 7 }, { t: 'paper', x: 1, d: 7 }],
    strings: [{ par: P(3.0, 2.3, 1.85) }], reps: 10, kind: 'push',
  },
  {
    id: 'fast', cat: 'standards', name: 'F.A.S.T.', sports: ['uspsa', 'idpa'],
    src: 'Todd Green (pistol-training.com)',
    start: 'Hands relaxed at sides (from concealment if you carry).',
    setup: 'One target at 7 yards: 3×5" box on the head, 8" circle on the body.',
    how: 'Draw, two shots in the head box, reload, four shots in the body circle.',
    cues: ['Precise aim for the head pair', 'Fast reload, then let the body four run'],
    targets: [{ t: 'paper', x: 0, d: 7, aim: 'fast' }],
    strings: [{ par: P(6.5, 5.0, 4.0) }], reps: 8, kind: 'push',
  },
  {
    id: 'mozambique', cat: 'standards', name: 'Failure Drill (2 + 1)', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'One target at 7 yards.',
    how: 'Draw, two body shots, one head shot.',
    cues: ['Fast pair, then a deliberate head shot', 'The head shot doesn\'t need a slow draw'],
    targets: [{ t: 'paper', x: 0, d: 7, aim: 'headbody' }],
    strings: [{ par: P(2.6, 2.0, 1.6) }], reps: 10, kind: 'push',
  },
  {
    id: 'accelerator', cat: 'standards', name: 'Accelerator', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Three targets at 15, 10 and 5 yards.',
    how: 'Draw, two shots on each target, far to near.',
    cues: ['Accelerate as targets get closer', 'Far target gets the most sight confirmation'],
    targets: [{ t: 'paper', x: -1.5, d: 15 }, { t: 'paper', x: 0, d: 10 }, { t: 'paper', x: 1.5, d: 5 }],
    strings: [{ par: P(3.4, 2.6, 2.1) }], reps: 10, kind: 'push',
  },

  /* ───────────── CLASSIFIERS ───────────── */
  {
    id: 'cm-99-11', cat: 'classifier', name: 'CM 99-11 El Presidente', sports: ['uspsa'],
    official: true, src: 'USPSA active classifier (Virginia Count, 12 rounds)',
    srcUrl: 'https://uspsa.org/classifiers/',
    start: 'Facing uprange, wrists above shoulders.',
    setup: 'Three targets at 10 yards, 1 yard apart.',
    how: 'On the beep, turn, draw, two shots on each target, mandatory reload, two more on each target.',
    cues: ['Turn with the head first, then the hips', 'Reload as the gun comes off T3', 'Virginia Count: no make-up shots — call every shot'],
    targets: [{ t: 'paper', x: -1, d: 10 }, { t: 'paper', x: 0, d: 10 }, { t: 'paper', x: 1, d: 10 }],
    strings: [{ par: P(8.0, 6.0, 4.8) }], reps: 6, kind: 'test',
  },
  {
    id: 'cls-bill3', cat: 'classifier', name: 'Bill Drill ×3 (CM 24-04 style)', sports: ['uspsa'],
    style: 'Built to train the skills in CM 24-04 "The Thrill of the Bill Drill" (3 targets, 18 rds). Layout approximated for dry fire — check the official stage sheet.',
    srcUrl: 'https://uspsa.org/classifiers/',
    start: 'Wrists above shoulders.',
    setup: 'Three targets at 7 yards, 1.5 yards apart.',
    how: 'Three strings. Each string: draw and fire six on the highlighted target.',
    cues: ['Same grip, same cadence on every string', 'Make the first shot your best shot'],
    targets: [{ t: 'paper', x: -1.5, d: 7 }, { t: 'paper', x: 0, d: 7 }, { t: 'paper', x: 1.5, d: 7 }],
    strings: [
      { label: 'String 1 — T1', par: P(2.9, 2.2, 1.8), focus: [0] },
      { label: 'String 2 — T2', par: P(2.9, 2.2, 1.8), focus: [1] },
      { label: 'String 3 — T3', par: P(2.9, 2.2, 1.8), focus: [2] },
    ], reps: 6, kind: 'test',
  },
  {
    id: 'cls-standards', cat: 'classifier', name: 'Standards Classifier Sim', sports: ['uspsa'],
    style: 'Built to train the strings found in standards classifiers like CM 99-46 Close Quarter Standards, CM 03-18 High Standards and CM 24-01 Can You Strong and Weak Hand?. Not an exact reproduction.',
    srcUrl: 'https://uspsa.org/classifiers/',
    start: 'String 1 wrists above shoulders; strings 2–3 gun on the table / at low ready.',
    setup: 'Three targets at 10 yards, 1 yard apart.',
    how: 'String 1: draw, two each freestyle. String 2: strong hand only, one each. String 3: weak hand only, one each.',
    cues: ['Each string is its own test — reset fully', 'On SHO/WHO, aim harder, don\'t shoot slower'],
    targets: [{ t: 'paper', x: -1, d: 10 }, { t: 'paper', x: 0, d: 10 }, { t: 'paper', x: 1, d: 10 }],
    strings: [
      { label: 'String 1 — Freestyle, 2 each', par: P(3.8, 2.9, 2.3) },
      { label: 'String 2 — SHO, 1 each', par: P(3.2, 2.5, 2.0) },
      { label: 'String 3 — WHO, 1 each', par: P(3.6, 2.8, 2.2) },
    ], reps: 6, kind: 'test',
  },
  {
    id: 'cls-count', cat: 'classifier', name: 'Virginia Count Sim (CM 06-03 style)', sports: ['uspsa'],
    style: 'Built around the skills in CM 06-03 "Can You Count" (4 targets, 20 rds, Virginia Count, mandatory reload). Layout approximated — check the official stage sheet.',
    srcUrl: 'https://uspsa.org/classifiers/',
    start: 'In a 3-ft box, hands relaxed at sides.',
    setup: 'Four targets at 10 yards.',
    how: 'Two strings. Draw, five shots on the first highlighted target, mandatory reload, five on the second.',
    cues: ['Count your shots — Virginia Count punishes extras', 'Reload as shot five breaks'],
    targets: [{ t: 'paper', x: -1.5, d: 10 }, { t: 'paper', x: -0.5, d: 10 }, { t: 'paper', x: 0.5, d: 10 }, { t: 'paper', x: 1.5, d: 10 }],
    strings: [
      { label: 'String 1 — T1 / T2', par: P(6.0, 4.7, 3.8), focus: [0, 1] },
      { label: 'String 2 — T3 / T4', par: P(6.0, 4.7, 3.8), focus: [2, 3] },
    ], reps: 6, kind: 'test',
  },
  {
    id: 'cls-uprange', cat: 'classifier', name: 'Turn & Engage (CM 26-04/05 style)', sports: ['uspsa'],
    style: 'Built around the start-position test in the 26-series pair "Uprange? Seriously" / "Downrange? Obviously" (6 targets, 12 rds each). Layout approximated.',
    srcUrl: 'https://uspsa.org/classifiers/',
    start: 'Alternate reps: facing uprange, then facing downrange. Hands relaxed.',
    setup: 'Six targets at 8 yards in a wide arc.',
    how: 'Turn (on uprange reps), draw, two shots on each target, left to right.',
    cues: ['Find the first target with your eyes during the turn', 'Rhythm: pair, move, pair, move'],
    targets: [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map(x => ({ t: 'paper', x, d: 8 })),
    strings: [
      { label: 'Uprange start', par: P(7.0, 5.4, 4.4) },
      { label: 'Downrange start', par: P(6.0, 4.6, 3.7) },
    ], reps: 6, kind: 'test',
  },
  {
    id: 'idpa-5x5', cat: 'classifier', name: 'IDPA 5×5-Style Classifier', sports: ['idpa'],
    style: 'Modeled on the IDPA 5×5 Classifier (25 rounds, 5 strings, 10 yards). String details simplified for dry fire — verify against the current IDPA rulebook.',
    srcUrl: 'https://www.idpa.com',
    start: 'Hands relaxed at sides, from concealment.',
    setup: 'One target at 10 yards.',
    how: 'Five strings of five rounds each. Read the string label before each rep.',
    cues: ['Keep the -0 clean; points down cost more than time', 'Slide-lock reload: recognize, don\'t look'],
    targets: [{ t: 'paper', x: 0, d: 10 }],
    strings: [
      { label: 'String 1 — Draw, 5 to body freestyle', par: P(3.6, 2.8, 2.2) },
      { label: 'String 2 — 5 strong hand only', par: P(4.6, 3.5, 2.8) },
      { label: 'String 3 — 5 weak hand only', par: P(5.4, 4.2, 3.4) },
      { label: 'String 4 — Draw, 4 body + 1 head', par: P(4.2, 3.3, 2.7) },
      { label: 'String 5 — 2, slide-lock reload, 3', par: P(5.4, 4.3, 3.5) },
    ], reps: 5, kind: 'test',
  },

  /* ───────────── STAGE SIMS ───────────── */
  {
    id: 'stg-array', cat: 'stage', name: 'Field Course Array', sports: ['uspsa'],
    start: 'Wrists above shoulders.',
    setup: 'Five paper targets at mixed distances and two poppers.',
    how: 'Draw and engage everything: two on each paper, one on each popper. Shoot it in the order you would at a match.',
    cues: ['Plan the order before you start — then commit', 'Close paper fast, far paper and steel confirmed'],
    targets: [
      { t: 'paper', x: -2.5, d: 6 }, { t: 'popper', x: -1.2, d: 14 }, { t: 'paper', x: -0.4, d: 9 },
      { t: 'paper', x: 0.6, d: 12 }, { t: 'popper', x: 1.4, d: 16 }, { t: 'paper', x: 2.4, d: 7 },
    ],
    strings: [{ par: P(6.4, 4.9, 3.9) }], reps: 6, kind: 'test',
  },
  {
    id: 'stg-partials', cat: 'stage', name: 'Partials & No-Shoots', sports: ['uspsa', 'idpa'],
    start: 'Hands relaxed at sides.',
    setup: 'Four targets at 10 yards, two of them partially behind no-shoots.',
    how: 'Draw, two on each target. Slow down only for the partials.',
    cues: ['Open targets: go', 'Partials: confirm and press'],
    targets: [
      { t: 'paper', x: -1.6, d: 10 }, { t: 'paper', x: -0.5, d: 10 }, { t: 'noshoot', x: -0.22, d: 10 },
      { t: 'paper', x: 0.6, d: 10 }, { t: 'noshoot', x: 0.88, d: 10 }, { t: 'paper', x: 1.7, d: 10 },
    ],
    strings: [{ par: P(4.6, 3.5, 2.8) }], reps: 8, kind: 'test',
  },
  {
    id: 'stg-cover', cat: 'stage', name: 'IDPA Cover & Priority', sports: ['idpa'],
    start: 'Behind cover (a doorframe), hands relaxed.',
    setup: 'Three targets at 7, 10 and 12 yards.',
    how: 'Lean out, engage in tactical priority (near to far), two each. Stay behind cover for at least 50% of your torso.',
    cues: ['Near to far = tactical priority', 'Don\'t over-expose while leaning'],
    targets: [{ t: 'paper', x: -1.2, d: 7 }, { t: 'paper', x: 0.2, d: 10 }, { t: 'paper', x: 1.4, d: 12 }],
    strings: [{ par: P(4.2, 3.3, 2.6) }], reps: 8, kind: 'test',
  },
];

/* Goals: each nudges the planner. */
DF.GOALS = [
  { id: 'classup',    label: 'Make my next class',          desc: 'Classifier-style tests every session.' },
  { id: 'speed',      label: 'Get faster',                  desc: 'Push par times hard.' },
  { id: 'consistency', label: 'Be more consistent',         desc: 'More refinement reps, fewer misses.' },
  { id: 'firstmatch', label: 'Prep for my first match',     desc: 'Draws, reloads and safe gun handling first.' },
  { id: 'stages',     label: 'Shoot stages better',         desc: 'Arrays, entries, exits, steel.' },
  { id: 'carry',      label: 'Concealed carry / IDPA skills', desc: 'Concealment draws, cover, retention reloads.' },
];

DF.LEVELS = {
  uspsa: [
    { id: 0, label: 'U / D / C', desc: 'New or building fundamentals' },
    { id: 1, label: 'B / A',     desc: 'Solid fundamentals, chasing speed' },
    { id: 2, label: 'M / GM',    desc: 'Refining elite execution' },
  ],
  idpa: [
    { id: 0, label: 'NV / MM', desc: 'Novice or Marksman' },
    { id: 1, label: 'SS / EX', desc: 'Sharpshooter or Expert' },
    { id: 2, label: 'MA / DM', desc: 'Master or Distinguished Master' },
  ],
};

DF.TIMES = [
  { min: 5,  label: '5',  note: 'Quick hit' },
  { min: 10, label: '10', note: 'Solid' },
  { min: 15, label: '15', note: 'Recommended', rec: true },
  { min: 20, label: '20', note: 'Deep work' },
  { min: 30, label: '30', note: 'Long session' },
];

/* Coaching playbook shown on the Playbook page. */
DF.PLAYBOOK = [
  {
    title: 'Dry fire is the training. Live fire is the test.',
    body: 'Top USPSA coaches build skills at home and use the range to verify them. Ben Stoeger runs every drill dry before it\'s ever shot live in his Practical Shooting Fundamentals classes.',
    src: 'SSUSA — Ben Stoeger\'s Practical Shooting Fundamentals', url: 'https://www.ssusa.org/content/all-about-ben-stoeger-s-practical-shooting-fundamentals-class/',
  },
  {
    title: 'Use par times. Then push them.',
    body: 'Find a par you can hit, then cut 0.1–0.2 s and run 10 reps. Keep cutting until you can\'t. ParForge does this for you: 9–10 clean reps out of 10 → par drops 0.1 s; fewer than 8 → par goes back up 0.1 s.',
    src: 'Ben Stoeger — Mover Sequence; Pistol Wizard progression rule', url: 'https://www.benstoeger.com/dryfire-drill-mover-sequence',
  },
  {
    title: 'Don\'t let the timer wreck your form.',
    body: 'Chasing par times alone can break down technique. Mix "push" reps with slow refinement reps so the fast version of the skill stays correct.',
    src: 'Vortex Optics — Getting the most out of dry fire', url: 'https://vortexoptics.com/blog/getting-the-most-out-of-dry-fire.html',
  },
  {
    title: 'Call every shot.',
    body: 'In dry fire there\'s no hole in the cardboard — your only feedback is what the sights did when the shot broke. If you can\'t call it, it doesn\'t count as clean.',
    src: 'Ben Stoeger — Dry-fire drills', url: 'https://www.benstoeger.com/dryfire-drill-mover-sequence',
  },
  {
    title: 'Scale the target to the distance.',
    body: 'A smaller target up close gives the same sight picture as a full-size target far away. 1/3-scale targets make 1 foot equal 1 yard. ParForge does the same math for your screen size and how far you stand from it.',
    src: 'PSS Guide — Dry Fire 101', url: 'https://static1.squarespace.com/static/61908b7db4dd7a051a8a4ce1/t/626d5c187b27ec05bce94f38/1651334174844/PSS+Guide+Dry-Fire+101.pdf',
  },
  {
    title: 'Short and often beats long and rare.',
    body: '15 focused minutes most days builds more skill than a two-hour session once a month. Log your sessions and watch the pars move.',
    src: 'Guns.com — 20 min dry fire workout', url: 'https://www.guns.com/news/2020/04/17/20-min-dry-fire-workout-routine',
  },
];
