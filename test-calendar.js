const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const events=require('./calendar')
const context={URLSearchParams}
vm.runInNewContext(fs.readFileSync('public/app.js','utf8').split('const h=React')[0],context)
for(const e of events){
 const link=new URL(context.googleCalendar(e))
 assert.equal(link.hostname,'calendar.google.com')
 assert.equal(link.searchParams.get('text'),e.title)
 assert.equal(link.searchParams.get('ctz'),'Asia/Kolkata')
 const day=e.iso.replaceAll('-','')
 const times=e.id===104?['043000','100000']:['083000','103000']
 assert.equal(link.searchParams.get('dates'),times.map(t=>day+'T'+t+'Z').join('/'))
}
console.log('Verified Google Calendar dates for all six events')
