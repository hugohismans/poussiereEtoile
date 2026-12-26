/** Programmes WebGL. Coordonnées en pixels CSS, origine en haut à gauche. */

export const PLEIN = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const COMMUN = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr; uniform float uT;
out vec4 sortie;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float bruit(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*bruit(p); p=p*2.03+vec3(7.1,3.7,1.3); a*=.5; } return s/.9375; }
vec2 pos(){ return vec2(gl_FragCoord.x/uDpr, uRes.y-gl_FragCoord.y/uDpr); }
vec4 finir(vec3 c){ c = 1.-exp(-c); c += (h3(vec3(gl_FragCoord.xy, 1.))-.5)/255.; return vec4(max(c,0.),1.); }
`;

export const ETOILE = `${COMMUN}
uniform vec2 uC; uniform float uR, uLum, uTurb, uCoupe, uForce, uFusion, uGraine, uContr;
uniform vec3 uCol; uniform float uCouches[7]; uniform vec3 uTeintes[7];
void main(){
  vec2 p = pos()-uC; float r = length(p)/uR;
  if (r > 7.) discard;
  float ang = atan(p.y,p.x);
  vec2 d = p/max(length(p),1e-3);
  float w = uTurb*(fbm(vec3(d*1.6, uT*.09+uGraine))-.5)*.16;
  float rr = r/(1.+w);
  vec3 c = vec3(0.);
  float bord = 1.-smoothstep(1.-1.6/uR, 1.+1.6/uR, rr);
  if (bord > 0.) {
    float q = min(rr,.9999), z = sqrt(1.-q*q);
    vec3 n = vec3(d*q, z);
    float a = uT*.045; n = vec3(n.x*cos(a)+n.z*sin(a), n.y, -n.x*sin(a)+n.z*cos(a));
    float fr = mix(10., 3.2, uTurb);
    float g = fbm(n*fr+vec3(uGraine,0.,uT*.07));
    float g2 = fbm(n*fr*.35-vec3(0.,uT*.03,uGraine));
    float v = mix(1., mix(.62,1.35,smoothstep(.15,.85,g))*mix(.78,1.2,g2), uContr);
    vec3 s = uCol*v*(.42+1.25*pow(z,.6))*1.3;
    s *= mix(vec3(1.02), mix(vec3(1.,.66,.4), vec3(1.05,1.,.95), smoothstep(.28,.62,g*.6+g2*.4)), uContr);
    float ouv = uCoupe;
    float da = abs(ang);
    float dansCoupe = uCoupe > .01 ? (1.-smoothstep(ouv-.012/max(rr,.05), ouv+.012/max(rr,.05), da)) : 0.;
    float coeur = 1.; for(int i=6;i>0;i--) if(uCouches[i]>.02){ coeur = uCouches[i]; break; }
    float dansCoeur = uCoupe > .01 && coeur < .97 ? (1.-smoothstep(coeur-.012,coeur+.012,rr))*smoothstep(0.,.4,uCoupe) : 0.;
    float m = max(dansCoupe, dansCoeur);
    s *= 1.-.55*(1.-m)*smoothstep(ouv+.55, ouv, da)*step(.01,uCoupe);
    if (m > 0.) {
      float ond = (fbm(vec3(d*2.6, uT*.12+4.))-.5)*.05;
      float x = rr*(1.+ond);
      vec3 k = uTeintes[0]; float feu = 0.;
      for(int i=1;i<7;i++){
        float ri = uCouches[i]; if (ri<.02) continue;
        k = mix(k, uTeintes[i], 1.-smoothstep(ri-.008,ri+.008,x));
        feu += exp(-abs(x-ri)*38.)*.6;
      }
      float grain = fbm(vec3(p/uR*7., uT*.1));
      k *= .55+.8*grain;
      k += vec3(1.,.72,.42)*feu*uFusion*(.6+.7*grain);
      k += vec3(1.,.9,.72)*exp(-rr/max(coeur,.12)*2.3)*1.5*uFusion;
      k += vec3(1.,.5,.2)*exp(-rr*3.2)*.4*uFusion;
      k *= 1.+.18*smoothstep(ouv, ouv*.2, da);
      k *= mix(1., .78, smoothstep(.9,1.,rr));
      s = mix(s, k*1.25, m);
    }
    c += s*bord;
  }
  float e = max(r-1.,0.);
  float rayons = .8+.4*fbm(vec3(d*3., uT*.06+uGraine));
  float halo = uLum*(.55*exp(-e*3.4)+.16/(1.+e*e*7.))*rayons*smoothstep(7.,2.5,r);
  c += uCol*halo*(1.-bord*.85);
  sortie = finir(c*uForce);
}`;

export const NUAGE = `${COMMUN}
uniform vec2 uC; uniform float uR, uForce, uForme, uGraine, uAge; uniform vec3 uA, uB, uD;
void main(){
  vec2 q = (pos()-uC)/uR; float r0 = length(q);
  if (r0 > 1.75) discard;
  vec2 dec = vec2(uGraine*17.31, uGraine*9.17);
  vec2 g = vec2(fbm(vec3(q*2.1+dec,uGraine)), fbm(vec3(q*2.1+dec.yx+9.,uGraine+3.)))-.5;
  vec2 k = q*(1.+.34*g.x)+g*.2*mix(1.,.6,uForme);
  float r = length(k)*mix(1.,.94+.1*sin(atan(k.y,k.x)*2.+uGraine),uForme);
  float n = fbm(vec3(k*mix(2.6,1.8,uForme)+dec, uGraine+uAge*.5));
  float n2 = fbm(vec3(k*6.5+n*2.2+dec, uGraine*2.+uAge*.3));
  float fil = pow(1.-abs(2.*n2-1.), 3.2);
  float coque = exp(-pow((r-.78)/mix(.24,.16,uForme),2.));
  float dedans = exp(-r*r*2.6);
  float dens = coque*(.22+1.35*fil*n*1.6)+dedans*mix(.28,.42,uForme)*(.35+n);
  vec3 c = mix(uD, uA, smoothstep(.12,.62,r+(n-.5)*.5));
  c = mix(c, uB, smoothstep(.62,1.02,r+(n-.5)*.6));
  dens *= smoothstep(1.7,1.0,r0);
  sortie = finir(c*dens*uForce*1.5);
}`;

export const VOILE = `${COMMUN}
uniform vec3 uA, uB; uniform float uForce, uEchelle, uContraste, uFoyer; uniform vec2 uC;
void main(){
  vec2 p = pos(); float m = max(uRes.x,uRes.y);
  vec2 q = (p-uC)/m*uEchelle+vec2(3.7,8.3);
  float a = fbm(vec3(q, uT*.05));
  float n = fbm(vec3(q*1.7+a*1.8, uT*.04+5.));
  float v = mix(1., pow(clamp(n*1.5-.15,0.,1.5), 3.)*1.6, uContraste);
  float l = length(p-uC)/m;
  v = mix(v, (v+.16)*exp(-l*l*14.), uFoyer);
  sortie = finir(mix(uA,uB,clamp(a*1.6-.3,0.,1.))*v*uForce);
}`;

export const POINTS_V = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in float s; layout(location=2) in vec4 c; layout(location=3) in float f;
uniform vec2 uRes; uniform float uDpr; out vec4 vc; out float vf;
void main(){ vc=c; vf=f; gl_Position=vec4(p.x/uRes.x*2.-1., 1.-p.y/uRes.y*2., 0.,1.); gl_PointSize=max(s*uDpr,1.); }`;

/** Forme 0 : grain lumineux doux. Forme 1 : anneau fin. Forme 2 : bille nette. */
export const POINTS_F = `#version 300 es
precision mediump float; in vec4 vc; in float vf; out vec4 sortie;
void main(){
  float d = length(gl_PointCoord-.5)*2.; if (d>1.) discard;
  float a;
  if (vf < .5) a = exp(-d*d*9.)+.28*pow(1.-d,2.);
  else if (vf < 1.5) a = exp(-pow((d-.86)/.05,2.))+.12*smoothstep(0.,.86,d)*step(d,.86);
  else { float z = sqrt(max(1.-d*d*1.35,0.)); a = (.3+.7*z)*(1.-smoothstep(.8,.87,d))+.18*pow(1.-d,1.5); }
  sortie = vec4(vc.rgb*vc.a*a, 1.);
}`;
