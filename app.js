import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const SAMPLE = {
 profiles:[
 {id:"ST1001",full_name:"Maya Johnson",email:"maya@example.test",department:"Software Engineering",academic_year:2,role:"student"},
 {id:"ST1002",full_name:"Leo Martinez",email:"leo@example.test",department:"Computer Engineering",academic_year:3,role:"student"},
 {id:"ST1003",full_name:"Nora Chen",email:"nora@example.test",department:"Software Engineering",academic_year:1,role:"student"},
 {id:"ST1004",full_name:"Samir Haddad",email:"samir@example.test",department:"Information Systems",academic_year:2,role:"student"}],
 courses:[
 {id:"CS201",code:"CS201",title:"Object-Oriented Programming",instructor:"Dr. Williams",credits:4,day:"Monday",time:"09:00",room:"B-204"},
 {id:"CS205",code:"CS205",title:"Database Systems",instructor:"Dr. Patel",credits:3,day:"Tuesday",time:"11:00",room:"C-103"},
 {id:"MA210",code:"MA210",title:"Discrete Mathematics",instructor:"Dr. Brown",credits:3,day:"Wednesday",time:"10:00",room:"A-112"},
 {id:"SE220",code:"SE220",title:"Software Design",instructor:"Dr. Morris",credits:4,day:"Thursday",time:"13:00",room:"B-110"}],
 enrollments:[
 {id:"E1",student_id:"ST1001",course_id:"CS201",grade:89},{id:"E2",student_id:"ST1001",course_id:"CS205",grade:93},{id:"E3",student_id:"ST1001",course_id:"MA210",grade:85},
 {id:"E4",student_id:"ST1002",course_id:"CS205",grade:76},{id:"E5",student_id:"ST1002",course_id:"SE220",grade:84},
 {id:"E6",student_id:"ST1003",course_id:"CS201",grade:91},{id:"E7",student_id:"ST1003",course_id:"MA210",grade:88},
 {id:"E8",student_id:"ST1004",course_id:"CS205",grade:79},{id:"E9",student_id:"ST1004",course_id:"SE220",grade:86}]
};
const KEY="campusdesk-demo-v2";
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const getDemo=()=>{try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.profiles)&&Array.isArray(d.courses)&&Array.isArray(d.enrollments))return d;}catch{}return clone(SAMPLE)};
const configured=Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL.startsWith("https://"));
let store=getDemo(),mode="demo",role="student",userId=null,page="overview",search="",client=null,session=null;
const navEntries=[["overview","▦","Overview"],["profile","♙","My profile"],["students","♙","Students"],["courses","▤","Courses"],["schedule","▦","Class schedule"],["grades","☆","Grades"]];
const order={Monday:1,Tuesday:2,Wednesday:3,Thursday:4,Friday:5,Saturday:6,Sunday:7};
function gradeLetter(x){return x==null?"—":x>=90?"A":x>=80?"B":x>=70?"C":x>=60?"D":"F"}
function avg(rows){const v=rows.map(e=>e.grade).filter(x=>typeof x==="number");return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)+"%":"N/A"}
function msg(target,message){$(target).textContent=message;$(target).classList.remove("hidden")}
function notify(message){$("notice").innerHTML='<div class="notice">'+esc(message)+'</div>'}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch{notify("Local storage unavailable; demo changes might not persist.")}}
function currentProfile(){return store.profiles.find(p=>p.id===userId)}
function mine(){return role==="admin"?store.enrollments:store.enrollments.filter(x=>x.student_id===userId)}
function course(id){return store.courses.find(x=>x.id===id)}
function profile(id){return store.profiles.find(x=>x.id===id)}
function stat(name,value,symbol,note){return '<div class="card"><span class="stat-ico">'+symbol+'</span><div class="stat-label">'+esc(name)+'</div><div class="stat-value">'+esc(value)+'</div><div class="stat-small">'+esc(note)+'</div></div>'}
function table(headers,items){return '<div class="tablewrap"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody id="records">'+(items.length?items.join(""):'<tr><td class="empty" colspan="'+headers.length+'">No records found.</td></tr>')+'</tbody></table></div>'}
const td=v=>'<td>'+esc(v)+'</td>';
function badgeGrade(g){return '<span class="pill'+(g!=null&&g<80?" warn":"")+'">'+(g==null?"Pending":esc(g+"%"))+'</span>'}
function buttons(id){return '<td><div class="actions"><button class="btn outline small" data-edit="'+esc(id)+'">Edit</button><button class="btn danger small" data-delete="'+esc(id)+'">Delete</button></div></td>'}
function safeFilter(...values){return values.some(v=>String(v??"").toLowerCase().includes(search))}
function drawRows(type){
 let list=[];
 if(type==="students")list=store.profiles.filter(p=>p.role==="student"&&safeFilter(p.id,p.full_name,p.email,p.department)).map(p=>'<tr>'+td(p.full_name)+td(p.email)+td(p.department)+td("Year "+p.academic_year)+buttons(p.id)+'</tr>');
 if(type==="courses")list=(role==="admin"?store.courses:mine().map(e=>course(e.course_id)).filter(Boolean)).filter(c=>safeFilter(c.code,c.title,c.instructor,c.room)).map(c=>'<tr>'+td(c.code)+td(c.title)+td(c.instructor)+td(c.credits)+td(c.day+" "+c.time)+(role==="admin"?buttons(c.id):"")+'</tr>');
 if(type==="grades")list=mine().filter(e=>safeFilter(profile(e.student_id)?.full_name,course(e.course_id)?.title,e.grade)).map(e=>'<tr>'+td(profile(e.student_id)?.full_name||"Unknown")+td(course(e.course_id)?.title||"Unknown")+'<td>'+badgeGrade(e.grade)+'</td>'+td(gradeLetter(e.grade))+(role==="admin"?buttons(e.id):"")+'</tr>');
 return list;
}
function fullTable(type){const heads={students:["STUDENT","EMAIL","DEPARTMENT","YEAR","ACTIONS"],courses:["CODE","COURSE","INSTRUCTOR","CREDITS","DAY & TIME",...(role==="admin"?["ACTIONS"]:[])],grades:["STUDENT","COURSE","GRADE","LETTER",...(role==="admin"?["ACTIONS"]:[])]};return table(heads[type],drawRows(type))}
function summary(){
 const rows=mine(),enrolled=[...new Set(rows.map(e=>e.course_id))].map(id=>course(id)).filter(Boolean),student=currentProfile();
 const cards=role==="admin"?[
 stat("Students",store.profiles.filter(x=>x.role==="student").length,"♙","Active student profiles"),
 stat("Courses",store.courses.length,"▤","Available courses"),
 stat("Enrollments",store.enrollments.length,"▦","Course registrations"),
 stat("Average grade",avg(store.enrollments),"☆","All graded records")
 ]:[
 stat("My courses",enrolled.length,"▤","Current enrollments"),
 stat("Average grade",avg(rows),"☆","My graded subjects"),
 stat("Class sessions",enrolled.length,"▦","Scheduled each week"),
 stat("Academic year",student?.academic_year?"Year "+student.academic_year:"—","♙",student?.department||"Student")
 ];
 const left=role==="admin"?table(["STUDENT","DEPARTMENT","YEAR"],store.profiles.filter(p=>p.role==="student").slice(0,6).map(p=>'<tr>'+td(p.full_name)+td(p.department)+td(p.academic_year)+'</tr>')):table(["COURSE","GRADE"],rows.map(e=>'<tr>'+td(course(e.course_id)?.title||"Unknown")+'<td>'+badgeGrade(e.grade)+'</td></tr>'));
 const upcoming=(role==="admin"?store.courses:enrolled).slice().sort((a,b)=>(order[a.day]||9)-(order[b.day]||9)||a.time.localeCompare(b.time));
 return '<div class="grid stats">'+cards.join("")+'</div><div class="grid split"><section class="card"><h2 class="sectiontitle">'+(role==="admin"?"Student directory":"My academic progress")+'</h2>'+left+'</section><section class="card"><h2 class="sectiontitle">Weekly schedule</h2>'+upcoming.map(c=>'<div class="listitem"><span class="round">'+esc(c.day.slice(0,2))+'</span><div><strong>'+esc(c.title)+'</strong><small>'+esc(c.day+" · "+c.time+" · "+c.room)+'</small></div></div>').join("")+'</section></div>';
}
function studentProfile(){const p=currentProfile();if(!p)return '<div class="card">No profile found. Contact an administrator.</div>';const fields=[["Full name",p.full_name],["Email",p.email],["Department",p.department],["Academic year","Year "+p.academic_year],["Account role",p.role]];return '<div class="card"><div class="profile"><div class="avatar">'+esc(p.full_name.split(" ").map(w=>w[0]).slice(0,2).join(""))+'</div><div><h2>'+esc(p.full_name)+'</h2><p class="muted">'+esc(p.department)+'</p></div></div><div class="profile-fields">'+fields.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join("")+'</div></div>'}
function schedule(){const enrolled=role==="admin"?store.courses:mine().map(e=>course(e.course_id)).filter(Boolean);const rows=enrolled.slice().sort((a,b)=>(order[a.day]||9)-(order[b.day]||9)||a.time.localeCompare(b.time)).map(c=>'<tr>'+td(c.day)+td(c.time)+td(c.title)+td(c.room)+td(c.instructor)+'</tr>');return '<section class="card"><h2 class="sectiontitle">Weekly timetable</h2>'+table(["DAY","TIME","COURSE","ROOM","INSTRUCTOR"],rows)+'</section>'}
function recordsPage(type){return '<section class="card"><div class="toolbar"><h2 class="sectiontitle">'+(type==="students"?"Student records":type==="grades"?"Academic grades":"Course directory")+'</h2><input id="filter" type="search" aria-label="Search records" placeholder="Search records…"></div><div id="recordTable">'+fullTable(type)+'</div></section>'}
function render(){
 $("notice").innerHTML="";
 const allowed=navEntries.filter(([id])=>id!=="students"||role==="admin").filter(([id])=>id!=="profile"||role==="student");
 if(!allowed.some(a=>a[0]===page))page="overview";
 $("nav").innerHTML=allowed.map(([id,ico,title])=>'<button type="button" class="'+(id===page?"active":"")+'" data-nav="'+id+'"><span>'+ico+'</span>'+title+'</button>').join("");
 $("nav").querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>{page=b.dataset.nav;search="";$("sidebar").classList.remove("visible");render()});
 const titles={overview:["Overview","Your academic information at a glance."],profile:["My profile","Personal and academic details."],students:["Students","Manage student accounts and profiles."],courses:["Courses","Classes, instructors and course information."],schedule:["Class schedule","See weekly sessions and classroom locations."],grades:["Grades","Track performance and academic results."]};
 $("crumb").textContent=titles[page][0];$("pageTitle").textContent=titles[page][0];$("subtitle").textContent=titles[page][1];$("eyebrow").textContent=mode==="live"?"ONLINE WORKSPACE":"INTERACTIVE DEMO";
 $("roleLabel").textContent=(role==="admin"?"Administrator":"Student")+" · "+(mode==="live"?"Online":"Demo");
 $("modeLabel").textContent=mode==="live"?"Secure online workspace":"Local demo workspace";
 $("pageAction").innerHTML=role==="admin"&&["students","courses","grades"].includes(page)?'<button class="btn" id="newRecord">+ Add '+(page==="students"?"student":page==="courses"?"course":"grade")+'</button>':"";
 const map={overview:summary,profile:studentProfile,students:()=>recordsPage("students"),courses:()=>recordsPage("courses"),schedule,grades:()=>recordsPage("grades")};
 $("body").innerHTML=(mode==="demo"?'<div class="warning">Demo mode: all students, IDs, courses and grades are fictional. Changes are saved only in this browser.</div>':"")+map[page]();
 if($("newRecord"))$("newRecord").onclick=()=>editor(page.slice(0,-1)==="grade"?"grade":page==="students"?"profile":"course");
 if($("filter")){$("filter").value=search;$("filter").oninput=e=>{search=e.target.value.trim().toLowerCase();$("recordTable").innerHTML=fullTable(page);bindRows()}}
 bindRows();
}
function bindRows(){if(role!=="admin")return;document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editor(page==="students"?"profile":page==="grades"?"grade":"course",b.dataset.edit));document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removeRecord(b.dataset.delete))}
function dialog(fields,title,submit){document.getElementById("dialog")?.remove();const b=document.createElement("div");b.className="modalback";b.id="dialog";b.innerHTML='<section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalHeading"><h2 id="modalHeading">'+esc(title)+'</h2><p class="hint">Only enter information you have permission to manage. Use fictional records in demo mode.</p><form id="editForm"><div class="formgrid">'+fields.map(f=>'<label>'+esc(f.label)+(f.options?'<select required name="'+esc(f.key)+'" '+(f.locked?"disabled":"")+'>'+f.options.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(f.value)===String(v)?"selected":"")+'>'+esc(t)+'</option>').join("")+'</select>':'<input required name="'+esc(f.key)+'" type="'+(f.type||"text")+'" value="'+esc(f.value??"")+'" '+(f.locked?"readonly":"")+' '+(f.min!==undefined?'min="'+f.min+'"':"")+' '+(f.max!==undefined?'max="'+f.max+'"':"")+'>')+'</label>').join("")+'</div><div class="modalactions"><button type="button" class="btn outline" id="closeDialog">Cancel</button><button type="submit" class="btn">Save changes</button></div></form></section>';document.body.appendChild(b);$("closeDialog").onclick=()=>b.remove();b.onclick=e=>{if(e.target===b)b.remove()};$("editForm").onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));for(const f of fields)if(f.locked)data[f.key]=f.value;const btn=e.target.querySelector('button[type="submit"]');btn.disabled=true;try{await submit(data);b.remove();search="";render();notify("Changes saved successfully.")}catch(error){alert(error.message||"Unable to save changes");btn.disabled=false}}}
function editor(type,id){
 if(role!=="admin")return;
 let r=type==="profile"?store.profiles.find(x=>x.id===id):type==="course"?store.courses.find(x=>x.id===id):store.enrollments.find(x=>x.id===id);
 if(mode==="live"&&type==="profile"&&!id){alert("To add an online student, the student must sign up first. Admins can then edit the created profile.");return}
 if(type==="profile"){dialog([{key:"full_name",label:"Full name",value:r?.full_name},{key:"email",label:"Email",type:"email",value:r?.email,locked:mode==="live"&&Boolean(r)},{key:"department",label:"Department",value:r?.department},{key:"academic_year",label:"Academic year",type:"number",min:1,max:8,value:r?.academic_year||1}],r?"Edit student":"Add student",async d=>{
  const payload={full_name:d.full_name.trim(),department:d.department.trim(),academic_year:Number(d.academic_year)};
  if(!payload.full_name||!payload.department||payload.academic_year<1||payload.academic_year>8)throw Error("Check student data.");
  if(mode==="live"){await writeLive("profiles",payload,r.id);return}
  if(!r&&store.profiles.some(x=>x.email.toLowerCase()===d.email.toLowerCase()))throw Error("Email already used");
  if(r)Object.assign(r,payload,{email:d.email.trim()});else store.profiles.push({...payload,id:"ST"+Date.now(),email:d.email.trim(),role:"student"});save()
 });return}
 if(type==="course"){dialog([{key:"code",label:"Course code",value:r?.code||""},{key:"title",label:"Course name",value:r?.title||""},{key:"instructor",label:"Instructor",value:r?.instructor||""},{key:"credits",label:"Credits",type:"number",min:1,max:15,value:r?.credits||3},{key:"day",label:"Day",value:r?.day||"Monday",options:Object.keys(order).map(x=>[x,x])},{key:"time",label:"Start time",type:"time",value:r?.time||"09:00"},{key:"room",label:"Room",value:r?.room||""}],r?"Edit course":"Add course",async d=>{
 const payload={code:d.code.trim().toUpperCase(),title:d.title.trim(),instructor:d.instructor.trim(),credits:Number(d.credits),day:d.day,time:d.time,room:d.room.trim()};
 if(!payload.code||!payload.title||!payload.instructor||!payload.room||payload.credits<1||payload.credits>15)throw Error("Invalid course details");
 if(mode==="live"){await writeLive("courses",payload,r?.id);return}
 if(store.courses.some(x=>x.code===payload.code&&x.id!==r?.id))throw Error("This course code already exists");if(r)Object.assign(r,payload);else store.courses.push({...payload,id:"C"+Date.now()});save()
 });return}
 if(type==="grade"){if(!store.profiles.some(x=>x.role==="student")||!store.courses.length){alert("Add a course and student first.");return}
 dialog([{key:"student_id",label:"Student",value:r?.student_id||store.profiles.find(p=>p.role==="student").id,locked:Boolean(r),options:store.profiles.filter(p=>p.role==="student").map(p=>[p.id,p.full_name])},{key:"course_id",label:"Course",value:r?.course_id||store.courses[0].id,locked:Boolean(r),options:store.courses.map(c=>[c.id,c.code+" · "+c.title])},{key:"grade",label:"Grade (0-100)",type:"number",min:0,max:100,value:r?.grade??""}],r?"Edit grade":"Enroll student & grade",async d=>{
 const payload={student_id:d.student_id,course_id:d.course_id,grade:Number(d.grade)};
 if(d.grade===""||!Number.isInteger(payload.grade)||payload.grade<0||payload.grade>100)throw Error("Grade must be a whole number from 0 to 100");
 if(mode==="live"){await writeLive("enrollments",payload,r?.id);return}
 if(!r&&store.enrollments.some(x=>x.student_id===payload.student_id&&x.course_id===payload.course_id))throw Error("Student is already enrolled in this course");if(r)Object.assign(r,payload);else store.enrollments.push({...payload,id:"E"+Date.now()});save()
 })}}
