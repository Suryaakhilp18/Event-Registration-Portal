const express=require('express')
const {events,handle,database}=require('../server')
const app=express()
let ready
app.disable('x-powered-by')
app.use(async (req,res)=>{
 const route=req.query.route
 res.setHeader('Cache-Control','no-store')
 if(typeof route!=='string'||!/^([a-z]+)(\/[a-f0-9-]+)?$/.test(route))return res.status(404).json('Unknown route')
 if(!process.env.MONGODB_URI||!process.env.ADMIN_PASSWORD){
  if(route==='events'&&req.method==='GET')return res.json({events,admin:false,preview:true})
  return res.status(503).json('Shared registrations are not configured.')
 }
 try{
  if(!ready)ready=database().catch(err=>{ready=null;throw err})
  await ready
  req.url='/api/'+route
  await handle(req,res)
 }catch{return res.status(503).json('Database unavailable. Please retry later.')}
})
module.exports=app
