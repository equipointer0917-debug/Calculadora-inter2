/* ─── STORE SYSTEM ─── */
const STORES_KEY = 'intercm_stores';
const DATA_KEY   = id => `intercm_data_${id}`;

let stores = [], curStore = null;
// prods / hist / cur / escTab are per-store
let prods = {}, hist = [], cur = null, escTab = 'pre';

/* ─── MATH ─── */
const ife = (fn,d=0)=>{try{const v=fn();return isFinite(v)?v:d;}catch(e){return d;}};
const fC  = v=>'$'+Math.round(v).toLocaleString('es-CO');
const fP  = v=>(v*100).toFixed(1)+'%';
const fX  = v=>v.toFixed(2)+'x';
const gv  = id=>{const e=document.getElementById(id);return e?+e.value||0:0;};
const si  = (id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=h;};
function rcard(l,v,c='',s=''){return `<div class="rcard ${c}"><div class="rcard-label">${l}</div><div class="rcard-value">${v}</div>${s?`<div class="rcard-sub">${s}</div>`:''}</div>`;}

/* ─── STORE STORAGE ─── */
function loadStores(){
  try{stores=JSON.parse(localStorage.getItem(STORES_KEY)||'[]');}catch(e){stores=[];}
  if(!stores.length) stores=[{id:'store_default',name:'Mi Tienda',color:'#F97316',pwd:btoa('intercm')}];
}
function saveStores(){localStorage.setItem(STORES_KEY,JSON.stringify(stores));}

function loadStoreData(){
  try{const d=JSON.parse(localStorage.getItem(DATA_KEY(curStore))||'{}');prods=d.prods||{};hist=d.hist||[];}
  catch(e){prods={};hist=[];}
}
function saveStoreData(){
  localStorage.setItem(DATA_KEY(curStore),JSON.stringify({prods,hist}));
}

/* ─── LOGIN ─── */
let selectedStoreId = null;

function renderLoginStores(){
  const list=document.getElementById('storesList');
  list.innerHTML='';
  stores.forEach(s=>{
    const div=document.createElement('div');
    div.className='store-btn'+(s.id===selectedStoreId?' selected':'');
    div.onclick=()=>selectLoginStore(s.id);
    const initials=s.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    div.innerHTML=`
      <div class="store-avatar" style="background:${s.color}">${initials}</div>
      <div class="store-info">
        <div class="store-name">${s.name}</div>
        <div class="store-desc">Haz clic para ingresar</div>
      </div>
      <span class="store-arrow">›</span>`;
    list.appendChild(div);
  });
}

function selectLoginStore(id){
  selectedStoreId=id;
  renderLoginStores();
  const s=stores.find(s=>s.id===id);
  document.getElementById('loginFormTitle').textContent=`Acceder a ${s.name}`;
  document.getElementById('loginForm').classList.add('show');
  document.getElementById('loginPwd').value='';
  document.getElementById('loginError').classList.remove('show');
  setTimeout(()=>document.getElementById('loginPwd').focus(),150);
}

function doLogin(){
  const s=stores.find(s=>s.id===selectedStoreId);
  if(!s) return;
  const pwd=document.getElementById('loginPwd').value;
  if(btoa(pwd)===s.pwd){
    curStore=s.id;
    loadStoreData();
    showApp(s);
  } else {
    document.getElementById('loginError').classList.add('show');
    document.getElementById('loginPwd').value='';
    document.getElementById('loginPwd').focus();
  }
}

function showApp(s){
  document.getElementById('loginScreen').style.display='none';
  document.getElementById('appScreen').style.display='block';
  // Store badge
  const initials=s.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  document.getElementById('sbAvatar').textContent=initials;
  document.getElementById('sbAvatar').style.background=s.color;
  document.getElementById('sbStoreName').textContent=s.name;
  document.getElementById('mobileStoreName').textContent=s.name;
  // Init products
  hist=hist.filter(id=>prods[id]);
  if(!hist.length&&!Object.keys(prods).length){
    const id='p_demo'; prods[id]=defProd('Producto Demo'); hist=[id]; saveStoreData();
  }
  renderAll();
  const first=hist[0]||Object.keys(prods)[0];
  if(first) selectProd(first);
}

