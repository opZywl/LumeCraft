import {test} from 'node:test'
import assert from 'node:assert/strict'
import {direction,project,center,opticalAim,locate} from '../web/aim.mjs'

const vector=(alpha,beta=90,gamma=0)=>direction({alpha,beta,gamma})
const near=(actual,wanted)=>assert.ok(Math.abs(actual-wanted)<.001,actual+' != '+wanted)
test('calibração, sentido, transição de 0° e sensibilidade',()=>{
  const start=center(vector(2))
  assert.deepEqual(project(start,vector(2)),{x:.5,y:.5})
  const right=project(start,vector(354))
  assert.ok(right.x>.5 && right.x<1)
  assert.ok(project(start,vector(12)).x<.5)
  assert.ok(project(start,vector(2,95)).y<.5)
  assert.ok(project(start,vector(2,84)).y>.5)
  near(project(start,vector(354),2).x-.5,2*(right.x-.5))
  assert.equal(vector(null),null)
  assert.equal(center([0,0,-1]),null)
})
test('dar meia-volta com o celular não faz a luz atravessar a tela',()=>{
  const start=center(vector(0)),limit=v=>Math.max(-.5,Math.min(1.5,v))
  for(const beta of [80,87,90,91,96]) {
    let light={x:-.5,y:.5}
    for(let alpha=100;alpha<=260;alpha++) {
      const {x,y}=project(start,vector(alpha,beta))
      light={x:light.x+(limit(x)-light.x)*.53,y:light.y+(limit(y)-light.y)*.53}
      assert.ok(light.x<0 || light.x>1 || light.y<0 || light.y>1,alpha+' graus com '+beta+' de altura deu '+JSON.stringify(light))
    }
  }
  assert.ok(project(start,vector(80)).x<0 && project(start,vector(280)).x>1)
})
test('perspectiva e quadrilátero degenerado',()=>{
  const quad=[{x:20,y:20},{x:100,y:20},{x:110,y:100},{x:10,y:100}]
  const result=opticalAim(quad,60,20+80*4/9)
  near(result.x,.5);near(result.y,.5)
  assert.equal(opticalAim(Array(4).fill({x:10,y:10}),4,4),null)
})
test('detecção por câmera exige quatro marcas e aceita ruído',()=>{
  const frame={width:320,height:180,data:new Uint8ClampedArray(320*180*4)}
  function marker(cx,cy) {
    for(let y=cy-3;y<=cy+3;y++)for(let x=cx-3;x<=cx+3;x++) frame.data.set([228,35,215,255],4*(320*y+x))
  }
  marker(55,33); marker(265,33); marker(55,147)
  assert.equal(locate(frame),null)
  marker(265,147);frame.data.set([255,0,255,255],12000)
  const pos=locate(frame)
  near(pos.x,.5);near(pos.y,.5)
})
const target={x:.3,y:.5}
function photo({aspect=16/9,roll=0,mark=[128,0,118],room=[20,20,20]}) {
  const width=360,height=640,wide=240,tall=wide/aspect
  const data=new Uint8ClampedArray(width*height*4)
  for(let i=0;i<data.length;i+=4) data.set([...room,255],i)
  const cos=Math.cos(roll*Math.PI/180),sin=Math.sin(roll*Math.PI/180)
  for(const u of [.04,.96]) for(const v of [.06,.94]) {
    const dx=(u-target.x)*wide,dy=(v-target.y)*tall
    const cx=Math.round(width/2+dx*cos-dy*sin),cy=Math.round(height/2+dx*sin+dy*cos)
    for(let y=cy-2;y<=cy+2;y++) for(let x=cx-2;x<=cx+2;x++)
      if(x>=0 && x<width && y>=0 && y<height) data.set([...mark,255],4*(width*y+x))
  }
  return {width,height,data}
}
const hit=pos=>pos && Math.abs(pos.x-target.x)<.02 && Math.abs(pos.y-target.y)<.04
test('a câmera acerta a mira com o celular inclinado, em qualquer proporção de tela',()=>{
  for(const aspect of [4/3,16/9,21/9,32/9]) for(let roll=-42;roll<=42;roll+=3) {
    const pos=locate(photo({aspect,roll}))
    assert.ok(hit(pos),aspect.toFixed(2)+' a '+roll+' graus deu '+JSON.stringify(pos))
  }
})
test('a câmera acha as marcas em foto escura ou estourada e ignora cores comuns',()=>{
  for(const mark of [[64,0,58],[128,0,118],[180,40,210],[255,57,255],[254,127,255]])
    assert.ok(hit(locate(photo({mark}))),mark.join())
  for(const mark of [[224,172,140],[240,170,190],[190,160,215],[255,0,0],[180,20,10],[255,235,255]])
    assert.equal(locate(photo({mark,room:mark.map(v=>v>>2)})),null,mark.join())
})
