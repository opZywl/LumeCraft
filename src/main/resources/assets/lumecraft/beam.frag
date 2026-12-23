#version 120
uniform sampler2D scene;
uniform sampler2D depthMap;
uniform vec2 resolution;
uniform vec2 target;
uniform vec4 projection;
uniform float radius;
uniform float power;
uniform float reach;
uniform int marks;
varying vec2 uv;

float depthAt(vec2 pos) {
    float z = texture2D(depthMap,pos).r*2.0-1.0;
    return projection.w / min(-0.00001,z+projection.z);
}
vec3 viewPosition(vec2 pos) {
    float d=depthAt(pos);
    return vec3((pos*2.0-1.0)*d/projection.xy,-d);
}
// March a short ray toward the light, displaced slightly below the eye.
float shadow(vec3 pos) {
    vec3 lamp=vec3(0.13,-0.21,-0.07);
    float visibility=1.0;
    for(int i=1;i<=9;i++) {
        float t=float(i)/10.0;
        vec3 test=mix(pos,lamp,t);
        vec2 p=0.5+0.5*test.xy*projection.xy/(-test.z);
        float delta=-test.z-depthAt(p);
        float occ=smoothstep(0.035,0.13,delta)*(1.0-smoothstep(0.7,1.9,delta));
        visibility=min(visibility,1.0-0.62*occ);
    }
    return visibility;
}
void main() {
    vec2 corner=abs(min(uv,1.0-uv)-vec2(0.04,0.06))*resolution/resolution.y;
    if(marks==1 && max(corner.x,corner.y)<0.028) {
        gl_FragColor=max(corner.x,corner.y)<0.020 ? vec4(1.0,0.0,0.93,1.0) : vec4(0.0,0.0,0.0,1.0);
        return;
    }
    vec2 p=(uv-target)*resolution/resolution.y/radius;
    float r=length(p);
    if(power<=0.0 || r>1.34 || texture2D(depthMap,uv).r>0.999995) discard;
    vec3 pos=viewPosition(uv);
    float distanceToSurface=length(pos);
    if(distanceToSurface>reach) discard;
    vec3 rgb=texture2D(scene,uv).rgb;
    float center=1.0-smoothstep(0.14,0.93,r);
    float rim=1.0-smoothstep(0.77,1.04,r);
    float spill=1.0-smoothstep(0.74,1.34,r);
    float beam=0.30*center+0.60*rim+0.10*spill;
    float fade=(1.0-smoothstep(reach*0.48,reach,distanceToSurface));
    float amount=power*beam*fade*shadow(pos);
    // Recover low-light texture contrast, preserving bright areas and the original black level.
    vec3 textureColor=pow(max(rgb,vec3(0.0)),vec3(0.70));
    vec3 light=vec3(1.0,0.921,0.751)*(textureColor*2.15+0.095);
    vec3 color=rgb+(1.0-rgb)*(1.0-exp(-light*amount));
    gl_FragColor=vec4(color,1.0);
}