function logout(){
  if(!confirm('¿Cerrar sesión?')) return;
  curStore=null; prods={}; hist=[]; cur=null;
  document.getElementById('appScreen').style.display='none';
  document.getElementById('loginScreen').style.display='flex';
  document.getElementById('loginForm').classList.remove('show');
  selectedStoreId=null;
  renderLoginStores();
}

/* ─── MANAGE STORES ─── */
function toggleManage(){
  const p=document.getElementById('mgmtPanel');
  p.classList.toggle('show');
  if(p.classList.contains('show')) renderMgmt();
}

function renderMgmt(){
  const list=document.getElementById('mgmtList');
  list.innerHTML='';
  if(!stores.length){list.innerHTML='<div style="font-size:13px;color:var(--txt3);">Sin tiendas.</div>';return;}
  stores.forEach(s=>{
    const div=document.createElement('div');
    div.className='mgmt-store-row';
    const initials=s.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    div.innerHTML=`
      <div class="store-avatar" style="background:${s.color};width:28px;height:28px;font-size:13px;">${initials}</div>
      <div class="mgmt-store-name">${s.name}</div>
      <div class="mgmt-actions">
        <button class="btn-sm danger" onclick="deleteStore('${s.id}')">🗑 Eliminar</button>
      </div>`;
    list.appendChild(div);
  });
}

function addStore(){
  const name=document.getElementById('newStoreName').value.trim();
  const pwd=document.getElementById('newStorePwd').value;
  const pwd2=document.getElementById('newStorePwd2').value;
  const color=document.getElementById('newStoreColor').value;
  const errEl=document.getElementById('mgmtError');
  errEl.style.display='none';
  if(!name){errEl.textContent='El nombre es obligatorio.';errEl.style.display='block';return;}
  if(!pwd||pwd.length<4){errEl.textContent='La contraseña debe tener al menos 4 caracteres.';errEl.style.display='block';return;}
  if(pwd!==pwd2){errEl.textContent='Las contraseñas no coinciden.';errEl.style.display='block';return;}
  if(stores.find(s=>s.name.toLowerCase()===name.toLowerCase())){errEl.textContent='Ya existe una tienda con ese nombre.';errEl.style.display='block';return;}
  stores.push({id:'store_'+Date.now(),name,color,pwd:btoa(pwd)});
  saveStores();
  document.getElementById('newStoreName').value='';
  document.getElementById('newStorePwd').value='';
  document.getElementById('newStorePwd2').value='';
  renderMgmt();
  renderLoginStores();
  toast('✓ Tienda creada','ok');
}

function deleteStore(id){
  if(stores.length<=1){toast('Debe haber al menos una tienda','err');return;}
  if(!confirm('¿Eliminar esta tienda y todos sus datos?')) return;
  localStorage.removeItem(DATA_KEY(id));
  stores=stores.filter(s=>s.id!==id);
  saveStores();
  renderMgmt();
  renderLoginStores();
  toast('Tienda eliminada','err');
}

/* ─── PRODUCTS ─── */
function defProd(n){return{name:n||'Producto',notes:'',f7:40000,f8:19600,f10:0,f11:0,f13:28000,f19:129990,b4:20,c4:80,d4:20,e4:10,f4:0,desc2:30,desc3:40,q5:1080,date:new Date().toLocaleDateString('es-CO',{day:'2-digit',month:'short'})};}

function qcalc(p){
  const f7=+p.f7||0,f8=+p.f8||0,f10=+p.f10||0,f11=+p.f11||0,f13=+p.f13||0,f19=+p.f19||0;
  const c4=(+p.c4||80)/100,d4=(+p.d4||0)/100,e4=(+p.e4||0)/100,f4=(+p.f4||0)/100;
  const f9=ife(()=>f8/c4),f12=f19*d4,f14=ife(()=>Math.max(f12,f13)/((1-e4)*c4)),f15=f19*f4;
  const f16=f7+f9+f10+f11+f14+f15,f20=f19-f16,pct=ife(()=>f20/f19);
  const f18=f16*(1+(+p.b4||20)/100),f22=ife(()=>(f19-f7-f9-f10-f11-f15)*c4*(1-e4));
  return{f9,f12,f14,f15,f16,f18,f20,pct,f22};
}

