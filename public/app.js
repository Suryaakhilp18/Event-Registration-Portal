let preview=false, catalog=[]
function previewAPI(path,method,data){
 const key='portal:preview'
 const rows=JSON.parse(sessionStorage.getItem(key)||'[]')
 const save=()=>sessionStorage.setItem(key,JSON.stringify(rows))
 const student=sessionStorage.getItem(key+':student')
 if(path==='student-login'){
  const roll=data.roll.trim().toUpperCase()
  if(!['DEMO101','DEMO102'].includes(roll)||data.password!=='student')throw Error('Incorrect student ID or password.')
  sessionStorage.removeItem(key+':admin')
  sessionStorage.setItem(key+':student',roll)
  return roll
 }
 if(path==='mine'){
  if(!student)throw Error('Please sign in as a student.')
  return rows.filter(r=>r.roll===student)
 }
 if(path==='login'){
  if(data.password!=='demo')throw Error('Use demo for the preview.')
  sessionStorage.removeItem(key+':student')
  sessionStorage.setItem(key+':admin','yes');return true
 }
 if(path==='logout'){sessionStorage.removeItem(key+':student');sessionStorage.removeItem(key+':admin');return true}
 if(path==='subscribe'){sessionStorage.setItem(key+':subscription',data.email);return true}
 if(path==='entries'&&method==='POST'){
  if(!student||student!==data.roll)throw Error('Sign in with your student ID first.')
  const event=catalog.find(e=>e.id===data.event)
  if(!event||Date.parse(event.end)<=Date.now())throw Error('Registration closed.')
  const name=data.name.trim(),roll=data.roll.trim().toUpperCase(),email=data.email.trim().toLowerCase()
  if(!name||name.length>80||!/^[\w-]{3,24}$/.test(roll)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Check your registration details.')
  if(rows.some(r=>r.event===data.event&&(r.email===email||r.roll===roll)))throw Error('Already registered in this tab.')
  const id=crypto.randomUUID()
  rows.unshift({name,roll,email,id,event:event.id,eventTitle:event.title,status:'Registered'})
  save();return id
 }
 if(!sessionStorage.getItem(key+':admin'))throw Error('Sign in to continue.')
 if(path==='entries')return rows
 const index=rows.findIndex(r=>'entries/'+r.id===path)
 if(index<0)throw Error('Registration missing.')
 if(method==='DELETE')rows.splice(index,1)
 else if(method==='PATCH')rows[index].status=data.status
 save();return true
}
// Build an A4 document with selectable text. The catalog uses ASCII so the
// string offsets below are also byte offsets in the downloaded PDF.
function calendarPDF(events){
 const ink='0.08 0.06 0.16',violet='0.36 0.12 0.64',grey='0.28 0.26 0.36'
 let stream=''
 function box(x,y,w,h,color){stream+=color+' rg '+[x,y,w,h].join(' ')+' re f\n'}
 function label(x,y,size,value,color=ink,bold=false){
  const safe=String(value).replace(/[^\x20-\x7e]/g,'-').replace(/[\\()]/g,'\\$&')
  stream+=color+' rg BT /'+(bold?'B':'R')+' '+size+' Tf '+x+' '+y+' Td ('+safe+') Tj ET\n'
 }
 const pages=[]
 const sorted=[...events].sort((a,b)=>a.iso.localeCompare(b.iso))
 for(let start=0;start<sorted.length;start+=6){
  stream=''
  box(0,728,595,114,ink)
  box(0,724,595,4,'0.82 0.13 0.49')
  label(32,806,15,'EVENT REGISTRATION PORTAL','1 1 1',true)
  label(32,756,29,'Event calendar 2026-27','1 1 1',true)
  label(459,807,10,'TENTATIVE','0.96 0.77 1',true)
  label(32,695,10,'DATE / TIME',violet,true)
  label(192,695,10,'EVENT / THEME / ACTIVITY',violet,true)
  sorted.slice(start,start+6).forEach((e,i)=>{
   const y=664-i*99
   box(32,y+16,531,0.7,'0.84 0.81 0.91')
   label(32,y,12,e.date,ink,true)
   label(32,y-18,10,e.time,grey)
   label(32,y-41,10,e.type.toUpperCase(),violet,true)
   label(192,y,13,e.title,ink,true)
   label(192,y-18,10.5,e.theme,violet,true)
   let line='',baseline=y-37
   for(const word of e.desc.split(' ')){
    if((line+word).length>65){label(192,baseline,10,line,grey);baseline-=14;line=''}
    line+=word+' '
   }
   label(192,baseline,10,line,grey)
  })
  box(32,76,531,1,violet)
  label(32,54,10,'Times in IST. Venues to be announced. Dates are subject to change.',grey)
  label(504,54,10,'ASTEC  /  '+(pages.length+1),violet,true)
  pages.push(stream)
 }
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>']
 pages.forEach((content,i)=>objects.push(
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents '+(6+2*i)+' 0 R >>',
  '<< /Length '+content.length+' >>\nstream\n'+content+'endstream'))
 let pdf='%PDF-1.4\n',xref='0000000000 65535 f \n'
 objects.forEach((obj,i)=>{
  xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n'
  pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'
 })
 const count=objects.length+1
 return pdf+'xref\n0 '+count+'\n'+xref+'trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n'
}
function exportPDF(items){
 if(!items.length)return
 const file=new Blob([calendarPDF(items)],{type:'application/pdf'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file)
 a.download='Event-Registration-Portal-'+(items.length===1?items[0].iso:'2026-27')+'.pdf'
 document.body.appendChild(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function googleCalendar(e){
 const utc=value=>new Date(value).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const query=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:utc(e.start)+'/'+utc(e.end),ctz:'Asia/Kolkata',details:'Tentative ASTEC event. '+e.theme+'. '+e.desc,location:e.venue})
 return 'https://calendar.google.com/calendar/render?'+query
}
const h=React.createElement, state=React.useState
async function api(path,method='GET',data){
 if(preview)return previewAPI(path,method,data)
 const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await res.json()
 if(!res.ok)throw Error(result)
 return result
}
const section=document.getElementById('root').dataset.page
const selectedId=Number(new URLSearchParams(location.search).get('id'))
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function App(){
 const [student,setStudent]=state(''),[studentDemo,setStudentDemo]=state(false)
 const [demoPassword,setDemoPassword]=state('')
 const [events,set]=state([]),[admin,auth]=state(false),[page,go]=state('events'),
 [rows,list]=state([]),[query,search]=state(''),[type,filter]=state('All'),
 [event,pick]=state(null),[pass,ticket]=state(''),[error,warn]=state(''),[busy,lock]=state(false)
 async function run(fn){
  warn(''); lock(true)
  try{await fn()}catch(e){warn(e.message)}finally{lock(false)}
 }
 React.useEffect(()=>{run(async()=>{const data=await api('events');if(!data.events[0]?.iso)throw Error('The old demo is running. Open Start-Portal.cmd in campus-events.');preview=!!data.preview;catalog=data.events;set(data.events);const signed=preview?!!sessionStorage.getItem('portal:preview:admin'):data.admin;auth(signed);setDemoPassword(preview?'demo':data.localDemo?'Campus@2027':'');
 const roll=preview?sessionStorage.getItem('portal:preview:student'):data.student
 setStudent(roll||'');setStudentDemo(preview||data.studentDemo)
 if(section==='student'){
  if(roll){list(await api('mine'));go('mine')}else go('studentLogin')
 }
 if(section==='admin'){go('login');if(signed)await dashboard()}if(section==='register'){const entry=data.events.find(e=>e.id===selectedId);if(entry&&Date.parse(entry.end)>Date.now()){if(!roll){location.replace('/student.html?id='+entry.id);return}pick(entry);go('form')}}})},[])
 function nav(p){select('All');toggle(false);go(p);search('');filter('All');warn('');pick(null);ticket('');window.scrollTo(0,0)}
 const button=(label,action,cls='')=>h('button',{className:cls,onClick:action,disabled:busy,type:'button'},label)
 async function dashboard(){list(await api('entries'));nav('admin')}
 const input=h('input',{type:'search',placeholder:page==='admin'?'Search registrations':'Search events',value:query,onChange:e=>search(e.target.value)})
 const match=s=>s.toLowerCase().includes(query.trim().toLowerCase())
 const open=e=>location.assign('/register.html?id='+e.id)
 const info=e=>h('p',null,e.date,'  \u00b7  ',e.time,'  \u00b7  ',e.venue)
 const [slide,show]=state(0),[paused,pause]=state(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [menu,toggle]=state(false),[day,select]=state('All'),[notice,message]=state('')
  const [clock,tick]=state(Date.now())
 React.useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(timer)},[])
 const past=e=>Date.parse(e.end)<=clock
 const upcoming=events.filter(e=>!past(e))
 const ordered=[...upcoming,...events.filter(past)]
 const featured=upcoming.length?upcoming:events
 const feature=featured[slide%featured.length]
 const status=e=>past(e)?'Ended':Date.parse(e.start)<=clock?'In progress':e===upcoming[0]?'Up next':'Upcoming'
 const save=e=>h('a',{className:'calendar',href:googleCalendar(e),target:'_blank',rel:'noopener noreferrer'},'Add to Google Calendar')

 React.useEffect(()=>{
  if(section!=='home'||page!=='events'||paused||!events.length)return
  const timer=setTimeout(()=>show((slide+1)%featured.length),6500)
  return ()=>clearTimeout(timer)
 },[page,paused,slide,events,featured.length])
 React.useEffect(()=>{
  const watch=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('visible');watch.unobserve(entry.target)}
  }),{threshold:.05})
  document.querySelectorAll('.reveal').forEach(el=>watch.observe(el))
  function scroll(){document.body.classList.toggle('scrolled',window.scrollY>300)}
  window.addEventListener('scroll',scroll);scroll()
  return ()=>{watch.disconnect();window.removeEventListener('scroll',scroll)}
 },[page,events,day,type,query])
 const paths={schedule:'calendar',news:'journal',benefits:'events',highlights:'events',login:'admin'}
 function path(id){return '/'+(paths[id]||id)+'.html'}
 function jump(id){location.assign(path(id))}
 function view(index){location.assign('/event.html?id='+events[index].id)}
 function photo(i,cls=''){return h('div',{className:'photo '+cls,'aria-hidden':true},h('i',{className:'pic p'+i}))}
 const heading=(label,title)=>h('div',{className:'heading reveal'},h('small',null,label),h('h2',null,...title.split(' ').map((word,i)=>h('span',{key:i,style:{animationDelay:i*85+'ms'}},word+' '))))
 const register=e=>past(e)?h('small',null,'Registration closed'):button('Register now',()=>{open(e)},'primary')
 const link=(title,id)=>h('a',{href:path(id),className:'link','aria-current':path(id)===location.pathname?'page':undefined},title)
 function ticker(items){return h('div',{className:'ticker'},...([0,1].map(n=>h('div',{key:n,'aria-hidden':!!n},...items.map(t=>h('span',{key:t},t))))))}
 async function subscribe(e){
  e.preventDefault()
  const form=e.currentTarget
  try{await api('subscribe','POST',{email:form.email.value});message(preview?'Demo subscription saved in this tab.':'Your email is on the ASTEC updates list.');form.reset()}
  catch{message('Could not save your email. Check the server and try again.')}
 }
 function browse(){
 if(!feature)return h('main',null,busy?'Loading events...':button('Retry',()=>location.reload()))
 const shown=ordered.filter(e=>(day==='All'||e.month===day)&&(type==='All'||(type==='Past')===past(e))&&match([e.title,e.date,e.type,e.theme,e.desc,e.time].join(' ')))
 const notes=events.map(e=>e.theme+' / '+e.desc)
 const chosen=events.find(e=>e.id===selectedId)
 return h('main',null,
 section==='home'&&h('section',{className:'hero'+(paused?' stopped':'')},h('div',{className:'dust','aria-hidden':true}),
  h('div',{className:'intro',key:slide},
   h('small',null,'Organized by ASTEC / '+status(feature)),
   h('h1',null,feature.headline,h('span',null,feature.subtitle)),
   h('p',null,feature.desc),
   h('div',{className:'details'},h('span',null,'Tentative'),h('span',null,feature.date+' / '+feature.time)),
   register(feature),link('View calendar','schedule')),
  h('div',{className:'frame',key:'art'+slide},h('div',{className:'trajectory','aria-hidden':true}),photo(feature.index),h('div',{className:'imageIndex'},'0'+(feature.index+1)+' / 06')),
  h('div',{className:'dots'},...featured.map((e,i)=>h('button',{key:i,'aria-label':'Show '+e.title,'aria-pressed':slide===i,onClick:()=>{show(i);pause(true)}})),
  h('button',{'aria-label':paused?'Play slides':'Pause slides',onClick:()=>pause(!paused)},paused?'\u25b6':'\u2161'))),
 section==='calendar'&&h('section',{id:'schedule'},heading('ASTEC','Event calendar 2026-27'),
 h('p',{className:'caption'},'Tentative ASTEC schedule. All times are in IST. Venues will be announced.'),
 h('div',{className:'tools'},h('div',{className:'tabs'},...['All','Upcoming','Past'].map(t=>button(t,()=>filter(t),type===t?'active':'light'))),input,
 h('button',{disabled:!shown.length,onClick:()=>exportPDF(shown),className:'pdfButton'},'Export calendar (PDF)')),
 h('div',{className:'dates'},...['All',...new Set(events.map(e=>e.month))].map(d=>h('button',{key:d,className:day===d?'active':'',onClick:()=>select(d)},d==='All'?'All months':d))),
 h('div',{className:'summary','aria-live':'polite'},shown.length+' of '+events.length+' events',link('Reset filters','schedule')),
 ...shown.map(e=>h('article',{className:'schedule reveal '+(past(e)?'ended':''),key:e.id},
 photo(e.index),h('div',{className:'description'},h('small',null,'Event 0'+(e.index+1)+' / '+e.type),
 h('h3',null,h('a',{href:'/event.html?id='+e.id},e.title)),h('strong',null,e.theme),h('p',null,e.desc)),
 h('div',{className:'when'},h('small',null,status(e)),h('time',{dateTime:e.start},e.date),h('p',null,e.time)),
 h('div',{className:'actions'},past(e)?button('View details',()=>view(e.index)):register(e),!past(e)&&save(e)))),
 !shown.length&&h('p',null,'No events match these filters. ',link('Show all events','schedule'))),
 section==='events'&&h('section',{id:'benefits'},heading('ASTEC','Mission themes'),
 h('div',{className:'cards'},...['Planetary defense','Space conservation','Women in science'].map((title,i)=>h('article',{className:'reveal',key:i},
 h('b',{className:'icon'},['\u2727','\u266b','</>'][i]),h('h3',null,title),h('p',null,notes[i]),button('Read more',()=>view(i),'more'))))),
 section==='home'&&ticker(['Event Registration Portal','Space science','2026-27']),
 section==='about'&&h('section',{className:'spot reveal',id:'about'},h('div',{className:'split'},h('h2',null,'About the organizer: ASTEC'),link('Event calendar','schedule')),
 h('div',{className:'split'},...[1,3].map(i=>h('div',{key:i},h('h3',null,events[i].title),h('p',null,events[i].desc)))),photo(6,'wide')),
 section==='about'&&h('section',{className:'band split reveal'},h('div',null,h('small',null,feature.date+' / '+feature.time),h('h2',null,feature.title),h('p',null,notes[feature.index]),register(feature),link('All events','schedule')),photo(feature.index)),
 section==='home'&&h('section',{id:'highlights'},heading('ASTEC highlights','Build, explore and create'),
 h('div',{className:'cards'},...events.slice(3).map(e=>h('button',{key:e.id,className:'tile reveal',onClick:()=>view(e.index)},photo(e.index),h('strong',null,e.title),h('small',null,e.type))))),
 section==='home'&&h('section',{className:'split facts reveal'},h('div',null,h('small',null,'ASTEC'),h('h2',null,'2026-27'),link('View calendar','schedule')),
 ...[[events.length,'Events'],[upcoming.length,'Upcoming'],[events.length-upcoming.length,'Past']].map(([n,t])=>h('div',{key:t},h('b',null,'0'+n),h('p',null,t)))),
 section==='gallery'&&h('section',{id:'gallery'},heading('Event gallery','Inside the events'),
 h('div',{className:'mosaic'},...[7,1,0,3,4,2,5].map(i=>h('button',{className:'reveal',key:i,onClick:()=>view(i===7?1:i)},photo(i),h('strong',null,events[i===7?1:i].title))))),
 section==='gallery'&&ticker(events.map(e=>e.title)),
 section==='journal'&&h('section',{id:'news'},heading('ASTEC journal','Event guides'),
 h('div',{className:'cards'},...events.map((_,i)=>h('article',{key:i,className:'reveal'},photo(i),h('p',null,events[i].date),h('h3',null,events[i].title),button('Read more',()=>view(i),'more'))))),
 section==='updates'&&h('section',{className:'subscribe',id:'updates'},h('h2',null,'Subscribe to ASTEC updates'),
 h('form',{onSubmit:subscribe},h('input',{name:'email',type:'email',required:true,placeholder:'Enter your email','aria-label':'Email for updates'}),h('button',{'aria-label':'Subscribe'},'\u2197')),h('div',{role:'status'},notice)),
 ['events','register'].includes(section)&&h('section',{className:'directory'},heading('2026-27',section==='register'?'Choose an event':'Explore events'),
 h('div',{className:'cards'},...(section==='register'?upcoming:ordered).map(e=>h('article',{key:e.id,className:'reveal'},photo(e.index),h('p',null,e.date),h('h3',null,e.title),h('p',null,e.desc),section==='register'?register(e):button('View event',()=>view(e.index),'more')))),!upcoming.length&&link('Browse the calendar','schedule')),
 section==='event'&&(chosen?h('section',{className:'eventPage'},photo(chosen.index),h('div',null,h('small',null,chosen.type+' / '+status(chosen)),h('h1',null,chosen.title),info(chosen),h('h3',null,chosen.theme),h('p',null,chosen.desc),h('p',null,'Tentative schedule. Organized by ASTEC.'),register(chosen),!past(chosen)&&save(chosen),link('All events','events'))):link('Browse events','events')),
 h('footer',{id:'footer'},h('div',{className:'split'},button('Event Registration Portal',()=>jump('home'),'brand'),register(feature)),
 h('div',{className:'columns'},h('div',null,h('h3',null,'Upcoming events'),...upcoming.slice(0,3).map(e=>button(e.title,()=>view(e.index),'link'))),
 h('div',null,h('h3',null,'Quick links'),link('About','about'),link('Schedule','schedule'),link('Gallery','gallery')),
 h('div',null,h('h3',null,'Resources'),link('Event guides','news'),link('Updates','updates'),button('Admin',()=>jump('admin'),'link')),
 h('div',null,h('h3',null,'Calendar'),h('p',null,'2026-27'),link('View calendar','schedule')))),
 button('\u2191',()=>window.scrollTo(0,0),'top'))
 }
 function form(){
 const login=page==='login'
 async function submit(e){
 e.preventDefault()
 const data=Object.fromEntries(new FormData(e.target))
 await run(async()=>{
 if(login){await api('login','POST',data);setStudent('');auth(true);await dashboard()}
 else ticket(await api('entries','POST',{...data,event:event.id}))
 })
 }
 return h('section',{className:'panel'},button('\u2190 All events',()=>jump('events'),'light'),
 h('h2',null,login?'Admin sign in':pass?(preview?'Demo registration saved':'Registration confirmed'):event.title),
 login&&link('Student sign in','student'),login&&demoPassword&&h('p',{className:'credential'},'Demo password: ',h('code',null,demoPassword),' (prefilled)'),event&&info(event),event&&h('p',null,'Tentative ASTEC schedule. '+event.desc),pass&&save(event),
 pass?h('div',null,h('h3',null,event.title),link('My registrations','student'),h('p',null,'Save your registration reference'),h('code',null,pass)):
 h('form',{onSubmit:submit},...(login?[['password','Password','password']]:[['name','Full name'],['roll','Roll number'],['email','Email address','email']]).map(([name,label,type])=>h('label',{key:name},label,h('input',{name,type,readOnly:name==='roll',defaultValue:login?demoPassword:name==='roll'?student:studentDemo?(name==='name'?'Demo Student':student.toLowerCase()+'@example.org'):'',autoComplete:login?'current-password':undefined,required:true,maxLength:name==='roll'?24:150}))),
 h('button',{disabled:busy},login?'Sign in':preview?'Try demo registration':'Confirm registration')))
 }
 function studentPage(){
  async function signIn(e){
   e.preventDefault()
   const data=Object.fromEntries(new FormData(e.currentTarget))
   await run(async()=>{
    await api('student-login','POST',data)
    location.replace(selectedId?'/register.html?id='+selectedId:'/student.html')
   })
  }
  if(page==='studentLogin')return h('section',{className:'panel'},
   h('small',null,'Student portal'),h('h2',null,'Student sign in'),
   selectedId&&events.some(e=>e.id===selectedId)?h('p',null,'Continue to '+events.find(e=>e.id===selectedId).title):null,
   studentDemo&&h('p',{className:'credential'},'Demo IDs: DEMO101 or DEMO102',h('br'),'Password: student'),
   h('form',{onSubmit:signIn},
    h('label',null,'Student ID',h('input',{name:'roll',required:true,autoComplete:'username',defaultValue:studentDemo?'DEMO101':''})),
    h('label',null,'Password',h('input',{name:'password',type:'password',required:true,autoComplete:'current-password',defaultValue:studentDemo?'student':''})),
    h('button',{disabled:busy},'Sign in')),link('Admin sign in','admin'))
  return h('main',null,h('div',{className:'bar'},h('h2',null,'My registrations'),button('Sign out',()=>run(async()=>{await api('logout','POST');location.replace('/student.html')}))),
   h('p',null,'Student ID: '+student),link('Browse events','register'),
   !rows.length&&h('p',null,'No registrations yet. Choose an event to get started.'),
   ...rows.map(r=>{const e=events.find(x=>x.id===r.event)
    return h('article',{key:r.id,className:'row'},h('div',null,h('small',null,r.status),h('h3',null,r.eventTitle),e&&info(e),h('code',null,r.id)),e&&!past(e)&&save(e))}))
 }
 function manage(){
 const visible=rows.filter(r=>match([r.name,r.email,r.roll,r.eventTitle].join(' ')))
 return h('main',null,h('div',{className:'bar'},h('h2',null,'Registrations'),button('Sign out',()=>run(async()=>{await api('logout','POST');auth(false);list([]);nav('login')}))),
 h('p',null,rows.length,' registered  \u00b7  ',rows.filter(r=>r.status==='Checked in').length,' checked in'),input,
 ...visible.map(r=>h('article',{key:r.id,className:'row'},h('div',null,h('b',null,r.name+' \u00b7 '+r.roll),h('p',null,r.email)),h('div',null,r.eventTitle,h('p',null,r.status)),
 button(r.status==='Registered'?'Check in':'Undo check-in',()=>run(async()=>{await api('entries/'+r.id,'PATCH',{status:r.status==='Registered'?'Checked in':'Registered'});await dashboard()})),
 button('Delete',()=>{if(confirm('Delete registration for '+r.name+'?'))run(async()=>{await api('entries/'+r.id,'DELETE');await dashboard()})},'light'))),
 !visible.length&&h('p',null,'No registrations found.'))
 }
 return h('div',{className:page,id:'home'},h('header',null,button('Event Registration Portal',()=>jump('home'),'brand'),
 button(menu?'Close':'Menu',()=>toggle(!menu),'mobile'),
 h('nav',{className:menu?'expanded':''},link('Home','home'),
 link('Events','events'),link('Gallery','gallery'),
 link('Calendar','schedule'),link('Journal','news'),link('Updates','updates'),
 link(student?'My events':'Student login','student'),link(admin?'Dashboard':'Admin login','admin')),
 h('a',{className:'primary',href:'/register.html'},'Register')),
 error&&h('aside',{role:'alert'},error),page==='events'?browse():page==='admin'?manage():['mine','studentLogin'].includes(page)?studentPage():form())
}
ReactDOM.createRoot(document.getElementById('root')).render(h(App))


