const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=c=>`R ${(Number(c||0)/100).toFixed(2)}`;
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3500)};
async function api(url,opts={}){const headers={...(opts.body instanceof FormData?{}:{"Content-Type":"application/json"}),...(opts.headers||{})};const r=await fetch(url,{...opts,headers});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Something went wrong");return d}
function open(id){
 const el=$("#"+id);
 if(id==="adminModal"){
  // Move the admin dialog directly under <body> to escape any stacking context
  // created by the page layout; this prevents the sticky parish header covering it.
  if(el.parentElement!==document.body){
   el.dataset.originalParentId=el.parentElement?.id||"";
   el.dataset.originalNextSibling=el.nextElementSibling?.id||"";
   document.body.appendChild(el);
  }
  document.body.classList.add("admin-modal-open");
  const siteHeader=document.querySelector("body > header.topbar");
  if(siteHeader){siteHeader.dataset.adminWasHidden=siteHeader.hidden?"1":"0";siteHeader.hidden=true;siteHeader.style.setProperty("display","none","important");siteHeader.style.setProperty("visibility","hidden","important");}
  el.style.setProperty("position","fixed","important");el.style.setProperty("inset","0","important");el.style.setProperty("z-index","2147483647","important");el.style.setProperty("background","#07172dcc","important");
  el.style.setProperty("overflow-y","auto","important");el.style.setProperty("padding","0","important");
  document.body.style.overflow="hidden";
 }
 el.classList.add("open");
}
function close(id){
 const el=$("#"+id);el.classList.remove("open");
 if(id==="adminModal"){
  document.body.classList.remove("admin-modal-open");document.body.style.overflow="";
  const siteHeader=document.querySelector("body > header.topbar");
  if(siteHeader){siteHeader.hidden=siteHeader.dataset.adminWasHidden==="1";siteHeader.style.removeProperty("display");siteHeader.style.removeProperty("visibility");delete siteHeader.dataset.adminWasHidden;}
  ["position","inset","z-index","background","overflow-y","padding"].forEach(p=>el.style.removeProperty(p));
  // Return the dialog to its original location after closing it.
  const parentId=el.dataset.originalParentId;
  const originalParent=parentId?document.getElementById(parentId):document.body;
  const nextId=el.dataset.originalNextSibling;
  const nextSibling=nextId?document.getElementById(nextId):null;
  if(originalParent&&el.parentElement!==originalParent)originalParent.insertBefore(el,nextSibling?.parentElement===originalParent?nextSibling:null);
  delete el.dataset.originalParentId;delete el.dataset.originalNextSibling;
 }
}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>close(b.dataset.close));
$("#adminOpen").onclick=async()=>{
 open("adminModal");
 try {
  await api("/api/admin/me");
  $("#adminLoginView").hidden=true; $("#adminDashboard").hidden=false;
  await showAdmin("applications");
 } catch { $("#adminLoginView").hidden=false; $("#adminDashboard").hidden=true; }
};
$("#applyOpen").onclick=()=>open("applicationModal");$("#year").textContent=new Date().getFullYear();

$("#applicationForm").onsubmit=async e=>{
 e.preventDefault();const b=e.submitter;b.disabled=true;$("#applicationMessage").textContent="Submitting your application and proof of payment…";
 try{const d=await api("/api/applications",{method:"POST",body:new FormData(e.target)});$("#applicationMessage").textContent=d.message;e.target.reset();}
 catch(err){$("#applicationMessage").textContent=err.message;}
 finally{b.disabled=false;}
};