function healthColor(pct){
  if(pct>=0.25)return{color:'var(--green)',label:'🟢 Excelente'};
  if(pct>=0.20)return{color:'var(--green)',label:'🟢 Bueno'};
  if(pct>=0.10)return{color:'var(--amber)',label:'🟡 Regular'};
  if(pct>=0)   return{color:'var(--amber)',label:'🟡 Bajo'};
  return{color:'var(--red)',label:'🔴 Pérdida'};
}

function kpiClass(pct){return pct>=0.2?'green':pct>=0.1?'warn':'red';}

function createProd(){
  const name=document.getElementById('newName').value.trim()||'Nuevo producto';
  const id='p_'+Date.now();
  prods[id]=defProd(name);
  pushHist(id);saveStoreData();closeModal();
  renderAll();selectProd(id);
  toast('✓ Producto creado','ok');
}

function switchProd(id){if(id&&prods[id])selectProd(id);}

function selectProd(id){
  cur=id;const p=prods[id];if(!p)return;
  document.getElementById('prodName').value=p.name;
  document.getElementById('prodNotes').value=p.notes||'';
  ['f7','f8','f10','f11','f13','f19','q5'].forEach(k=>{const e=document.getElementById(k);if(e)e.value=p[k]??0;});
  ['b4','c4','d4','e4','f4'].forEach(k=>{const sl=document.getElementById(k),ip=document.getElementById(k+'v');if(sl)sl.value=p[k]??0;if(ip)ip.value=p[k]??0;});
  ['desc2','desc3'].forEach(k=>{const sl=document.getElementById(k),ip=document.getElementById(k+'v');if(sl)sl.value=p[k]??30;if(ip)ip.value=p[k]??30;});
  pushHist(id);saveStoreData();renderAll();calc();calcEsc();
  closeSidebar();
}

function saveProd(){
  if(!cur||!prods[cur])return;
  const p=prods[cur];
  p.name=document.getElementById('prodName').value;
  p.notes=document.getElementById('prodNotes').value;
  ['f7','f8','f10','f11','f13','f19','q5'].forEach(k=>{const e=document.getElementById(k);if(e)p[k]=+e.value||0;});
  ['b4','c4','d4','e4','f4','desc2','desc3'].forEach(k=>{const e=document.getElementById(k);if(e)p[k]=+e.value||0;});
  saveStoreData();renderAll();
}

function deleteProd(){
  if(!cur||!confirm('¿Eliminar este producto?'))return;
  hist=hist.filter(h=>h!==cur);delete prods[cur];saveStoreData();
  const next=hist.find(id=>prods[id]);cur=null;renderAll();
  if(next)selectProd(next);
  toast('Producto eliminado','err');
}

function dupProd(){
  if(!cur||!prods[cur])return;
  const id='p_'+Date.now();
  prods[id]={...prods[cur],name:prods[cur].name+' (copia)',date:new Date().toLocaleDateString('es-CO',{day:'2-digit',month:'short'})};
  pushHist(id);saveStoreData();renderAll();selectProd(id);
  toast('✓ Duplicado','info');
}

function pushHist(id){
  hist=hist.filter(h=>h!==id);hist.unshift(id);
}

/* ─── RENDER ─── */
function renderAll(){
  renderSelect();renderHist();renderCompareSelects();
  if(cur&&prods[cur]){
    const r=qcalc(prods[cur]),h=healthColor(r.pct);
    document.getElementById('prodDate').textContent=prods[cur].date||'';
    document.getElementById('prodHealthLabel').textContent=h.label;
    document.getElementById('prodHealthLabel').style.color=h.color;
  }
}

function renderSelect(){
  const sel=document.getElementById('prodSelect');if(!sel)return;
  sel.innerHTML='';
  hist.filter(id=>prods[id]).forEach(id=>{
    const o=document.createElement('option');o.value=id;o.textContent=prods[id].name;
    if(id===cur)o.selected=true;sel.appendChild(o);
  });
}

function renderHist(){
  const cont=document.getElementById('histList');if(!cont)return;
  cont.innerHTML='';
  hist.filter(id=>prods[id]).forEach(id=>{
    const p=prods[id],r=qcalc(p),h=healthColor(r.pct);
    const div=document.createElement('div');
    div.className='hist-item'+(id===cur?' active':'');
    div.onclick=()=>selectProd(id);
    div.innerHTML=`<div class="hist-item-name">${p.name}</div><div class="hist-item-pct" style="color:${h.color}">${fP(r.pct)}</div>`;
    cont.appendChild(div);
  });
}

