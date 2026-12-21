const properties = [
 {id:"strada",name:"Strada",address:"555 College Street, Toronto, ON, M6G 0B1",price:"$2,695 – $3,700",type:"High-rise",utilities:"Some utilities included",image:"https://www.capreit.ca/wp-content/uploads/2024/11/Strada-beauty-shot.png",official:"https://www.capreit.ca/apartments-for-rent/toronto-on/strada/",description:"A boutique rental community in Toronto’s Little Italy, close to restaurants, parks and transit.",features:["Dishwasher","Laundry in unit","Private balconies","Central AC","Fitness room","Rooftop terrace","Pet-friendly","Smart features","Party room","Bicycle storage"],units:"1, 2 and 3 bedroom suites"},
 {id:"orchard",name:"Yonge Eglinton Apartments — Orchard View",address:"33 Orchard View Boulevard, Toronto, ON, M4R 2E9",price:"$1,735 – $1,930",type:"High-rise",utilities:"Some utilities included",image:"https://www.capreit.ca/wp-content/uploads/2021/12/Orchard-view-toronto-ON-drone.jpg",official:"https://www.capreit.ca/apartments-for-rent/toronto-on/yonge-eglinton-apartments-orchard-view/",description:"Midtown Toronto living near Yonge & Eglinton, shopping, restaurants, parks and transit.",features:["Walk-in closets","Private balconies","Central AC","Fitness room","Pet-friendly","EV charging","Elevator","Laundry in building"],units:"Bachelor, 1 and 2 bedroom suites"},
 {id:"mccowan",name:"McCowan Apartments",address:"370 McCowan Road, Scarborough, ON, M1J 1J3",price:"$1,825 – $2,315",type:"High-rise",utilities:"Some utilities included",image:"https://www.capreit.ca/wp-content/uploads/2021/09/web-capreit-on-scarborough-370mccowan-photo-2.jpg",official:"https://www.capreit.ca/apartments-for-rent/scarborough-on/mccowan-apartments/",description:"Convenient Scarborough living near Eglinton & McCowan, transit, shopping and neighbourhood services.",features:["Walk-in closets","Private balconies","Pet-friendly","Children’s playground","Elevator","Laundry in building","Stove included","Fridge included"],units:"Bachelor, 1, 2 and 3 bedroom suites"}
];
const collections = [
 ["On a Budget","on-a-budget"],["Families","families"],["Student Living","student-living"],
 ["New to Canada","new-to-canada"],["Luxury Living","luxury-living"],["Hip & Happening","hip-happening"]
];
const officialCollection = slug => `https://www.capreit.ca/apartments-for-rent/?best-rentals=${slug}`;
const $ = s => document.querySelector(s);
const view = $("#view");
const toast = $("#toast");
let formData = {};
let formStep = 1;
let selectedProperty = properties[0];
let pickedFiles = [];
let supabaseClient = null;
const cfg = window.CAPREIT_CONFIG || {};
if(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) supabaseClient = window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);

