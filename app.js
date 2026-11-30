const $=id=>document.getElementById(id);
const KEY='inkstock_v1', CLOUD='inkstock_cloud_config';
let products=[], tx=[], mode='local', sbClient=null, user=null, activePage='dashboard';
const colors={BLACK:'#111827',CYAN:'#0891b2',MAGENTA:'#db2777',YELLOW:'#ca8a04'};
const defaults=[['003','Black','BK'],['003','Cyan','C'],['003','Magenta','M'],['003','Yellow','Y'],['664','Black','BK'],['664','Cyan','C'],['664','Magenta','M'],['664','Yellow','Y']];
function dateToday(){return new Date().toISOString().slice(0,10)}
function toast(s){let t=$('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function loadLocal(){let d=JSON.parse(localStorage.getItem(KEY)||'{}');products=d.products||[];tx=d.tx||[]}
function saveLocal(){localStorage.setItem(KEY,JSON.stringify({products,tx}))}
function cfg(){return JSON.parse(localStorage.getItem(CLOUD)||'{}')}
async function init(){
 const c=cfg(); if(c.url&&c.key&&window.supabase){try{sbClient=window.supabase.createClient(c.url,c.key);$('supabaseUrl').value=c.url;$('supabaseKey').value=c.key}catch(e){}}
 if(sbClient){ $('setupNotice').textContent='Cloud terkonfigurasi. Login untuk mengakses data bersama.';}
 $('localBtn').onclick=()=>{mode='local';loadLocal();showApp()};
 $('loginBtn').onclick=login;
 $('logoutBtn').onclick=()=>{user=null;mode='local';$('app').classList.add('hidden');$('login').classList.remove('hidden')};
 document.querySelectorAll('.nav[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));
 document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>go(b.dataset.goto));
 $('refreshBtn').onclick=refresh;
 $('quickOutBtn').onclick=()=>transactionForm('out');
 $('addProductBtn').onclick=productForm();
 $('exportBtn').onclick=exportCSV;
 $('inventorySearch').oninput=renderInventory;$('statusFilter').onchange=renderInventory;
 $('transactionSearch').oninput=renderTransactions;
 $('seedBtn').onclick=seed;
 $('backupBtn').onclick=backup;
 $('importFile').onchange=importBackup;
 $('resetBtn').onclick=()=>{if(confirm('Hapus seluruh data lokal?')){products=[];tx=[];saveLocal();render();toast('Data lokal direset')}};
 $('cloudSetupBtn').onclick=()=>go('settings');
 $('saveCloudBtn').onclick=saveCloud;
 $('modalClose').onclick=closeModal;
 $('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};
 if(!sbClient){loadLocal();showApp()} else { $('login').classList.remove('hidden');$('app').classList.add('hidden');}
}
async function login(){
 if(!sbClient){toast('Konfigurasi Supabase terlebih dahulu');goLoginSettingsHint();return}
 const email=$('email').value.trim(),password=$('password').value;
 if(!email||!password){toast('Isi email dan password');return}
 let res=await sbClient.auth.signInWithPassword({email,password});
 if(res.error){let sign=await sbClient.auth.signUp({email,password});if(sign.error){toast(sign.error.message);return} if(sign.data.session){user=sign.data.user;mode='cloud';await loadCloud();showApp();toast('Akun dibuat')}}else{user=res.data.user;mode='cloud';await loadCloud();showApp()}
}
function goLoginSettingsHint(){toast('Buka README untuk setup Supabase atau gunakan Mode Lokal')}
function showApp(){$('login').classList.add('hidden');$('app').classList.remove('hidden');$('connectionLabel').textContent=mode==='cloud'?'● Cloud database':'● Mode lokal';$('storageMode').textContent=mode==='cloud'?'Cloud database':'Local storage (perangkat ini)';go(activePage);render()}
function go(page){activePage=page;document.querySelectorAll('.page').forEach(s=>s.classList.add('hidden'));$('page-'+page)?.classList.remove('hidden');document.querySelectorAll('.nav[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('pageTitle').textContent=({dashboard:'Dashboard',inventory:'Inventaris',transactions:'Riwayat Transaksi',settings:'Pengaturan'})[page]||page;render()}
function productStatus(p){if(p.stock<=0)return'empty';if(p.stock<=1)return'critical';if(p.stock<=p.min)return'low';return'safe'}
function statusLabel(s){return({safe:'Aman',low:'Menipis',critical:'Kritis • sisa 1',empty:'Habis'})[s]}
function productName(p){return`Epson ${p.series} ${p.color}`}
function render(){renderDashboard();renderInventory();renderTransactions()}
function renderDashboard(){
 $('totalProducts').textContent=products.length;$('totalStock').textContent=products.reduce((a,p)=>a+Number(p.stock||0),0);
 let lows=products.filter(p=>['low','critical'].includes(productStatus(p))),outs=products.filter(p=>productStatus(p)==='empty');
 $('lowCount').textContent=lows.length;$('outCount').textContent=outs.length;
 let alerts=[];outs.forEach(p=>alerts.push(`<div class="alert empty"><strong>STOK HABIS:</strong> ${esc(productName(p))} — segera pengadaan.</div>`));
 products.filter(p=>productStatus(p)==='critical').forEach(p=>alerts.push(`<div class="alert"><strong>STOK KRITIS:</strong> ${esc(productName(p))} tinggal ${p.stock} botol.</div>`));
 products.filter(p=>productStatus(p)==='low').forEach(p=>alerts.push(`<div class="alert"><strong>STOK MENIPIS:</strong> ${esc(productName(p))} tersisa ${p.stock} botol (minimum ${p.min}).</div>`));
 $('alerts').innerHTML=alerts.join('')||'<div class="alert info">Semua stok dalam kondisi aman.</div>';
 $('stockCards').innerHTML=products.slice(0,8).map(cardHTML).join('')||'<div class="empty-state">Belum ada data tinta. Tambahkan dari menu Inventaris.</div>';
 let recent=[...tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
 $('recentBody').innerHTML=recent.map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.productLabel||lookup(t.productId))}</td><td>${t.type==='in'?'Masuk':'Keluar'}</td><td>${t.type==='in'?'+':'−'}${t.qty}</td><td>${esc(t.requester||t.note||'-')}</td></tr>`).join('')||'<tr><td colspan="5">Belum ada transaksi.</td></tr>';
}
function cardHTML(p){let s=productStatus(p);return `<div class="stock-card"><div class="card-top"><div><h3>${esc(productName(p))}</h3><p>${esc(p.code||'')} ${p.printer?('• '+esc(p.printer)):''}</p></div><span class="badge ${s}">${statusLabel(s)}</span></div><div class="qty">${p.stock} <small style="font-size:13px;font-weight:500">botol</small></div><p>Minimum stok: ${p.min}</p><div class="card-actions"><button class="secondary" onclick="transactionForm('in','${p.id}')">+ Masuk</button><button class="secondary" onclick="transactionForm('out','${p.id}')">− Keluar</button><button class="secondary" onclick="productForm('${p.id}')">Edit</button></div></div>`}
function renderInventory(){
 let q=($('inventorySearch')?.value||'').toLowerCase(),f=$('statusFilter')?.value||'all';
 let list=products.filter(p=>(productName(p)+' '+(p.printer||'')).toLowerCase().includes(q)).filter(p=>f==='all'||productStatus(p)===f);
 $('inventoryGrid').innerHTML=list.map(cardHTML).join('')||'<div class="empty-state">Tidak ada tinta yang cocok.</div>';
}
function renderTransactions(){
 let q=($('transactionSearch')?.value||'').toLowerCase();
 let list=[...tx].sort((a,b)=>b.date.localeCompare(a.date)).filter(t=>(t.productLabel||lookup(t.productId)+' '+(t.requester||'')+' '+(t.note||'')).toLowerCase().includes(q));
 $('transactionBody').innerHTML=list.map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.productLabel||lookup(t.productId))}</td><td>${t.type==='in'?'Masuk':'Keluar'}</td><td>${t.type==='in'?'+':'−'}${t.qty}</td><td>${esc(t.requester||'-')}</td><td>${esc(t.note||'-')}</td></tr>`).join('')||'<tr><td colspan="6">Belum ada transaksi.</td></tr>';
}
function lookup(id){return products.find(p=>p.id===id)?.name||'Tinta (data lama)'}
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function openModal(title,content){$('modalTitle').textContent=title;$('modalContent').innerHTML=content;$('modal').classList.remove('hidden')}
function closeModal(){$('modal').classList.add('hidden')}
function productForm(id=null){
 let p=products.find(x=>x.id===id)||{series:'003',color:'Black',code:'BK',printer:'',stock:0,min:2};
 openModal(id?'Edit tinta':'Tambah tinta',`<form id="productForm"><label>Seri tinta<input name="series" value="${esc(p.series)}" required></label><label>Warna<select name="color">${['Black','Cyan','Magenta','Yellow','Other'].map(c=>`<option ${p.color===c?'selected':''}>${c}</option>`).join('')}</select></label><label>Kode warna<input name="code" value="${esc(p.code||'')}" placeholder="BK / C / M / Y"></label><label>Printer kompatibel<input name="printer" value="${esc(p.printer||'')}" placeholder="Epson L3210, L3250"></label><label>Stok saat ini<input name="stock" type="number" min="0" value="${p.stock}" required></label><label>Batas stok minimum<input name="min" type="number" min="0" value="${p.min}" required></label><button class="primary" type="submit">Simpan</button>${id?'<button type="button" class="danger-btn" style="width:100%;margin-top:10px" id="deleteProduct">Hapus tinta</button>':''}</form>`);
 $('productForm').onsubmit=async e=>{e.preventDefault();let fd=new FormData(e.target),obj={id:id||crypto.randomUUID(),series:fd.get('series').trim(),color:fd.get('color'),code:fd.get('code').trim(),printer:fd.get('printer').trim(),stock:Number(fd.get('stock')),min:Number(fd.get('min'))};if(id){let old=products.find(x=>x.id===id);old.stock=obj.stock;Object.assign(old,obj)}else products.push(obj);await persist();closeModal();render();toast('Tinta tersimpan')};
 if(id)$('deleteProduct').onclick=async()=>{if(confirm('Hapus tinta ini? Transaksi lama tetap disimpan.')){products=products.filter(x=>x.id!==id);await persist();closeModal();render();toast('Tinta dihapus')}};
}
function transactionForm(type='out',id=null){
 let p=products.find(x=>x.id===id);
 openModal(type==='in'?'Tambah stok masuk':'Catat stok keluar',`<form id="txForm"><label>Jenis transaksi<select name="type"><option value="in" ${type==='in'?'selected':''}>Stok masuk</option><option value="out" ${type==='out'?'selected':''}>Stok keluar</option></select></label><label>Produk tinta<select name="product" required>${products.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>${esc(productName(x))} • stok ${x.stock}</option>`).join('')}</select></label><label>Tanggal<input name="date" type="date" value="${dateToday()}" required></label><label>Jumlah (botol)<input name="qty" type="number" min="1" value="1" required></label><label>Nama peminta / penerima<input name="requester" placeholder="Nama orang yang meminta tinta"></label><label>Catatan (opsional)<textarea name="note" rows="2" placeholder="Unit / ruangan / keperluan"></textarea></label><button class="primary" type="submit">Simpan transaksi</button></form>`);
 $('txForm').onsubmit=async e=>{e.preventDefault();let fd=new FormData(e.target),kind=fd.get('type'),prod=products.find(x=>x.id===fd.get('product')),qty=Number(fd.get('qty'));if(!prod)return;if(kind==='out'&&qty>prod.stock){toast('Stok tidak mencukupi');return}prod.stock+=kind==='in'?qty:-qty;tx.push({id:crypto.randomUUID(),productId:prod.id,productLabel:productName(prod),type:kind,qty,date:fd.get('date'),requester:fd.get('requester').trim(),note:fd.get('note').trim()});await persist();closeModal();render();toast('Transaksi tersimpan');};
}
async function seed(){let added=0;for(const [series,color,code] of defaults){if(!products.some(p=>p.series===series&&p.color===color)){products.push({id:crypto.randomUUID(),series,color,code,printer:'',stock:0,min:2});added++}}await persist();render();toast(added?`${added} jenis tinta ditambahkan`:'Data 003 dan 664 sudah tersedia')}
async function persist(){if(mode==='cloud'&&sbClient&&user){await saveCloudData();}else saveLocal()}
async function saveCloud(){let url=$('supabaseUrl').value.trim(),key=$('supabaseKey').value.trim();if(!url||!key){toast('URL dan anon key harus diisi');return}localStorage.setItem(CLOUD,JSON.stringify({url,key}));location.reload()}
async function loadCloud(){try{let a=await sbClient.from('inkstock_products').select('*');let b=await sbClient.from('inkstock_transactions').select('*');if(a.error||b.error)throw(a.error||b.error);products=a.data.map(x=>({id:x.id,series:x.series,color:x.color,code:x.code,printer:x.printer,stock:x.stock,min:x.min}));tx=b.data.map(x=>({id:x.id,productId:x.product_id,productLabel:x.product_label,type:x.type,qty:x.qty,date:x.date,requester:x.requester,note:x.note}));}catch(e){toast('Cloud load gagal: '+e.message);mode='local';loadLocal()}}
async function saveCloudData(){
 // Upsert product state. Transaction history is append-only; store latest app state.
 let pRows=products.map(p=>({id:p.id,series:p.series,color:p.color,code:p.code,printer:p.printer,stock:p.stock,min:p.min,owner:user.id}));
 let pRes=await sbClient.from('inkstock_products').upsert(pRows);if(pRes.error){toast('Simpan produk gagal: '+pRes.error.message);return}
 // transactions upsert is used for simplicity; RLS restricts records to current owner
 let tRows=tx.map(t=>({id:t.id,product_id:t.productId,product_label:t.productLabel,type:t.type,qty:t.qty,date:t.date,requester:t.requester,note:t.note,owner:user.id}));
 let tRes=await sbClient.from('inkstock_transactions').upsert(tRows);if(tRes.error)toast('Simpan transaksi gagal: '+tRes.error.message);
}
function exportCSV(){let rows=[['Tanggal','Produk','Transaksi','Jumlah','Nama Peminta','Catatan'],...tx.map(t=>[t.date,t.productLabel||lookup(t.productId),t.type==='in'?'Masuk':'Keluar',t.qty,t.requester,t.note])];let csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');download('inkstock-transaksi.csv',csv,'text/csv');}
function backup(){download('inkstock-backup.json',JSON.stringify({products,tx,version:1},null,2),'application/json')}
function importBackup(e){let file=e.target.files[0];if(!file)return;let reader=new FileReader();reader.onload=async()=>{try{let d=JSON.parse(reader.result);if(!Array.isArray(d.products)||!Array.isArray(d.tx))throw new Error('Format backup tidak valid');products=d.products;tx=d.tx;await persist();render();toast('Backup dipulihkan')}catch(err){toast(err.message)}};reader.readAsText(file);e.target.value=''}
function download(name,content,type){let blob=new Blob([content],{type}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href)}
async function refresh(){if(mode==='cloud')await loadCloud();else loadLocal();render();toast('Data diperbarui')}
init();
