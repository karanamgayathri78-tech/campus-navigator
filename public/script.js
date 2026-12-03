'use strict';
/* DEMO DATA: all coordinates, distances and paths are simulated, not surveyed. */
const B=[
 {id:'a',name:'A Block',icon:'🏢',lat:16.2342,lng:80.5498,qr:'VIGNAN-DEMO-A',d:'Main academic block with classrooms and faculty rooms.'},
 {id:'h',name:'H Block',icon:'🏫',lat:16.2336,lng:80.5509,qr:'VIGNAN-DEMO-H',d:'Lecture halls and departmental offices.'},
 {id:'n',name:'N Block',icon:'🧪',lat:16.2328,lng:80.5518,qr:'VIGNAN-DEMO-N',d:'Laboratories and seminar rooms.'},
 {id:'ph',name:'Pharmacy',icon:'💊',lat:16.2319,lng:80.5513,qr:'VIGNAN-DEMO-PHARMACY',d:'Pharmacy college and labs.'},
 {id:'lib',name:'NTR Library',icon:'📚',lat:16.2324,lng:80.5500,qr:'VIGNAN-DEMO-LIBRARY',d:'Central library with reading halls.'},
 {id:'mhp',name:'MHP',icon:'🎭',lat:16.2330,lng:80.5489,qr:'VIGNAN-DEMO-MHP',d:'Multi-purpose hall for events.'},
 {id:'can',name:'Canteen',icon:'🍽️',lat:16.2338,lng:80.5486,qr:'VIGNAN-DEMO-CANTEEN',d:'Food court and snacks.'}];
const E=[['a','h'],['h','n'],['n','ph'],['ph','lib'],['lib','mhp'],['mhp','can'],['a','lib'],['h','ph'],['n','mhp'],['a','can']];
const $=id=>document.getElementById(id), by=id=>B.find(b=>b.id===id);
const rad=x=>x*Math.PI/180;
function hav(p,q){const R=6371000,a=Math.sin(rad(q.lat-p.lat)/2)**2+Math.cos(rad(p.lat))*Math.cos(rad(q.lat))*Math.sin(rad(q.lng-p.lng)/2)**2;return 2*R*Math.asin(Math.sqrt(a));}
function bearing(p,q){const y=Math.sin(rad(q.lng-p.lng))*Math.cos(rad(q.lat)),x=Math.cos(rad(p.lat))*Math.sin(rad(q.lat))-Math.sin(rad(p.lat))*Math.cos(rad(q.lat))*Math.cos(rad(q.lng-p.lng));return(Math.atan2(y,x)*180/Math.PI+360)%360;}
const G={};B.forEach(b=>G[b.id]={});
E.forEach(([x,y])=>{const d=Math.round(hav(by(x),by(y))*1.25);G[x][y]=d;G[y][x]=d;}); // simulated path length
function dijkstra(s,t){const dist={},prev={},Q=new Set(B.map(b=>b.id));B.forEach(b=>dist[b.id]=Infinity);dist[s]=0;
 while(Q.size){let u=null;Q.forEach(v=>{if(u===null||dist[v]<dist[u])u=v;});Q.delete(u);if(u===t)break;
  for(const v in G[u]){const a=dist[u]+G[u][v];if(a<dist[v]){dist[v]=a;prev[v]=u;}}}
 if(dist[t]===Infinity)return null;const path=[];for(let c=t;c;c=prev[c])path.unshift(c);return{path,dist:dist[t]};}

let map,layer,markers={},walker,timer,steps=[],cur=0,rpath=[],userMk,tileErr=0,tab='nav';
function init(){
 map=L.map('map',{zoomControl:true}).setView([16.2331,80.5500],17);
 const t=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
 t.on('tileerror',()=>{if(++tileErr>3)$('mapErr').hidden=false;});
 layer=L.layerGroup().addTo(map);
 B.forEach(b=>{markers[b.id]=L.marker([b.lat,b.lng],{icon:pin(b.icon)}).addTo(map).bindPopup(
  `<b>${b.name}</b><br>${b.d}<br><button class="chip" onclick="setS('${b.id}')">Start here</button> <button class="chip" onclick="setD('${b.id}')">Go here</button>`);
  markers[b.id].on('click',()=>{if(!$('dest').value||$('start').value)setTimeout(()=>{},0);});});
 setTimeout(()=>{map.invalidateSize();fit();$('loading').classList.add('hide');},400);
 setTimeout(()=>{if(!navigator.onLine)$('mapErr').hidden=false;},1500);
}
const pin=(i,c='')=>L.divIcon({className:'pin '+c,html:i,iconSize:[36,36],iconAnchor:[18,18],popupAnchor:[0,-16]});
const fit=()=>map.fitBounds(L.latLngBounds(B.map(b=>[b.lat,b.lng])),{padding:[40,40]});
function fillSelects(){['start','dest'].forEach((id,k)=>{$(id).innerHTML='<option value="">'+(k?'Select destination':'Select start')+'</option>'+B.map(b=>`<option value="${b.id}">${b.icon} ${b.name}</option>`).join('');});}
window.setS=id=>{$('start').value=id;map.closePopup();tryRoute();};
window.setD=id=>{$('dest').value=id;map.closePopup();remember(id);tryRoute();};
function remember(id){let r=JSON.parse(localStorage.getItem('recent')||'[]').filter(x=>x!==id);r.unshift(id);localStorage.setItem('recent',JSON.stringify(r.slice(0,4)));chips();}
function chips(){const mk=(el,ids)=>{$(el).innerHTML=ids.length?ids.map(i=>`<button class="chip" onclick="setD('${i}')">${by(i).icon} ${by(i).name}</button>`).join(''):'<span class="note">None yet</span>';};
 mk('popular',['lib','can','a','ph']);let r=[];try{r=JSON.parse(localStorage.getItem('recent')||'[]');}catch(e){}mk('recent',r);}
