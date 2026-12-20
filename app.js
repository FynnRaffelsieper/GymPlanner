const KEY='gymplan-data';
const uid=()=>Math.random().toString(36).slice(2,9);
const ex=(name,sets,reps,unit='kg')=>({id:uid(),name,sets,reps,unit});
function defaults(){return{plans:[
{id:'A',name:'A',title:'Oberkörper + Kraft',exercises:[ex('Klimmzüge (ggf. Zusatzgewicht)',4,'4-6'),ex('Bankdrücken',4,'5'),ex('Kurzhantel-Rudern',4,'5'),ex('Dips (ggf. Zusatzgewicht)',3,'6-10'),ex('Face Pulls',3,'15'),ex('Bizepscurls',4,'10-12'),ex('Hanging Leg Raise',3,'8-12','none')]},
{id:'B',name:'B',title:'Unterkörper',exercises:[ex('Strecksprünge',4,'4','none'),ex('Kniebeugen (Langhantel)',4,'5'),ex('Kreuzheben',3,'5'),ex('Bulgarian Split Squat (Kurzhanteln)',3,'8'),ex('Copenhagen Plank',3,'20-30 s','none'),ex('Hip Thrust',3,'8-10'),ex('Wadenheben',3,'12-15'),ex('Plank mit Armübung',3,'','none')]},
{id:'C',name:'C',title:'Explosivität & Schnellkraft',exercises:[ex('Liegestütze (explosiv)',4,'5','none'),ex('Schulterdrücken',3,'6-8'),ex('Latzug',3,'6-8'),ex('Straight-Arm Pulldown',3,'10-12'),ex('Seitheben',3,'12-15'),ex('Außenrotation (ggf. Band)',3,'10-12','none'),ex('Trizeps',3,'10-12')]},
{id:'D',name:'D',title:'Dehnung & Beweglichkeit',exercises:[]}],
sessions:[],draft:null,nextOverride:null}}
let S=JSON.parse(localStorage.getItem(KEY)||'null')||defaults();
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
let view='home',editPlan=null,timer={end:0,iv:null};
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>String(n).replace('.',',');
const today=()=>new Date().toISOString().slice(0,10);
const de=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});
const plan=id=>S.plans.find(p=>p.id===id);
function suggested(){
 if(S.nextOverride&&plan(S.nextOverride))return S.nextOverride;
 const l=S.sessions[S.sessions.length-1];
 if(!l)return S.plans[0]?.id;
 const i=S.plans.findIndex(p=>p.id===l.planId);
 return S.plans[(i+1)%S.plans.length]?.id;}
function lastWeight(name){
 for(let i=S.sessions.length-1;i>=0;i--){const e=S.sessions[i].entries.find(e=>e.name===name&&e.weight!=='' &&e.weight!=null);if(e)return e.weight}
 return '';}
function bestWeight(name,excl){let m=0;S.sessions.forEach(s=>s.entries.forEach(e=>{if(e.name===name&&+e.weight>m)m=+e.weight}));return m}
function render(){
 document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('act',b.dataset.v===view||(view==='workout'&&b.dataset.v==='home')||(view==='edit'&&b.dataset.v==='plans')));
 ({home:rHome,workout:rWorkout,history:rHistory,plans:rPlans,edit:rEdit,settings:rSettings})[view]();}
function rHome(){
 const sg=suggested();
 app.innerHTML=`<h1>Training</h1>`+(S.draft?`<div class="card"><b>Laufendes Training</b><div class="mut">${esc(plan(S.draft.planId)?.title)}</div><button class="pri full" onclick="go('workout')">Fortsetzen</button></div>`:'')+
 `<p class="mut">Vorschlag für heute: <b>${esc(plan(sg)?.title||'-')}</b>. Du kannst jederzeit eine andere Einheit wählen.</p>`+
 S.plans.map(p=>`<div class="card ${p.id===sg?'sug':''}"><div class="row"><div><b>${esc(p.name)} · ${esc(p.title)}</b><div class="mut">${p.exercises.length} Übungen${p.id===sg?' · vorgeschlagen':''}</div></div><button class="fix pri" onclick="start('${p.id}')">Start</button></div></div>`).join('')+
 `<h2>Letzte Trainings</h2>`+(S.sessions.slice(-3).reverse().map(s=>`<div class="card"><b>${de(s.date)}</b> · ${esc(s.title)}</div>`).join('')||'<div class="mut">Noch keine Einträge.</div>');}
