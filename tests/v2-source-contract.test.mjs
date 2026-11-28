import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = file => readFileSync(path.join(root, file), "utf8");

test("V2 React entrypoint owns the poker application shell", () => {
  const main = read("frontend/src/main.tsx");
  const html = read("frontend/index.html");
  const shell = read("frontend/src/ui/AppShell.tsx");
  assert.match(main, /createRoot\(root\)\.render/);
  assert.match(html, /<div id="root"><\/div>/);
  assert.match(shell, /<div id="app"/);
  for (const page of ["HomePage", "TrainingPage", "TacticsPage", "LessonsPage", "ReviewPage", "SettingsPage"])
    assert.ok(shell.includes(page), page + " must be rendered by the React application");
  assert.doesNotMatch(main, /loadClassicScript|importScripts/);
});

test("V2 bootstraps strongly typed application modules without injecting classic scripts", () => {
  const loader = read("frontend/src/legacy/loader.ts");
  const installs = [...loader.matchAll(/import \{ (install\w+) \} from "[^"]+";/g)].map(match => match[1]);
  assert.ok(installs.length >= 20, "Expected all typed poker modules to be imported");
  assert.equal(new Set(installs).size, installs.length, "Duplicate typed module installer");
  assert.match(loader, /installStorageMirror\(\)/);
  assert.match(loader, /createTypedPostflopWorker/);
  assert.doesNotMatch(loader, /loadClassicScript|importScripts|document\.createElement\(["']script["']\)/);
});

test("Typed postflop Worker is emitted from the Vite module graph", () => {
  const client = read("frontend/src/workers/postflop-client.ts");
  const precompute = read("frontend/src/solver/precompute.ts");
  assert.match(client, /new Worker\(new URL\("\.\/postflop\.worker\.ts", import\.meta\.url\)/);
  assert.match(precompute, /createTypedPostflopWorker/);
  assert.doesNotMatch(precompute, /pokerlab-solver-worker(?:-v2)?[.]js|retryWithClassicWorker/);
});

test("V2 source data is complete and available independent of the archived V1", () => {
  for (const file of [
    "data/ranges/preflop/matrix/index.json",
    "data/ranges/preflop/matrix/ranges.json",
    "data/lessons/lessons.json",
    "data/puzzles/puzzles.json"
  ]) assert.ok(statSync(path.join(root, file)).size > 100, file);
});

test("UI phase 1 uses scoped palette aliases and protects card rendering", () => {
  const main = read("frontend/src/main.tsx");
  const shell = read("frontend/src/ui/AppShell.tsx");
  const home = read("frontend/src/ui/HomePage.tsx");
  const icons = read("frontend/src/ui/PokerLabIcon.tsx");
  const design = read("frontend/src/styles/nocturne.css");
  const mark = read("assets/icons/pokerlab-mark.svg");
  assert.match(main, /styles\/nocturne\.css/);
  assert.match(design, /--pl-color-accent:\s*var\(--nct-gold\)/);
  assert.match(design, /--pl-color-selection:\s*var\(--nct-accent\)/);
  assert.match(icons, /strokeWidth="1\.75"/);
  assert.match(icons, /stroke="currentColor"/);
  for (const section of ["home", "training", "tactics", "lessons", "review", "settings"])
    assert.ok(shell.includes('data-module="' + section + '"'), "Missing module hook: " + section);
  assert.match(shell, /pl-mobile-nav/);
  assert.match(shell, /page: "review", label: "Analyse"/);
  assert.match(home, /practice-paths/);
  assert.match(mark, /viewBox="0 0 64 64"/);
  assert.doesNotMatch(shell, /[🎯📚⚙]/u);
});

test("Phase 2 page primitives preserve dynamic runtime mounts and game-card isolation", () => {
  const primitives = read("frontend/src/ui/PagePrimitives.tsx");
  assert.match(primitives, /pl-page-panel/);
  assert.match(primitives, /page-lead/);
  for (const page of ["TrainingPage", "TacticsPage", "LessonsPage", "ReviewPage", "SettingsPage"]) {
    const source = read("frontend/src/ui/" + page + ".tsx");
    assert.match(source, /<PagePanel\b/, page + " must use the shared shell");
  }
  const training = read("frontend/src/ui/TrainingPage.tsx");
  for (const hook of ['id="training-configuration"', 'id="training-game"', 'id="training-table"', 'id="training-actions"',
    'data-training-action="start"', 'data-training-action="reset"', 'data-training-action="stop"',
    'data-training-setting="gameMode"', 'data-training-setting="playerCount"',
    'data-training-setting="difficulty"', 'data-training-setting="startingStackBB"'])
    assert.ok(training.includes(hook), "Training runtime hook removed: " + hook);
  const tactics = read("frontend/src/ui/TacticsPage.tsx");
  for (const hook of ['data-puzzle-action="start"', 'data-puzzle-category', 'data-puzzle-difficulty', 'data-puzzles-container'])
    assert.ok(tactics.includes(hook), "Puzzle runtime hook removed: " + hook);
  const lessons = read("frontend/src/ui/LessonsPage.tsx");
  for (const hook of ['data-lessons-progress', 'data-lessons-catalog', 'data-lesson-content', 'data-ranges-viewer'])
    assert.ok(lessons.includes(hook), "Lesson or range runtime hook removed: " + hook);
  const review = read("frontend/src/ui/ReviewPage.tsx");
  for (const hook of ['data-review-history', 'data-review-detail'])
    assert.ok(review.includes(hook), "Review runtime hook removed: " + hook);
  assert.match(read("frontend/src/ui/SettingsPage.tsx"), /id="settings-content"/);
  const design = read("frontend/src/styles/nocturne-controls.css");
  assert.match(design, /min-height:\s*44px/, "Touch control size must not be regressed");
});

test("Phase 3 retains GTO numeric output while improving range and solver presentation", () => {
  const viewer = read("frontend/src/ranges/viewer.ts");
  const solver = read("frontend/src/ui/postflop-solver.ts");
  const design = read("frontend/src/styles/nocturne.css") + read("frontend/src/styles/nocturne-controls.css");
  assert.match(viewer, /Matrice des ranges — défilement horizontal/);
  assert.match(viewer, /ui\.detail\.setAttribute\("aria-live", "polite"\)/);
  assert.match(solver, /pl-solve-frequency-track/);
  assert.match(solver, /fill\.style\.width = String\(Math\.min\(100, Math\.max\(0, item\.frequency \* 100\)\)\)/);
  assert.match(solver, /item\.frequency \* 100\)\.toLocaleString\("fr-FR"/);
  assert.match(solver, /GTO intégral non certifié/);
  assert.match(design, /grid-template-areas:/);
  assert.match(design, /\.pl-range-matrix\{[^}]*min-width:390px/);
  assert.match(design, /\.pl-solve-frequency-fill/);
});

test("Phase 4 moves only gameplay controls out of the mobile table", () => {
  const training = read("frontend/src/training/session.ts");
  const css = read("frontend/src/styles/nocturne-table.css");
  assert.match(training, /function synchronizeActionPanelPlacement\(\): void/);
  assert.match(training, /closest<HTMLElement>\("\.pl-live-table-stage"\)/);
  assert.match(training, /anchor\.insertAdjacentElement\("afterend", actionsElement\)/);
  assert.match(training, /globals\.addEventListener\("resize", synchronizeActionPanelPlacement\)/);
  assert.match(css, /#training-actions\.pl-action-panel/);
  assert.match(css, /min-height:\s*48px/);
  assert.match(css, /font-size:\s*16px/);
  assert.match(css, /grid-template-areas:/);
});

test("Mobile bet sizing announces selected presets without changing amount constraints", () => {
  const session = read("frontend/src/training/session.ts");
  const style = read("frontend/src/styles/nocturne-table.css");
  assert.match(session, /syncAmount\(preset\.value, button\)/);
  assert.match(session, /button\.setAttribute\("aria-pressed", "false"\)/);
  assert.match(session, /button\.setAttribute\("aria-pressed", String\(button === selectedPreset\)\)/);
  assert.match(session, /const bounded = Math\.min\(maximum, Math\.max\(minimum, parsed\)\)/);
  assert.match(style, /\.pl-bet-preset\[aria-pressed="true"\]/);
});

test("Phase 5 screenshot audit: compact mobile labels and direct range discovery", () => {
  const nav = read("frontend/src/navigation.ts");
  const shell = read("frontend/src/ui/AppShell.tsx");
  const lessons = read("frontend/src/ui/LessonsPage.tsx");
  const design = read("frontend/src/styles/nocturne.css");
  assert.match(nav, /window\.scrollTo\(0, 0\)/, "Top of newly opened view must be visible");
  for (const item of [
    'page: "tactics", label: "Exos"',
    'page: "lessons", label: "Leçons"',
    'page: "review", label: "Analyse"'
  ]) assert.ok(shell.includes(item), "Missing compact navigation label: " + item);
  assert.match(shell, /aria-label=\{ariaLabel\}/);
  assert.match(lessons, /className="pl-learning-shortcut nct-button"/);
  assert.match(lessons, /getElementById\("preflop-ranges-section"\)/);
  assert.match(lessons, /destination\?\.scrollIntoView/);
  assert.match(lessons, /destination\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(lessons, /tabIndex=\{-1\}/);
});

test("Preview server serves SVG as an image so visual captures are faithful", () => {
  const smoke = read("tests/v2-browser-smoke.mjs");
  const workflow = read(".github/workflows/v2-migration.yml");
  assert.match(smoke, /"\.svg":"image\/svg\+xml"/);
  assert.match(smoke, /mark\.naturalWidth > 0/);
  assert.match(workflow, /test -s dist\/assets\/icons\/pokerlab-mark\.svg/);
});

test("Approved table design retains native playing cards and solver outputs", () => {
  const table = read("frontend/src/components/table.ts");
  const page = read("frontend/src/ui/TrainingPage.tsx");
  const session = read("frontend/src/training/session.ts");
  const solver = read("frontend/src/ui/postflop-solver.ts");
  const css = read("frontend/src/styles/nocturne-table.css");
  const main = read("frontend/src/main.tsx");
  assert.match(main, /styles\/nocturne-table\.css/);
  assert.match(css, /\.nct-table > \.pl-felt/);
  assert.match(table, /function renderPlayerAvatar\(\)/);
  assert.match(table, /graphic\.src = avatarUrl/);
  assert.match(table, /info\.append\(caption, renderPlayerAvatar\(\), cards, playerDetails\)/);
  assert.match(table, /seatPoint\(index, count, true\)/);
  assert.match(page, /id="training-solver-dock"/);
  assert.match(solver, /document\.getElementById\("training-solver-dock"\) \?\? actions/);
  assert.match(solver, /host\.append\(button, dialog\)/);
  assert.match(solver, /button\.disabled = !canAnalyse/);
  assert.match(session, /anchor\.insertAdjacentElement\("afterend", actionsElement\)/);
  assert.match(read("frontend/src/styles/nocturne.css"), /\.pl-action-btn-raise/);
  assert.match(solver, /GTO intégral non certifié/);
});

test("Circular table layout preserves numeric ranks, centred hand and Solver", () => {
  const table = read("frontend/src/components/table.ts");
  const css = read("frontend/src/styles/nocturne-table.css");
  assert.match(table, /seatPoint\(index, count\)/);
  assert.match(table, /numericRanks\(label: string\)/);
  assert.match(table, /Hauteur \$\{getRank\(high\)\}/);
  assert.doesNotMatch(table, /pl-hand-strength-detail",/);
  assert.match(table, /pl-seat-side/);
});

test("Minuit Cuivre table keeps logical seats, visible wagers and nonoverlapping cards", () => {
  const smoke = read("tests/v2-browser-smoke.mjs");
  const table = read("frontend/src/components/table.ts");
  assert.match(smoke, /Hero is centred/);
  assert.match(smoke, /Seat capsules must never overlap/);
  assert.match(smoke, /Private cards form a V/);
  assert.match(table, /if \(player\.streetBet > 0\)/);
});

test("Showdown modal uses real engine distributions, native dialog and one next-hand action", () => {
  const table = read("frontend/src/components/table.ts");
  const training = read("frontend/src/training/session.ts");
  const css = read("frontend/src/styles/nocturne-controls.css");
  assert.match(table, /createElement\("dialog", "pl-hand-result pl-result-dialog"\)/);
  assert.match(table, /result\.showModal\(\)/);
  assert.match(table, /pot\.oddChipRecipients\.includes\(id\)/);
  assert.match(table, /pl-result-best-five/);
  assert.match(table, /pl-result-next-hand/);
  assert.match(table, /next\.dataset\.trainingAction = "next-hand"/);
  assert.match(table, /leave\.dataset\.trainingAction = "end-session"/);
  assert.match(training, /tableElement\.addEventListener\("click", event =>/);
  assert.match(training, /startNextHand\(\)/);
  assert.match(training, /stopSession\(\)/);
  assert.doesNotMatch(training, /function renderHandResult\(/,
    "Duplicate winner panels outside the modal must be removed");
  assert.match(css, /dialog::backdrop/);
  assert.match(read("frontend/src/styles/nocturne-table.css"), /pl-action-panel--complete/);
});

test("Showdown dialog scroll/focus and actual win-flow are browser-regression tested", () => {
  const table = read("frontend/src/components/table.ts");
  const smoke = read("tests/v2-browser-smoke.mjs");
  assert.match(table, /result\.focus\(\)/);
  assert.match(table, /result\.scrollTop = 0/);
  assert.match(smoke, /multiPotFixture\.gains/);
  assert.match(smoke, /showdown-split-pot-dialog-desktop/);
  assert.match(smoke, /showdown-uncontested-dialog-desktop/);
  assert.match(smoke, /The modal's primary CTA must call the actual engine nextHand/);
});

test("Multi-winner modal is condensed only at desktop widths", () => {
  const css=read("frontend/src/styles/nocturne-controls.css");
  const table=read("frontend/src/components/table.ts");
  const smoke=read("tests/v2-browser-smoke.mjs");
  assert.match(table,/winnings\.classList\.add\("pl-result-winnings--multi"\)/);
  assert.match(css, /@media\(min-width:601px\)/);
  assert.match(css,/\.pl-result-winnings--multi\s*\{\s*grid-template-columns:repeat\(2/);
  assert.match(smoke,/both winners should be side-by-side/);
});

test("Flop, turn and river animate only newly dealt cards without card redesign", () => {
  const table=read("frontend/src/components/table.ts");
  const css=read("frontend/src/styles/nocturne-table.css");
  const smoke=read("tests/v2-browser-smoke.mjs");
  assert.match(table,/pl-card-deal--\$\{street\}/);
  assert.match(table,/index \* 140/);
  assert.match(table,/previousBoardCount/);
  assert.match(css,/@keyframes pl-board-deal-flop/);
  assert.doesNotMatch(css,/@keyframes pl-board-deal-turn|@keyframes pl-board-deal-river/,
    "Turn and river must reuse the actual flop movement");
  assert.match(css,/\.pl-card-deal--turn,[\s\S]*?\.pl-card-deal--river\s*\{\s*animation:pl-board-deal-flop 520ms/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(smoke,/verifyBoardStreets\(1365\)/);
  assert.match(smoke,/verifyBoardStreets\(390\)/);
  assert.match(smoke,/Reduced-motion users should see their cards immediately/);
});

test("Minuit Cuivre bounds the table height while preserving the hand and solver lane", () => {
  const browser=read("tests/v2-browser-smoke.mjs");
  assert.match(browser,/Hand strength must not cover the middle upper player/);
  assert.match(browser,/Solver must not escape the game stage/);
  assert.match(browser,/Minuit Cuivre table height must stay bounded/);
});

test("Minuit Cuivre preserves hand summary and actual flop-turn-river animations",()=>{
  const smoke=read("tests/v2-browser-smoke.mjs");
  assert.match(smoke,/Turn must use exactly the flop's 520ms duration/);
  assert.match(smoke,/River must use exactly the flop's 520ms duration/);
});

test("Minuit Cuivre checks six-max landscape tablet decisions without scrolling",()=>{
  const browser=read("tests/v2-browser-smoke.mjs");
  for (const size of ["1024,768","1080,810","1180,820"])
    assert.ok(browser.includes("verifyTabletLandscapeControls("+size+")"));
  assert.match(browser,/All decision controls should fit on a tablet landscape screen/);
  assert.match(browser,/Touch decisions must sit beside the felt without overlap/);
});

test("Minuit Cuivre retains straddling cards without collisions on landscape tablets",()=>{
  const smoke=read("tests/v2-browser-smoke.mjs");
  assert.match(smoke,/Private cards should straddle the felt edge/);
  assert.match(smoke,/Private cards must remain separate from player labels/);
  assert.match(smoke,/Private cards belonging to different players must not overlap/);
});

test("Reject the organic SVG table while keeping the rest of the modern UI", () => {
  const table = read("frontend/src/components/table.ts");
  const main = read("frontend/src/main.tsx");
  assert.doesNotMatch(table, /renderTableSilhouette|pl-table-silhouette/);
  assert.match(table, /felt\.appendChild\(center\)/);
  assert.match(table, /formatAmount\(player\.streetBet\)\} BB/);
});


test("Minuit Cuivre explicitly marks folded opponents and shortens the game stage", () => {
  const table = read("frontend/src/components/table.ts");
  const smoke = read("tests/v2-browser-smoke.mjs");
  assert.match(table, /"pl-badge pl-badge-folded",\s*"FOLD"/);
  assert.match(smoke, /Fold label must be readable/);
  assert.match(smoke, /Minuit Cuivre table height must stay bounded/);
});

test("Nocturne replaces the application composition while preserving runtime mounts", () => {
  const shell=read("frontend/src/ui/AppShell.tsx");
  const home=read("frontend/src/ui/HomePage.tsx");
  const training=read("frontend/src/ui/TrainingPage.tsx");
  const tactics=read("frontend/src/ui/TacticsPage.tsx");
  const lessons=read("frontend/src/ui/LessonsPage.tsx");
  const review=read("frontend/src/ui/ReviewPage.tsx");
  const settings=read("frontend/src/ui/SettingsPage.tsx");
  const css=read("frontend/src/styles/nocturne.css");
  const main=read("frontend/src/main.tsx");
  assert.match(main,/styles\/nocturne\.css/);
  assert.match(shell,/masthead/);
  assert.match(shell,/studio-main/);
  assert.match(shell,/pocket-routes/);
  assert.match(home,/practice-feature/);
  assert.match(home,/practice-paths/);
  assert.match(training,/ticket-fields/);
  assert.match(training,/session-toolbar/);
  assert.match(tactics,/exercise-controls/);
  assert.match(tactics,/exercise-sheet/);
  assert.match(lessons,/course-index/);
  assert.match(lessons,/range-library/);
  assert.match(review,/hand-record/);
  assert.match(review,/hand-index/);
  assert.match(settings,/environment/);
  assert.match(read("frontend/src/ranges/viewer.ts"),/nct-range-controls/);
  assert.match(read("frontend/src/ui/postflop-solver.ts"),/nct-solver-overview/);
  assert.match(read("frontend/src/components/table.ts"),/nct-board-stage/);
  assert.match(css,/\.desktop-routes/);
  assert.match(css,/@media\(max-width:767px\)/);
  for(const token of ["#0D0E12","#17191F","#252830","#73152D","#B52D48","#D8758A","#F4F4F6","#969CA8","#343740","#666A75","#3DBB85","#E05260"]) {
    assert.ok(css.includes(token),"Missing approved Bordeaux token: "+token);
  }
  assert.doesNotMatch(css, /https?:\/\/|@import\s+url/, "Offline UI must not require CDN assets");
});

test("Nocturne owns the active CSS and all native interaction states", () => {
  const main = read("frontend/src/main.tsx");
  const css = read("frontend/src/styles/nocturne.css");
  const controls = read("frontend/src/styles/nocturne-controls.css");
  const table = read("frontend/src/styles/nocturne-table.css");
  for(const layer of ["nocturne.css","nocturne-controls.css","nocturne-table.css","bordeaux-play.css"])
    assert.ok(main.includes(layer));
  for(const old of ["minuit-cuivre.css","structural-redesign.css","poker-table.css","poker-table-immersive.css","design-system.css","styles/style.css"])
    assert.ok(!main.includes("styles/"+old) && !main.includes(old === "styles/style.css" ? old : "styles/"+old), "Obsolete style imported: "+old);
  for(const selector of [".pl-button",".pl-rv-tab",".pl-rv-input",".pl-puzzle-option",".pl-lesson-open",".pl-solve-dialog",".pl-result-dialog",".pl-range-cell"])
    assert.ok(controls.includes(selector));
  for(const selector of [".pl-card--back",".pl-card__corner",".pl-player-info",".pl-seat-upper",".pl-seat-side",".pl-seat-hero",".pl-bet-preset",".pl-bet-slider",".pl-table-solver-dock"])
    assert.ok(table.includes(selector));
  assert.match(css, /prefers-reduced-motion/);
  assert.match(table, /grid-template-areas:"heading heading" "felt actions"/);
  assert.match(table, /--felt-top:/);
  assert.match(table, /--felt-bottom:/);
  assert.match(controls, /min-height:44px/);
});

test("Bordeaux owns all 53 card SVGs, responsive seat composition and textless action assets",()=>{
  const base="frontend/src/assets/pokerlab/";
  for (const rank of ["2","3","4","5","6","7","8","9","10","J","Q","K","A"])
    for(const suit of ["s","h","d","c"])
      assert.match(read(base+"cards/"+rank+suit+".svg"), /viewBox="0 0 140 200"/);
  assert.match(read(base+"cards/back.svg"),/#15365D/);
  for (const name of ["fold","check-call","bet-raise-all-in"]) {
    const svg=read(base+name+".svg");
    assert.match(svg,/viewBox="0 0 240 76"/);
    assert.doesNotMatch(svg,/<text\b/);
  }
  const styles=read("frontend/src/styles/bordeaux-play.css");
  assert.match(styles,/rotate:-13deg/);
  assert.match(styles,/rotate:13deg/);
  assert.match(styles,/--seat-mobile-x/);
  assert.match(styles,/table-portrait\.svg/);
  assert.match(read("frontend/src/components/table.ts"),/isFolded \|\| \(isEliminated/);
  assert.match(read("frontend/src/ui/TrainingPage.tsx"),/value="9max"/);
});