function renderCompareSelects(){
  const ids=hist.filter(id=>prods[id]);
  ['cmpA','cmpB'].forEach((selId,i)=>{
    const sel=document.getElementById(selId);if(!sel)return;
    const prev=sel.value;sel.innerHTML='<option value="">— Seleccionar —</option>';
    ids.forEach(id=>{const o=document.createElement('option');o.value=id;o.textContent=prods[id].name;sel.appendChild(o);});
    if(ids.includes(prev))sel.value=prev;else if(ids[i])sel.value=ids[i];
  });
  renderCompare();
}

/* ─── MAIN CALC ─── */
function calc(){
  saveProd();if(!cur||!prods[cur])return;
  const f7=gv('f7'),f8=gv('f8'),f10=gv('f10'),f11=gv('f11'),f13=gv('f13'),f19=gv('f19');
  const b4=gv('b4')/100,c4=gv('c4')/100,d4=gv('d4')/100,e4=gv('e4')/100,f4=gv('f4')/100;
  const desc2=gv('desc2')/100,desc3=gv('desc3')/100,q5=gv('q5');
  const f9=ife(()=>f8/c4),f12=f19*d4,f14=ife(()=>Math.max(f12,f13)/((1-e4)*c4));
  const f15=f19*f4,f16=f7+f9+f10+f11+f14+f15,f17=f16*b4,f18=f17+f16;
  const f20=f19-f16,f21=ife(()=>f20/f19),f22=ife(()=>(f19-f7-f9-f10-f11-f15)*c4*(1-e4));
  const cfx=f7+f9+f10+f11+f15,b26=1-e4;
  // KPIs
  const kc=kpiClass(f21);
  document.getElementById('kpiUtil').className=`kpi ${f20>=0?kc:'red'}`;
  document.getElementById('kpiPct').className=`kpi ${kc}`;
  document.getElementById('kpiUtilVal').textContent=fC(f20);
  document.getElementById('kpiPctVal').textContent=fP(f21);
  document.getElementById('kpiSugVal').textContent=fC(f18);
  document.getElementById('kpiBeVal').textContent=fC(f22);
  // Hint & alert
  const hint=document.getElementById('precioHint');
  if(hint){hint.textContent=f19<f18?`⚠ ${fC(f18-f19)} por debajo del sugerido`:`✓ ${fC(f19-f18)} por encima del sugerido`;hint.style.color=f19<f18?'var(--amber)':'var(--green)';}
  const ac=f19<f18?'warn':f21>=0.2?'ok':'warn';
  si('alertBar',`<div class="alert-bar ${ac}">${f19<f18?`⚠ El precio manual ${fC(f19)} está ${fC(f18-f19)} por debajo del precio sugerido ${fC(f18)}`:`✓ El precio cubre los costos — margen actual: ${fP(f21)}`}</div>`);
  // Detail
  si('r-detail',rcard('Flete c/devoluciones',fC(f9))+rcard('CPA costeado (F14)',fC(f14),'','Incluye dev. y cancelados')+rcard('Costos totales',fC(f16))+rcard('CPA Breakeven',fC(f22),'','Máximo sin perder'));
  // Bundles
  const bun=(n,desc)=>{
    const precio=Math.round((f19*n*(1-desc))/1000)*1000,costo=f7*n+f9+f14,util=precio-costo,mg=ife(()=>util/precio),ok=util>0;
    const sid=`desc${n}`,svid=`desc${n}v`;
    return `<div class="bundle-card ${ok?'good':'bad'}">
      <div class="bundle-head"><div class="bundle-title">× ${n} unidades</div><div class="bundle-badge ${ok?'good':'bad'}">${ok?'Rentable ✓':'Pérdida ✗'}</div></div>
      <div class="bundle-body">
        <div class="slider-field"><div class="slider-top"><div class="slider-label">Descuento aplicado</div><div class="slider-val-wrap"><input class="slider-val-input" id="${svid}" type="number" value="${Math.round(desc*100)}" min="0" max="70" oninput="fromInput('${sid}');calc()"><span class="slider-unit">%</span></div></div><input type="range" id="${sid}" min="0" max="70" step="5" value="${Math.round(desc*100)}" oninput="fromSlider('${sid}');calc()"></div>
        <div class="bundle-rows">
          <div class="bundle-row"><span class="bundle-row-l">Precio total</span><span class="bundle-row-v">${fC(precio)}</span></div>
          <div class="bundle-row"><span class="bundle-row-l">Precio por unidad</span><span class="bundle-row-v">${fC(precio/n)}</span></div>
          <div class="bundle-row"><span class="bundle-row-l">Producto × ${n}</span><span class="bundle-row-v">${fC(f7*n)}</span></div>
          <div class="bundle-row"><span class="bundle-row-l">Flete (1 envío)</span><span class="bundle-row-v">${fC(f9)}</span></div>
          <div class="bundle-row"><span class="bundle-row-l">CPA costeado</span><span class="bundle-row-v">${fC(f14)}</span></div>
        </div>
        <div class="bundle-divider"></div>
        <div class="bundle-total"><span>Utilidad del bundle</span><span class="bundle-total-v" style="color:${ok?'var(--green)':'var(--red)'}">${fC(util)} · ${fP(mg)}</span></div>
      </div></div>`;
  };
  si('bundleGrid',bun(2,desc2)+bun(3,desc3));
  // Equilibrio
  const rbe=ife(()=>f19/f22),rmin=ife(()=>f19/Math.max(f12,f13));
  si('r-equil',rcard('ROAS mínimo rentable',fX(rmin),'good','Precio / CPA objetivo')+rcard('ROAS breakeven',fX(rbe),'hi','Justo en el límite')+rcard('CPA Breakeven',fC(f22),'','CPA máximo tolerable')+rcard('Costos fijos',fC(cfx),'','Sin CPA ni comisión'));
  const eqb=document.getElementById('eqBody');eqb.innerHTML='';
  [...new Set([rbe,3,4,5,6,7,8,9,10,rmin].map(r=>Math.round(r*100)/100))].sort((a,b)=>a-b).forEach(roas=>{
    const h=ife(()=>f19/roas),j=f19-cfx-h,k=ife(()=>h/f19);
    const isMin=Math.abs(roas-rmin)<0.05,isBe=Math.abs(roas-rbe)<0.05;
    const tr=document.createElement('tr');if(isMin||isBe)tr.className='hi';
    let lbl=fX(roas);if(isBe)lbl+=' ← Breakeven';if(isMin)lbl+=' ← Mínimo';
    tr.innerHTML=`<td>${lbl}</td><td>${fC(h)}</td><td>${fC(j)}</td><td>${fP(k)}</td><td>${j>=0?'<span class="pill good">Rentable</span>':'<span class="pill bad">Pérdida</span>'}</td>`;
    eqb.appendChild(tr);
  });
  // Simulador
  const q6=ife(()=>Math.round(q5*(1-c4)/c4)),q4=q5+q6,q3=ife(()=>Math.round(q4/b26));
  const R5=q5*f19,R7=q5*f7,R8=q5*f9,R9=q3*Math.max(f12,f13),R10=q5*f10,Q11=R5-R7-R8-R9-R10,ps=ife(()=>Q11/R5);
  const Q18=ife(()=>R9/q5),Q19=ife(()=>(R7+R8+R9+R10)/q5),Q20=ife(()=>Q11/q5),Q14=ife(()=>Q11/R9),Q15=ife(()=>Q11/(R9+R7)),Q21=ife(()=>f19/Math.max(f12,f13));
  si('simFlow',`
    <div class="sim-node"><div class="sim-node-val">${q3.toLocaleString()}</div><div class="sim-node-lbl">Pedidos</div></div>
    <span class="sim-arrow">→</span>
    <div class="sim-node"><div class="sim-node-val">${q4.toLocaleString()}</div><div class="sim-node-lbl">Despachados</div></div>
    <span class="sim-arrow">→</span>
    <div class="sim-node active"><div class="sim-node-val">${q5.toLocaleString()}</div><div class="sim-node-lbl">Entregados ⭐</div></div>
    <span class="sim-arrow">+</span>
    <div class="sim-node"><div class="sim-node-val">${q6.toLocaleString()}</div><div class="sim-node-lbl">Devoluciones</div></div>`);
  si('r-sim',
    rcard('Ganancia total',fC(Q11),Q11>=0?'good':'bad',`${q5.toLocaleString()} und entregadas`)+
    rcard('% Utilidad neta',fP(ps),ps>=0.2?'good':ps>=0.1?'warn':'bad','Sobre ingresos')+
    rcard('Utilidad x entregado',fC(Q20),Q20>=0?'good':'bad',`≈ F20: ${fC(f20)}`)+
    rcard('Inversión en pauta',fC(R9),'',`${q3.toLocaleString()} ped × ${fC(Math.max(f12,f13))}`)+
    rcard('CAC real x entregado',fC(Q18),'',`≈ F14: ${fC(f14)}`)+
    rcard('Costo total x entregado',fC(Q19),'',`≈ F16: ${fC(f16)}`)+
    rcard('ROI publicitario',fP(Q14),Q14>=0.5?'good':Q14>=0.2?'warn':'bad','Ganancia / inversión pauta')+
    rcard('ROI capital invertido',fP(Q15),Q15>=0.3?'good':Q15>=0.1?'warn':'bad','Ganancia / (pauta + producto)')+
    rcard('ROAS mínimo rentable',fX(Q21),'hi','Precio / CPA objetivo')
  );
  // Proyección
  const pb=document.getElementById('projBody');pb.innerHTML='';
  [[0.25,'25%'],[0.5,'50%'],[0.75,'75%'],[1,'100% ←'],[1.5,'150%'],[2,'200%'],[3,'300%']].forEach(([f,lbl])=>{
    const ent=Math.round(q5*f),d2=ife(()=>Math.round(ent*(1-c4)/c4)),des=ent+d2,ped=ife(()=>Math.round(des/b26));
    const r5=ent*f19,r9=ped*Math.max(f12,f13),r7=ent*f7,r8=ent*f9,g=r5-r7-r8-r9,pp=ife(()=>g/r5);
    const tr=document.createElement('tr');if(f===1)tr.className='hi';
    tr.innerHTML=`<td>${lbl}</td><td>${ent.toLocaleString()}</td><td>${ped.toLocaleString()}</td><td>${fC(r5)}</td><td>${fC(r9)}</td><td style="color:${g>=0?'var(--green)':'var(--red)'}">${fC(g)}</td><td style="color:${pp>=0.2?'var(--green)':pp>=0.1?'var(--amber)':'var(--red)'}">${fP(pp)}</td>`;
    pb.appendChild(tr);
  });
  calcEsc();renderCompare();
}

