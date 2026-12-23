const rad=Math.PI/180
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0)

// Rear camera looks along the device's negative Z axis. W3C intrinsic Z-X'-Y''.
export function direction({alpha,beta,gamma}) {
  if (![alpha,beta,gamma].every(Number.isFinite)) return null
  const a=alpha*rad,b=beta*rad,g=gamma*rad
  return [
    -Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g),
    -Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g),
    -Math.cos(b)*Math.cos(g)
  ]
}
export function center(f) {
  const [x,y,z]=f, h=Math.hypot(x,y)
  if(h<.01) return null
  return {forward:f,right:[y/h,-x/h,0],up:[-x*z/h,-y*z/h,h]}
}
export function project(frame,f,sensitivity=1,aspect=16/9) {
  const k=sensitivity/(Math.max(.05,dot(frame.forward,f))*2*Math.tan(19*rad))
  return {x:.5+k*dot(frame.right,f),y:.5-k*dot(frame.up,f)*aspect}
}

// Invert the projective transform from the screen rectangle to the four optical markers.
export function opticalAim([a,b,c,d],px,py,insetX=.04,insetY=.06) {
  const ex=a.x-b.x+c.x-d.x,ey=a.y-b.y+c.y-d.y
  const ux=b.x-c.x,uy=b.y-c.y,vx=d.x-c.x,vy=d.y-c.y
  const det=ux*vy-uy*vx
  if(Math.abs(det)<1e-6) return null
  const g=(ex*vy-ey*vx)/det, h=(ux*ey-uy*ex)/det
  const m=b.x-a.x+g*(b.x-px), n=d.x-a.x+h*(d.x-px)
  const p=b.y-a.y+g*(b.y-py), q=d.y-a.y+h*(d.y-py)
  const denom=m*q-p*n
  if (Math.abs(denom)<1e-6) return null
  const x=((px-a.x)*q-(py-a.y)*n)/denom, y=((py-a.y)*m-(px-a.x)*p)/denom
  return {x:insetX+x*(1-2*insetX),y:insetY+y*(1-2*insetY)}
}

export function locate({data,width:w,height:h}) {
  const mask=new Uint8Array(w*h), queue=new Int32Array(w*h)
  for(let i=0;i<mask.length;i++) {
    const r=data[i*4],g=data[i*4+1],b=data[i*4+2]
    if(r>130 && b>110 && g<135 && Math.min(r,b)-g>65 && Math.abs(r-b)<105) mask[i]=1
  }
  const hits=[]
  function add(j,end) { if(mask[j]) { mask[j]=0; queue[end++]=j } return end }
  for(let i=0;i<mask.length;i++) {
    if(!mask[i]) continue
    let end=add(i,0),sx=0,sy=0,left=w,top=h,right=0,bottom=0
    for(let k=0;k<end;k++) {
      const j=queue[k], x=j%w, y=Math.floor(j/w)
      sx+=x; sy+=y; left=Math.min(left,x); right=Math.max(right,x)
      top=Math.min(top,y); bottom=Math.max(bottom,y)
      if(x>0) end=add(j-1,end)
      if(x<w-1) end=add(j+1,end)
      end=add(j-w,end); end=add(j+w,end)
    }
    const dx=right-left+1,dy=bottom-top+1
    if(end>=5 && dx/dy>.42 && dx/dy<2.4 && end/(dx*dy)>.48 && Math.max(dx,dy)<Math.min(w,h)*.12)
      hits.push({x:sx/end,y:sy/end,area:end})
  }
  if(hits.length<4) return null
  const four=hits.sort((a,b)=>b.area-a.area).slice(0,4)
  if(four[0].area>four[3].area*5) return null
  const lr=(a,b)=>a.x-b.x
  four.sort((a,b)=>a.y-b.y)
  const [a,b]=four.slice(0,2).sort(lr),[d,c]=four.slice(2).sort(lr)
  if(Math.min(b.x-a.x,c.x-d.x)<w*.15 || Math.min(d.y-a.y,c.y-b.y)<h*.065) return null
  return opticalAim([a,b,c,d],w/2,h/2)
}