function notify(msg){toast.textContent=msg;toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),3600)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderProperties(){
 $("#propertiesTrack").innerHTML=properties.map(p=>`
 <article class="property-card">
  <div class="property-image" style="background-image:url('${p.image}')"><span class="property-tag">${p.type}</span></div>
  <div class="property-body"><h3>${esc(p.name)}</h3><p class="property-address">${esc(p.address)}</p>
   <div class="price">${p.price}</div><div class="property-meta"><span>${p.utilities}</span><span>•</span><span>${p.units}</span></div>
   <div class="property-actions"><button class="button button-small button-light" onclick="openProperty('${p.id}')">View details</button><button class="button button-small button-navy" onclick="startApplication('${p.id}')">Apply now</button></div>
  </div>
 </article>`).join("");
}
const categoryCounts = {"on-a-budget":17,"families":55,"student-living":30,"new-to-canada":44,"luxury-living":5,"hip-happening":7};
const filterGroups = [
 ["Budget",["Minimum monthly rent","Maximum monthly rent"]],
 ["What are you looking for?",["Any","Bachelor","1 Bedroom","2 Bedroom","3 Bedroom","4 Bedroom","1 Bed +","2 Bed +"]],
 ["Move in Date",["Any","Within 30 days","Within 60 days","Within 90 days"]],
 ["Included In Rent",["Internet included","Heat Included","Water Included","Hydro included"]],
 ["Unit Features",["Dishwasher","Laundry in Unit","Private Balconies","Fireplace in Unit","Smart Features","Microwave Included*","Stove Included","Fridge Included"]],
 ["Building Features",["Central AC","Pool *","Sauna","Fitness Room","Concierge","Rooftop Terrace","Pet-Friendly","Community Garden","Dog Run","Theatre Room","Electric Vehicle Charging","Party Room","Bicycle Storage","Games Room","Children's Playground","On-Site Convenience Store","Elevator","Laundry in Building","Private Driveways"]],
 ["Pets",["Dogs* allowed","Cats* allowed"]],
 ["Amenities Nearby",["Near Shopping","Near Groceries","Near Transit","Near Daycare","Near Parks / Green Space","Restaurants / Bars","Outdoor Recreation Trails","Gyms / Fitness Centres","Medical Centres","Religious Buildings"]],
 ["Schools Nearby",["Public","Private","College","University","Catholic","Near Schools"]],
 ["Accessibility Features",["Barrier Free Entrances","Elevator Wheelchair Access","Elevator Audio Prompts","Elevator Braille Labels"]],
 ["Lease Types",["Long-term","Short-term"]],
 ["Building Types",["High-rise","Low-rise","Townhouse"]],
 ["Best Rentals",["On a Budget","Families","Student Living","New to Canada","Luxury Living","Hip & Happening"]]
];
function renderCollections(){
 $("#collectionLinks").innerHTML=collections.map(([label,slug])=>`<button class="collection-link" onclick="openCollection('${slug}')">${label}<span>↗</span></button>`).join("");
}
window.openCollection = slug => {
 const item=collections.find(x=>x[1]===slug); if(!item)return;
 const [label]=item, count=categoryCounts[slug]||0;
 const groups=filterGroups.map(([heading,opts])=>`<fieldset class="filter-group"><legend>${esc(heading)}</legend>${heading==="Budget"?`<div class="budget-fields"><input aria-label="Minimum budget" type="number" placeholder="Min"><input aria-label="Maximum budget" type="number" placeholder="Max"></div>`:opts.map((o,i)=>`<label class="filter-check"><input type="checkbox" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</fieldset>`).join("");
 showView(`<div class="view-header"><a class="brand" href="#home"><img src="assets/capreit-mark.svg" alt=""><span><strong>CANADIAN APARTMENT</strong><small>PROPERTIES • REIT</small></span></a><button class="back-button" onclick="closeView()">← Back to home</button></div>
 <div class="category-page"><div class="category-heading"><p class="eyebrow">Toronto, ON</p><h1>${esc(label)}</h1><p class="muted">Narrow your search to find a rental that fits your needs.</p></div>
 <div class="category-toolbar"><span><b>${count} Apartments Found</b></span><a class="text-link" href="${officialCollection(slug)}" target="_blank" rel="noopener">Open live CAPREIT results ↗</a></div>
 <div class="category-layout"><aside class="filter-panel"><div class="filter-top"><h2>Narrow Your Search</h2><button onclick="document.querySelectorAll('.filter-panel input').forEach(x=>x.checked=false)">Clear All</button></div>${groups}<div class="filter-actions"><button class="button button-navy" onclick="notify('Filters selected. Open live CAPREIT results to view current matching homes.')">Apply filters</button><button class="button button-light" onclick="document.querySelectorAll('.filter-panel input').forEach(x=>x.checked=false)">Clear All</button></div></aside>
 <section class="category-results"><div class="results-placeholder"><div class="results-icon">⌂</div><h2>Find a home that fits your life.</h2><p class="muted">This category page includes the rental-search filters and category count supplied for this website. Live apartment availability and matching property results are maintained on CAPREIT’s official rental search.</p><a class="button button-coral" href="${officialCollection(slug)}" target="_blank" rel="noopener">VIEW ${count} LIVE RESULTS ↗</a></div></section></div></div>`);
};
function showView(html){view.innerHTML=html;view.hidden=false;document.body.style.overflow="hidden";view.scrollTop=0}
function closeView(){view.hidden=true;view.innerHTML="";document.body.style.overflow="";location.hash="home"}
window.openProperty = id => {
 const p=properties.find(x=>x.id===id); if(!p)return;
 selectedProperty=p;
 showView(`<div class="view-header"><a class="brand" href="#home"><img src="assets/capreit-mark.svg" alt=""><span><strong>CANADIAN APARTMENT</strong><small>PROPERTIES • REIT</small></span></a><button class="back-button" onclick="closeView()">← Back to rentals</button></div>
 <div class="detail-wrap"><div class="detail-hero" style="background-image:url('${p.image}')"><h1>${esc(p.name)}</h1></div>
 <div class="detail-columns"><div><p class="eyebrow">Toronto rental community</p><h2>${esc(p.address)}</h2><p class="muted">${esc(p.description)}</p><h3>Property features</h3><div class="amenity-list">${p.features.map(f=>`<span class="amenity">${esc(f)}</span>`).join("")}</div><p class="fineprint">Features, pricing and availability are subject to change. Confirm details with the rental office.</p><p><a class="text-link" href="${p.official}" target="_blank" rel="noopener">View official property information ↗</a></p></div>
 <aside class="detail-panel"><p class="eyebrow">Rental information</p><h3>${p.price}</h3><p class="muted">${p.utilities}</p><p class="muted">${p.type} · ${p.units}</p><button class="button button-coral" style="width:100%;justify-content:center" onclick="startApplication('${p.id}')">APPLY NOW →</button></aside></div></div>`);
};
window.startApplication = id => {
 selectedProperty=properties.find(p=>p.id===id)||properties[0];formData={property_id:selectedProperty.id,property_name:selectedProperty.name,property_address:selectedProperty.address};pickedFiles=[];formStep=1;renderApplication();
};
function formShell(content){
 return `<div class="view-header"><a class="brand" href="#home"><img src="assets/capreit-mark.svg" alt=""><span><strong>CANADIAN APARTMENT</strong><small>PROPERTIES • REIT</small></span></a><button class="back-button" onclick="closeView()">✕ Close</button></div><div class="form-wrap"><div class="form-title"><p class="eyebrow">Rental application</p><h1>Apply for your next home</h1><p class="muted">Selected property: <b>${esc(selectedProperty.name)}</b> · ${esc(selectedProperty.address)}</p></div><div class="stepper">${[1,2,3,4].map(n=>`<span class="step ${formStep>=n?"active":""}"></span>`).join("")}</div><div class="form-card">${content}</div></div>`;
}
function field(label,name,type="text",required=true,extra=""){
 let value=formData[name]||"";
 return `<div class="field"><label for="${name}">${label}${required?" *":" (optional)"}</label><input id="${name}" name="${name}" type="${type}" value="${esc(value)}" ${required?"required":""} ${extra}></div>`;
}
function selectField(label,name,options,required=true){
 return `<div class="field"><label for="${name}">${label}${required?" *":" (optional)"}</label><select id="${name}" name="${name}" ${required?"required":""}><option value="">Select</option>${options.map(o=>`<option ${formData[name]===o?"selected":""}>${o}</option>`).join("")}</select></div>`;
}
function collect(){
 const form=$("#applicationStepForm");if(!form)return true;
 const fd=new FormData(form);
 for(const [k,v] of fd.entries()) if(k!=="documents") formData[k]=v;
 return true;
}
function renderApplication(){
 let body="";
 if(formStep===1) body=`<h2>Personal information</h2><form id="applicationStepForm" class="form-grid">
 ${field("Full legal name","full_name")}${field("Email address","email","email")}${field("Phone number","phone","tel")}${field("Current residential address","current_address","text",true,'class="wide"')}
 <div class="field full"><p class="hint">Enter your current mailing/residential address. Do not upload identity documents unless the authorized property manager specifically requests them through an approved secure process.</p></div></form>`;
 if(formStep===2) body=`<h2>Rental information</h2><form id="applicationStepForm" class="form-grid">
 <div class="field full"><label>Selected property</label><input value="${esc(selectedProperty.name+" — "+selectedProperty.address)}" readonly></div>
 ${selectField("Preferred apartment or unit type","unit_type",["Bachelor","1 Bedroom","2 Bedroom","3 Bedroom","4 Bedroom","Townhome","Not sure"])}
 ${selectField("Number of bedrooms","bedrooms",["Bachelor / Studio","1","2","3","4","5+"])}
 ${field("Preferred move-in date","move_in_date","date")}${field("Number of occupants","occupants","number",true,'min="1" max="20"')}
 ${field("Monthly rental budget (CAD)","monthly_budget","number",true,'min="0" step="1"')}
 </form>`;
 if(formStep===3) body=`<h2>Employment and rental history</h2><form id="applicationStepForm" class="form-grid">
 ${selectField("Employment status","employment_status",["Employed full-time","Employed part-time","Self-employed","Student","Retired","Unemployed","Other"])}
 ${field("Employer or business name","employer", "text",false)}
 ${field("Monthly income (CAD)","monthly_income","number",false,'min="0" step="1"')}
 ${field("Previous rental address","previous_address","text",false)}
 ${field("Previous landlord reference / contact","landlord_reference","text",false)}
 <div class="field full"><label for="documents">Supporting documents (optional)</label><input id="documents" name="documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"><span class="hint">PDF, JPG or PNG only. Maximum 4 files, 8 MB per file. Upload only documents specifically requested and legally necessary by the authorized property manager. Files are not sent until backend setup is complete.</span></div>
 </form>`;
 if(formStep===4) body=`<h2>Review your application</h2><div class="alert">Please review your information carefully. Do not submit sensitive identity documents unless requested through a verified, secure application process. Your information will be accessible only to authorized administrators after the backend is configured.</div>
 <div class="review-list">${Object.entries({...formData,documents:pickedFiles.map(f=>f.name).join(", ")||"None"}).filter(([k,v])=>v && !["property_id"].includes(k)).map(([k,v])=>`<div class="review-item"><small>${esc(k.replaceAll("_"," "))}</small><b>${esc(v)}</b></div>`).join("")}</div>
 <label class="consent"><input type="checkbox" id="privacyConsent" required> I have read the privacy notice and consent to the authorized property manager processing the information I provide for the purpose of reviewing this rental application. I understand that I may contact the organization to ask about access, correction or deletion, subject to applicable law.</label>
 <label class="consent"><input type="checkbox" id="declaration" required> I declare that the information provided is accurate and complete to the best of my knowledge.</label>
 <p class="fineprint">Privacy notice: application information is intended to be used only for rental screening and related communications, retained only as long as necessary and handled under applicable privacy laws. The final notice and retention schedule must be reviewed and approved by the organization before accepting real applications.</p>`;
 const actions=`<div class="form-actions">${formStep>1?'<button class="button button-light" onclick="prevStep()">← Back</button>':'<button class="button button-light" onclick="closeView()">Cancel</button>'}${formStep<4?'<button class="button button-navy" onclick="nextStep()">Continue →</button>':'<button class="button button-coral" onclick="submitApplication()">SUBMIT APPLICATION →</button>'}</div>`;
 showView(formShell(body+actions));
 if(formStep===3){$("#documents").addEventListener("change",e=>{pickedFiles=[...e.target.files];if(pickedFiles.length>4||pickedFiles.some(f=>f.size>8*1024*1024)){notify("Choose up to 4 files, each no larger than 8 MB.");e.target.value="";pickedFiles=[];}})}
}
window.nextStep=()=>{if(!collect())return;const form=$("#applicationStepForm");if(form&&!form.reportValidity())return;if(formStep===3){const f=$("#documents");if(f&&f.files.length)pickedFiles=[...f.files]}formStep++;renderApplication()};
window.prevStep=()=>{collect();formStep=Math.max(1,formStep-1);renderApplication()};
window.submitApplication=async()=>{
 if(!$("#privacyConsent")?.checked||!$("#declaration")?.checked){notify("Please accept the privacy notice and declaration.");return}
 if(!supabaseClient||!cfg.backendConfigured){notify("Applications are not enabled yet. The secure backend must be configured and tested first.");return}
 const btn=document.querySelector(".form-actions .button-coral");if(btn){btn.disabled=true;btn.textContent="Submitting…"}
 const payload=new FormData();Object.entries(formData).forEach(([k,v])=>payload.append(k,v));
 payload.append("privacy_consent","true");payload.append("declaration","true");
 pickedFiles.forEach(f=>payload.append("documents",f));
 try{
  const {data:{session}}=await supabaseClient.auth.getSession();
  const {data,error}=await supabaseClient.functions.invoke("submit-application",{body:payload});
  if(error)throw error;
  showView(`<div class="view-header"><span class="brand">APPLICATION RECEIVED</span><button class="back-button" onclick="closeView()">Close</button></div><div class="form-wrap"><div class="form-card success-panel"><div class="success-mark">✓</div><h1>Thank you for your application.</h1><p class="muted">Your application was received by the configured backend.</p><div class="ref-number">${esc(data.reference_number)}</div><p class="muted">Keep this reference number for your records. A confirmation email will be sent if the email service is configured.</p><button class="button button-navy" onclick="closeView()">Return to website</button></div></div>`);
 }catch(err){console.error(err);notify("Submission could not be completed. No success has been recorded. Please try again later.");if(btn){btn.disabled=false;btn.textContent="SUBMIT APPLICATION →"}}
};
function adminView(){
 if(!supabaseClient){showView(`<div class="view-header"><span class="brand">ADMINISTRATION</span><button class="back-button" onclick="closeView()">Close</button></div><div class="admin-login"><div class="admin-card"><h1>Administrator login</h1><p class="muted">Supabase has not been configured. The dashboard is unavailable until the project URL and publishable key are added to assets/config.js.</p></div></div>`);return}
 showView(`<div class="view-header"><span class="brand">CAPREIT ADMINISTRATION</span><button class="back-button" onclick="closeView()">Close</button></div><div class="admin-login"><div class="admin-card"><h1>Administrator login</h1><form id="adminLogin" class="form-grid"><div class="field full"><label>Email</label><input type="email" name="email" required></div><div class="field full"><label>Password</label><input type="password" name="password" required></div><div class="field full"><button class="button button-navy" type="submit">Sign in</button></div></form><p class="hint">Administrator accounts must be created and authorized by the organization. Public sign-up is disabled.</p></div></div>`);
 $("#adminLogin").addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.target);const {error}=await supabaseClient.auth.signInWithPassword({email:fd.get("email"),password:fd.get("password")});if(error){notify("Login failed. Check your credentials.");return}loadAdmin()});
}
async function loadAdmin(){
 const {data:{user}}=await supabaseClient.auth.getUser();if(!user){adminView();return}
 const {data:allowed,error:roleErr}=await supabaseClient.rpc("is_admin");
 if(roleErr||!allowed){await supabaseClient.auth.signOut();notify("This account is not authorized to access administration.");adminView();return}
 const {data:rows,error}=await supabaseClient.from("rental_applications").select("*").order("created_at",{ascending:false});
 if(error){notify("Could not load applications.");return}
 showView(`<div class="view-header"><span class="brand">CAPREIT ADMINISTRATION</span><button class="back-button" onclick="adminSignOut()">Sign out</button></div><div class="admin-wrap"><div class="admin-title"><p class="eyebrow">Private workspace</p><h1>Rental applications</h1><p class="muted">Signed in as ${esc(user.email)}. Applicant information is protected by database access policies.</p></div><div class="admin-toolbar"><input id="adminSearch" placeholder="Search name, property or reference"><select id="statusFilter"><option value="">All statuses</option><option>New</option><option>Under review</option><option>Contacted</option><option>Approved</option><option>Declined</option><option>Withdrawn</option></select><button class="button button-navy" onclick="exportApplications()">Export CSV</button></div><div class="admin-card"><div id="applicationRows"></div></div></div>`);
 window.adminRows=rows||[];renderAdminRows();$("#adminSearch").addEventListener("input",renderAdminRows);$("#statusFilter").addEventListener("change",renderAdminRows);
}
window.renderAdminRows=()=>{const q=($("#adminSearch")?.value||"").toLowerCase(),s=$("#statusFilter")?.value||"";const rows=(window.adminRows||[]).filter(r=>(!s||r.status===s)&&[r.full_name,r.property_name,r.reference_number].some(x=>(x||"").toLowerCase().includes(q)));$("#applicationRows").innerHTML=rows.length?`<table class="application-table"><thead><tr><th>Reference</th><th>Applicant</th><th>Property</th><th>Submitted</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.reference_number)}</td><td>${esc(r.full_name)}</td><td>${esc(r.property_name)}</td><td>${new Date(r.created_at).toLocaleDateString()}</td><td><span class="status">${esc(r.status)}</span></td><td><button class="button button-small button-light" onclick="viewApplication('${r.id}')">Open</button></td></tr>`).join("")}</tbody></table>`:"<p class='muted'>No applications found.</p>"};
window.viewApplication=async id=>{const r=window.adminRows.find(x=>x.id===id);if(!r)return;const {data:docs}=await supabaseClient.from("application_documents").select("*").eq("application_id",id);showView(`<div class="view-header"><span class="brand">APPLICATION ${esc(r.reference_number)}</span><button class="back-button" onclick="loadAdmin()">← Back to list</button></div><div class="admin-wrap"><div class="admin-card"><h1>${esc(r.full_name)}</h1><p class="muted">${esc(r.property_name)} · ${esc(r.email)} · ${esc(r.phone)}</p><div class="review-list">${Object.entries(r).filter(([k,v])=>v&& !["id","created_at","updated_at","reference_number"].includes(k)).map(([k,v])=>`<div class="review-item"><small>${esc(k.replaceAll("_"," "))}</small><b>${esc(v)}</b></div>`).join("")}</div><h3>Supporting documents</h3><div id="docLinks">${(docs||[]).map(d=>`<button class="button button-light" onclick="openDocument('${esc(d.storage_path)}')">${esc(d.file_name)} · Open securely</button>`).join(" ")||"<p class='muted'>No documents supplied.</p>"}</div><h3>Update status</h3><div class="admin-toolbar"><select id="newStatus">${["New","Under review","Contacted","Approved","Declined","Withdrawn"].map(s=>`<option ${r.status===s?"selected":""}>${s}</option>`).join("")}</select><button class="button button-navy" onclick="updateStatus('${id}')">Save status</button></div><h3>Internal note</h3><textarea id="internalNote" style="width:100%;min-height:90px;border:1px solid #cfd6de;padding:12px" placeholder="Add an internal note"></textarea><button class="button button-navy" onclick="saveNote('${id}')">Save note</button><p class="fineprint">Applicant contact: <a href="mailto:${esc(r.email)}">Email applicant</a> · <a href="tel:${esc(r.phone)}">Call applicant</a></p></div></div>`)}
window.openDocument=async path=>{const {data,error}=await supabaseClient.storage.from("rental-documents").createSignedUrl(path,60);if(error){notify("Document access denied.");return}window.open(data.signedUrl,"_blank","noopener")};
window.updateStatus=async id=>{const status=$("#newStatus").value;const {error}=await supabaseClient.from("rental_applications").update({status}).eq("id",id);if(error){notify("Could not update status.");return}notify("Status updated.");loadAdmin()};
window.saveNote=async id=>{const note=$("#internalNote").value.trim();if(!note)return;const {error}=await supabaseClient.from("application_internal_notes").insert({application_id:id,note});if(error){notify("Could not save note.");return}notify("Internal note saved.");$("#internalNote").value=""};
window.exportApplications=()=>{const rows=window.adminRows||[];if(!rows.length)return;const cols=["reference_number","full_name","email","phone","property_name","property_address","status","created_at"];const csv=[cols.join(","),...rows.map(r=>cols.map(c=>'"'+String(r[c]??"").replaceAll('"','""')+'"').join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="rental-applications.csv";a.click();URL.revokeObjectURL(a.href)};
window.adminSignOut=async()=>{await supabaseClient.auth.signOut();adminView()};
$("#adminLink").addEventListener("click",e=>{e.preventDefault();adminView()});
document.querySelectorAll("[data-scroll]").forEach(b=>b.addEventListener("click",()=>{$("#"+b.dataset.scroll).scrollBy({left:Number(b.dataset.dir)*340,behavior:"smooth"})}));
$("#menuToggle").addEventListener("click",()=>{const nav=$("#mainNav");nav.classList.toggle("open");$("#menuToggle").setAttribute("aria-expanded",nav.classList.contains("open"))});
$("#mainNav").addEventListener("click",e=>{if(e.target.closest("a"))$("#mainNav").classList.remove("open")});
renderProperties();renderCollections();