async function removeRecord(id){if(!confirm("Delete this record? Related enrollment records may also be removed."))return;const tableName=page==="students"?"profiles":page==="grades"?"enrollments":"courses";if(mode==="live"&&tableName==="profiles"){alert("Online student profiles are managed through authentication. Deletion is disabled in this demo interface.");return}try{if(mode==="live"){const {error}=await client.from(tableName).delete().eq("id",id);if(error)throw error;await fetchLive()}else{store[tableName]=store[tableName].filter(x=>x.id!==id);if(tableName==="courses")store.enrollments=store.enrollments.filter(x=>x.course_id!==id);if(tableName==="profiles")store.enrollments=store.enrollments.filter(x=>x.student_id!==id);save()}render();notify("Record deleted.")}catch(e){notify("Unable to delete: "+e.message)}}
async function writeLive(tableName,payload,id){const query=id?client.from(tableName).update(payload).eq("id",id):client.from(tableName).insert(payload);const {error}=await query;if(error)throw error;await fetchLive()}
async function fetchLive(){const [p,c,e]=await Promise.all([client.from("profiles").select("id,full_name,email,department,academic_year,role"),client.from("courses").select("id,code,title,instructor,credits,day,time,room"),client.from("enrollments").select("id,student_id,course_id,grade")]);for(const r of [p,c,e])if(r.error)throw r.error;store={profiles:p.data||[],courses:c.data||[],enrollments:e.data||[]};const current=profile(session.user.id);role=current?.role==="admin"?"admin":"student";userId=session.user.id}
async function openLive(){if(!configured){msg("loginMsg","Online mode is not configured. Open the demo or ask the project owner to connect Supabase.");$("authForm").querySelector("button").disabled=true;$("signup").disabled=true;return}try{if(!client){const sdk=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");client=sdk.createClient(SUPABASE_URL,SUPABASE_ANON_KEY)}const {data}=await client.auth.getSession();if(data?.session){session=data.session;await fetchLive();enterWorkspace()}else $("onlineStatus").textContent="Sign in with a CampusDesk account. Do not use CIU SIS credentials."}catch(e){msg("loginMsg","Could not contact the online service: "+e.message)}}
function enterWorkspace(){$("login").classList.add("hidden");$("workspace").classList.remove("hidden");page="overview";search="";render()}
async function auth(e,register=false){e?.preventDefault();if(!configured||!client)return;const email=$("email").value.trim(),password=$("password").value;try{const {data,error}=register?await client.auth.signUp({email,password}):await client.auth.signInWithPassword({email,password});if(error)throw error;if(register){msg("loginMsg","Account request received. Check your email if confirmation is enabled, then sign in.");return}session=data.session;await fetchLive();enterWorkspace()}catch(err){msg("loginMsg","Authentication failed: "+err.message)}}
async function logout(){if(mode==="live"&&client)await client.auth.signOut();session=null;mode="demo";store=getDemo();$("workspace").classList.add("hidden");$("login").classList.remove("hidden");$("loginMsg").classList.add("hidden");initDemoSelect()}
function initDemoSelect(){$("demoStudent").innerHTML=getDemo().profiles.filter(p=>p.role==="student").map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name)+" ("+esc(p.id)+")</option>").join("")}
function startDemo(r){mode="demo";role=r;store=getDemo();userId=r==="student"?$("demoStudent").value:null;enterWorkspace()}
$("demoTab").onclick=()=>{$("demoTab").classList.add("active");$("liveTab").classList.remove("active");$("demoForm").classList.remove("hidden");$("liveForm").classList.add("hidden");$("loginMsg").classList.add("hidden")};
$("liveTab").onclick=()=>{$("liveTab").classList.add("active");$("demoTab").classList.remove("active");$("liveForm").classList.remove("hidden");$("demoForm").classList.add("hidden");$("loginMsg").classList.add("hidden");openLive()};
$("demoLogin").onclick=()=>startDemo("student");$("demoAdmin").onclick=()=>startDemo("admin");
$("authForm").onsubmit=e=>auth(e);$("signup").onclick=()=>auth(null,true);
$("logout").onclick=logout;$("menuToggle").onclick=()=>$("sidebar").classList.toggle("visible");
$("onlineStatus").textContent=configured?"Secure online sign in powered by Supabase.":"Online service awaits configuration by the project owner.";
initDemoSelect();
