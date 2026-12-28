import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:860}})
const errors=[]
p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
p.setDefaultTimeout(6200)
const act=a=>p.locator('[data-act="'+a+'"]').first().click()
const shot=async name=>{await p.screenshot({path:'tmp/pdfs/'+name+'.png'})}
const progress=()=>p.locator('.climbSummary h1').innerText()
const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('trackiee-v1')))
await p.clock.setFixedTime(new Date('2028-08-22T09:30:00'))
await p.goto(pathToFileURL('Trackiee.html').href)
await act('nav2')
await p.waitForSelector('.walker')
await shot('empty')
await act('preview')
await p.waitForSelector('.atPeak')
assert.equal((await read()).goals.length,0)
await shot('peak')
await act('starter0')
await p.click('dialog .primary')
await p.evaluate(()=>{for(let i=0;i<3;i++)document.querySelector('[data-act=goalsplus0]').click();for(let i=0;i<2;i++)document.querySelector('[data-act=goalsminus0]').click()})
assert.equal(await progress(),'8%')
await act('finishgoal0')
await p.waitForSelector('.atPeak')
assert.equal(await progress(),'100%')
await act('finishgoal0')
assert.equal(await progress(),'8%')
await act('goals0')
await p.fill('[name=amount]','6')
await p.click('dialog .primary')
assert.equal(await progress(),'50%')
await p.waitForSelector('.snowScene:not(.hiking)')
await shot('mid');await act('nav3');await act('yrmode3');await p.waitForSelector('.yr-goal');await act('history0');assert.match(await p.locator('.readout').innerText(),/6 books/);await act('nav2')
await p.evaluate(()=>{
const v=JSON.parse(localStorage.getItem('trackiee-v1'))
v.goals=['Read 12 books','Walk 100 km','Meditate daily'].map((name,j)=>({name,target:[12,100,30][j],unit:['books','km','days'][j],art:[2,0,3][j],step:[1,5,1][j],due:'2028-09-30',amount:[8,55,12][j],history:{'2028-07-11':2,'2028-08-22':[8,55,12][j]}}))
for(let d=new Date(2028,0,1);d<=new Date();d.setDate(d.getDate()+1)){
const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const n=Math.abs(Math.sin(d.getTime()/1e9)*978.5)
if(n%13>1)v.days[k]={mood:Math.floor(n%5),focus:[0,15,25,45,60][Math.floor(n%5)],tasks:[],done:[0,1,2,3].slice(0,Math.floor(n%5)),water:5}
}
v.motion=false;v.sound=false
localStorage.setItem('trackiee-v1',JSON.stringify(v))
})
await p.reload();await act('nav2')
await shot('climb')
await act('nav3');await act('yrmode0');await p.screenshot({path:'tmp/pdfs/year.png',fullPage:true})
assert.equal(await p.locator('.yr-spot').count(),366)
await act('yrmode1')
await act('yrmark0229')
await p.waitForSelector('[data-act=dot2028-02-29]')
await act('dot2028-02-29')
assert.match(await p.locator('.date').innerText(),/February 29/)
await act('nav0');await act('nav3')
await act('yrmode0')
for(const width of [390,320,768,820,960,1110]){
 await p.setViewportSize({width,height:844})
 for(const id of [2,3]){
 await act('nav'+id)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+id+' '+width)
 if(width===390)await shot(id===2?'climbMobile':'yearMobile')
 }
}
await p.setViewportSize({width:390,height:844})
await act('yrmonth2')
await act('yrday29')
await shot('monthMobile')
await act('yrmode2')
await act('nav2')
await act('goalsplus2')
await p.waitForSelector('.snowScene:not(.hiking)')
assert.equal((await read()).goals[2].amount,13)
assert.deepEqual(errors,[])
console.log('Climb and dot tests passed.')
}finally{await b.close()}