async function loadPublic(){try{const d=await api("/api/public");
 $("#announcementsList").innerHTML=d.announcements.length?d.announcements.map(a=>`<article class="item-card"><div class="meta">${a.pinned?"★ IMPORTANT NOTICE · ":""}${esc(new Date(a.created_at+"Z").toLocaleDateString())}</div><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p></article>`).join(""):'<p class="muted">No announcements have been published yet.</p>';
 $("#eventsList").innerHTML=d.events.length?d.events.map(ev=>`<article class="item-card"><div class="meta">${esc(ev.event_date||"Date to be announced")} · ${esc(ev.venue||"Venue to be announced")}</div><h3>${esc(ev.title)}</h3><p>${esc(ev.description)}</p><div class="price">${Number(ev.ticket_price_cents)>0?money(ev.ticket_price_cents):"Free event"}</div>${Number(ev.ticket_price_cents)>0?`<button class="btn navy" onclick="buyTicket(${ev.id},'${esc(ev.title).replace(/'/g,"\\'")}',${ev.ticket_price_cents})">Buy tickets</button>`:""}</article>`).join(""):'<p class="muted">No upcoming events have been published yet.</p>';
 $("#galleryList").innerHTML=d.media.length?d.media.map(m=>`<div class="gallery-item">${m.media_type?.startsWith("video/")?`<video controls src="/uploads/${encodeURIComponent(m.filename)}"></video>`:`<img loading="lazy" src="/uploads/${encodeURIComponent(m.filename)}" alt="${esc(m.title)}">`}<p><b>${esc(m.title)}</b><br>${esc(m.description)}</p></div>`).join(""):'<p class="muted">Parish photos and videos will appear here.</p>';
 $("#documentsList").innerHTML=d.documents?.length?d.documents.map(doc=>`<article class="item-card"><h3>${esc(doc.title)}</h3><p>${esc(doc.description||"Parish document available to download.")}</p><a class="btn navy" href="/documents/${doc.id}/download">Download document</a></article>`).join(""):'<p class="muted">Parish documents will appear here when published.</p>';
 if(d.settings?.tagline){const tag=document.querySelector(".intro-strip strong");if(tag)tag.textContent=d.settings.tagline;}
 const email=d.settings?.parish_email||"mavholaparish.yl@gmail.com";
 const phone=d.settings?.parish_phone||"0679378130";
 const address=d.settings?.parish_address||"PO Box 222, Makonde, 0984";
 const emailLink=$("#contactEmail"); if(emailLink){emailLink.href=`mailto:${email}`;emailLink.querySelector("span").textContent=email;}
 const phoneLink=$("#contactPhone"); if(phoneLink){phoneLink.href=`tel:${phone.replace(/[^+0-9]/g,"")}`;phoneLink.querySelector("span").textContent=phone;}
 const addressText=$("#contactAddress"); if(addressText)addressText.textContent=address;
 }catch(e){console.error(e)}}
window.buyTicket=async(id,title,price)=>{const name=prompt(`Buy ${title}\nYour full name:`);if(!name)return;const email=prompt("Your email address:");if(!email)return;const quantity=Number(prompt("Number of tickets (1–10):","1")||1);try{const d=await api("/api/tickets/checkout",{method:"POST",body:JSON.stringify({event_id:id,buyer_name:name,buyer_email:email,quantity})});alert(d.message);}catch(e){alert(e.message)}};

$("#loginForm").onsubmit=async e=>{
 e.preventDefault(); const button=e.submitter; button.disabled=true; $("#loginMessage").textContent="Signing in…";
 try {
  await api("/api/admin/login",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});
  await showAdmin("applications");
  $("#adminLoginView").hidden=true; $("#adminDashboard").hidden=false;
 } catch(err) { $("#loginMessage").textContent=err.message; }
 finally { button.disabled=false; }
};
$("#logoutBtn").onclick=async()=>{await api("/api/admin/logout",{method:"POST"});$("#adminDashboard").hidden=true;$("#adminLoginView").hidden=false;$("#loginForm").reset();};
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>showAdmin(b.dataset.tab));

