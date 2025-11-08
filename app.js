const $=(s,el=document)=>el.querySelector(s);const $$=(s,el=document)=>Array.from(el.querySelectorAll(s));
const YEAR=new Date().getFullYear();document.addEventListener('DOMContentLoaded',()=>$('#y').textContent=YEAR);

const STATE={role:'owner', tab:'Dashboard', data:load('movello_demo',{jobs:[],drivers:[{id:'d1',name:'Driver One',vehicle:'Van L2H2',cap:3,online:true,verified:true},{id:'d2',name:'Driver Two',vehicle:'Car',cap:1,online:false,verified:false}],helpers:[],customers:[],network:[]})};
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}function load(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
function setRole(r){STATE.role=r;STATE.tab=DEFAULT_TABS[r][0];render()}
function setTab(t){STATE.tab=t;render()}

const DEFAULT_TABS={
  owner:['Dashboard','Approvals','Jobs','Dispatch','Live Map','Billing','Reports','Settings'],
  ops:['Dashboard','Jobs','Dispatch','Live Map','Disputes','Messaging','Settings'],
  driver:['My Jobs','Availability','Earnings','Documents','Settings'],
  helper:['My Jobs','Availability','Documents'],
  customer:['Book','My Jobs','Invoices','Support'],
  supplier:['Network','Settings']
};

function nav(){const tabs=DEFAULT_TABS[STATE.role]||[];const nav=tabs.map(t=>`<button class="${STATE.tab===t?'active':''}">${t}</button>`).join('');$('#tabs').innerHTML=nav;$('#tabs').onclick=e=>{if(e.target.tagName==='BUTTON')setTab(e.target.textContent)};$('#role').value=STATE.role}
$('#role').onchange=(e)=>setRole(e.target.value);

// VIEWS
function render(){nav();const v=$('#view');const r=STATE.role,t=STATE.tab;
  if(r==='owner'&&t==='Dashboard')return ownerDashboard(v);
  if(r==='owner'&&t==='Approvals')return approvals(v);
  if((r==='owner'||r==='ops')&&t==='Jobs')return jobs(v);
  if((r==='owner'||r==='ops')&&t==='Dispatch')return dispatch(v);
  if(t==='Live Map')return liveMap(v);
  if(t==='Billing')return billing(v);
  if(t==='Reports')return reports(v);
  if(t==='Settings')return settings(v);
  if(r==='driver'&&t==='My Jobs')return driverJobs(v);
  if(r==='driver'&&t==='Availability')return driverAvail(v);
  if(r==='customer'&&t==='Book')return book(v);
  v.innerHTML=`<div class="card"><h1>${t}</h1><p class="muted">Stub view for ${t}.</p></div>`;
}

function ownerDashboard(v){
  const jobs=STATE.data.jobs, assigned=jobs.filter(j=>['assigned','enroute','arrived'].includes(j.status)).length, completed=jobs.filter(j=>j.status==='completed').length;
  v.innerHTML=`
  <section class="kpi">
    <div class="card"><div class="muted">New / Quoted</div><div class="num">${jobs.filter(j=>j.status==='quoted').length}</div></div>
    <div class="card"><div class="muted">Assigned</div><div class="num">${assigned}</div></div>
    <div class="card"><div class="muted">Completed</div><div class="num">${completed}</div></div>
    <div class="card"><div class="muted">Drivers Online</div><div class="num">${STATE.data.drivers.filter(d=>d.online).length}</div></div>
  </section>
  <section class="grid cols-2">
    <div class="card">
      <h2>Today’s queue</h2>
      <table class="table"><thead><tr><th>ID</th><th>From</th><th>To</th><th>Status</th></tr></thead>
      <tbody>${jobs.slice(0,8).map(j=>`<tr><td>${j.id}</td><td>${j.from||'-'}</td><td>${j.to||'-'}</td><td>${j.status}</td></tr>`).join('')}</tbody></table>
    </div>
    <div class="card">
      <h2>Network snapshot</h2>
      <p class="muted">Local soft launch: Benidorm, Albir, La Nucía, Altea, Villajoyosa.</p>
      <div>${STATE.data.drivers.map(d=>`<span class="pill">${d.name} • ${d.vehicle} • ${d.online?'Online':'Offline'}</span>`).join(' ')}</div>
    </div>
  </section>`;
}

function approvals(v){
  v.innerHTML=`<section class="card"><h1>Approvals</h1><p class="muted">Verify drivers, helpers & suppliers. (Identity, licence, insurance, right‑to‑work, vehicle size.)</p>
  <table class="table"><thead><tr><th>Name</th><th>Vehicle</th><th>Licence</th><th>Insurance</th><th>Status</th><th>Action</th></tr></thead>
  <tbody id="appr">${STATE.data.drivers.map(d=>`<tr><td>${d.name}</td><td>${d.vehicle}</td><td>OK</td><td>${d.verified?'OK':'Missing'}</td><td>${d.verified?'Verified':'Pending'}</td>
  <td><button data-id="${d.id}" class="primary">Toggle Verify</button></td></tr>`).join('')}</tbody></table></section>`;
  $('#appr').onclick=e=>{const id=e.target.dataset.id;if(!id)return;const d=STATE.data.drivers.find(x=>x.id===id);d.verified=!d.verified;save('movello_demo',STATE.data);render()}
}

function jobs(v){
  v.innerHTML=`<section class="card">
    <h1>Jobs</h1>
    <div class="grid cols-3">
      <div><label>From</label><input id="j_from" placeholder="Street, town"/></div>
      <div><label>To</label><input id="j_to" placeholder="Street, town"/></div>
      <div><label>Date</label><input id="j_date" type="date"/></div>
    </div>
    <div class="grid cols-3">
      <div><label>Time window</label><select id="j_win"><option>Anytime</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></div>
      <div><label>Vehicle size</label><select id="j_size"><option value="1">Bike/Small</option><option value="2">Car/Small Van</option><option value="3" selected>Van L2H2</option><option value="4">Luton/Truck</option></select></div>
      <div><label>Price (est.)</label><input id="j_price" placeholder="e.g. 60"/></div>
    </div>
    <div><label>Details</label><textarea id="j_details" rows="3" placeholder="What are we moving? Stairs? Access photos?"></textarea></div>
    <div style="display:flex;gap:8px;margin-top:10px"><button id="j_add" class="primary">Add Job</button><button id="j_clear">Clear</button></div>
  </section>
  <section class="card">
    <table class="table"><thead><tr><th>ID</th><th>From</th><th>To</th><th>Size</th><th>Price</th><th>Status</th></tr></thead>
    <tbody id="j_list"></tbody></table>
  </section>`;
  const list=$('#j_list');const paint=()=>list.innerHTML=STATE.data.jobs.map(j=>`<tr><td>${j.id}</td><td>${j.from}</td><td>${j.to}</td><td>${j.size}</td><td>€${j.price||'-'}</td><td>${j.status}</td></tr>`).join('');paint();
  $('#j_add').onclick=()=>{const j={id:'J'+Math.random().toString(36).slice(2,7),from:$('#j_from').value,to:$('#j_to').value,date:$('#j_date').value,win:$('#j_win').value,size:$('#j_size').value,price:Number($('#j_price').value||0),details:$('#j_details').value,status:'quoted'};STATE.data.jobs=[j,...STATE.data.jobs];save('movello_demo',STATE.data);paint()}
  $('#j_clear').onclick=()=>{STATE.data.jobs=[];save('movello_demo',STATE.data);paint()}
}

function dispatch(v){
  v.innerHTML=`<section class="card"><h1>Dispatch</h1>
  <div class="grid cols-2">
    <div>
      <h3>Unassigned</h3>
      <table class="table"><thead><tr><th>ID</th><th>Route</th><th>Size</th><th>Assign</th></tr></thead>
      <tbody id="d_un"></tbody></table>
    </div>
    <div>
      <h3>Drivers</h3>
      <table class="table"><thead><tr><th>Name</th><th>Vehicle</th><th>Online</th><th>Take</th></tr></thead>
      <tbody id="d_drv"></tbody></table>
    </div>
  </div></section>`;
  const un=$('#d_un');const drv=$('#d_drv');
  const unassigned=STATE.data.jobs.filter(j=>j.status==='quoted'||j.status==='assigned'&&!j.driver);
  un.innerHTML=unassigned.map(j=>`<tr><td>${j.id}</td><td>${j.from} → ${j.to}</td><td>${j.size}</td>
    <td><select data-id="${j.id}" class="sel">${STATE.data.drivers.map(d=>`<option value="${d.id}">${d.name}</option>`).join('')}</select> <button data-asg="${j.id}" class="primary">Assign</button></td></tr>`).join('');
  drv.innerHTML=STATE.data.drivers.map(d=>`<tr><td>${d.name}</td><td>${d.vehicle}</td><td>${d.online?'Yes':'No'}</td><td><button data-d="${d.id}">Toggle</button></td></tr>`).join('');
  v.onclick=e=>{
    if(e.target.dataset.asg){const id=e.target.dataset.asg;const sel=$(`select[data-id="${id}"]`);const d=STATE.data.drivers.find(x=>x.id===sel.value);const j=STATE.data.jobs.find(x=>x.id===id);j.driver=d.id;j.status='assigned';save('movello_demo',STATE.data);dispatch(v)}
    if(e.target.dataset.d){const d=STATE.data.drivers.find(x=>x.id===e.target.dataset.d);d.online=!d.online;save('movello_demo',STATE.data);dispatch(v)}
  }
}

function liveMap(v){
  v.innerHTML=`<section class="card"><h1>Live Map</h1><p class="muted">Map placeholder. In production this shows driver GPS and job pins, plus geofenced notifications.</p>
  <div class="map">Map placeholder</div></section>`;
}

function billing(v){
  v.innerHTML=`<section class="card"><h1>Billing</h1><p class="muted">Stripe Connect (Drivers), Stripe Payments (Customers). Modes: Standard Payout, Instant Payout (fee), Reserve rules, Disputes & Refunds.</p>
  <div class="grid cols-3">
    <div><label>Payout Mode</label><select><option>Standard (T+2)</option><option>Instant (fee)</option></select></div>
    <div><label>Commission</label><input placeholder="e.g. 20%"/></div>
    <div><label>Reserve %</label><input placeholder="e.g. 10%"/></div>
  </div></section>`;
}

function reports(v){
  v.innerHTML=`<section class="card"><h1>Reports</h1>
  <ul class="muted">
    <li>Revenue by city / category</li>
    <li>Driver utilisation, acceptance, on‑time rate</li>
    <li>Cancellation & dispute metrics</li>
    <li>Marketing channel performance</li>
    <li>VAT / invoices export (Spain SII ready)</li>
  </ul></section>`;
}

function settings(v){
  v.innerHTML=`<section class="card"><h1>Settings</h1>
  <div class="grid cols-3">
    <div><label>Brand colour</label><input value="#064B32"/></div>
    <div><label>Default city</label><select><option>Benidorm</option><option>Albir</option><option>La Nucía</option><option>Altea</option><option>Villajoyosa</option></select></div>
    <div><label>Language</label><select><option>English</option><option>Spanish</option></select></div>
  </div>
  <h3>Feature toggles</h3>
  <div class="grid cols-3">
    <label><input type="checkbox" checked/> Sub‑contractor marketplace</label>
    <label><input type="checkbox" checked/> Two‑way chat (mask numbers)</label>
    <label><input type="checkbox" checked/> Customer notifications (nearby, ETA)</label>
    <label><input type="checkbox" /> Smart Load (beta)</label>
    <label><input type="checkbox" /> Allow cash (off)</label>
    <label><input type="checkbox" checked/> Proof of Delivery photo</label>
  </div></section>`;
}

function driverJobs(v){
  const my=STATE.data.jobs.filter(j=>j.driver); 
  v.innerHTML=`<section class="card"><h1>My Jobs</h1>
  <table class="table"><thead><tr><th>ID</th><th>Route</th><th>Status</th><th>Action</th></tr></thead>
  <tbody>${my.map(j=>`<tr><td>${j.id}</td><td>${j.from} → ${j.to}</td><td>${j.status}</td><td><button data-done="${j.id}" class="primary">Complete</button></td></tr>`).join('')}</tbody></table></section>`;
  v.onclick=e=>{const id=e.target.dataset.done;if(!id)return;const j=STATE.data.jobs.find(x=>x.id===id);j.status='completed';save('movello_demo',STATE.data);driverJobs(v)}
}
function driverAvail(v){
  v.innerHTML=`<section class="card"><h1>Availability</h1><label><input type="checkbox" checked/> Online & accepting jobs</label></section>`;
}
function book(v){
  v.innerHTML=`<section class="card"><h1>Book a Job</h1><p class="muted">Customer booking form (short).</p>
  <div class="grid cols-3"><div><label>From</label><input id="b_from"></div><div><label>To</label><input id="b_to"></div><div><label>Date</label><input id="b_date" type="date"></div></div>
  <div style="margin-top:8px"><button id="b_ok" class="primary">Send</button></div></section>`;
  $('#b_ok').onclick=()=>{STATE.data.jobs=[{id:'J'+Math.random().toString(36).slice(2,7),from:$('#b_from').value,to:$('#b_to').value,date:$('#b_date').value,status:'quoted'},...STATE.data.jobs];save('movello_demo',STATE.data);alert('Sent!')}
}

// PWA shell
let promptEvt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvt=e;$('#install').style.display='inline-block'});
$('#install').onclick=async()=>{if(!promptEvt)return alert('Use Add to Home Screen from browser menu.');promptEvt.prompt();await promptEvt.userChoice;promptEvt=null};
if('serviceWorker'in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'))}

render();
