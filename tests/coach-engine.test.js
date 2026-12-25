const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../coach-engine.js');
const now=Date.parse('2026-12-25T12:00:00Z');
const session=(daysAgo,exercises,rpe=7)=>({iso:new Date(now-daysAgo*86400000).toISOString(),name:'Vrch těla A',rpe,exercises});
test('e1RM uses conservative rep ceiling',()=>{assert.equal(E.estimate1RM(100,5),116.66666666666667);assert.equal(E.estimate1RM(100,13),0)});
test('progresses only after all working sets reach top of range and RIR is adequate',()=>{
 const r=E.progression({sets:[{weight:80,reps:10,rir:2},{weight:80,reps:10,rir:2}],currentWeight:80,min:6,max:10,targetRir:2,increment:2.5});
 assert.equal(r.action,'increase');assert.equal(r.weight,82.5);
});
test('holds top-range performance when RIR is too low',()=>{
 const r=E.progression({sets:[{weight:80,reps:10,rir:0},{weight:80,reps:10,rir:1}],currentWeight:80,min:6,max:10,targetRir:2});
 assert.equal(r.action,'hold');assert.equal(r.weight,80);
});
test('holds when one set is still below rep ceiling',()=>{
 const r=E.progression({sets:[{weight:80,reps:10,rir:2},{weight:80,reps:8,rir:2}],currentWeight:80,min:6,max:10});
 assert.equal(r.action,'hold');
});
test('reduces load after repeated sets below minimum',()=>{
 const r=E.progression({sets:[{weight:80,reps:4},{weight:80,reps:5}],currentWeight:80,min:6,max:10,increment:2.5});
 assert.equal(r.action,'reduce');assert.equal(r.weight,77.5);
});
test('assisted pull-up progression correctly reduces assistance',()=>{
 const r=E.progression({id:'assisted_pullup',loadMode:'assisted',sets:[{weight:21,reps:10,rir:2,loadMode:'assisted'},{weight:21,reps:10,rir:2,loadMode:'assisted'}],currentWeight:21,min:6,max:10,increment:2.5});
 assert.equal(r.action,'decrease_assistance');assert.equal(r.weight,18.5);
});
test('assisted pull-up increases assistance when reps miss minimum',()=>{
 const r=E.progression({id:'assisted_pullup',loadMode:'assisted',sets:[{weight:21,reps:4,loadMode:'assisted'},{weight:21,reps:5,loadMode:'assisted'}],currentWeight:21,min:6,max:10,increment:2.5});
 assert.equal(r.action,'increase_assistance');assert.equal(r.weight,23.5);
});
test('readiness flags pain and blocks heavy progression',()=>{
 const r=E.readiness({sleep:7,energy:8,pain:8});
 const p=E.progression({sets:[{weight:80,reps:10},{weight:80,reps:10}],currentWeight:80,min:6,max:10,readiness:r});
 assert.equal(p.action,'hold');
  assert.equal(r.holdHeavy,true);
});
test('moderate pain prevents load progression even when readiness score remains high',()=>{
 const ready=E.readiness({sleep:8,energy:9,pain:4});
 assert.equal(ready.level,'good');assert.equal(ready.holdProgression,true);
 const p=E.progression({sets:[{weight:80,reps:10,rir:3},{weight:80,reps:10,rir:3}],currentWeight:80,min:6,max:10,readiness:ready});
 assert.equal(p.action,'hold');assert.equal(p.weight,80);
});
test('weekly sets counts completed sets and excludes unfinished sets',()=>{
 const groups=E.weeklySets([session(1,[{target:'Hrudník',sets:[{reps:8,done:true},{reps:8,done:false}]}])],7,now);
 assert.equal(groups['Hrudník'],1);
});
test('muscle recovery compares recent and previous seven-day set counts',()=>{
 const h=[session(1,[{target:'Hrudník',sets:[{reps:8},{reps:8},{reps:8}]}]),session(9,[{target:'Hrudník',sets:[{reps:8}]}])];
 const r=E.muscleRecovery(h,now).find(x=>x.muscle==='Hrudník');
 assert.equal(r.sets7d,3);assert.equal(r.previous7d,1);assert.equal(r.trend,'stable');
});
test('volume manager warns only when volume jump coincides with poor recovery',()=>{
 const h=[session(1,[{target:'Záda',sets:Array.from({length:6},()=>({reps:8}))}],7),session(9,[{target:'Záda',sets:[{reps:8},{reps:8},{reps:8}]}],7)];
 const r=E.volumeManager(h,now,{sleep:4,energy:3,pain:0}).find(x=>x.muscle==='Záda');
 assert.equal(r.action,'consider_reduce');
});
test('strength trend estimates e1RM across repeated exposures',()=>{
 const h=[session(1,[{id:'bench',name:'Bench',sets:[{weight:80,reps:8}]}]),session(15,[{id:'bench',name:'Bench',sets:[{weight:75,reps:8}]}])];
 const r=E.strengthTrends(h,now).find(x=>x.id==='bench');
 assert.equal(r.exposures,2);assert.ok(r.changePct>0);
});
test('plateau requires at least four stable exposures',()=>{
 const h=[1,10,20,30].map(d=>session(d,[{id:'bench',name:'Bench',sets:[{weight:80,reps:8}]}]));
 assert.equal(E.plateauDetector(h,now).length,1);
 assert.equal(E.plateauDetector(h.slice(0,3),now).length,0);
});
test('deload is a suggestion only after multiple signals',()=>{
 const h=[session(1,[{id:'bench',name:'Bench',sets:[{weight:80,reps:5}]}],9),session(3,[{id:'bench',name:'Bench',sets:[{weight:90,reps:8}]}],9),session(5,[{id:'bench',name:'Bench',sets:[{weight:95,reps:8}]}],7)];
 const r=E.deloadRecommendation(h,{sleep:4,energy:3,pain:0});
 assert.equal(r.recommend,true);
});
test('dashboard ignores unfinished sets and does not mutate imported data',()=>{
 const state={history:[session(1,[{target:'Hrudník',sets:[{weight:80,reps:8,done:true},{weight:80,reps:8,done:false}]}])],prs:{bench:100},checkin:{sleep:7,energy:8,pain:0},profile:{weight:91}};
 const before=JSON.stringify(state);const d=E.dashboard(state.history,state.prs,state.checkin,state.profile,now);
 assert.equal(d.totalSets,1);assert.equal(d.prs,1);assert.equal(JSON.stringify(state),before);
});
test('upper plan alternates A then B and contains six preferred upper-body movements',()=>{
 assert.equal(E.upperPlan([]).split,'A');assert.equal(E.upperPlan([{name:'Vrch těla A'}]).split,'B');
 for(const history of [[],[{name:'Vrch těla A'}]]){const p=E.upperPlan(history);assert.equal(p.ids.length,6);assert.ok(p.ids.includes('bench'));assert.ok(p.ids.includes('assisted_pullup'));assert.ok(p.ids.every(id=>!['legpress','legcurl','legext','squat','deadlift','rdl'].includes(id)));}
});
test('engine public methods tolerate null optional inputs',()=>{
 assert.equal(E.readiness(null).level,'good');
 assert.equal(E.progression(null).action,'start');
 const d=E.dashboard(null,null,null,null,now);
 assert.equal(d.sessions,0);assert.equal(d.prs,0);assert.equal(d.weight,0);
});