async function showAdmin(tab){
 const c=$("#adminContent"); c.innerHTML='<p class="muted">Loading dashboard…</p>';
 const d=await api("/api/admin/dashboard");
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
 if(tab==="applications"){
  c.innerHTML=`<h3>Youth League membership applications (${d.applications.length})</h3><p class="muted">Print the applicant names or download the full application list for your records.</p><div class="decision-row"><button class="action" id="printMemberNames" type="button">Print names</button><a class="action" href="/api/admin/applications/export.csv">Download list (CSV / Excel)</a></div><p class="muted">Search applicants by name or email. New submissions appear here with their uploaded proof of payment.</p><label class="wide">Search member name<input id="memberSearch" type="search" placeholder="Start typing a member's name or email"></label><div class="admin-list" id="membershipList">${d.applications.length?d.applications.map(a=>`<article class="admin-record" data-search="${esc((a.full_name+" "+a.email).toLowerCase())}"><div class="record-top"><div><b>${esc(a.full_name)}</b><div class="meta">Submitted ${esc(a.created_at)} · Application #${a.id}</div></div><span class="status ${a.status.toLowerCase()}">${esc(a.status)}</span></div><p>${esc(a.email)} ${a.phone?" · "+esc(a.phone):""}</p><details><summary>View full application and payment proof</summary><dl class="app-details"><dt>Date of birth</dt><dd>${esc(a.date_of_birth||"Not supplied")}</dd><dt>Occupation</dt><dd>${esc(a.occupation||"Not supplied")}</dd><dt>Congregation</dt><dd>${esc(a.congregation||"Not supplied")}</dd><dt>Address</dt><dd>${esc(a.address||"Not supplied")}</dd><dt>Motivation</dt><dd>${esc(a.motivation||"Not supplied")}</dd><dt>Proof of payment</dt><dd>${a.has_proof?`<a href="/api/admin/applications/${a.id}/proof" target="_blank" rel="noopener">View uploaded proof (${esc(a.proof_original_name||"file")})</a>`:'<span class="muted">No proof attached</span>'}</dd><dt>Admin note</dt><dd>${esc(a.admin_note||"None")}</dd></dl></details><div class="decision-row"><input id="note${a.id}" placeholder="Optional message to applicant" value="${esc(a.admin_note||"")}"><button class="action" onclick="decision(${a.id},'Approved')" ${a.status==="Approved"?"disabled":""}>Approve</button><button class="action reject" onclick="decision(${a.id},'Rejected')" ${a.status==="Rejected"?"disabled":""}>Reject</button></div></article>`).join(""):'<p class="muted">No membership applications have been submitted yet.</p>'}</div>`;
  $("#memberSearch").oninput=e=>{const q=e.target.value.trim().toLowerCase();document.querySelectorAll("#membershipList .admin-record").forEach(card=>card.hidden=!card.dataset.search.includes(q));};
  $("#printMemberNames").onclick=()=>{
   const rows=d.applications.map((a,i)=>"<tr><td>"+(i+1)+"</td><td>"+esc(a.full_name)+"</td><td>"+esc(a.status)+"</td></tr>").join("");
   const w=window.open("","_blank");if(!w){toast("Please allow pop-ups to print the list.");return;}
   w.document.write("<!doctype html><html><head><title>Membership applicant names</title><style>body{font:14px Arial;padding:28px;color:#14294a}h1{font-size:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:8px;text-align:left}th{background:#eef1f6}</style></head><body><h1>ELCSA Mavhola Parish Youth League</h1><h2>Membership Application Names</h2><p>Total applications: "+d.applications.length+"</p><table><thead><tr><th>No.</th><th>Full name</th><th>Status</th></tr></thead><tbody>"+rows+"</tbody></table><p>Printed on "+new Date().toLocaleDateString()+"</p><script>window.onload=()=>window.print()<\/script></body></html>");w.document.close();
  };
 }
 if(tab==="members"){
  const m=await api("/api/admin/parish-members");
  c.innerHTML=`<h3>Parish Members (${m.members.length})</h3><p class="muted">Applicants are added here automatically when their membership is approved. Existing members are matched by email, or by name and phone number, to avoid duplicates.</p><label class="wide">Search members<input id="parishMemberSearch" type="search" placeholder="Search name, email, phone or congregation"></label><div class="admin-list" id="parishMemberList"></div>`;
  const renderMembers=()=>{const q=$("#parishMemberSearch").value.trim().toLowerCase();const rows=m.members.filter(x=>(x.full_name+" "+(x.email||"")+" "+(x.contact_number||"")+" "+(x.congregation||"")).toLowerCase().includes(q));$("#parishMemberList").innerHTML=rows.length?rows.map(x=>`<article class="admin-record"><div class="record-top"><div><b>${esc(x.full_name)}</b><div class="meta">${esc(x.congregation||"Congregation not listed")}</div></div></div><p>${esc(x.email||"No email address")} · ${esc(x.contact_number||"No contact number")}</p></article>`).join(""):'<p class="muted">No parish members have been added yet. Approve a membership application to add the first member.</p>';};
  $("#parishMemberSearch").oninput=renderMembers;renderMembers();
 }
 if(tab==="announcements"){
  c.innerHTML=`<form id="announcementCreate" class="admin-form"><h3>Publish an announcement</h3><label class="wide">Title<input name="title" required></label><label class="wide">Announcement<textarea name="body" rows="3" required></textarea></label><label><input type="checkbox" name="pinned" style="display:inline;width:auto"> Pin as important</label><button class="btn navy">Publish</button></form><h3>Published announcements</h3>${d.announcements.map(a=>`<p class="manage-row"><span><b>${esc(a.title)}</b></span><span><button class="action" onclick="editAnnouncement(${a.id})">Edit</button><button class="action reject" onclick="removeItem('announcements',${a.id})">Delete</button></span></p>`).join("")||'<p class="muted">No announcements yet.</p>'}`;
  $("#announcementCreate").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api("/api/admin/announcements",{method:"POST",body:JSON.stringify({title:f.get("title"),body:f.get("body"),pinned:f.has("pinned")})});toast("Announcement published");showAdmin(tab);loadPublic();}catch(err){toast(err.message)}};
 }
 if(tab==="events"){
  c.innerHTML=`<form id="eventCreate" class="admin-form"><h3>Create an event</h3><label>Event title<input name="title" required></label><label>Date & time<input name="event_date" type="datetime-local"></label><label>Venue<input name="venue"></label><label>Ticket price (R)<input name="price" type="number" min="0" step=".01" value="0"></label><label>Ticket capacity (0 = unlimited)<input name="capacity" type="number" min="0" value="0"></label><label class="wide">Description<textarea name="description" rows="3"></textarea></label><button class="btn navy">Create event</button></form><h3>Events</h3>${d.events.map(a=>`<p class="manage-row"><span><b>${esc(a.title)}</b><br><small>${esc(a.event_date||"Date not set")}</small></span><span><button class="action" onclick="editEvent(${a.id})">Edit</button><button class="action reject" onclick="removeItem('events',${a.id})">Delete</button></span></p>`).join("")||'<p class="muted">No events yet.</p>'}`;
  $("#eventCreate").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api("/api/admin/events",{method:"POST",body:JSON.stringify({title:f.get("title"),event_date:f.get("event_date"),venue:f.get("venue"),description:f.get("description"),ticket_price_cents:Math.round(Number(f.get("price"))*100),ticket_capacity:f.get("capacity")})});toast("Event created");showAdmin(tab);loadPublic();}catch(err){toast(err.message)}};
 }
 if(tab==="media"){
  c.innerHTML=`<form id="mediaCreate" class="admin-form" enctype="multipart/form-data"><h3>Upload parish media (image or video, max 20 MB)</h3><label>Title<input name="title"></label><label>File<input name="file" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" required></label><label class="wide">Description<input name="description"></label><button class="btn navy">Upload media</button></form><h3>Published media</h3>${d.media.map(a=>`<p class="manage-row"><span><b>${esc(a.title)}</b></span><span><button class="action" onclick="editMedia(${a.id})">Edit</button><button class="action reject" onclick="removeItem('media',${a.id})">Delete</button></span></p>`).join("")||'<p class="muted">No media uploaded yet.</p>'}`;
  $("#mediaCreate").onsubmit=async e=>{e.preventDefault();try{await api("/api/admin/media",{method:"POST",body:new FormData(e.target)});toast("Media uploaded");showAdmin(tab);loadPublic();}catch(err){toast(err.message)}};
 }
 if(tab==="documents"){
  c.innerHTML=`<form id="documentCreate" class="admin-form" enctype="multipart/form-data"><h3>Publish a document</h3><p class="wide muted">Upload PDF, Word, Excel, PowerPoint or text files (maximum 25 MB). Visitors can download published documents without signing in.</p><label>Document title<input name="title" placeholder="e.g. Parish Annual Report"></label><label>Choose document<input name="file" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" required></label><label class="wide">Description<input name="description" placeholder="Brief description"></label><button class="btn navy">Publish document</button></form><h3>Published documents</h3>${d.documents.map(doc=>`<p class="manage-row"><span><b>${esc(doc.title)}</b><br><small>${esc(doc.original_name)}</small></span><span><a class="action" href="/documents/${doc.id}/download" target="_blank">Download</a><button class="action" onclick="editDocument(${doc.id})">Edit</button><button class="action reject" onclick="removeItem(&quot;documents&quot;,${doc.id})">Delete</button></span></p>`).join("")||'<p class="muted">No documents published yet.</p>'}`;
  $("#documentCreate").onsubmit=async e=>{e.preventDefault();try{await api("/api/admin/documents",{method:"POST",body:new FormData(e.target)});toast("Document published");showAdmin(tab);loadPublic();}catch(err){toast(err.message)}};
 }
 if(tab==="orders") c.innerHTML=`<h3>Ticket orders (${d.orders.length})</h3><p class="muted">Review orders and update their status when payment or cancellation has been confirmed.</p><table class="admin-table"><tr><th>Event</th><th>Buyer</th><th>Tickets</th><th>Total</th><th>Status</th><th>Update</th></tr>${d.orders.map(o=>`<tr><td>${esc(o.event_title)}</td><td>${esc(o.buyer_name)}<br>${esc(o.buyer_email)}</td><td>${o.quantity}</td><td>${money(o.total_cents)}</td><td>${esc(o.status)}</td><td><select id="orderStatus${o.id}"><option ${o.status==="Pending"?"selected":""}>Pending</option><option ${o.status==="Paid"?"selected":""}>Paid</option><option ${o.status==="Cancelled"?"selected":""}>Cancelled</option></select><button class="action" onclick="updateOrder(${o.id})">Save</button></td></tr>`).join("")}</table>`;
 if(tab==="settings"){
  const st=d.settings||{};
  c.innerHTML=`<form id="settingsForm" class="admin-form"><h3>Parish website information</h3><p class="wide muted">Update the public contact details shown on the website. You can change these fields without editing website code.</p><label>Parish email<input name="parish_email" type="email" value="${esc(st.parish_email||"")}"></label><label>Parish phone<input name="parish_phone" value="${esc(st.parish_phone||"")}"></label><label class="wide">Parish address<input name="parish_address" value="${esc(st.parish_address||"")}"></label><label class="wide">Tagline<input name="tagline" value="${esc(st.tagline||"")}"></label><h3 class="wide">Ticket EFT banking details</h3><p class="wide muted">These details will be included in ticket order emails. Enter the parish-approved bank details; do not guess or share banking information publicly elsewhere.</p><label>Account holder name<input name="eft_account_name" value="${esc(st.eft_account_name||"")}"></label><label>Bank name<input name="eft_bank_name" value="${esc(st.eft_bank_name||"")}"></label><label>Account number<input name="eft_account_number" value="${esc(st.eft_account_number||"")}"></label><label>Branch code<input name="eft_branch_code" value="${esc(st.eft_branch_code||"")}"></label><label class="wide">Payment reference instructions<input name="eft_reference_instructions" value="${esc(st.eft_reference_instructions||"Use your ticket order reference as your EFT payment reference.")}"></label><button class="btn navy">Save website information</button></form>`;
  $("#settingsForm").onsubmit=async e=>{e.preventDefault();try{await api("/api/admin/settings",{method:"PUT",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast("Website information saved");loadPublic();}catch(err){toast(err.message)}};
 }
}
window.decision=async(id,status)=>{try{const d=await api(`/api/admin/applications/${id}/decision`,{method:"POST",body:JSON.stringify({status,note:$("#note"+id).value})});toast(status+" saved. "+(d.emailSent?"Email sent.":"Email not sent – configure email delivery."));showAdmin("applications");}catch(e){toast(e.message)}};
window.editAnnouncement=async id=>{try{const d=await api("/api/admin/dashboard"),a=d.announcements.find(x=>x.id===id);if(!a)return;const title=prompt("Announcement title:",a.title);if(title===null)return;const body=prompt("Announcement text:",a.body);if(body===null)return;const pinned=confirm("Pin this as an important notice? Click OK for yes, Cancel for no.");await api(`/api/admin/announcements/${id}`,{method:"PUT",body:JSON.stringify({title,body,pinned})});toast("Announcement updated");showAdmin("announcements");loadPublic();}catch(e){toast(e.message)}};
window.editEvent=async id=>{try{const d=await api("/api/admin/dashboard"),a=d.events.find(x=>x.id===id);if(!a)return;const title=prompt("Event title:",a.title);if(title===null)return;const description=prompt("Event description:",a.description||"");if(description===null)return;const event_date=prompt("Event date/time (YYYY-MM-DD HH:mm):",a.event_date||"");if(event_date===null)return;const venue=prompt("Venue:",a.venue||"");if(venue===null)return;const price=prompt("Ticket price in rand:",(Number(a.ticket_price_cents||0)/100).toFixed(2));if(price===null)return;const capacity=prompt("Ticket capacity (0 = unlimited):",a.ticket_capacity||0);if(capacity===null)return;await api(`/api/admin/events/${id}`,{method:"PUT",body:JSON.stringify({title,description,event_date,venue,ticket_price_cents:Math.round(Number(price)*100),ticket_capacity:capacity})});toast("Event updated");showAdmin("events");loadPublic();}catch(e){toast(e.message)}};
window.editDocument=async id=>{try{const d=await api("/api/admin/dashboard"),doc=d.documents.find(x=>x.id===id);if(!doc)return;const title=prompt("Document title:",doc.title);if(title===null)return;const description=prompt("Document description:",doc.description||"");if(description===null)return;await api(`/api/admin/documents/${id}`,{method:"PUT",body:JSON.stringify({title,description})});toast("Document updated");showAdmin("documents");loadPublic();}catch(e){toast(e.message)}};
window.editMedia=async id=>{try{const d=await api("/api/admin/dashboard"),a=d.media.find(x=>x.id===id);if(!a)return;const title=prompt("Media title:",a.title||"");if(title===null)return;const description=prompt("Media description:",a.description||"");if(description===null)return;await api(`/api/admin/media/${id}`,{method:"PUT",body:JSON.stringify({title,description})});toast("Media details updated");showAdmin("media");loadPublic();}catch(e){toast(e.message)}};
window.removeItem=async(type,id)=>{if(!confirm("Delete this item?"))return;try{await api(`/api/admin/${type}/${id}`,{method:"DELETE"});toast("Deleted");const active=document.querySelector(".tab.active")?.dataset.tab;showAdmin(active);loadPublic();}catch(e){toast(e.message)}};
loadPublic();

window.updateOrder=async id=>{try{const status=$("#orderStatus"+id).value;const d=await api(`/api/admin/orders/${id}`,{method:"PUT",body:JSON.stringify({status})});toast("Ticket order updated"+(status==="Paid"?(d.emailSent?". Paid ticket emailed to buyer.":". Ticket email not sent; check email configuration."):""));showAdmin("orders");}catch(e){toast(e.message)}};
