const KEY="finanskoc_v1";let data=load();let mode="income";
const $=id=>document.getElementById(id);
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{transactions:[],debts:[]}}catch{return {transactions:[],debts:[]}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function money(n){return new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(Number(n)||0)}
function today(){return new Date().toISOString().slice(0,10)}
function fmt(d){if(!d)return "Tarih yok";return new Date(d+"T12:00:00").toLocaleDateString("tr-TR")}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
 const now=new Date(),ym=now.toISOString().slice(0,7);const month=data.transactions.filter(x=>x.date?.startsWith(ym));
 const inc=month.filter(x=>x.type==="income").reduce((a,x)=>a+x.amount,0),exp=month.filter(x=>x.type==="expense").reduce((a,x)=>a+x.amount,0);
 $("balance").textContent=money(inc-exp);$("income").textContent=money(inc);$("expense").textContent=money(exp);
 $("debt").textContent=money(data.debts.reduce((a,x)=>a+Math.max(0,x.amount-(x.paid||0)),0));$("monthLabel").textContent=now.toLocaleDateString("tr-TR",{month:"long",year:"numeric"});
 const txhtml=x=>`<div class="item"><div><div class="item-title">${escapeHtml(x.description)}</div><div class="item-sub">${fmt(x.date)} · ${escapeHtml(x.category||"Genel")}</div></div><div class="amount ${x.type==="income"?"positive":"negative"}">${x.type==="income"?"+":"−"}${money(x.amount)}</div></div>`;
 const sorted=[...data.transactions].sort((a,b)=>(b.date||"").localeCompare(a.date||""));
 $("recent").innerHTML=sorted.length?sorted.slice(0,4).map(txhtml).join(""):'<div class="empty">Henüz kayıt yok. İlk hareketini ekleyebilirsin.</div>';
 $("transactionList").innerHTML=sorted.length?sorted.map(txhtml).join(""):'<div class="empty">Henüz hareket yok.</div>';
 const debts=[...data.debts].sort((a,b)=>(a.dueDate||"9999").localeCompare(b.dueDate||"9999"));
 const debtHtml=d=>{let left=Math.max(0,d.amount-(d.paid||0));return `<div class="item"><div style="min-width:0"><div class="item-title">${escapeHtml(d.description)} <span class="pill">${d.direction==="owed"?"Borç":"Alacak"}</span></div><div class="item-sub">${escapeHtml(d.person||"")} · Vade: ${fmt(d.dueDate)} · Ödenen: ${money(d.paid||0)}</div><button class="link" onclick="payDebt('${d.id}')">Ödeme ekle</button> <button class="link" onclick="shareDebt('${d.id}')">Hatırlat</button></div><div class="amount">${money(left)}<div class="item-sub">Kalan</div></div></div>`};
 $("debtList").innerHTML=debts.length?debts.map(debtHtml).join(""):'<div class="empty">Henüz borç kaydı yok.</div>';
 const upcoming=debts.filter(d=>d.dueDate&&Math.max(0,d.amount-(d.paid||0))>0).slice(0,3);
 $("dueSoon").innerHTML=upcoming.length?upcoming.map(d=>`<div class="item"><div><div class="item-title">${escapeHtml(d.description)}</div><div class="item-sub">${fmt(d.dueDate)}</div></div><div class="amount">${money(Math.max(0,d.amount-(d.paid||0)))}</div></div>`).join(""):'<div class="empty">Yaklaşan ödeme bulunmuyor.</div>';
}
function openEntry(m){mode=m;$("entryForm").reset();$("date").value=today();$("dueDate").value=today();$("dialogTitle").textContent=m==="income"?"Gelir ekle":m==="expense"?"Gider ekle":"Borç / alacak ekle";
 $("categoryWrap").classList.toggle("hidden",m==="debt");$("directionWrap").classList.toggle("hidden",m!=="debt");$("dueWrap").classList.toggle("hidden",m!=="debt");$("personWrap").classList.toggle("hidden",m!=="debt");$("entryDialog").showModal()}
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openEntry(b.dataset.open)));
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t===b));["overview","transactions","debts"].forEach(id=>$(id).classList.toggle("hidden",id!==b.dataset.tab))}));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>document.querySelector(`[data-tab="${b.dataset.goto}"]`).click()));
$("closeDialog").onclick=()=>$("entryDialog").close();
$("entryForm").addEventListener("submit",e=>{e.preventDefault();const amount=Number($("amount").value);if(!(amount>0))return;
 if(mode==="debt"){data.debts.push({id:crypto.randomUUID(),description:$("description").value,amount,paid:0,date:$("date").value,dueDate:$("dueDate").value,direction:$("direction").value,person:$("person").value});}
 else data.transactions.push({id:crypto.randomUUID(),description:$("description").value,amount,date:$("date").value,type:mode,category:$("category").value});
 save();$("entryDialog").close()});
window.payDebt=id=>{const d=data.debts.find(x=>x.id===id);if(!d)return;const left=d.amount-(d.paid||0);const v=prompt(`Kalan ${money(left)}. Eklenen ödeme tutarı (₺):`);if(v===null)return;const n=Number(v.replace(",","."));if(!(n>0)||n>left){alert("Geçerli bir tutar girin.");return}d.paid=(d.paid||0)+n;save()};
window.shareDebt=id=>{const d=data.debts.find(x=>x.id===id);if(!d)return;const left=d.amount-(d.paid||0);const msg=`Merhaba ${d.person||""}, ${d.description} için kalan tutar ${money(left)}. Vade tarihi: ${fmt(d.dueDate)}. Bilginize.`;location.href="https://wa.me/?text="+encodeURIComponent(msg)};
$("backupBtn").onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="finanskoc-yedek-"+today()+".json";a.click();URL.revokeObjectURL(a.href)};
$("restoreBtn").onclick=()=>$("restoreFile").click();
$("restoreFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(!Array.isArray(x.transactions)||!Array.isArray(x.debts))throw Error();if(confirm("Mevcut verilerin yerine yedek yüklensin mi?")){data=x;save();alert("Yedek yüklendi.")}}catch{alert("Dosya geçerli bir FinansKoç yedeği değil.")}e.target.value=""};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();