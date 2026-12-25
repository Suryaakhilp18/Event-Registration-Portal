const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const items=require('./calendar')
let file,anchor
const context={Blob,URL:{createObjectURL(blob){file=blob}},setTimeout(){},document:{body:{appendChild(){}},createElement(){return anchor={click(){this.clicked=true},remove(){}}}}}
vm.runInNewContext(fs.readFileSync('public/app.js','utf8').split('const h=React')[0],context)
async function check(){
 for(const sample of [items,items.slice(2,4),items.slice(-1)]){
  context.exportPDF(sample)
  assert.equal(file.type,'application/pdf')
  assert(anchor.clicked&&anchor.download.endsWith('.pdf'))
  const data=await file.text()
  assert(data.startsWith('%PDF-1.4'))
  const offset=Number(data.split('startxref\n')[1].split('\n')[0])
  assert.equal(data.slice(offset,offset+4),'xref')
  data.slice(offset).split('\n').slice(3,9).forEach((row,i)=>assert(data.slice(Number(row.slice(0,10))).startsWith((i+1)+' 0 obj')))
  for(const e of items)assert.equal(data.includes(e.title),sample.includes(e))
  console.log('Verified',anchor.download,sample.length,'events')
 }
}
check()