function start(pid){
 if(S.draft&&S.draft.planId!==pid&&!confirm('Das laufende Training verwerfen?'))return;
 if(!S.draft||S.draft.planId!==pid){const p=plan(pid);
  S.draft={planId:pid,date:today(),note:'',entries:p.exercises.map(e=>({exId:e.id,name:e.name,sets:e.sets,reps:e.reps,unit:e.unit,weight:lastWeight(e.name),done:false}))};save()}
 go('workout')}
function go(v){view=v;render();window.scrollTo(0,0)}
function rWorkout(){
 const d=S.draft;if(!d){go('home');return}
 const p=plan(d.planId);
 app.innerHTML=`<div class="timer"><div class="row"><div class="big" id="tm">Pause</div></div><div class="row" style="margin-top:6px">${[60,90,120,180].map(s=>`<button onclick="startTimer(${s})">${s}s</button>`).join('')}</div></div>
 <h1>${esc(p?.title)}</h1>
 <div class="row" style="margin-bottom:12px"><input type="date" id="dt" value="${d.date}" onchange="S.draft.date=this.value;save()" style="background:var(--card2);color:var(--txt);border:0;border-radius:10px;padding:10px;font:inherit"></div>`+
 (d.entries.length?d.entries.map((e,i)=>`<div class="card ex-c"><div class="ex ${e.done?'done':''}"><div class="nm">${esc(e.name)}<div class="mut">${e.sets}×${esc(e.reps)}${e.unit==='kg'&&bestWeight(e.name)?` · Bestwert ${fmt(bestWeight(e.name))} kg`:''}</div></div><button class="chk ${e.done?'on':''}" onclick="tog(${i})">✓</button></div>
 ${e.unit==='kg'?`<div class="w"><button onclick="adj(${i},-2.5)">−</button><input type="number" inputmode="decimal" step="2.5" placeholder="kg" value="${e.weight}" onchange="setW(${i},this.value)"><button onclick="adj(${i},2.5)">+</button></div>`:''}</div>`).join(''):'<div class="card mut">Diese Einheit hat noch keine Übungen. Füge sie unter „Pläne“ hinzu.</div>')+
 `<textarea id="nt" rows="2" placeholder="Notiz (Gefühl, Schlaf, …)" onchange="S.draft.note=this.value;save()">${esc(d.note)}</textarea>
 <div class="row" style="margin-top:12px"><button class="dan" onclick="discard()">Verwerfen</button><button class="pri" onclick="finish()">Training speichern</button></div>`;
 tick();}
function tog(i){S.draft.entries[i].done=!S.draft.entries[i].done;save();const y=scrollY;render();scrollTo(0,y)}
function setW(i,v){S.draft.entries[i].weight=v===''?'':parseFloat(v);save()}
function adj(i,s){const e=S.draft.entries[i];e.weight=Math.max(0,(parseFloat(e.weight)||0)+s);save();const y=scrollY;render();scrollTo(0,y)}
function discard(){if(confirm('Training wirklich verwerfen?')){S.draft=null;save();go('home')}}
function finish(){const d=S.draft;
 S.sessions.push({id:uid(),date:d.date,planId:d.planId,title:plan(d.planId)?.title||'',note:d.note,entries:d.entries});
 S.sessions.sort((a,b)=>a.date.localeCompare(b.date));
 const i=S.plans.findIndex(p=>p.id===d.planId);S.nextOverride=null;S.draft=null;save();go('home')}
function startTimer(s){timer.end=Date.now()+s*1000;clearInterval(timer.iv);timer.iv=setInterval(tick,250);tick()}
function tick(){const el=$('#tm');if(!el){clearInterval(timer.iv);return}
 const r=Math.ceil((timer.end-Date.now())/1000);
 if(r>0)el.textContent=`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`;
 else{if(timer.end){el.textContent='Los geht’s!';try{navigator.vibrate&&navigator.vibrate(300)}catch(e){}}else el.textContent='Pause';timer.end=0;clearInterval(timer.iv)}}
function rHistory(){
 app.innerHTML=`<h1>Verlauf</h1>`+(S.sessions.slice().reverse().map(s=>`<div class="card"><div class="row"><div><b>${de(s.date)}</b><div class="mut">${esc(s.title)}</div></div><button class="fix dan" onclick="delS('${s.id}')">Löschen</button></div>
 <div style="margin-top:8px">${s.entries.filter(e=>e.done||e.weight).map(e=>`<div class="row"><span>${esc(e.name)}</span><span class="fix mut">${e.unit==='kg'&&e.weight!==''?fmt(e.weight)+' kg':(e.done?'✓':'')}</span></div>`).join('')}</div>${s.note?`<div class="mut" style="margin-top:8px">📝 ${esc(s.note)}</div>`:''}</div>`).join('')||'<div class="mut">Noch keine Trainings gespeichert.</div>');}