test('RIR-adjusted e1RM accounts for reps in reserve and respects conservative cap',()=>{
 assert.ok(E.rirAdjusted1RM(80,8,2)>E.estimate1RM(80,8));
 assert.equal(E.rirAdjusted1RM(80,11,3),E.estimate1RM(80,12));
});
test('exercise-specific increments keep bench conservative and cable isolation precise',()=>{
 assert.equal(E.suggestIncrement('bench','barbell',100),2.5);
 assert.equal(E.suggestIncrement('cable_lateral','cable',8),1);
 assert.equal(E.suggestIncrement('triceps_rope','cable',20),2);
});
test('secondary muscle workload counts fractional sets separately from primary sets',()=>{
 const h=[session(1,[{id:'bench',target:'Hrudník',sets:[{reps:8},{reps:8}]}])];
 const r=E.muscleWorkload(h,now);
 assert.equal(r.find(x=>x.muscle==='Hrudník').weightedSets,2);
 assert.equal(r.find(x=>x.muscle==='Triceps').weightedSets,1);
});
test('advanced set stats count drop sets, supersets, RIR and session RPE',()=>{
 const h=[session(1,[{id:'bench',sets:[{reps:8,setType:'drop',rir:1},{reps:8,setType:'superset'}]}],9)];
 const r=E.advancedSetStats(h);
 assert.equal(r.drop,1);assert.equal(r.superset,1);assert.equal(r.rirLogged,1);assert.equal(r.rpeLogged,1);
});
test('dashboard exposes RIR trends, weighted muscle workload and advanced set stats',()=>{
 const h=[session(1,[{id:'bench',name:'Bench',target:'Hrudník',sets:[{weight:80,reps:8,rir:2}]}])];
 const d=E.dashboard(h,{}, {},{},now);
 assert.equal(d.rirStrength[0].id,'bench');assert.ok(d.muscleWorkload.some(x=>x.muscle==='Triceps'));assert.equal(d.setStats.straight,1);
});
test('RIR value 4+ is handled as a conservative four-rep reserve',()=>{
 assert.equal(E.rirAdjusted1RM(60,8,'4+'),E.estimate1RM(60,12));
});

