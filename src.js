import { createClient } from '@supabase/supabase-js'
import './style.css'

const url=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_ANON_KEY
const db=url&&key&&!url.includes('PROJECT_ID')?createClient(url,key):null
const $=s=>document.querySelector(s), money=n=>'Rp'+Number(n).toLocaleString('id-ID')
let services=[], admin=false, bookings=[]
const app=$('#app')
function shell(){app.innerHTML=`
<header><div class="logo">PANJUL <small>AUTO DETAILING</small></div><button id="adminBtn" class="dark">Login Admin</button></header>
<main><section class="hero"><p class="gold">CAR CARE · DETAILING · PROTECTION</p><h1>Mobil Bersih,<br><span class="gold">Kilap Maksimal.</span></h1><p>Ajukan booking perawatan mobil. Jadwal final akan dikonfirmasi oleh admin.</p></section>
<div id="content"></div></main><footer>PANJUL AUTO DETAILING · Your Car Deserves The Best Care</footer>`
$('#adminBtn').onclick=loginAdmin
}
function warn(){return `<div class="notice">Aplikasi belum terhubung ke Supabase. Isi file <code>.env</code> dengan URL dan anon key project Supabase, lalu jalankan kembali.</div>`}
async function loadServices(){
 if(!db){$('#content').innerHTML=warn();return}
 const {data,error}=await db.from('services').select('*').eq('active',true).order('price')
 if(error){$('#content').innerHTML=`<div class="notice">${error.message}</div>`;return}
 services=data||[];renderCustomer()
}
function renderCustomer(){
 $('#content').innerHTML=`<section class="grid">${services.map(s=>`<article class="card"><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><b>${money(s.price)}</b></article>`).join('')}</section>
<section class="card"><h2>Form Booking</h2><p class="muted">Tanggal dan jam yang dipilih merupakan permintaan awal.</p>
<form id="book"><div class="fields">
<label>Nama pelanggan *<input name="customer_name" required></label>
<label>Nomor WhatsApp *<input name="phone" required placeholder="08xxxxxxxxxx"></label>
<label>Merek / tipe mobil *<input name="car" required placeholder="Toyota Avanza"></label>
<label>Nomor polisi<input name="plate"></label>
<label>Layanan *<select name="service_id" required>${services.map(s=>`<option value="${s.id}">${esc(s.name)} — ${money(s.price)}</option>`).join('')}</select></label>
<label>Tanggal diminta *<input type="date" name="requested_date" min="${new Date().toISOString().slice(0,10)}" required></label>
<label>Jam diminta *<select name="requested_time">${['09:00','10:00','11:00','13:00','14:00','15:00','16:00'].map(t=>`<option>${t}</option>`).join('')}</select></label>
<label class="wide">Catatan<textarea name="notes"></textarea></label></div><button>Kirim Permintaan Booking</button></form><div id="result"></div></section>`
 $('#book').onsubmit=submitBooking
}
async function submitBooking(e){
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const s=services.find(x=>x.id===f.service_id)
 const code='PAD-'+Date.now().toString().slice(-8)
 const payload={booking_code:code,customer_name:f.customer_name,phone:f.phone,car:f.car,plate:f.plate||null,service_id:s.id,service_name:s.name,price:s.price,requested_date:f.requested_date,requested_time:f.requested_time,notes:f.notes||null}
 const {error}=await db.from('bookings').insert(payload)
 $('#result').innerHTML=error?`<div class="notice">Booking belum berhasil: ${esc(error.message)}</div>`:`<div class="success"><b>Permintaan booking tersimpan.</b><br>Kode booking: <b>${code}</b><br>Status: Menunggu konfirmasi admin.</div>`
 if(!error)e.target.reset()
}
async function loginAdmin(){
 const email=prompt('Email admin Supabase:');if(!email)return
 const password=prompt('Password admin:');if(!password)return
 const {error}=await db.auth.signInWithPassword({email,password})
 if(error){alert('Login gagal: '+error.message);return}
 admin=true;await renderAdmin()
}
async function renderAdmin(){
 $('#content').innerHTML=`<section class="card"><h2>Dashboard Admin</h2><button id="refresh">Muat ulang booking</button> <button id="logout" class="dark">Keluar</button><div id="serviceManager"></div><div id="adminRows"></div></section>`
 $('#refresh').onclick=renderAdmin
 await renderServiceManager()
 $('#logout').onclick=async()=>{await db.auth.signOut();admin=false;renderCustomer()}
 const {data,error}=await db.from('bookings').select('*').order('created_at',{ascending:false})
 if(error){$('#adminRows').innerHTML=`<div class="notice">${esc(error.message)}. Pastikan policy admin di database sudah dipasang.</div>`;return}
 bookings=data||[]
 $('#adminRows').innerHTML=`<div class="tablewrap"><table><thead><tr><th>Pelanggan / Mobil</th><th>Layanan</th><th>Permintaan</th><th>Jadwal final</th><th>Status & aksi</th></tr></thead><tbody>${bookings.map(b=>`<tr><td><b>${esc(b.customer_name)}</b><br>${esc(b.phone)}<br>${esc(b.car)} · ${esc(b.plate||'-')}<br><small>${b.booking_code}</small></td><td>${esc(b.service_name)}<br>${money(b.price)}</td><td>${b.requested_date}<br>${b.requested_time}</td><td>${b.final_date||'Belum ditentukan'} ${b.final_time||''}</td><td><b>${esc(b.status)}</b><br><button data-edit="${b.id}">Ubah jadwal</button> <button data-status="Disetujui" data-id="${b.id}">Setujui</button> <button data-status="Diproses" data-id="${b.id}">Proses</button> <button data-status="Selesai" data-id="${b.id}">Selesai</button> <button data-status="Ditolak" data-id="${b.id}">Tolak</button> <button data-wa="${b.id}" class="green">WhatsApp</button></td></tr>`).join('')}</tbody></table></div>`
 document.querySelectorAll('[data-edit]').forEach(x=>x.onclick=()=>editSchedule(x.dataset.edit))
 document.querySelectorAll('[data-status]').forEach(x=>x.onclick=()=>changeStatus(x.dataset.id,x.dataset.status))
 document.querySelectorAll('[data-wa]').forEach(x=>x.onclick=()=>sendWA(x.dataset.wa))
}