function delS(id){if(confirm('Eintrag löschen?')){S.sessions=S.sessions.filter(s=>s.id!==id);save();render()}}
function rPlans(){
 app.innerHTML=`<h1>Pläne</h1><p class="mut">Nächster Tag (Vorschlag):</p><select class="full" onchange="S.nextOverride=this.value;save()">${S.plans.map(p=>`<option value="${p.id}" ${p.id===suggested()?'selected':''}>${esc(p.name)} · ${esc(p.title)}</option>`).join('')}</select><div style="height:16px"></div>`+
 S.plans.map(p=>`<div class="card"><div class="row"><div><b>${esc(p.name)} · ${esc(p.title)}</b><div class="mut">${p.exercises.length} Übungen</div></div><button class="fix" onclick="editPlan='${p.id}';go('edit')">Bearbeiten</button></div></div>`).join('');}
function rEdit(){
 const p=plan(editPlan);
 app.innerHTML=`<h1>Plan ${esc(p.name)} bearbeiten</h1><input type="text" value="${esc(p.title)}" onchange="plan(editPlan).title=this.value;save()" style="margin-bottom:12px">`+
 p.exercises.map((e,i)=>`<div class="card"><input type="text" value="${esc(e.name)}" onchange="upd(${i},'name',this.value)">
 <div class="row" style="margin-top:8px"><input type="number" inputmode="numeric" value="${e.sets}" onchange="upd(${i},'sets',+this.value)"><input type="text" value="${esc(e.reps)}" placeholder="Wdh." onchange="upd(${i},'reps',this.value)"><select onchange="upd(${i},'unit',this.value)"><option value="kg" ${e.unit==='kg'?'selected':''}>mit kg</option><option value="none" ${e.unit==='none'?'selected':''}>ohne kg</option></select></div>
 <div class="row" style="margin-top:8px"><button onclick="mv(${i},-1)">↑</button><button onclick="mv(${i},1)">↓</button><button class="dan" onclick="rm(${i})">Entfernen</button></div></div>`).join('')+
 `<button class="full pri" onclick="addEx()">+ Übung hinzufügen</button><div style="height:8px"></div><button class="full" onclick="go('plans')">Fertig</button>`;}
function upd(i,k,v){plan(editPlan).exercises[i][k]=v;save()}
function mv(i,d){const a=plan(editPlan).exercises,j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];save();render()}
function rm(i){if(confirm('Übung entfernen?')){plan(editPlan).exercises.splice(i,1);save();render()}}
function addEx(){plan(editPlan).exercises.push(ex('Neue Übung',3,'8-12'));save();render()}
function rSettings(){
 app.innerHTML=`<h1>Daten</h1><div class="card"><b>Backup</b><div class="mut">Sichere deine Daten regelmäßig. Die Datei kannst du in iCloud/Dateien ablegen.</div><div style="height:8px"></div><button class="pri full" onclick="exp()">Als JSON exportieren</button><div style="height:8px"></div><button class="full" onclick="exportCsv()">Verlauf als CSV</button></div>
 <div class="card"><b>Import</b><div class="mut">Ersetzt alle aktuellen Daten.</div><input type="file" accept=".json" onchange="imp(this.files[0])" style="margin-top:8px"></div>
 <div class="card"><b>Zurücksetzen</b><div style="height:8px"></div><button class="dan full" onclick="if(confirm('ALLES löschen?')){S=defaults();save();go('home')}">Alle Daten löschen</button></div>
 <p class="mut">${S.sessions.length} Trainings gespeichert.</p>`;}
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function exp(){dl(`gymplan-backup-${today()}.json`,JSON.stringify(S,null,1),'application/json')}
function exportCsv(){const r=['Datum;Einheit;Übung;Gewicht_kg;Erledigt'];S.sessions.forEach(s=>s.entries.forEach(e=>r.push([s.date,s.title,e.name,String(e.weight).replace('.',','),e.done?'ja':'nein'].join(';'))));dl('gymplan-verlauf.csv',r.join('\n'),'text/csv')}
function imp(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.plans||!d.sessions)throw 0;S=d;save();go('home')}catch(e){alert('Ungültige Datei')}};r.readAsText(f)}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
render();