function calcEsc(){
  if(!cur||!prods[cur])return;
  const f7=gv('f7'),f8=gv('f8'),f13=gv('f13'),f19=gv('f19');
  const c4=gv('c4')/100,d4=gv('d4')/100,e4=gv('e4')/100;
  const f9=ife(()=>f8/c4),f12=f19*d4,f14=ife(()=>Math.max(f12,f13)/((1-e4)*c4));
  const b26=1-e4,cpa=Math.max(f12,f13);
  let html='';
  if(escTab==='pre'){
    const pre=gv('escPres'),ped=ife(()=>pre/cpa),des=ife(()=>Math.round(ped*b26));
    const dev=ife(()=>Math.round(des*(1-c4))),ent=des-dev;
    const r5=ent*f19,r7=ent*f7,r8=ent*f9,g=r5-r7-r8-pre,pp=ife(()=>g/r5);
    html=rcard('Entregados estimados',ent.toLocaleString(),'hi')+rcard('Ganancia neta',fC(g),g>=0?'good':'bad')+rcard('% Utilidad',fP(pp),pp>=0.2?'good':pp>=0.1?'warn':'bad')+rcard('Pauta diaria',fC(pre/30),'','Dividido en 30 días');
  }else{
    const meta=gv('escMeta'),dev2=ife(()=>Math.round(meta*(1-c4)/c4)),des=meta+dev2,ped=ife(()=>Math.round(des/b26));
    const pauta=ped*cpa,r5=meta*f19,r7=meta*f7,r8=meta*f9,g=r5-r7-r8-pauta,pp=ife(()=>g/r5);
    html=rcard('Pauta necesaria',fC(pauta),'hi')+rcard('Pedidos necesarios',ped.toLocaleString())+rcard('Ganancia neta',fC(g),g>=0?'good':'bad')+rcard('% Utilidad',fP(pp),pp>=0.2?'good':pp>=0.1?'warn':'bad');
  }
  si('r-esc',html);
}