function tryRoute(){if($('start').value&&$('dest').value)route();else if($('start').value)markEnds();}
function markEnds(){layer.clearLayers();const s=$('start').value,d=$('dest').value;if(s)L.marker([by(s).lat,by(s).lng],{icon:pin('🟢','s')}).addTo(layer);if(d)L.marker([by(d).lat,by(d).lng],{icon:pin('🏁','t')}).addTo(layer);}
function route(){
 const s=$('start').value,d=$('dest').value;clearInterval(timer);layer.clearLayers();
 if(!s||!d){$('routeBox').innerHTML='<div class="empty">⚠️<p>Please select both a start and a destination.</p></div>';return;}
 if(s===d){$('routeBox').innerHTML='<div class="empty">✅<p>You are already at your destination.</p></div>';markEnds();return;}
 const r=dijkstra(s,d);if(!r){$('routeBox').innerHTML='<div class="empty">❌<p>No route found.</p></div>';return;}
 rpath=r.path;const pts=rpath.map(i=>[by(i).lat,by(i).lng]);
 L.polyline(pts,{color:'#2563eb',weight:5,dashArray:'4 10',lineCap:'round'}).addTo(layer);
 markEnds();map.fitBounds(L.latLngBounds(pts),{padding:[60,60]});
 steps=[{ic:'●',t:'Start from '+by(s).name+'.',d:0,at:s}];let ph=null;
 for(let i=1;i<rpath.length;i++){const a=by(rpath[i-1]),b=by(rpath[i]),h=bearing(a,b),dist=G[rpath[i-1]][rpath[i]];let ic='↑',t='Walk straight towards '+b.name+'.';
  if(ph!==null){let df=((h-ph+540)%360)-180;if(df>25){ic='↱';t='Turn right towards '+b.name+'.';}else if(df<-25){ic='↰';t='Turn left towards '+b.name+'.';}else t='Continue along the campus pathway towards '+b.name+'.';}
  steps.push({ic,t,d:dist,at:rpath[i-1]});ph=h;}
 steps.push({ic:'⚑',t:'You have reached your destination: '+by(d).name+'.',d:0,at:d});
 const mins=Math.max(1,Math.round(r.dist/1.3/60));cur=0;
 $('routeBox').innerHTML=`<div class="sum"><span>≈ ${r.dist} m</span><span>≈ ${mins} min walk</span></div><p class="note">Simulated estimates, not verified measurements.</p><div id="steps"></div><div class="row"><button class="ghost" onclick="go(-1)">◀ Previous</button><button class="primary" onclick="go(1)">Next ▶</button></div>`;
 drawSteps();animate(pts);
}
function drawSteps(){$('steps').innerHTML=steps.map((s,i)=>`<div class="step ${i===cur?'cur':''}" onclick="cur=${i};drawSteps();focusStep()"><div class="ic">${s.ic}</div><div><b>Step ${i+1}</b> ${s.t}${s.d?`<br><small>≈ ${s.d} m (simulated)</small>`:''}</div></div>`).join('');}
function focusStep(){map.panTo([by(steps[cur].at).lat,by(steps[cur].at).lng]);}
window.go=n=>{cur=Math.min(steps.length-1,Math.max(0,cur+n));drawSteps();focusStep();};
window.drawSteps=drawSteps;window.focusStep=focusStep;Object.defineProperty(window,'cur',{get:()=>cur,set:v=>cur=v});
function animate(pts){const all=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<40;k++)all.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*k/40,pts[i][1]+(pts[i+1][1]-pts[i][1])*k/40]);all.push(pts[pts.length-1]);
 walker=L.marker(all[0],{icon:L.divIcon({className:'walker',iconSize:[18,18]}),interactive:false}).addTo(layer);let n=0;
 timer=setInterval(()=>{n=(n+1)%all.length;walker.setLatLng(all[n]);},80);}
