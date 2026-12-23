// UNLOCK Coach Signal Performance
// Supabase publishable key is intended for browser use. Never put service_role keys here.
const SUPABASE_URL = "https://slfxggnjaczurmseazub.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_odoZZ9LkSFk_3IUbSpOzLA_2k3J6rzi";
const SHARED_USERNAME = "addmin";
const SHARED_LOGIN_EMAIL = "addmin@unlock.local";
const EVIDENCE_BUCKET = "unlock-evidence";
const AVATAR_BUCKET = "unlock-avatars";

let db = null, session = null, coaches = [], allSignals = [], currentPage = "overview";
let selectedMonth = new Date().toISOString().slice(0,7);
const $ = id => document.getElementById(id);
const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = v => v === null || v === undefined || v === "" ? "—" : Number(v).toLocaleString("en-US",{maximumFractionDigits:2});
const dateText = v => v ? new Date(v).toLocaleString("th-TH",{dateStyle:"medium",timeStyle:"short"}) : "—";
const avatarFallback = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" rx="50" fill="#e9eef0"/><text x="50" y="62" font-size="38" text-anchor="middle" fill="#87969d">U</text></svg>');
const notify = msg => { const t=$("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2600); };
const isReady = () => db && SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_");

function init(){
  $("month-filter").value=selectedMonth;
  $("month-filter").addEventListener("change",e=>{selectedMonth=e.target.value;renderAll();});
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
  $("login-open").onclick=()=>$("login-modal").classList.remove("hidden");
  $("top-login").onclick=()=>$("login-modal").classList.remove("hidden");
  $("logout-btn").onclick=logout;
  $("login-form").onsubmit=login;
  $("add-signal").onclick=$("add-signal-top").onclick=()=>openSignal();
  $("add-coach").onclick=()=>openCoach();
  $("signal-form").onsubmit=saveSignal;
  $("coach-form").onsubmit=saveCoach;
  $("password-form").onsubmit=changePassword;
  $("search-signal").oninput=renderSignals;
  $("coach-filter").onchange=renderSignals;
  $("result-filter").onchange=renderSignals;
  $("export-csv").onclick=exportCSV;
  if(!isReady()){ $("setup-warning").classList.remove("hidden"); return; }
  db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  db.auth.getSession().then(({data})=>{session=data.session;updateAuthUI();loadData();});
  db.auth.onAuthStateChange((_event,s)=>{session=s;updateAuthUI();});
}
function showPage(page){
  currentPage=page;
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  $("page-"+page).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const titles={overview:"ภาพรวมผลงาน",leaderboard:"อันดับโค้ช",coaches:"โปรไฟล์โค้ช",signals:"ประวัติ Signal",reports:"รายงานรายเดือน"};
  $("page-title").textContent=titles[page]||"UNLOCK";
  renderAll();
}
function updateAuthUI(){
  const logged=!!session;
  $("access-label").textContent=logged?"EDITOR ACCESS":"PUBLIC VIEW";
  $("access-sub").textContent=logged?"เข้าสู่ระบบแล้ว":"ดูข้อมูลได้ทุกคน";
  $("login-open").classList.toggle("hidden",logged);
  $("logout-btn").classList.toggle("hidden",!logged);
  ["add-signal","add-signal-top","add-coach"].forEach(id=>$(id).classList.toggle("hidden",!logged));
}
async function login(e){
  e.preventDefault(); $("login-error").textContent="";
  const user=$("login-user").value.trim(),password=$("login-password").value;
  if(user!==SHARED_USERNAME){$("login-error").textContent="Username ไม่ถูกต้อง";return;}
  const {data,error}=await db.auth.signInWithPassword({email:SHARED_LOGIN_EMAIL,password});
  if(error){$("login-error").textContent="เข้าสู่ระบบไม่สำเร็จ: "+error.message;return;}
  session=data.session;closeModal("login-modal");$("login-password").value="";updateAuthUI();notify("เข้าสู่ระบบแล้ว");
}
async function logout(){await db.auth.signOut();session=null;updateAuthUI();notify("ออกจากระบบแล้ว");}
async function changePassword(e){
  e.preventDefault();const p=$("new-password").value,c=$("confirm-password").value;
  if(p!==c){$("password-error").textContent="รหัสผ่านไม่ตรงกัน";return;}
  const {error}=await db.auth.updateUser({password:p});
  if(error){$("password-error").textContent=error.message;return;}
  closeModal("password-modal");$("password-form").reset();notify("เปลี่ยนรหัสผ่านแล้ว");
}
async function loadData(){
  try{
    const [c,s]=await Promise.all([db.from("unlock_coaches").select("*").order("created_at"),db.from("unlock_signals").select("*").order("signal_at",{ascending:false}).limit(5000)]);
    if(c.error)throw c.error;if(s.error)throw s.error;
    coaches=c.data||[];allSignals=s.data||[];populateCoachSelects();renderAll();
  }catch(err){console.error(err);notify("โหลดข้อมูลไม่สำเร็จ: "+err.message);}
}
function monthSignals(){return allSignals.filter(s=>(s.signal_at||"").slice(0,7)===selectedMonth);}
function metrics(signals){
  const closed=signals.filter(s=>s.status!=="OPEN"),wins=closed.filter(s=>s.status==="WIN").length;
  const tpPossible=closed.reduce((n,s)=>n+[s.tp1,s.tp2,s.tp3].filter(v=>v!==null&&v!==""&&v!==undefined).length,0);
  const tpHit=closed.reduce((n,s)=>n+([s.tp1_hit,s.tp2_hit,s.tp3_hit].filter(Boolean).length),0);
  const wr=closed.length?wins/closed.length*100:0,tpRate=tpPossible?tpHit/tpPossible*100:0;
  return {total:signals.length,closed:closed.length,wins,losses:closed.filter(s=>s.status==="LOSS").length,be:closed.filter(s=>s.status==="BE").length,open:signals.filter(s=>s.status==="OPEN").length,tpHit,tpPossible,wr,tpRate,score:wr*.6+tpRate*.4};
}
function ranked(signals){
  return coaches.map(c=>({coach:c,...metrics(signals.filter(s=>s.coach_id===c.id))})).sort((a,b)=>b.score-a.score||b.closed-a.closed||b.wr-a.wr);
}
function renderAll(){const s=monthSignals();renderOverview(s);renderLeaderboard(s);renderCoaches(s);renderSignals();renderReports(s);}
function renderOverview(s){
  const m=metrics(s),rank=ranked(s);
  $("stat-total").textContent=m.total;$("stat-winrate").textContent=m.closed?m.wr.toFixed(1)+"%":"—";$("stat-tp").textContent=m.tpHit+" / "+m.tpPossible;$("stat-coaches").textContent=coaches.filter(c=>c.is_active!==false).length;
  $("out-win").textContent=m.wins;$("out-loss").textContent=m.losses;$("out-be").textContent=m.be;$("out-open").textContent=m.open;
  $("overview-leaderboard").innerHTML=rank.slice(0,5).map((r,i)=>`<div class="mini-rank"><span class="rank-num">${String(i+1).padStart(2,"0")}</span><img class="coach-avatar" src="${escapeHtml(r.coach.avatar_url||avatarFallback)}"><div><b>${escapeHtml(r.coach.name)}</b><small>${escapeHtml(r.coach.trading_style||"ยังไม่ระบุสไตล์")}</small></div><span class="score">${r.closed?r.score.toFixed(1):"—"}</span></div>`).join("")||'<div class="empty">ยังไม่มีโค้ช</div>';
  $("latest-body").innerHTML=s.slice().sort((a,b)=>new Date(b.signal_at)-new Date(a.signal_at)).slice(0,6).map(signalRow).join("")||'<tr><td colspan="7" class="empty">ยังไม่มีข้อมูลในเดือนนี้</td></tr>';
}
function renderLeaderboard(s){
  $("leaderboard-body").innerHTML=ranked(s).map((r,i)=>`<tr><td><b>${i+1}</b></td><td><div class="person-cell"><img class="coach-avatar" src="${escapeHtml(r.coach.avatar_url||avatarFallback)}"> ${escapeHtml(r.coach.name)}</div></td><td>${r.closed}</td><td>${r.closed?r.wr.toFixed(1)+"%":"—"}</td><td>${r.tpPossible?r.tpRate.toFixed(1)+"%":"—"}</td><td><b class="score">${r.closed?r.score.toFixed(1):"—"}</b></td></tr>`).join("")||'<tr><td colspan="6" class="empty">ยังไม่มีข้อมูล</td></tr>';
}
function renderCoaches(s){
  $("coach-grid").innerHTML=coaches.map(c=>{const m=metrics(s.filter(x=>x.coach_id===c.id));return `<article class="coach-card"><div class="coach-card-head"><img src="${escapeHtml(c.avatar_url||avatarFallback)}"><div><h3>${escapeHtml(c.name)}</h3><span class="style">${escapeHtml(c.trading_style||"ยังไม่ระบุสไตล์")}</span></div></div><p>${escapeHtml(c.bio||"ยังไม่มีรายละเอียด")}</p><div class="coach-metrics"><div><b>${m.total}</b><small>SIGNALS</small></div><div><b>${m.closed?m.wr.toFixed(1)+"%":"—"}</b><small>WIN RATE</small></div><div><b>${m.score?m.score.toFixed(1):"—"}</b><small>SCORE</small></div></div>${session?`<div class="coach-actions"><button class="btn btn-outline" onclick="editCoach('${c.id}')">แก้ไขโปรไฟล์</button></div>`:""}</article>`;}).join("")||'<div class="empty">ยังไม่มีข้อมูลโค้ช</div>';
}
function coachName(id){return coaches.find(c=>c.id===id)?.name||"ไม่ระบุ";}
function signalRow(s){
  const tp=[s.tp1,s.tp2,s.tp3].map((v,i)=>v?`${s["tp"+(i+1)+"_hit"]?"✓ ":""}${num(v)}`:"—").join(" / ");
  return `<tr><td>${dateText(s.signal_at)}</td><td>${escapeHtml(coachName(s.coach_id))}</td><td>${escapeHtml(s.symbol)}</td><td class="side-${String(s.side).toLowerCase()}">${escapeHtml(s.side)}</td><td>${num(s.entry_price)} / ${num(s.stop_loss)}</td><td>${tp}</td><td><span class="pill ${s.status}">${s.status}</span></td><td>${s.evidence_url?`<a class="evidence-link" href="${escapeHtml(s.evidence_url)}" target="_blank" rel="noopener">เปิดหลักฐาน ↗</a>`:"—"}</td><td>${session?`<button class="text-button" onclick="editSignal('${s.id}')">แก้ไข</button>`:""}</td></tr>`;
}
function renderSignals(){
  const q=$("search-signal").value.toLowerCase(),coach=$("coach-filter").value,result=$("result-filter").value;
  const rows=monthSignals().filter(s=>(!coach||s.coach_id===coach)&&(!result||s.status===result)&&(!q||[coachName(s.coach_id),s.symbol,s.entry_price,s.side].join(" ").toLowerCase().includes(q)));
  $("signals-body").innerHTML=rows.map(signalRow).join("")||'<tr><td colspan="9" class="empty">ไม่พบ Signal ตามเงื่อนไข</td></tr>';
}
function renderReports(s){
  const m=metrics(s);$("report-total").textContent=m.total;$("report-winrate").textContent=m.closed?m.wr.toFixed(1)+"%":"—";$("report-tp").textContent=m.tpPossible?m.tpRate.toFixed(1)+"%":"—";$("report-score").textContent=m.closed?m.score.toFixed(1):"—";$("report-month-label").textContent=selectedMonth;
  $("report-body").innerHTML=ranked(s).map(r=>`<tr><td>${escapeHtml(r.coach.name)}</td><td>${r.total}</td><td>${r.wins}</td><td>${r.losses}</td><td>${r.be}</td><td>${r.open}</td><td>${r.closed?r.wr.toFixed(1)+"%":"—"}</td><td>${r.tpHit}/${r.tpPossible}</td><td><b class="score">${r.closed?r.score.toFixed(1):"—"}</b></td></tr>`).join("")||'<tr><td colspan="9" class="empty">ยังไม่มีข้อมูล</td></tr>';
}
function populateCoachSelects(){
  const opts=coaches.map(c=>`<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  $("coach-filter").innerHTML='<option value="">โค้ชทั้งหมด</option>'+opts;
  $("signal-coach").innerHTML=opts;
}
function closeModal(id){$(id).classList.add("hidden");}
function openSignal(s=null){
  if(!session)return;
  $("signal-form").reset();$("signal-id").value=s?.id||"";
  $("signal-modal-title").textContent=s?"แก้ไข Signal":"เพิ่ม Signal ใหม่";
  $("signal-coach").value=s?.coach_id||coaches[0]?.id||"";
  $("signal-date").value=s?new Date(s.signal_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16);
  $("signal-symbol").value=s?.symbol||"XAUUSD";$("signal-side").value=s?.side||"BUY";
  $("signal-entry").value=s?.entry_price??"";$("signal-sl").value=s?.stop_loss??"";
  ["tp1","tp2","tp3"].forEach(k=>{$("signal-"+k).value=s?.[k]??"";$("hit-"+k).checked=!!s?.[k+"_hit"];});
  $("signal-status").value=s?.status||"OPEN";$("signal-note").value=s?.evidence_note||"";
  $("signal-modal").classList.remove("hidden");
}
window.editSignal=id=>openSignal(allSignals.find(s=>s.id===id));
async function uploadFile(bucket,file){
  if(!file)return null;
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase(),path=`${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const {error}=await db.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});
  if(error)throw error;
  return db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
async function saveSignal(e){
  e.preventDefault();$("signal-error").textContent="";
  try{
    const id=$("signal-id").value,existing=allSignals.find(x=>x.id===id);
    let evidence=existing?.evidence_url||null;
    const file=$("signal-evidence").files[0];if(file)evidence=await uploadFile(EVIDENCE_BUCKET,file);
    const value=id?{
      coach_id:$("signal-coach").value,signal_at:new Date($("signal-date").value).toISOString(),symbol:$("signal-symbol").value.trim().toUpperCase(),side:$("signal-side").value,
      entry_price:Number($("signal-entry").value),stop_loss:$("signal-sl").value?Number($("signal-sl").value):null,
      tp1:$("signal-tp1").value?Number($("signal-tp1").value):null,tp2:$("signal-tp2").value?Number($("signal-tp2").value):null,tp3:$("signal-tp3").value?Number($("signal-tp3").value):null,
      status:$("signal-status").value,tp1_hit:$("hit-tp1").checked,tp2_hit:$("hit-tp2").checked,tp3_hit:$("hit-tp3").checked,evidence_url:evidence,evidence_note:$("signal-note").value
    }:{
      coach_id:$("signal-coach").value,signal_at:new Date($("signal-date").value).toISOString(),symbol:$("signal-symbol").value.trim().toUpperCase(),side:$("signal-side").value,
      entry_price:Number($("signal-entry").value),stop_loss:$("signal-sl").value?Number($("signal-sl").value):null,
      tp1:$("signal-tp1").value?Number($("signal-tp1").value):null,tp2:$("signal-tp2").value?Number($("signal-tp2").value):null,tp3:$("signal-tp3").value?Number($("signal-tp3").value):null,
      status:$("signal-status").value,tp1_hit:$("hit-tp1").checked,tp2_hit:$("hit-tp2").checked,tp3_hit:$("hit-tp3").checked,evidence_url:evidence,evidence_note:$("signal-note").value,created_by:session.user.id
    };
    const query=id?db.from("unlock_signals").update(value).eq("id",id):db.from("unlock_signals").insert(value);
    const {error}=await query;if(error)throw error;
    closeModal("signal-modal");await loadData();notify("บันทึก Signal แล้ว");
  }catch(err){$("signal-error").textContent=err.message;}
}
function openCoach(c=null){
  if(!session)return;$("coach-form").reset();$("coach-id").value=c?.id||"";$("coach-modal-title").textContent=c?"แก้ไขโปรไฟล์":"เพิ่มโค้ช";
  $("coach-name").value=c?.name||"";$("coach-style").value=c?.trading_style||"";$("coach-bio").value=c?.bio||"";
  $("coach-modal").classList.remove("hidden");
}
window.editCoach=id=>openCoach(coaches.find(c=>c.id===id));
async function saveCoach(e){
  e.preventDefault();$("coach-error").textContent="";
  try{
    const id=$("coach-id").value,old=coaches.find(c=>c.id===id);let avatar=old?.avatar_url||null;
    const file=$("coach-avatar").files[0];if(file)avatar=await uploadFile(AVATAR_BUCKET,file);
    const value={name:$("coach-name").value.trim(),trading_style:$("coach-style").value.trim(),bio:$("coach-bio").value.trim(),avatar_url:avatar};
    const query=id?db.from("unlock_coaches").update(value).eq("id",id):db.from("unlock_coaches").insert(value);
    const {error}=await query;if(error)throw error;closeModal("coach-modal");await loadData();notify("บันทึกโปรไฟล์แล้ว");
  }catch(err){$("coach-error").textContent=err.message;}
}
function exportCSV(){
  const rows=monthSignals(),head=["วันที่","โค้ช","Symbol","Side","Entry","SL","TP1","TP2","TP3","TP1 Hit","TP2 Hit","TP3 Hit","Status","Evidence"];
  const data=rows.map(s=>[s.signal_at,coachName(s.coach_id),s.symbol,s.side,s.entry_price,s.stop_loss,s.tp1,s.tp2,s.tp3,s.tp1_hit,s.tp2_hit,s.tp3_hit,s.status,s.evidence_url]);
  const csv=[head,...data].map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`UNLOCK-report-${selectedMonth}.csv`;a.click();URL.revokeObjectURL(url);
}
document.addEventListener("DOMContentLoaded",init);