function renderCompare(){
  const idA=document.getElementById('cmpA')?.value,idB=document.getElementById('cmpB')?.value;
  const el=document.getElementById('cmpResult');if(!el)return;
  if(!idA||!idB||idA===idB){el.innerHTML='<p style="color:var(--txt3);font-size:13px;padding:6px 0;">Selecciona dos productos distintos.</p>';return;}
  const pA=prods[idA],pB=prods[idB];if(!pA||!pB)return;
  const rA=qcalc(pA),rB=qcalc(pB);
  const row=(lbl,vA,vB,nA,nB,hg=true)=>{const aw=hg?nA>nB:nA<nB;return`<div class="cmp-row"><span class="cmp-lbl">${lbl}</span><span class="cmp-val${!isNaN(nA)&&!isNaN(nB)&&aw?' win':''}">${vA}</span><span class="cmp-val${!isNaN(nA)&&!isNaN(nB)&&!aw&&nA!==nB?' win':''}">${vB}</span></div>`;};
  const block=(p,r,oP,oR)=>`<div class="cmp-card"><div class="cmp-head"><div class="cmp-head-title">${p.name}</div></div><div class="cmp-body">
    ${row('Precio venta',fC(+p.f19),fC(+oP.f19),+p.f19,+oP.f19)}
    ${row('% Utilidad',fP(r.pct),fP(oR.pct),r.pct,oR.pct)}
    ${row('Utilidad x und',fC(r.f20),fC(oR.f20),r.f20,oR.f20)}
    ${row('Costos totales',fC(r.f16),fC(oR.f16),r.f16,oR.f16,false)}
    ${row('CPA costeado',fC(r.f14),fC(oR.f14),r.f14,oR.f14,false)}
    ${row('CPA Breakeven',fC(r.f22),fC(oR.f22),r.f22,oR.f22)}
  </div></div>`;
  el.innerHTML=`<div class="cmp-grid">${block(pA,rA,pB,rB)}${block(pB,rB,pA,rA)}</div>`;
}

