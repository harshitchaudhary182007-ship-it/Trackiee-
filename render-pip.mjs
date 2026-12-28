import {penguin} from './pip.js'
import {loadImage,createCanvas} from '@napi-rs/canvas'
import fs from 'node:fs'
const img=await loadImage(Buffer.from(penguin.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" ')))
let c=createCanvas(600,600)
c.getContext('2d').drawImage(img,0,0)
fs.writeFileSync('tmp/pip.png',c.toBuffer('image/png'))