test('eight-week block maps each week to a clear phase and keeps deload volume lower',()=>{
 const start=Date.parse('2026-12-01T00:00:00Z');
 const w1=E.trainingBlock({startDate:'2026-12-01'},start);
 const w4=E.sessionPrescription({startDate:'2026-12-01'},start+21*86400000);
 const w7=E.sessionPrescription({startDate:'2026-12-01'},start+42*86400000);
 assert.equal(w1.week,1);assert.equal(w4.week,4);assert.equal(w4.phaseName,'Odlehčení');
 assert.ok(w4.volume<1);assert.equal(w4.targetRir,4);assert.ok(w7.targetRir<2);
});
test('program without a valid start date safely falls back to normal progression',()=>{
 assert.equal(E.trainingBlock({}).active,false);
 assert.equal(E.sessionPrescription({}).volume,1);
 assert.equal(E.sessionPrescription({}).targetRir,2);
});

test('shift cycle follows two day, two night, four off from Jan 3 2027',()=>{
 const a='2027-01-03';
 assert.equal(E.shiftDay('2027-01-03',a).shift,'day');
 assert.equal(E.shiftDay('2027-01-04',a).shift,'day');
 assert.equal(E.shiftDay('2027-01-05',a).shift,'night');
 assert.equal(E.shiftDay('2027-01-06',a).shift,'night');
 assert.equal(E.shiftDay('2027-01-07',a).shift,'off');
 assert.equal(E.shiftDay('2027-01-10',a).cycleDay,8);
 assert.equal(E.shiftDay('2027-01-11',a).cycleDay,1);
});
test('shift coach recommends workout before first night and second/fourth off days',()=>{
 const a='2027-01-03';
 assert.equal(E.shiftTrainingAdvice('2027-01-05',a).slot,'main');
 assert.equal(E.shiftTrainingAdvice('2027-01-08',a).slot,'main');
 assert.equal(E.shiftTrainingAdvice('2027-01-10',a).slot,'main');
 assert.equal(E.shiftTrainingAdvice('2027-01-07',a).slot,'recovery');
});
test('shift coach reduces or blocks training for poor readiness',()=>{
 const a='2027-01-03';
 const tired=E.shiftTrainingAdvice('2027-01-05',a,{sleep:4,energy:3});
 assert.equal(tired.level,'light');assert.equal(tired.volumeMultiplier,0.5);assert.equal(tired.targetRir,4);
 const moderate=E.shiftTrainingAdvice('2027-01-05',a,{sleep:5.5,energy:6});
 assert.equal(moderate.level,'moderate');assert.equal(moderate.volumeMultiplier,0.75);assert.equal(moderate.targetRir,3);
 const pain=E.shiftTrainingAdvice('2027-01-05',a,{pain:8});
 assert.equal(pain.level,'hold');assert.equal(pain.train,false);
 const sore=E.shiftTrainingAdvice('2027-01-05',a,{pain:4});
 assert.equal(sore.volumeMultiplier,0.5);assert.equal(sore.targetRir,4);
});

test('holiday transition schedule eases back into training before shift cycle starts',()=>{
 const a='2027-01-03';
 const d27=E.shiftTrainingAdvice('2026-12-27',a),d30=E.shiftTrainingAdvice('2026-12-30',a),d2=E.shiftTrainingAdvice('2027-01-02',a);
 assert.equal(d27.title,'Návrat do fitka • Upper A');assert.equal(d27.targetRir,3);assert.ok(d27.volumeMultiplier<1);
 assert.equal(d30.train,true);assert.equal(d30.title,'Upper B');
 const sore=E.shiftTrainingAdvice('2026-12-30',a,{pain:4});assert.equal(sore.volumeMultiplier,0.5);assert.equal(sore.targetRir,4);
 assert.equal(d2.optional,true);assert.equal(d2.train,true);
 assert.equal(E.shiftTrainingAdvice('2026-12-28',a).train,false);
 assert.equal(E.shiftTrainingAdvice('2027-01-03',a).cycleDay,1);
});
test('holiday optional session is skipped with poor readiness and pain blocks sessions',()=>{
 assert.equal(E.shiftTrainingAdvice('2027-01-02','2027-01-03',{sleep:4}).train,false);
 assert.equal(E.shiftTrainingAdvice('2026-12-27','2027-01-03',{pain:8}).level,'hold');
});