/* ─── UI HELPERS ─── */
function fromSlider(id){const sl=document.getElementById(id),ip=document.getElementById(id+'v');if(sl&&ip)ip.value=sl.value;saveProd();}
function fromInput(id){const ip=document.getElementById(id+'v'),sl=document.getElementById(id);if(!ip||!sl)return;const val=Math.min(+sl.max,Math.max(+sl.min,+ip.value||0));ip.value=val;sl.value=val;saveProd();calc();}
function setEscTab(t){escTab=t;document.getElementById('escPreDiv').style.display=t==='pre'?'':'none';document.getElementById('escMetaDiv').style.display=t==='meta'?'':'none';document.getElementById('tabPre').className='tab-btn'+(t==='pre'?' active':'');document.getElementById('tabMeta').className='tab-btn'+(t==='meta'?' active':'');calcEsc();}
function goTo(id,el){document.querySelectorAll('.nav-item').forEach(e=>e.classList.remove('active'));el.classList.add('active');document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});closeSidebar();}
function toggleTheme(){const html=document.documentElement,dark=html.getAttribute('data-theme')==='dark';html.setAttribute('data-theme',dark?'light':'dark');document.getElementById('themeBtn').textContent=dark?'🌙 Tema':'☀️ Tema';document.getElementById('themeBtnMobile').textContent=dark?'🌙':'☀️';}
function openModal(){document.getElementById('newName').value='';document.getElementById('overlay').classList.add('open');setTimeout(()=>document.getElementById('newName').focus(),150);}
function closeModal(){document.getElementById('overlay').classList.remove('open');}
function toast(msg,cls='ok'){const t=document.getElementById('toast');t.textContent=msg;t.className='toast show '+cls;setTimeout(()=>t.className='toast',2500);}
function exportFile(){const b=new Blob([document.documentElement.outerHTML],{type:'text/html'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='intercm-calculadora.html';a.click();toast('✓ Descargado','ok');}
function toggleSidebar(){document.getElementById('sidebar').classList.toggle('open');document.getElementById('sidebarOverlay').classList.toggle('show');}
function closeSidebar(){document.getElementById('sidebar').classList.remove('open');document.getElementById('sidebarOverlay').classList.remove('show');}

/* ─── INIT ─── */
loadStores();
renderLoginStores();