const http=require('node:http'), fs=require('node:fs'), crypto=require('node:crypto')
const demo=process.argv.includes('--demo'), sessions=new Map()
const events=require('./calendar')
const legacy=['Astrion','Afterglow','Code Sprint','Frame by Frame','Court Clash','Design Lab']
let store
async function database(){
 if(demo){
  const db=new (require('node:sqlite').DatabaseSync)(process.env.DEMO_DB||'demo.sqlite')
  db.exec('CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY)')
  db.exec('CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY,event INTEGER,name TEXT,email TEXT,roll TEXT,status TEXT, UNIQUE(event,email), UNIQUE(event,roll))')
  store={
   subscribe:email=>db.prepare('INSERT OR IGNORE INTO subscribers VALUES(?)').run(email),
   list:()=>db.prepare('SELECT * FROM entries ORDER BY rowid DESC').all(),
   add:r=>db.prepare('INSERT INTO entries VALUES(?,?,?,?,?,?)').run(r.id,r.event,r.name,r.email,r.roll,r.status),
   update:(id,status)=>db.prepare('UPDATE entries SET status=? WHERE id=?').run(status,id).changes,
   remove:id=>db.prepare('DELETE FROM entries WHERE id=?').run(id).changes
  }
 }else{
  const m=require('mongoose')
  await m.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/campus')
  const schema=new m.Schema({id:{type:String,unique:true},event:Number,name:String,email:String,roll:String,status:String},{id:false})
  schema.index({event:1,email:1},{unique:true})
  schema.index({event:1,roll:1},{unique:true})
  const Entry=m.models.Registration||m.model('Registration',schema)
  await Entry.init()
  const Subscriber=m.models.Subscriber||m.model('Subscriber',new m.Schema({_id:String}))
  const Session=m.models.PortalSession||m.model('PortalSession',new m.Schema({_id:String,student:String,expires:{type:Date,expires:0}}))
  store={Session,subscribe:email=>Subscriber.updateOne({_id:email},{$setOnInsert:{_id:email}},{upsert:true}),list:()=>Entry.find().sort({_id:-1}).lean(),add:r=>Entry.create(r),
   update:(id,status)=>Entry.findOneAndUpdate({id},{status}),remove:id=>Entry.findOneAndDelete({id})}
 }
}
const password=process.env.ADMIN_PASSWORD||(demo?'Campus@2027':null)
const studentDemo=demo&&!process.env.STUDENT_ACCOUNTS
const students=new Map(Object.entries(studentDemo?{DEMO101:'student',DEMO102:'student'}:JSON.parse(process.env.STUDENT_ACCOUNTS||'{}')))
async function handle(req,res){
 const path=req.url.split('?')[0], method=req.method
 res.setHeader('Cache-Control','no-store')
 const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 try{
 if(method==='GET' && path==='/space.png'){res.setHeader('Content-Type','image/png');return res.end(fs.readFileSync('public/space.png'))}
 if(method==='GET' && (['/home.html','/events.html','/calendar.html','/gallery.html','/journal.html','/updates.html','/register.html','/student.html','/admin.html','/event.html','/about.html'].includes(path)||['/','/style.css','/react.js','/react-dom.js','/app.js'].includes(path))){
  res.setHeader('Content-Type',(path==='/'||path.endsWith('.html'))?'text/html; charset=utf-8':path.endsWith('css')?'text/css':'text/javascript')
  return res.end(fs.readFileSync('public'+(path==='/'?'/index.html':path)))
 }
 const token=req.headers.cookie?.match(/(?:^|; )sid=([a-f0-9]+)/)?.[1]
 const session=token&&(store?.Session?await store.Session.findById(token).lean():sessions.get(token))
 const authenticated=Boolean(session&&session.expires>Date.now())
 const student=authenticated?session.student||'':''
 const admin=authenticated&&!student
 let b={}
 if(method!=='GET'){
  if(req.headers['content-type']!=='application/json'||(req.headers.origin&&req.headers.origin!==(process.env.VERCEL?'https://':'http://')+req.headers.host))return send(403,'Request blocked')
  if(req.body!==undefined){b=typeof req.body==='string'?JSON.parse(req.body):req.body||{};if(Buffer.byteLength(JSON.stringify(b))>4096)return send(413,'Too large')}else{
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>4096)return send(413,'Too large')}
  b=JSON.parse(raw||'{}')||{}}
 }
 const route=method+' '+path
 if(route==='GET /api/events')return send(200,{events,admin,student,studentDemo,localDemo:demo&&!process.env.ADMIN_PASSWORD})
 if(route==='POST /api/subscribe'){
  const email=typeof b.email==='string'?b.email.trim().toLowerCase():''
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return send(400,'Invalid email')
  await store.subscribe(email)
  return send(200,true)
 }
 if(route==='POST /api/login'||route==='POST /api/student-login'){
  const isStudent=path==='/api/student-login'
  const roll=isStudent?String(b.roll||'').trim().toUpperCase():''
  const expected=isStudent?students.get(roll):password
  if(!expected||b.password!==expected)return send(401,'Incorrect password')
  const key=crypto.randomBytes(32).toString('hex')
  const record={student:roll,expires:new Date(Date.now()+3600000)}
  if(store.Session){
   if(token)await store.Session.deleteOne({_id:token})
   await store.Session.create({_id:key,...record})
  }else{sessions.delete(token);sessions.set(key,record)}
  res.setHeader('Set-Cookie','sid='+key+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600'+(process.env.VERCEL?'; Secure':''))
  return send(200,true)
 }
 if(route==='POST /api/logout'){if(store.Session&&token)await store.Session.deleteOne({_id:token});sessions.delete(token);res.setHeader('Set-Cookie','sid=; HttpOnly; Path=/; Max-Age=0');return send(200,true)}
 if(route==='GET /api/mine'){
  if(!student)return send(401,'Student login required')
  return send(200,(await store.list()).filter(r=>r.roll===student).map(r=>({...r,eventTitle:events.find(e=>e.id===r.event)?.title||'Archived event'})))
 }
 if(route==='POST /api/entries'){
  if(!student)return send(401,'Student login required')
  const [name,email,roll]=['name','email','roll'].map(k=>typeof b[k]==='string'?b[k].trim():'')
  const target=events.find(e=>e.id===b.event)
  if(!target||!name||name.length>80||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[\w-]{3,24}$/.test(roll))return send(400,'Check your name, email and roll number.')
  if(roll.toUpperCase()!==student)return send(403,'Student ID mismatch')
  if(Date.now()>=Date.parse(target.end))return send(410,'This event has ended.')
  const id=crypto.randomUUID()
  await store.add({id,event:b.event,name,email:email.toLowerCase(),roll:roll.toUpperCase(),status:'Registered'})
  return send(201,id)
 }
 if(!admin)return send(401,'Sign in to continue')
 if(route==='GET /api/entries')return send(200,(await store.list()).map(r=>({...r,eventTitle:events.find(e=>e.id===r.event)?.title||((legacy[r.event]||'Unknown')+' (archived)')})))
 const id=path.match(/^\/api\/entries\/([\da-f-]{36})$/)?.[1]
 if(id && (method==='DELETE'||method==='PATCH'&&['Registered','Checked in'].includes(b.status))){
  const ok=await(method==='DELETE'?store.remove(id):store.update(id,b.status))
  return ok?send(200,true):send(404,'Registration missing')
 }
 send(404,'Unknown request')
 }catch(e){
 if(e.code===11000||e.message.includes('UNIQUE constraint'))return send(409,'This email or roll number is already registered for this event.')
 send(e instanceof SyntaxError?400:500,'Unable to process request')
 }
}
async function start(){
 if(!password)throw Error('Set ADMIN_PASSWORD first')
 await database()
 const app=demo?http.createServer(handle):require('express')()
 if(!demo)app.use(handle)
 app.listen(Number(process.env.PORT||4310),'127.0.0.1',()=>{
  console.log('Ready',demo?'SQLite demo':'MongoDB')
  if(demo && process.argv.includes('--open') && process.platform==='win32'){
   const url='http://127.0.0.1:'+Number(process.env.PORT||4310)+'/'
   require('node:child_process').execFile('explorer.exe',[url],()=>{})
  }
 })
}
module.exports={events,handle,database}
if(require.main===module)start().catch(e=>{console.error(e.message);process.exit(1)})

