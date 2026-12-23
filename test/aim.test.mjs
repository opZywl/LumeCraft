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
