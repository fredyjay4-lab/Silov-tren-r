const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const appHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const engineJs = fs.readFileSync(path.join(root, 'coach-engine.js'), 'utf8');
const mediaJs = fs.readFileSync(path.join(root, 'exercise-media.js'), 'utf8');
const html = appHtml.replace('<script src="./exercise-media.js"></script>', `<script>${mediaJs}</script>`).replace('<script src="./coach-engine.js"></script>', `<script>${engineJs}</script>`);

test('UI smoke: workout, advanced sets, history editor and progress panels', async () => {
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.confirm = () => true;
      window.alert = () => {};
    }
  });
  try {
    await new Promise((resolve, reject) => {
      dom.window.addEventListener('load', resolve, { once: true });
      setTimeout(() => reject(new Error('App load timeout')), 3000);
    });
    const w = dom.window;
    assert.match(w.document.title, /IRON COACH V51/);
    assert.ok(w.IronCoachEngine);
    assert.equal(w.document.getElementById('nutrition'), null, 'nutrition screen is removed');
    assert.equal(w.document.querySelector('[data-screen=\"nutrition\"]'), null, 'nutrition navigation is removed');
    assert.equal(w.document.getElementById('coachNutritionCard'), null, 'nutrition dashboard card is removed');
    assert.equal(w.IronCoachEngine.trainingBlock({startDate:'2026-12-25'}, Date.parse('2026-12-25T12:00:00')).week, 1);
    assert.ok(w.document.getElementById('programButton'));
    assert.ok(w.document.getElementById('shiftCoachCard'));
    w.startCoachProgram();
    assert.match(w.document.getElementById('programStatus').textContent, /TÝDEN 1\/8/);
    w.eval("state.coachProgram.startDate = new Date(Date.now()-21*86400000).toISOString().slice(0,10)");
    w.save();
    assert.match(w.document.getElementById('programStatus').textContent, /TÝDEN 4\/8/);

    assert.ok(Object.keys(w.IRON_EXERCISE_MEDIA).length >= 8);
    assert.match(w.exerciseMotion(w.eval('db').find(e => e.id === 'bench')), /youtube-nocookie\.com\/embed\/lWFknlOTbyM/);
    assert.match(w.exerciseMotion(w.eval('db').find(e => e.id === 'latpulldown')), /43hWj8mfYGY/);
    assert.match(w.exerciseMotion(w.eval('db').find(e => e.id === 'db_lateral')), /PzsMitRdI_8/);
    assert.match(w.exerciseMotion(w.eval('db').find(e => e.id === 'assisted_pullup')), /Najít ukázku/);
    assert.match(w.guideFor(w.eval('db').find(e => e.id === 'assisted_pullup')).steps[0], /dopomoc/);
    w.generateWorkout();
    let workout = w.eval('workout');
    assert.ok(workout.exercises.every(e => e.sets.length === 2), 'deload week reduces normal 3-set exercises to 2 working sets');
    assert.equal(workout.exercises.length, 6);
    assert.ok(w.document.querySelector('[aria-label="Typ série"]'));

    w.updateSetType(0, 0, 'drop');
    assert.equal(w.eval('workout').exercises[0].sets[0].setType, 'drop');
    w.toggleSuperset(0);
    workout = w.eval('workout');
    assert.ok(workout.exercises[0].supersetGroup);
    assert.equal(workout.exercises[0].supersetGroup, workout.exercises[1].supersetGroup);
    assert.equal(w.restSecondsFor(workout.exercises[0], 0), 15, 'first superset exercise uses a short transition');
    assert.ok(w.restSecondsFor(workout.exercises[1], 1) >= 60, 'second superset exercise gets a full rest');
    assert.ok(w.restSecondsFor({id:'bench',rest:180},0) >= 180, 'heavy compound lift gets long rest');
    assert.ok(w.restSecondsFor({id:'cable_curl',rest:75},0) <= 105, 'isolation movement gets shorter rest');
    w.testRestSignal();
    assert.match(w.document.getElementById('toast').textContent, /Boxerský úder otestován/);
    for (const mode of ['boxing','bass','chime','sport']) { w.eval('soundMode = '+JSON.stringify(mode)); w.testRestSignal(); assert.match(w.document.getElementById('toast').textContent, /otestován/); }
    assert.match(w.refreshSoundLabel.toString(), /Prémiový tón/);
    w.updateSetType(0, 0, 'drop');
    w.updateSessionField('rpe', '8');
    w.completeSet(0, 0);
    w.finishWorkout();

    const history = w.eval('state.history');
    assert.equal(history.length, 1);
    assert.equal(history[0].rpe, 8);
    assert.equal(history[0].exercises[0].sets[0].setType, 'drop');
    assert.ok(history[0].exercises[0].supersetGroup);
    w.openEditWorkout(history[0].id);
    assert.ok(w.document.getElementById('editWorkoutRpe'));
    assert.ok(w.document.getElementById('edit-type-0-0'));
    w.renderProgress();
    for (const id of ['muscleBalance', 'rirStrengthPanel', 'setStatsPanel']) {
      assert.ok(w.document.getElementById(id), `missing ${id}`);
    }
    w.eval("state.shiftSettings.anchorDate=todayISO();state.checkin={date:todayISO(),sleep:8,energy:8,pain:0};save();");
    w.generateWorkout();
    assert.match(w.eval('workout.title'), /Volitelný lehký trénink/);
    assert.ok(w.eval('workout.exercises').every(e => e.sets.length <= 2), 'rest-day override uses reduced working sets');
    assert.ok(w.eval('workout.exercises').every(e => e.targetRir === 4), 'rest-day override uses RIR 4');
    w.eval("workout=null;saveActiveWorkout();state.checkin={date:todayISO(),sleep:8,energy:8,pain:8};save();");
    w.generateWorkout();
    assert.equal(w.eval('workout'), null, 'severe pain prevents automatic workout generation');
    assert.match(w.document.getElementById('toast').textContent, /výrazné bolesti/);
  } finally {
    dom.window.close();
  }
});

