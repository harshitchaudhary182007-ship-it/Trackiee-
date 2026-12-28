import {createRequire} from 'node:module'
import {handle} from './worker.js'
import {readFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {Miniflare}=require(require.resolve('miniflare',{paths:[process.cwd(),process.env.APPDATA+'/npm/node_modules/wrangler']}))
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("ok")}}',d1Databases:['DB']})
try{
const db=await mf.getD1Database('DB')
await db.exec(readFileSync('trackiee.sql','utf8').replaceAll('\n',' ').replaceAll(';',';\n').trim())
const codes=Array.from({length:51},()=>randomBytes(16).toString('hex').toUpperCase())
await db.batch(codes.map(c=>db.prepare('INSERT INTO members(code_hash) VALUES(?)').bind(createHash('sha256').update(c).digest('hex'))))
const post=(uid,key,data={})=>handle(db,uid,'/api/'+key,data)
const race=await Promise.all(['a','b'].map(uid=>post(uid,'activate',{code:codes[50]})))
assert.deepEqual(race.map(r=>r.status).sort(),[200,409])
assert.equal((await post('unknown','load')).status,403)
await Promise.all(codes.slice(0,50).map(async(code,i)=>{
 const uid='user'+i
 assert.equal((await post(uid,'activate',{code})).status,200)
 assert.equal((await post(uid,'save',{version:0,size:2,parts:[[0,uid],[1,'photo']]})).status,200)
 assert.equal((await post(uid,'rank',{action:'joinrank',count:50,done:i})).status,200)
 assert.deepEqual((await (await post(uid,'load')).json()).chunks,[uid,'photo'])
}))
const pair=await Promise.all(['a','b'].map(s=>post('user1','save',{version:1,size:2,parts:[[0,s]]})))
assert.deepEqual(pair.map(r=>r.status).sort(),[200,409])
assert.equal((await (await post('user1','load')).json()).chunks[1],'photo')
const result=await (await post('user49','rank',{visible:true,count:50,done:49})).json()
assert.equal(result.me.rank,1);assert.equal(result.total,50)
console.log('Passed 50 concurrent accounts, activation race, isolation, stale write, photo retention and ranking.')
}finally{await mf.dispose()}
