#version 120
uniform sampler2D scene;
uniform sampler2D depthMap;
uniform vec2 resolution;
uniform vec2 target;
uniform vec4 projection;
uniform float radius;
uniform float power;
uniform float reach;
uniform float fine;
varying vec2 uv;

const vec3 LUMA=vec3(0.2126,0.7152,0.0722);
const vec3 WARM=vec3(1.0,0.87,0.63);
const vec3 LAMP=vec3(0.13,-0.21,-0.07);

float depthAt(vec2 pos) {
    float z=texture2D(depthMap,pos).r*2.0-1.0;
    return projection.w/min(-0.00001,z+projection.z);
}
vec3 viewPosition(vec2 pos) {
    float d=depthAt(pos);
    return vec3((pos*2.0-1.0)*d/projection.xy,-d);
}
float facing(vec3 pos) {
    vec2 px=1.0/resolution;
    vec3 right=viewPosition(uv+vec2(px.x,0.0))-pos,left=pos-viewPosition(uv-vec2(px.x,0.0));
    vec3 above=viewPosition(uv+vec2(0.0,px.y))-pos,below=pos-viewPosition(uv-vec2(0.0,px.y));
    vec3 normal=cross(abs(right.z)<abs(left.z)?right:left,abs(above.z)<abs(below.z)?above:below);
    float size=length(normal);
    if(size<1e-9) return 1.0;
    return clamp(dot(normal/size,normalize(LAMP-pos)),0.0,1.0);
}
float shadow(vec3 pos) {
    float visibility=1.0;
    for(int i=1;i<=9;i++) {
        vec3 test=mix(pos,LAMP,float(i)/10.0);
        vec2 p=0.5+0.5*test.xy*projection.xy/(-test.z);
        float delta=-test.z-depthAt(p);
        float occ=smoothstep(0.035,0.13,delta)*(1.0-smoothstep(0.7,1.9,delta));
        visibility=min(visibility,1.0-0.8*occ);
    }
    return visibility;
}
float ambient() {
    float sum=0.0;
    for(int i=0;i<12;i++) {
        float angle=float(i)*2.39996,far=0.035*sqrt((float(i)+0.5)/12.0);
        sum+=dot(texture2D(scene,uv+vec2(cos(angle)*resolution.y/resolution.x,sin(angle))*far).rgb,LUMA);
    }
    return sum/12.0;
}
vec3 develop(vec3 light) {
    return light/(1.0+light*0.62)*1.18;
}
void main() {
    float r=length((uv-target)*resolution/resolution.y)/radius;
    if(r>1.34 || texture2D(depthMap,uv).r>0.999995) discard;
    vec3 pos=viewPosition(uv);
    float far=length(pos);
    if(far>reach) discard;
    vec3 rgb=texture2D(scene,uv).rgb;
    float around=ambient();
    rgb=mix(vec3(dot(rgb,LUMA)),rgb,max(fine,smoothstep(0.012,0.07,around)));
    float level=clamp(around/0.42,mix(0.10,0.055,fine),1.0);
    float beam=0.95*exp(-r*r*2.6)+0.62*(1.0-smoothstep(0.76,1.04,r))+0.05*(1.0-smoothstep(0.70,1.34,r));
    float fade=(1.0-smoothstep(reach*0.7,reach,far))/(1.0+far*far/(reach*reach*0.3));
    float amount=power*2.3*beam*fade*(0.25+0.75*facing(pos))*shadow(pos);
    vec3 surface=rgb/level;
    vec3 color=rgb+develop(surface*(level+amount*WARM))-develop(surface*level);
    color+=WARM*power*0.012*beam;
    gl_FragColor=vec4(min(color,1.0),1.0);
}