test('PWA shell has valid manifest, icons and user-controlled update flow',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 assert.equal(manifest.name,'IRON COACH — Silový trenér');
 assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(root,icon.src.replace(/^\.\//,''))),'missing '+icon.src);
 assert.match(appHtml,/rel="manifest" href="\.\/manifest\.webmanifest"/);
 assert.match(appHtml,/id="pwaInstallButton"/);
 assert.match(appHtml,/id="pwaApplyButton"/);
 assert.match(appHtml,/navigator\.serviceWorker\.register\('\.\/sw\.js'/);
 assert.match(sw,/event\.data==='SKIP_WAITING'/);
 assert.match(sw,/request\.mode==='navigate'/);
 assert.doesNotMatch(sw,/nutrition-ai|nutrition-engine|kcalori-foods/,'PWA shell must not include nutrition assets');
 assert.match(sw,/cache\.addAll\(APP_SHELL\.map/,'root shell is installed atomically');
 assert.doesNotMatch(sw,/cache miss:/,'a partial shell must not silently activate');
});

test('all visible version labels match the release and theme metadata is unique',()=>{
 for(const id of ['appVersion','coachVersion','modalVersion','settingsVersion','modalVersion2']){
  const match=appHtml.match(new RegExp('id="'+id+'">([^<]+)'));
  assert.ok(match,'missing version label '+id);
  assert.equal(match[1],'V51','stale version label '+id);
 }
 assert.equal((appHtml.match(/name="theme-color"/g)||[]).length,1);
 assert.match(appHtml,/<title>IRON COACH V51/);
});


test('V51 branding uses the dedicated IRON COACH mark across the UI and launcher assets',()=>{
 assert.match(appHtml,/<div class="logo-icon"><img src="\.\/icons\/iron-coach-512\.png" alt="IRON COACH logo"><\/div>/);
 assert.ok(fs.existsSync(path.join(root,'brand/iron-coach-mark.svg')));
 assert.ok(fs.statSync(path.join(root,'icons/iron-coach-512.png')).size>1000);
 assert.ok(fs.existsSync(path.join(root,'android/app/src/main/res/drawable/splash.png')));
 assert.match(fs.readFileSync(path.join(root,'android/app/src/main/res/values/ic_launcher_background.xml'),'utf8'),/#090C0F/i);
 assert.match(fs.readFileSync(path.join(root,'sw.js'),'utf8'),/CACHE_VERSION='v51'/);
});
