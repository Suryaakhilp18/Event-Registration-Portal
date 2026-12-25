process.argv.push('--demo')
process.env.DEMO_DB=':memory:'
process.env.ADMIN_PASSWORD='test'
const {handle,database}=require('./server'), assert=require('node:assert/strict')
let cookie=''
async function request(method,path,data,expected){
 let status,result
 await handle({method,url:'/api/'+path,headers:{cookie,'content-type':'application/json'},setEncoding(){},async *[Symbol.asyncIterator](){yield JSON.stringify(data||{})}},
 {setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},writeHead(n){status=n},end(s){result=JSON.parse(s)}})
 assert.equal(status,expected)
 console.log(method,path,status)
 return result
}
async function test(){
 Date.now=()=>Date.parse('2026-12-25T07:30:00+05:30')
 await database()
 await request('POST','subscribe',{email:'bad'},400)
 for(let i=0;i<2;i++)await request('POST','subscribe',{email:'test@example.org'},200)
 const catalog=await request('GET','events',null,200)
 assert.deepEqual(catalog.events.map(e=>e.id),[101,102,103,104,105,106])
 assert.equal(catalog.events[3].start,'2027-02-19T10:00:00+05:30')
 const r={event:103,name:'Demo Student',email:'demo@example.org',roll:'DEMO101'}
 await request('GET','entries',null,401)
 await request('POST','entries',r,401)
 await request('POST','student-login',{roll:'DEMO101',password:'student'},200)
 await request('POST','entries',{},400)
 await request('POST','entries',{...r,event:0},400)
 await request('POST','entries',{...r,event:101},410)
 const id=await request('POST','entries',r,201)
 await request('POST','entries',{...r,email:'other@example.org'},409)
 await request('POST','entries',{...r,roll:'TEST002'},403)
 assert.equal((await request('GET','mine',null,200)).length,1)
 await request('GET','entries',null,401)
 await request('POST','student-login',{roll:'DEMO102',password:'student'},200)
 assert.deepEqual(await request('GET','mine',null,200),[])
 await request('POST','login',{password:'wrong'},401)
 await request('POST','login',{password:'test'},200)
 await request('PATCH','entries/'+id,{status:'Checked in'},200)
 assert.equal((await request('GET','entries',null,200))[0].status,'Checked in')
 await request('DELETE','entries/'+id,null,200)
 assert.deepEqual(await request('GET','entries',null,200),[])
 await request('POST','logout',{},200)
 await request('GET','entries',null,401)
}
test()