async function renderServiceManager(){
 const host=$('#serviceManager');
 const {data,error}=await db.from('services').select('*').order('created_at');
 if(error){host.innerHTML=`<div class="notice">Tidak dapat memuat layanan: ${esc(error.message)}</div>`;return}
 const rows=data||[];
 host.innerHTML=`<section class="service-admin"><h3>Kelola Layanan & Harga</h3><p class="muted">Perubahan harga akan digunakan untuk booking baru. Booking lama tetap menyimpan harga saat dipesan.</p>
 <form id="newService"><div class="fields"><label>Nama layanan<input name="name" required maxlength="100"></label><label>Harga (angka rupiah)<input name="price" type="number" min="0" step="1000" required></label><label class="wide">Deskripsi<input name="description" maxlength="250"></label></div><button type="submit">Tambah Layanan</button></form>
 <div class="tablewrap"><table><thead><tr><th>Nama layanan</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${esc(x.name)}</b><br><small>${esc(x.description||'')}</small></td><td>${money(x.price)}</td><td>${x.active?'Aktif':'Nonaktif'}</td><td><button data-service-edit="${x.id}">Edit</button> <button class="dark" data-service-toggle="${x.id}" data-active="${x.active}">${x.active?'Nonaktifkan':'Aktifkan'}</button></td></tr>`).join('')}</tbody></table></div></section>`;
 $('#newService').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const {error}=await db.from('services').insert({name:f.name.trim(),description:f.description||'',price:Number(f.price),active:true});if(error)alert('Gagal menambah layanan: '+error.message);else await renderServiceManager()};
 host.querySelectorAll('[data-service-edit]').forEach(btn=>btn.onclick=async()=>{const item=rows.find(x=>x.id===btn.dataset.serviceEdit);const name=prompt('Nama layanan:',item.name);if(name===null)return;const price=prompt('Harga dalam rupiah (angka saja):',item.price);if(price===null)return;const description=prompt('Deskripsi:',item.description||'');if(description===null)return;if(!name.trim()||!Number.isFinite(Number(price))||Number(price)<0){alert('Nama atau harga tidak valid.');return}const {error}=await db.from('services').update({name:name.trim(),price:Number(price),description}).eq('id',item.id);if(error)alert('Gagal mengubah layanan: '+error.message);else await renderServiceManager()});
 host.querySelectorAll('[data-service-toggle]').forEach(btn=>btn.onclick=async()=>{const active=btn.dataset.active==='true';const {error}=await db.from('services').update({active:!active}).eq('id',btn.dataset.serviceToggle);if(error)alert('Gagal mengubah status: '+error.message);else await renderServiceManager()});
}

async function editSchedule(id){
 const b=bookings.find(x=>x.id===id),date=prompt('Tanggal final (YYYY-MM-DD)',b.final_date||b.requested_date);if(!date)return
 const time=prompt('Jam final (HH:MM)',b.final_time||b.requested_time);if(!time)return
 const {error}=await db.from('bookings').update({final_date:date,final_time:time,status:'Disetujui'}).eq('id',id)
 if(error)alert(error.message);else renderAdmin()
}
async function changeStatus(id,status){
 const b=bookings.find(x=>x.id===id),upd={status}
 if(status==='Disetujui'&&!b.final_date){upd.final_date=b.requested_date;upd.final_time=b.requested_time}
 const {error}=await db.from('bookings').update(upd).eq('id',id)
 if(error)alert(error.message);else renderAdmin()
}
function sendWA(id){
 const b=bookings.find(x=>x.id===id),phone=b.phone.replace(/\D/g,'').replace(/^0/,'62')
 const msg=`Halo ${b.customer_name}, booking Anda di Panjul Auto Detailing.%0AKode: ${b.booking_code}%0AMobil: ${b.car}%0ALayanan: ${b.service_name}%0AJadwal: ${b.final_date||b.requested_date} pukul ${b.final_time||b.requested_time}%0AStatus: ${b.status}%0ATerima kasih.`
 window.open(`https://wa.me/${phone}?text=${msg}`,'_blank')
}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
shell();loadServices()
