// Original pixel landscape for calibration. No game resources or screenshots.
export function cavern(){
  const canvas=document.createElement('canvas'), w=320,h=180
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  let seed=4896
  const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  const int=n=>Math.floor(rand()*n)
  const pick=a=>a[int(a.length)]
  const box=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),a,b)}
  function glow(x,y,r,from,to='#0e152300') {
    const grad=c.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,from);grad.addColorStop(1,to);box(x-r,y-r,r*2,r*2,grad)
  }
  const stone=['#0a0c19','#101326','#171c35','#232b48','#30405c','#46637b','#66919e']
  const grad=c.createLinearGradient(0,0,0,144)
  grad.addColorStop(0,'#122141');grad.addColorStop(.52,'#44759d');grad.addColorStop(1,'#86d9d4')
  box(0,0,w,h,grad)
  glow(166,83,56,'#c4f7ddaa')
  function pillar(x,base,r,len,up,col) {
    for(let k=0;k<len;k+=4){
      const size=Math.ceil(r*Math.pow(1-k/len,1.6))
      box(x-size,base+(up?-k:k),size*2,4,col)
    }
  }
  for(let n=0;n<55;n++) pillar(int(w),0,int(22)+6,int(50)+20,false,'#2e5274')
  for(let n=0;n<40;n++) pillar(int(w),133,6+int(19),int(42)+12,true,'#3a6b82')
  for(const x of [19,53,89,120,193,220,271,304]){
    const col=x<150?'#254460':'#284663'
    box(x,0,10,140,col);pillar(x+5,0,29,78,false,col);pillar(x+4,132,27,64,true,col)
  }
  // Old stone bridge beyond the pool
  box(95,103,111,4,'#284559')
  for(let x=100;x<213;x+=22){
    box(x,106,4,29,'#2b4c60');box(x-2,106,8,7,'#2b4c60');box(x-5,106,14,3,'#2b4c60')
    if(x%4===0)box(x,100,2,3,'#41697a')
  }
  for(let n=0;n<24;n++) pillar(78+int(168),142,6+int(15),int(26)+9,true,'#1c354d')
  function ledge(x,y,bw,bh,s,moss=false) {
    box(x,y,bw,bh,stone[s])
    const side=x<155
    for(let j=0;j<bh;j+=7) {
      for(let i=0;i<bw;) {
        const a=Math.min(bw-i,5+int(13))
        const tone=Math.max(0,s+(rand()<.34?-1:0))
        box(x+i,y+j,a,Math.min(7,bh-j),stone[tone])
        if(rand()>.42)box(x+i+int(3),y+j,Math.max(2,a-4),2,'#b6e0ff0c')
        if(rand()>.35)box(x+i+int(a),y+j+int(6),2,1,'#09081747')
        i+=a
      }
    }
    box(x+(side?bw-3:0),y,3,bh,stone[Math.min(6,s+1)])
    box(x,y,bw,2,stone[Math.min(6,s+2)])
    if(moss) {
      for(let i=0;i<bw;i+=2) {
        const y0=y-int(3)
        box(x+i,y0,2,2+int(5),pick(['#1e4c4c','#174044','#26565a']))
        if(rand()>.5)box(x+i,y0-1,2,2,pick(['#4ca688','#6aafa4','#236874']))
      }
    }
  }
  for(let i=0;i<8;i++) {
    ledge(0,40+i*13,58+i*10+int(13),28,2+i%2,true)
    const x=246-i*7+int(11);ledge(x,28+i*15,320-x,27,2+i%2,true)
  }
  // Blue mineral falls
  for(const [x,y,b] of [[105,67,9],[113,76,4],[212,87,6]]) {
    box(x,y,b,55,'#317594')
    for(let j=0;j<b;j++){
      box(x+j,y,1,140-y,pick(['#328499','#6db7c1','#417f9b','#5aacb9']))
      for(let z=0;z<5;z++)box(x+j,y+int(133-y),1,2+int(11),'#b9fff669')
    }
    ledge(x-4,y-4,b+7,6,3,true)
    glow(x,123,27,'#4cfee340')
  }
  for(let j=0;j<45;j++){
    const x=int(w)
    const depth=16+Math.floor(Math.abs(x-160)/5)+int(10)
    pillar(x,0,9+int(13),depth+int(23),false,'#18273e')
  }
  // Water, reflections and small ripples
  const ocean=c.createLinearGradient(0,136,0,180)
  ocean.addColorStop(0,'#317080');ocean.addColorStop(1,'#101c39');box(0,136,w,48,ocean)
  for(let i=0;i<330;i++){
    const x=int(200)+53,y=136+int(43)
    box(x,y,int(10)+1,1,pick(['#11193550','#96dccc43','#19284698']))
  }
  for(let i=0;i<50;i++)box(104+int(20)-10,136+int(27),int(11),1,'#75ddda55')
  for(let i=0;i<8;i++) {
    const x=234+i*10-int(10)
    ledge(x,86+i*10,320-x,22,2,i%2===0)
    ledge(0,80+i*10,83-i*4+int(14),21,2,i%3===0)
  }
  // Foreground cave lip, hanging roots and mineral clusters
  for(let x=0;x<320;x+=10){
    const len=Math.ceil(Math.abs(x-156)/15)*4+int(14)
    ledge(x,0,12,len,1)
    if(rand()>.4) pillar(x+6,len-4,6,8+int(22),false,stone[1])
    if(rand()>.5)for(let k=0,n=int(39)+7;k<n;k+=2){
      box(x+4,len+k,1,2,'#19434a')
      if(rand()>.47)box(x+3+int(3),len+k,2,3,pick(['#174149','#286967','#255556']))
    }
  }
  function crystal(x,y,n,colors) {
    glow(x,y-5,22,colors[1]+'44')
    for(let k=0;k<n;k++){
      const dx=x+int(19)-9,b=2+int(4),len=4+int(13)
      for(let j=0;j<len;j++){
        const u=dx+Math.round((dx-x)*j/28),size=Math.max(1,Math.min(b,len-j))
        box(u,y-j,size,1,colors[0]);box(u,y-j,Math.ceil(size/2),1,colors[1])
        if(j>len-4)box(u,y-j,1,1,colors[2])
      }
    }
  }
  const ice=['#197f91','#55d6c2','#b7faf0'], gold=['#b35329','#ec9438','#ffdf77']
  crystal(66,118,7,ice);crystal(244,103,5,gold)
  for(const [x,y,b] of [[0,55,32],[0,92,45],[0,121,77],[0,136,57],[0,154,86],[0,167,110],[0,176,132],[285,54,35],[277,84,45],[250,106,75],[231,129,89],[207,139,113],[182,151,142],[166,162,154],[135,174,185]]) ledge(x,y,b,40,1,y>100)
  crystal(202,150,8,gold);crystal(268,106,7,ice)
  for(const [x,y] of [[92,99],[224,79],[71,151],[175,158],[247,127],[124,124]]) {
    glow(x,y,11,'#ffb3375e');box(x,y,2,2,'#ffce67')
  }
  for(let i=0;i<95;i++)box(int(w),int(h),1,1,pick(['#ffeab4a8','#71cdff8c','#84f3c563']))
  for(let x=0;x<320;x+=4) {
    const len=Math.max(0,Math.round((Math.abs(x-160)-95)*.32)+int(5))
    if(len>0)box(x,180-len,4,len,'#080c17')
  }
  return canvas
}
