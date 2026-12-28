// Record a simulated customer session in an isolated browser context.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
const daily=process.argv.includes('--today')
const path=daily?'tmp/daily-demo':'tmp/pip-demo'
fs.mkdirSync(path,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const fps=30,seconds=daily?10:8
try{
const p=await b.newPage({viewport:{width:1280,height:876}})
p.on('pageerror',err=>console.error(err))
if(daily)await p.clock.setFixedTime(new Date("2027-05-22T09:30:00"))
await p.goto(pathToFileURL('Trackiee.html').href)
await p.locator('.habit').first().click()
await p.evaluate(daily=>{
const v=JSON.parse(localStorage.getItem('trackiee-v1'))
v.name='Mia'
if(daily){
 const row=v.days['2027-05-22']
 row.done=[]
 row.tasks=[{name:'Pick up library books'},{name:'Book a pottery class'}]
}
v.goals=['Read 12 books','Walk 100 km','Meditate daily'].map((name,j)=>({name,target:[12,100,30][j],art:[2,0,3][j],step:[1,5,1][j],unit:['books','km','days'][j],amount:0,history:{}}))
localStorage.setItem('trackiee-v1',JSON.stringify(v))
},daily)
await p.reload()
await p.evaluate(({seconds,daily})=>{
 window.frameTime=0
 const offline=new OfflineAudioContext(1,48000*seconds,48000)
 window.AudioContext=class{
 constructor(){
 return new Proxy(offline,{get(t,k){if(k==='currentTime')return window.frameTime/1000;if(k==='state')return 'running';const v=t[k];return typeof v==='function'?v.bind(t):v}})
 }}
 window.recordAudio=async()=>{const rendered=await offline.startRendering();const data=new Uint8Array(rendered.getChannelData(0).buffer);let str='';for(let j=0;j<data.length;j+=8192)str+=String.fromCharCode(...data.subarray(j,j+8192));return btoa(str)}
 const callbacks=new Map(),starts=new WeakMap()
 let next=1
 window.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next}
 window.cancelAnimationFrame=id=>callbacks.delete(id)
 if(!daily)document.querySelector('[data-act="nav2"]').click()
 window.seekDemo=(n,ms)=>{
 window.frameTime=ms
 if(daily){
 const id=['tick0','taskcheck0','tick1','tick2','taskcheck1','tick3'][(n-24)/40]
 if(id)document.querySelector('[data-act="'+id+'"]').click()
 }else if(n===24||n===88||n===152){
 const j=(n-24)/64
 const selector='[data-act="finishgoal'+j+'"]'
 document.querySelector(selector).click()
 const btn=document.querySelector(selector)
 btn.blur()
 btn.animate([{transform:'scale(.8)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],{duration:300})
 }
 for(const [id,fn] of [...callbacks]){callbacks.delete(id);fn(ms)}
 for(const a of document.getAnimations()){
 if(!starts.has(a)){starts.set(a,ms);a.pause()}
 a.currentTime=ms-starts.get(a)
 const elapsed=a.effect.getComputedTiming()
 if(a.currentTime>=elapsed.endTime && a.effect.target.classList.contains('spark'))a.effect.target.remove()
 }
 }
},{seconds,daily})
await p.waitForTimeout(300)
for(let n=0;n<fps*seconds;n++){
 await p.evaluate(([n,t])=>window.seekDemo(n,t),[n,n*1000/fps])
 await p.screenshot({path:path+'/'+n+'.jpg',type:'jpeg',quality:94})
}
fs.writeFileSync(path+'/sfx.raw',Buffer.from(await p.evaluate(()=>window.recordAudio()),'base64'))
}finally{await b.close()}
const r=spawnSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',path+'/%d.jpg','-f','f32le','-ar','48000','-ac','1','-i',path+'/sfx.raw','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-af','volume=2','-movflags','+faststart',daily?'Today-Climb.mp4':'Pip-Climb.mp4'],{stdio:'inherit'})
if(r.status!==0)throw new Error('Encoding failed')
console.log('Climb demo saved')

