/* IRON COACH • deterministic, offline training decision engine
 * Conservative evidence-informed heuristics; not a medical device.
 */
(function(root){
  'use strict';
  const DAY=86400000;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const roundTo=(n,step)=>step>0?Math.round(n/step)*step:n;
  const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
  const dateOf=h=>{const raw=h&&(h.iso||h.date);if(!raw)return 0;let t=Date.parse(raw);if(Number.isFinite(t))return t;const m=String(raw).match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/);if(m){t=Date.UTC(Number(m[3]),Number(m[2])-1,Number(m[1]));return Number.isFinite(t)?t:0;}return 0;};
  const completedSets=e=>(e&&Array.isArray(e.sets)?e.sets:[]).filter(s=>s&&s.done!==false&&num(s.reps)>0);
  const exercisesOf=h=>Array.isArray(h&&h.exercises)?h.exercises:[];
  function estimate1RM(weight,reps){
    const w=num(weight),r=num(reps);
    if(!(w>0)||!(r>0)||r>12)return 0;
    return w*(1+r/30);
  }
  function readiness(checkin={}){
    checkin=checkin||{};
    const sleep=num(checkin.sleep),energy=num(checkin.energy),pain=num(checkin.pain);
    let score=100;const flags=[];
    if(sleep>0&&sleep<5){score-=25;flags.push('Krátký spánek');}
    else if(sleep>0&&sleep<6){score-=12;flags.push('Slabší spánek');}
    if(energy>0&&energy<=3){score-=25;flags.push('Nízká energie');}
    else if(energy>0&&energy<=5){score-=12;flags.push('Nižší energie');}
    if(pain>=7){score-=40;flags.push('Výrazná bolest');}
    else if(pain>=4){score-=18;flags.push('Bolest při pohybu');}
    score=clamp(score,0,100);
    return {score,flags,level:score<55?'low':score<78?'moderate':'good',pain,holdHeavy:pain>=7,holdProgression:pain>=4};
  }
  function progression(input={}){
    input=input||{};
    const sets=(input.sets||[]).filter(s=>s&&s.done!==false&&num(s.reps)>0&&num(s.weight)>=0);
    const min=Math.max(1,num(input.min)||6),max=Math.max(min,num(input.max)||10);
    const current=num(input.currentWeight)||(sets[0]&&num(sets[0].weight))||0;
    const step=num(input.increment)||2.5;
    const rirValues=sets.map(s=>s.rir).filter(v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(v==='4+'?4:Number(v))).map(v=>v==='4+'?4:Number(v));
    const avgRir=rirValues.length?rirValues.reduce((a,b)=>a+b,0)/rirValues.length:null;
    const ready=input.readiness||{level:'good',score:100,flags:[],holdHeavy:false};
    const assisted=input.loadMode==='assisted'||input.id==='assisted_pullup'||sets.some(s=>s.loadMode==='assisted');
    const result=(action,weight,reason)=>({action,weight,reason,avgRir,targetRir:num(input.targetRir)||2,assisted});
    if(!sets.length)return result('start',current,'Chybí dokončené pracovní série – nejdřív zaznamenej výkon.');
    if(ready.holdHeavy)return result('hold',current,'Kvůli výrazné bolesti dnes neplánuj těžkou progresi. Pokud bolest přetrvává nebo omezuje pohyb, trénink dané oblasti vynech.');
    if(ready.holdProgression||num(ready.pain)>=4||ready.flags?.includes('Bolest při pohybu'))return result('hold',current,'Zaznamenal jsi bolest při pohybu. Dnes nepřidávej zátěž; vynech bolestivý pohyb a sleduj, zda se stav zlepšuje.');
    const below=sets.filter(s=>num(s.reps)<min).length;
    const allTop=sets.length>=2&&sets.every(s=>num(s.reps)>=max);
    if(below>=Math.ceil(sets.length/2))return result(assisted?'increase_assistance':'reduce',assisted?current+step:roundTo(Math.max(0,current-step),step),assisted?'Více sérií nedosáhlo minima. Příště mírně zvyš dopomoc.':'Více sérií nedosáhlo spodní hranice opakování. Příště uber zátěž.');
    if(ready.level==='low')return result('hold',current,'Regenerace je dnes slabá. Drž váhu, nehoň rekordy a případně uber jednu pracovní sérii.');
    const target=num(input.targetRir)||2;
    if(allTop){
      if(avgRir!==null&&avgRir<Math.max(0,target-0.5))return result('hold',current,'Horní počet opakování je splněný, ale série byly příliš blízko selhání. Nejdřív zopakuj výkon s větší rezervou.');
      return result(assisted?'decrease_assistance':'increase',assisted?Math.max(0,current-step):roundTo(current+step,step),assisted?'Všechny série dosáhly horní hranice. Příště sniž dopomoc o nejmenší krok.':'Všechny série dosáhly horní hranice. Přidej nejmenší rozumný krok.');
    }
    if(avgRir!==null&&avgRir>=target+1&&sets.every(s=>num(s.reps)>=min))return result('reps',current,'Zůstala ti větší rezerva. Příště přidej 1 opakování tam, kde udržíš techniku.');
    return result('hold',current,'Výkon je v cílovém rozsahu. Zopakuj váhu a zkus přidat opakování bez zhoršení techniky.');
  }
  const MUSCLES={
    bench:{primary:['Hrudník'],secondary:[['Triceps',0.5],['Přední ramena',0.5]]},
    incline_db:{primary:['Hrudník'],secondary:[['Triceps',0.4],['Přední ramena',0.6]]},
    machine_press:{primary:['Hrudník'],secondary:[['Triceps',0.5],['Přední ramena',0.5]]},
    chest_press:{primary:['Hrudník'],secondary:[['Triceps',0.5],['Přední ramena',0.5]]},
    cable_fly_high:{primary:['Hrudník'],secondary:[['Přední ramena',0.2]]},
    cable_fly_low:{primary:['Horní hrudník'],secondary:[['Přední ramena',0.25]]},
    assisted_pullup:{primary:['Záda'],secondary:[['Biceps',0.5],['Zadní ramena',0.2]]},
    pullups:{primary:['Záda'],secondary:[['Biceps',0.5],['Zadní ramena',0.2]]},
    latpulldown:{primary:['Záda'],secondary:[['Biceps',0.5],['Zadní ramena',0.2]]},
    pullover:{primary:['Latissimy'],secondary:[['Biceps',0.1]]},
    cable_row:{primary:['Záda'],secondary:[['Biceps',0.5],['Zadní ramena',0.35]]},
    machine_row:{primary:['Záda'],secondary:[['Biceps',0.5],['Zadní ramena',0.35]]},
    high_row:{primary:['Záda'],secondary:[['Biceps',0.4],['Zadní ramena',0.5]]},
    facepull:{primary:['Zadní ramena'],secondary:[['Záda',0.35],['Biceps',0.15]]},
    rear_delt:{primary:['Zadní ramena'],secondary:[['Záda',0.2]]},
    cable_lateral:{primary:['Boční ramena'],secondary:[['Trapézy',0.15]]},
    lateral:{primary:['Boční ramena'],secondary:[['Trapézy',0.15]]},
    shoulder_machine:{primary:['Ramena'],secondary:[['Triceps',0.35]]},
    ohp:{primary:['Ramena'],secondary:[['Triceps',0.5],['Horní hrudník',0.2]]},
    triceps_rope:{primary:['Triceps'],secondary:[]},triceps:{primary:['Triceps'],secondary:[]},
    cable_curl:{primary:['Biceps'],secondary:[['Předloktí',0.2]]},biceps:{primary:['Biceps'],secondary:[['Předloktí',0.2]]},
    legpress:{primary:['Kvadricepsy'],secondary:[['Hýždě',0.5]]},legext:{primary:['Kvadricepsy'],secondary:[]},
    legcurl:{primary:['Hamstringy'],secondary:[]},rdl:{primary:['Hamstringy','Hýždě'],secondary:[['Spodní záda',0.25]]},
    deadlift:{primary:['Záda','Hamstringy','Hýždě'],secondary:[['Trapézy',0.5],['Předloktí',0.3]]},
    cable_crunch:{primary:['Břicho'],secondary:[]},abs:{primary:['Břicho'],secondary:[]}
  };
  function exerciseMuscles(ex){
    const id=typeof ex==='string'?ex:ex&&ex.id, target=typeof ex==='object'&&ex?String(ex.target||'Ostatní'):'Ostatní';
    const m=MUSCLES[id];if(m)return {primary:[...m.primary],secondary:m.secondary.map(x=>({muscle:x[0],fraction:x[1]}))};
    const inferred=target.split('/').map(x=>x.trim()).filter(Boolean);
    return {primary:inferred.length?inferred:['Ostatní'],secondary:[]};
  }
  function rirAdjusted1RM(weight,reps,rir){
    const r=num(reps),reserve=rir===''||rir===null||rir===undefined?0:(rir==='4+'?4:num(rir));
    if(reserve<0||reserve>5)return 0;
    return estimate1RM(weight,Math.min(12,r+reserve));
  }
  function suggestIncrement(id,equip,current){
    const map={bench:2.5,smith_bench:2.5,ohp:2.5,incline_db:2,machine_press:2.5,chest_press:2.5,assisted_pullup:2.5,cable_lateral:1,lateral:1,facepull:2,triceps_rope:2,cable_curl:2,pullover:2.5,cable_row:2.5,machine_row:2.5};
    if(Object.prototype.hasOwnProperty.call(map,id))return map[id];
    if(equip==='dumbbell')return 2;
    if(equip==='cable'||equip==='machine')return num(current)>=60?2.5:1.25;
    return 2.5;
  }
  function advancedSetStats(history=[]){
    const out={straight:0,drop:0,superset:0,rirLogged:0,rpeLogged:0};
    (history||[]).forEach(h=>(h&&h.exercises||[]).forEach(e=>(e&&e.sets||[]).forEach(s=>{
      if(s&&s.done!==false&&num(s.reps)>0){const t=s.setType||'straight';out[t]=(out[t]||0)+1;if(s.rir!==undefined&&s.rir!=='')out.rirLogged++;}
    })));
    out.rpeLogged=(history||[]).filter(h=>h&&h.rpe!==''&&h.rpe!==null&&h.rpe!==undefined).length;return out;
  }
  function weeklySets(history=[],days=7,now=Date.now()){
    const cutoff=now-days*DAY,groups={};
    (history||[]).forEach(h=>{const t=dateOf(h);if(!t||t<cutoff||t>now+DAY)return;
      exercisesOf(h).forEach(e=>{const target=String(e.target||'Ostatní');groups[target]=(groups[target]||0)+completedSets(e).length;});
    });
    return groups;
  }
  function muscleWorkload(history=[],now=Date.now()){
    const totals={};
    (history||[]).forEach(h=>{const t=dateOf(h);if(!t||t<now-7*DAY||t>now+DAY)return;
      exercisesOf(h).forEach(e=>{const n=completedSets(e).length;if(!n)return;const m=exerciseMuscles(e);m.primary.forEach(name=>{totals[name]=(totals[name]||0)+n;});m.secondary.forEach(x=>{totals[x.muscle]=(totals[x.muscle]||0)+n*x.fraction;});});
    });
    return Object.entries(totals).map(([muscle,weightedSets])=>({muscle,weightedSets:Math.round(weightedSets*10)/10,sets:Math.round(weightedSets*10)/10})).sort((a,b)=>b.weightedSets-a.weightedSets);
  }
  function muscleRecovery(history=[],now=Date.now()){
    const current={},previous={};
    (history||[]).forEach(h=>{const t=dateOf(h);if(!t||t>now+DAY||t<now-14*DAY)return;
      const bucket=t>=now-7*DAY?current:previous;
      exercisesOf(h).forEach(e=>{const n=String(e.target||'Ostatní');bucket[n]=(bucket[n]||0)+completedSets(e).length;});
    });
    const names=new Set([...Object.keys(current),...Object.keys(previous)]);
    return [...names].map(m=>{const recent=current[m]||0,prior=previous[m]||0;let trend='stable';
      if(recent>prior*1.3&&recent-prior>=3)trend='up';else if(prior>recent*1.3&&prior-recent>=3)trend='down';
      return {muscle:m,sets7d:recent,previous7d:prior,trend,status:recent===0?'no_recent_sets':'tracked_load'};
    }).sort((a,b)=>b.sets7d-a.sets7d);
  }
  function volumeManager(history=[],now=Date.now(),checkin={}){
    const recent=weeklySets(history,7,now),prior={};
    (history||[]).forEach(h=>{const t=dateOf(h);if(!t||t<now-14*DAY||t>=now-7*DAY||t>now+DAY)return;exercisesOf(h).forEach(e=>{const m=String(e.target||'Ostatní');prior[m]=(prior[m]||0)+completedSets(e).length;});});
    const ready=readiness(checkin),fat=fatigue(history,checkin);
    return Object.keys({...recent,...prior}).map(m=>{const a=recent[m]||0,b=prior[m]||0;
      const baseline=b/1;let changePct=baseline?((a-baseline)/baseline)*100:(a?100:0);
      let action='maintain',reason='Objem sleduj podle výkonu a regenerace; zatím není důvod ho automaticky měnit.';
      if(a>=3&&baseline>0&&changePct>=35&&(ready.level==='low'||fat.level==='elevated')){action='consider_reduce';reason='Objem této partie výrazně vzrostl a současně je signál horší regenerace. Zvaž dočasně ubrat 1–2 pracovní série.';}
      else if(a===0&&baseline>=3&&ready.level==='good'){action='consider_add';reason='Tato partie nemá v posledních 7 dnech zaznamenané série. Pokud odpovídá tvému plánu a regeneraci, můžeš ji zařadit.';}
      return {muscle:m,sets7d:a,previous7d:baseline,changePct:Math.round(changePct),action,reason};
    }).sort((a,b)=>b.sets7d-a.sets7d);
  }
  function strengthTrends(history=[],now=Date.now()){
    const by={};
    (history||[]).forEach(h=>{const t=dateOf(h);if(!t||t<now-84*DAY||t>now+DAY)return;
      exercisesOf(h).forEach(e=>{if(!e.id||e.id==='assisted_pullup')return;
        const vals=completedSets(e).map(s=>estimate1RM(s.weight,s.reps)).filter(v=>v>0);if(!vals.length)return;
        const best=Math.max(...vals);(by[e.id]||(by[e.id]=[])).push({date:h.iso||h.date,name:e.name||e.id,e1rm:Math.round(best*10)/10});
      });
    });
    return Object.entries(by).map(([id,items])=>{items.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));const first=items[0],last=items[items.length-1];
      return {id,name:last.name,exposures:items.length,first:first.e1rm,last:last.e1rm,changePct:first.e1rm?Math.round((last.e1rm-first.e1rm)/first.e1rm*1000)/10:0,points:items};
    }).sort((a,b)=>b.exposures-a.exposures);
  }
  function rirStrengthTrends(history=[],now=Date.now()){
    const by={};(history||[]).forEach(h=>{const t=dateOf(h);if(!t||t<now-84*DAY||t>now+DAY)return;
      exercisesOf(h).forEach(e=>{if(!e.id||e.id==='assisted_pullup')return;
        const vals=completedSets(e).map(s=>rirAdjusted1RM(s.weight,s.reps,s.rir)).filter(v=>v>0);if(!vals.length)return;
        const best=Math.max(...vals);(by[e.id]||(by[e.id]=[])).push({date:h.iso||h.date,name:e.name||e.id,e1rm:Math.round(best*10)/10});
      });
    });
    return Object.entries(by).map(([id,items])=>{items.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));const first=items[0],last=items[items.length-1];return{id,name:last.name,exposures:items.length,first:first.e1rm,last:last.e1rm,changePct:first.e1rm?Math.round((last.e1rm-first.e1rm)/first.e1rm*1000)/10:0,points:items};}).sort((a,b)=>b.exposures-a.exposures);
  }
  function plateauDetector(history=[],now=Date.now()){
    return strengthTrends(history,now).filter(x=>x.exposures>=4&&Math.abs(x.changePct)<=1.5).map(x=>({...x,flag:'possible_plateau',reason:'Výkon je téměř beze změny alespoň přes 4 zaznamenané expozice. Zkontroluj techniku, spánek, příjem energie a plán; zatím neměň vše najednou.'}));
  }
  function fatigue(history=[],checkin={}){
    const recent=(history||[]).slice(0,3),hard=recent.filter(h=>num(h&&h.rpe)>=8.5).length,ready=readiness(checkin);
    if(ready.holdHeavy)return {level:'high',reason:'Výrazná bolest – netlač přes ni.'};
    if(ready.level==='low')return {level:'elevated',reason:'Slabá připravenost – zvaž lehčí trénink nebo méně pracovních sérií.'};
    if(hard>=2)return {level:'elevated',reason:'Dva z posledních tří tréninků byly velmi náročné. Sleduj regeneraci a případně uber objem.'};
    return {level:'normal',reason:'Z dostupných údajů není zřejmý výrazný signál nadměrné únavy.'};
  }
  function deloadRecommendation(history=[],checkin={}){
    const recent=(history||[]).slice(0,3),hard=recent.filter(h=>num(h&&h.rpe)>=8.5).length;
    const ready=readiness(checkin),trends=strengthTrends(recent);
    const declining=trends.some(t=>t.exposures>=2&&t.changePct<=-5);
    const signals=[hard>=2,ready.level==='low',declining].filter(Boolean).length;
    if(ready.holdHeavy)return {recommend:false,level:'pain_signal',reason:'Bolest není důvodem k automatickému deloadu. Vynech bolestivou oblast a řeš příčinu, pokud přetrvává.'};
    if(signals>=2)return {recommend:true,level:'consider_deload',reason:'Kombinují se alespoň dva signály únavy nebo poklesu výkonu. Zvaž 1 lehčí týden: přibližně o třetinu až polovinu méně pracovních sérií a bez sérií do selhání.'};
    return {recommend:false,level:'normal',reason:'Z dostupných údajů není dost signálů pro deload. Pokračuj a sleduj další tréninky.'};
  }
  const SHIFT_CYCLE=Object.freeze(['day','day','night','night','off','off','off','off']);
  function shiftDay(date,anchor='2027-01-03'){
    const d=new Date(date+'T12:00:00'),a=new Date(anchor+'T12:00:00');
    if(!Number.isFinite(d.getTime())||!Number.isFinite(a.getTime()))return {shift:'off',cycleDay:0,offset:0};
    const offset=Math.round((d-a)/DAY),idx=((offset%8)+8)%8;
    return {shift:SHIFT_CYCLE[idx],cycleDay:idx+1,offset};
  }
  function shiftTrainingAdvice(date,anchor='2027-01-03',checkin={}){
    const sleep=+checkin.sleep||0,energy=+checkin.energy||0,pain=+checkin.pain||0;
    const transition={
      '2026-12-27':{cycleDay:0,shift:'off',slot:'main',level:'light',title:'Návrat do fitka • Upper A',reason:'První trénink po svátcích. Dej 2 pracovní série na cvik, RIR 3, bez selhání a bez honění vah.',train:true,volumeMultiplier:0.67,targetRir:3,transition:true},
      '2026-12-28':{cycleDay:0,shift:'off',slot:'recovery',level:'rest',title:'Regenerace',reason:'Po návratovém tréninku nech tělu čas na zotavení.',train:false,transition:true},
      '2026-12-29':{cycleDay:0,shift:'off',slot:'recovery',level:'rest',title:'Volno',reason:'Volný den před dalším tréninkem.',train:false,transition:true},
      '2026-12-30':{cycleDay:0,shift:'off',slot:'main',level:'moderate',title:'Upper B',reason:'Druhý trénink návratového týdne. Drž techniku a přibližně RIR 2–3.',train:true,volumeMultiplier:0.75,targetRir:2.5,transition:true},
      '2026-12-31':{cycleDay:0,shift:'off',slot:'recovery',level:'rest',title:'Regenerace',reason:'Odpočinek po tréninku. Žádné dohánění objemu.',train:false,transition:true},
      '2027-01-01':{cycleDay:0,shift:'off',slot:'recovery',level:'rest',title:'Volno',reason:'Odpočinek a běžný pohyb podle chuti.',train:false,transition:true},
      '2027-01-02':{cycleDay:0,shift:'off',slot:'main',level:'light',title:'Upper A • volitelně',reason:'Třetí trénink je volitelný. Jdi jen při dobrém spánku, energii a bez výrazné svalové únavy; jinak odpočívej.',train:true,volumeMultiplier:0.67,targetRir:3,optional:true,transition:true}
    }[date];
    if(transition){
      if(pain>=7)return {...transition,slot:'recovery',level:'hold',title:'Regenerace – bolest',reason:'Výrazná bolest má přednost. Dnes netrénuj bolestivou oblast.',train:false};
      if(pain>=4)return {...transition,level:'light',title:transition.title+' • šetrně',reason:'Zaznamenaná bolest při pohybu. Vynech bolestivý pohyb, sniž objem a nepřidávej zátěž.',volumeMultiplier:0.5,targetRir:4};
      if((sleep>0&&sleep<5)||(energy>0&&energy<=3))return {...transition,slot:'recovery',level:'hold',title:'Regenerace podle připravenosti',reason:'Spánek nebo energie jsou příliš nízké. Dnes trénink vynech.',train:false};
      if((sleep>0&&sleep<6)||(energy>0&&energy<=5))return {...transition,slot:transition.optional?'recovery':'light',level:'light',title:transition.optional?'Volitelný trénink – raději regenerace':transition.title,reason:'Připravenost je slabší. Zkrať trénink nebo zvol regeneraci.',train:!transition.optional,volumeMultiplier:0.5,targetRir:4};
      return transition;
    }
    const x=shiftDay(date,anchor);
    let slot='recovery',level='rest',title='Regenerace',reason='Dnes není plánovaný hlavní trénink.';
    if(x.cycleDay===3){slot='main';level='main';title='Trénink před první noční';reason='Trénuj před nástupem na první noční, ideálně po jídle a krátkém odpočinku. Nechoď do selhání.';}
    if(x.cycleDay===6){slot='main';level='main';title='Hlavní trénink ve druhém volnu';reason='Po prvním volnu po nočních už můžeš zařadit plnohodnotný trénink, pokud ses vyspal.';}
    if(x.cycleDay===8){slot='main';level='main';title='Hlavní trénink ve čtvrtém volnu';reason='Druhá plnohodnotná jednotka volna. Střídej Upper A/B a hlídej odstup od předchozího tréninku.';}
    if(x.cycleDay===5){title='První volno po nočních';reason='Priorita je dospat noční směny. Trénink není povinný; dej jen lehkou chůzi nebo mobilitu, pokud ti to dělá dobře.';}
    if(x.cycleDay===4){title='Druhá noční';reason='Bez silového tréninku. Šetři energii a soustřeď se na spánek a práci.';}
    if(x.cycleDay===1||x.cycleDay===2){title='Denní směna';reason='Silový trénink dnes není prioritou. Pokud chceš pohyb, zvol krátkou nenáročnou aktivitu.';}
    if(x.cycleDay===7){title='Třetí volno';reason='Volitelná aktivní regenerace. Nech prostor pro zotavení před dalším cyklem.';}
    let volumeMultiplier=1,targetRir=undefined;
    if(pain>=7){slot='recovery';level='hold';title='Regenerace – bolest';reason='Výrazná bolest má přednost. Dnes silový trénink vynech; při přetrvávající nebo zhoršující se bolesti řeš příčinu s odborníkem.';}
    else if(sleep>0&&sleep<5||energy>0&&energy<=3){
      slot=slot==='main'?'light':'recovery';level='light';title='Lehčí režim podle připravenosti';reason='Spánek nebo energie jsou nízké. Pokud se rozhodneš trénovat, zkrať objem přibližně na polovinu a nech alespoň 4 opakování v rezervě.';
      if(slot==='light'){volumeMultiplier=0.5;targetRir=4;}
    }
    else if(pain>=4){
      if(slot==='main'){level='moderate';volumeMultiplier=0.5;targetRir=4;reason+=' Zaznamenaná bolest: vynech bolestivý pohyb, sniž objem a nepřidávej zátěž.';}
    }
    else if(sleep>0&&sleep<6||energy>0&&energy<=5){
      if(slot==='main'){level='moderate';volumeMultiplier=0.75;targetRir=3;reason+=' Dnes uber přibližně čtvrtinu objemu a drž RIR alespoň 3.';}
    }
    return {...x,slot,level,title,reason,train:slot==='main'||slot==='light',volumeMultiplier,targetRir};
  }
  const BLOCK_PHASES=[
    {week:1,name:'Základ a technika',targetRir:3,volume:1,effort:'Kontrolované série, nech 3 opakování v rezervě.',focus:'Upevni techniku a výchozí pracovní váhy.'},
    {week:2,name:'Budování objemu',targetRir:2.5,volume:1,effort:'Plynulé série s rezervou 2–3 opakování.',focus:'Přidávej opakování, neobětuj techniku.'},
    {week:3,name:'Progresivní zatížení',targetRir:2,volume:1,effort:'Většina pracovních sérií kolem RIR 2.',focus:'Pokračuj v dvojité progresi.'},
    {week:4,name:'Odlehčení',targetRir:4,volume:0.6,effort:'Lehké série, žádné selhání.',focus:'Sniž počet pracovních sérií přibližně o 40 %.'},
    {week:5,name:'Nový růstový blok',targetRir:2.5,volume:1,effort:'Vrať běžný objem s rezervou.',focus:'Znovu buduj opakování a stabilní výkon.'},
    {week:6,name:'Intenzifikace',targetRir:2,volume:1,effort:'Těžší pracovní série, technika zůstává čistá.',focus:'Přidávej zátěž pouze po splnění rep range.'},
    {week:7,name:'Vrchol bloku',targetRir:1.5,volume:0.9,effort:'Náročné, ale bez vynucených opakování.',focus:'Udrž kvalitu a nepřidávej zbytečné série.'},
    {week:8,name:'Vyhodnocení a reset',targetRir:3,volume:0.75,effort:'Submaximální test výkonu, žádné maximální pokusy.',focus:'Porovnej e1RM, pracovní váhy a regeneraci; připrav další blok.'}
  ];
  function trainingBlock(program={},now=Date.now()){
    if(!program||!program.startDate)return {active:false,week:0,totalWeeks:8,phase:null,daysRemaining:0};
    const start=Date.parse(program.startDate+'T00:00:00');
    if(!Number.isFinite(start))return {active:false,week:0,totalWeeks:8,phase:null,daysRemaining:0};
    const elapsed=Math.max(0,Math.floor((now-start)/DAY));
    const week=Math.min(8,Math.floor(elapsed/7)+1);
    const phase=BLOCK_PHASES[week-1];
    return {active:true,week,totalWeeks:8,phase,daysRemaining:Math.max(0,7-(elapsed%7)),complete:elapsed>=56,startDate:program.startDate};
  }
  function sessionPrescription(program={},now=Date.now()){
    const block=trainingBlock(program,now);
    if(!block.active)return {active:false,targetRir:2,volume:1,phaseName:'Standardní progres',instruction:'Dvojitá progrese podle opakování a RIR.'};
    const p=block.phase;
    return {active:true,week:block.week,targetRir:p.targetRir,volume:p.volume,phaseName:p.name,instruction:p.effort+' '+p.focus,complete:block.complete};
  }
  const UPPER_A=Object.freeze(['bench','assisted_pullup','cable_row','cable_fly_high','cable_lateral','triceps_rope']);
  const UPPER_B=Object.freeze(['bench','assisted_pullup','pullover','cable_fly_low','facepull','cable_curl']);
  function upperPlan(history=[]){const last=(history||[]).find(h=>/^Vrch těla [AB]$/.test(String(h&&h.name||'')));const split=last&&String(last.name).endsWith('A')?'B':'A';return {split,ids:[...(split==='A'?UPPER_A:UPPER_B)]};}
  function dashboard(history=[],prs={},checkin={},profile={},now=Date.now()){
    history=Array.isArray(history)?history:[];prs=prs&&typeof prs==='object'?prs:{};checkin=checkin||{};profile=profile||{};
    const sessions=Array.isArray(history)?history:[],recent=sessions.filter(h=>{const t=dateOf(h);return t&&t>=now-7*DAY&&t<=now+DAY;});
    const totalSets=recent.reduce((n,h)=>n+exercisesOf(h).reduce((m,e)=>m+completedSets(e).length,0),0);
    const ready=readiness(checkin),fat=fatigue(sessions,checkin);
    return {sessions:sessions.length,prs:Object.keys(prs||{}).length,totalSets,latest:sessions[0]||null,readiness:ready,fatigue:fat,weeklyMuscles:weeklySets(sessions,7,now),muscleRecovery:muscleRecovery(sessions,now),muscleWorkload:muscleWorkload(sessions,now),rirStrength:rirStrengthTrends(sessions,now),setStats:advancedSetStats(sessions),volume:volumeManager(sessions,now,checkin),strength:strengthTrends(sessions,now),plateaus:plateauDetector(sessions,now),deload:deloadRecommendation(sessions,checkin),weight:num(profile.weight)};
  }
  root.IronCoachEngine=Object.freeze({estimate1RM,rirAdjusted1RM,suggestIncrement,exerciseMuscles,advancedSetStats,readiness,progression,weeklySets,muscleRecovery,muscleWorkload,volumeManager,strengthTrends,rirStrengthTrends,plateauDetector,fatigue,deloadRecommendation,shiftDay,shiftTrainingAdvice,trainingBlock,sessionPrescription,upperPlan,dashboard});
  if(typeof module!=='undefined'&&module.exports)module.exports=root.IronCoachEngine;
})(typeof globalThis!=='undefined'?globalThis:window);