function reset(){clearInterval(timer);layer.clearLayers();$('start').value=$('dest').value='';$('search').value='';$('results').innerHTML='';steps=[];$('routeBox').innerHTML='<div class="empty">🗺️<p>Choose a start and destination, or tap a marker, to see demo directions.</p></div>';fit();}
function search(){const q=$('search').value.trim().toLowerCase();$('results').innerHTML=q?(B.filter(b=>b.name.toLowerCase().includes(q)).map(b=>`<div onclick="setD('${b.id}');document.getElementById('search').value=''; document.getElementById('results').innerHTML=''">${b.icon} <b>${b.name}</b><br><small>${b.d}</small></div>`).join('')||'<div>No matching building</div>'):'';}
function locate(){const m=$('gpsMsg');if(!navigator.geolocation){m.textContent='Geolocation is not supported. Please choose a start manually.';return;}
 m.textContent='Locating…';navigator.geolocation.getCurrentPosition(p=>{const ll=[p.coords.latitude,p.coords.longitude];if(userMk)map.removeLayer(userMk);
  userMk=L.circle(ll,{radius:p.coords.accuracy,color:'#2563eb'}).addTo(map).bindPopup('You are here (approximate GPS)');map.setView(ll,17);
  m.textContent='GPS location is approximate (±'+Math.round(p.coords.accuracy)+' m). Demo paths are not real GPS navigation — pick a start building manually.';},
  e=>{m.textContent='Could not get your location ('+e.message+'). Please select a starting point manually.';},{enableHighAccuracy:true,timeout:10000});}
function useQR(v){const b=B.find(x=>x.qr===String(v).trim().toUpperCase()),m=$('qrMsg');if(!b){m.textContent='❌ Invalid QR code. Try one of the demo values listed below.';return false;}
 setS(b.id);m.textContent='✅ Scanned: '+b.name+' — set as your starting point.';return true;}
let scanner;
function startScan(){if(!window.Html5Qrcode){$('qrMsg').textContent='Scanner library unavailable. Use manual input.';return;}
 scanner=new Html5Qrcode('reader');scanner.start({facingMode:'environment'},{fps:10,qrbox:200},t=>{if(useQR(t))stopScan();},()=>{}).then(()=>{$('scanBtn').hidden=true;$('stopBtn').hidden=false;})
 .catch(()=>{$('qrMsg').textContent='Camera unavailable or permission denied. Enter the code manually instead.';});}
function stopScan(){if(scanner)scanner.stop().then(()=>scanner.clear()).catch(()=>{});$('scanBtn').hidden=false;$('stopBtn').hidden=true;}
function showTab(t){tab=t;document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='tab-'+t));document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));$('panel').classList.remove('min');}
document.addEventListener('DOMContentLoaded',()=>{
 fillSelects();chips();
 $('qrList').innerHTML=B.map(b=>`<div>${b.icon} ${b.name}: <code>${b.qr}</code></div>`).join('');
 $('cards').innerHTML=B.map(b=>`<p>${b.icon} <b>${b.name}</b><br><small>${b.d} <i>(demo description)</i></small></p>`).join('');
 if(window.L)init();else{$('loading').textContent='Map library failed to load. Check your connection.';}
 $('start').onchange=tryRoute;$('dest').onchange=()=>{if($('dest').value)remember($('dest').value);tryRoute();};
 $('go').onclick=route;$('reset').onclick=reset;$('search').oninput=search;$('locate').onclick=locate;
 $('swap').onclick=()=>{const s=$('start').value;$('start').value=$('dest').value;$('dest').value=s;tryRoute();};
 $('fit').onclick=()=>map&&fit();
 $('fs').onclick=()=>{$('mapWrap').classList.toggle('fs');setTimeout(()=>map.invalidateSize(),100);};
 $('menuBtn').onclick=()=>$('panel').classList.toggle('min');
 document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
 $('scanBtn').onclick=startScan;$('stopBtn').onclick=stopScan;$('qrGo').onclick=()=>useQR($('qrIn').value);
 $('fbBtn').onclick=()=>{const v=$('fb').value.trim();if(!v){$('fbMsg').textContent='Please write something first.';return;}
  const a=JSON.parse(localStorage.getItem('feedback')||'[]');a.push({t:v,at:new Date().toISOString()});localStorage.setItem('feedback',JSON.stringify(a));$('fb').value='';$('fbMsg').textContent='Saved locally (demo only).';};
 $('walk').onclick=()=>{};
});
