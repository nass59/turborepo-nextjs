import "./main.css";
import { $, clamp, ease, ISLANDS, loop, still } from "../shared/shared.js";

// The whole picture, cabin wall included, is one fragment shader.
const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 size, eye, win, half_; uniform float time, shut, hour, slide, wide; uniform int kind;

float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float n3(vec3 p){ float z=floor(p.z), f=fract(p.z); f=f*f*(3.-2.*f); return mix(n2(p.xy+z*37.),n2(p.xy+(z+1.)*37.),f); }
float puff(vec3 p){ return n3(p)*.55+n3(p*2.1)*.28+n3(p*4.3)*.14; }
float hump(vec2 p, vec2 c, float w){ p-=c; return exp(-dot(p,p)/(w*w)); }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }

// Height of the land, km. Each island has its own shape.
float land(vec2 p){
	float rough=fbm(p*2.6+float(kind)*7.)-.5;
	vec2 r=vec2(1.7,1.1); float top=0.;
	if(kind==0){ top=.5*hump(p,vec2(-.5,.25),.75)+.2*hump(p,vec2(.7,.1),.5); }
	if(kind==1){ r=vec2(2.5,.42); top=.015; }
	if(kind==2){ r=vec2(1.55,1.3); float d=length(p-vec2(0,.15)); top=d<.2?.86-(.2-d)*.9:.86*exp(-(d-.2)*1.45)-.1; }
	if(kind==3){ r=vec2(.75,.5); top=.14*hump(p,vec2(.1,.05),.35); }
	if(kind==4){ r=vec2(1.8,1.1); top=.5*hump(p,vec2(-.8,.2),.5)+.62*hump(p,vec2(.3,.3),.5)+.34*hump(p,vec2(1.,-.1),.4); }
	if(kind==5){ r=vec2(.62,.5); top=.28*hump(p,vec2(0,.05),.3); }
	float d=length(p/r)+rough*.55;
	float beach=(1.-d)*.12;
	float inland=smoothstep(.95,.55,d);
	float y=min(beach,.035)+inland*(top*(1.+rough*.4)+max(top,.03)*rough*.5);
	if(kind==5){ float reef=abs(length(p*vec2(1.,1.25))-1.35+rough*.3); y=max(y,-.006-reef*.16); }
	return max(y,-.4);
}
vec3 SUN,SUNC,TOP,LOW,DEEP; float NIGHT;
vec3 sky(vec3 d){
	float up=max(d.y,0.);
	vec3 c=mix(LOW,TOP,pow(up,.42));
	float s=max(dot(d,SUN),0.);
	c+=SUNC*(pow(s,900.)*4.+pow(s,60.)*.35+pow(s,6.)*.16);
	c=mix(c,mix(LOW,vec3(1),.35)+SUNC*.12,smoothstep(.5,.8,fbm(d.xz/(up+.12)*.8+time*.004))*.4*(1.-NIGHT*.8));
	if(NIGHT>.01){ vec2 g=d.xy/d.z*95.; float st=step(.988,h1(floor(g)))*smoothstep(.35,.05,length(fract(g)-.5)); c+=st*NIGHT*smoothstep(.02,.25,up); }
	return c;
}
void hours(){
	// 0 morning, 1 late afternoon, 2 night, then round again.
	float a=mod(hour,3.);
	vec3 w=vec3(max(1.-a,max(a-2.,0.)),1.-abs(a-1.),1.-abs(a-2.)); w=max(w,0.);
	SUN=normalize(w.x*vec3(-.45,.62,.35)+w.y*vec3(.3,.13,.9)+w.z*vec3(-.28,.4,.85));
	SUNC=w.x*vec3(1.,.93,.8)+w.y*vec3(1.35,.62,.28)+w.z*vec3(.32,.42,.7);
	TOP=w.x*vec3(.13,.38,.74)+w.y*vec3(.27,.28,.52)+w.z*vec3(.008,.018,.06);
	LOW=w.x*vec3(.72,.87,.95)+w.y*vec3(1.,.58,.34)+w.z*vec3(.05,.085,.2);
	DEEP=w.x*vec3(.01,.19,.33)+w.y*vec3(.07,.13,.23)+w.z*vec3(.004,.013,.04);
	NIGHT=w.z;
}
vec3 outside(vec2 p){
	vec3 ro=vec3(eye.x*.25,1.55+eye.y*.1,-4.6);
	vec3 rd=normalize(vec3(p.x+eye.x*.05,p.y-.1,1.02));
	vec2 off=vec2(slide,.4);
	float tSea=rd.y<0.?-ro.y/rd.y:1e5;
	// land
	float t=max(0.,(ro.y-1.25)/max(-rd.y,1e-3)); t=rd.y<0.?max(t,2.5):2.5;
	float hit=-1.; float end=min(tSea,9.);
	if(abs(slide)<6.) for(int i=0;i<150;i++){ vec3 q=ro+rd*t; float d=q.y-land(q.xz-off); if(d<.0008*t){ float a=t-max(d*.6,.03), b=t; for(int k=0;k<7;k++){ float m=.5*(a+b); vec3 r=ro+rd*m; if(r.y<land(r.xz-off)) b=m; else a=m; } hit=b; break; } t+=max(d*.3,.004); if(t>end) break; }
	vec3 c; float dist;
	if(hit>0.){
		vec3 q=ro+rd*hit; vec2 e=vec2(.008,0); vec2 l=q.xz-off; dist=hit;
		float y=land(l);
		vec3 n=normalize(vec3(land(l-e.xy)-land(l+e.xy),2.*e.x,land(l-e.yx)-land(l+e.yx)));
		float g=fbm(l*28.), tree=n2(l*95.);
		vec3 forest=mix(vec3(.035,.13,.05),vec3(.16,.29,.08),g)*(.6+.8*tree);
		vec3 a=mix(vec3(.88,.77,.56),forest,smoothstep(.02,.045,y+g*.012-.004));
		a=mix(a,vec3(.2,.13,.09)*(.6+g),smoothstep(.62,.4,n.y)*.85);
		if(kind==2){ float r=length(l-vec2(0,.15)); a=mix(a,vec3(.23,.15,.11)*(.6+g),smoothstep(.3,.2,r)); }
		// a town: small bright roofs near the shore
		float town=kind==0?smoothstep(.75,.3,length((l-vec2(.15,-.55))*vec2(.8,1.2))):kind==3?smoothstep(.2,.1,length(l-vec2(-.25,-.12))):smoothstep(.3,.12,length(l-vec2(.35,-.62)));
		vec2 cell=l*36.; vec2 id=floor(cell); float r1=h1(id);
		float house=step(.52,r1)*step(max(abs(fract(cell.x)-.5),abs(fract(cell.y)-.5)),.34)*step(.5,town+r1*.3)*step(.02,y);
		vec3 paint=r1<.64?vec3(.9,.42,.3):r1<.76?vec3(.96,.78,.42):r1<.88?vec3(.97,.94,.86):vec3(.5,.78,.74);
		a=mix(a,paint,house);
		float sh=1.; vec3 s=q+n*.012; for(int i=1;i<14;i++){ s+=SUN*.055; sh=min(sh,smoothstep(-.03,.02,s.y-land(s.xz-off))); }
		float lit=max(dot(n,SUN),0.)*sh;
		c=a*(SUNC*lit*1.75+mix(LOW,TOP,.45)*(.42+.3*n.y));
		c+=house*NIGHT*vec3(1.4,.8,.3)*step(.6,h1(id+3.));
		if(kind==3){ }
	} else if(tSea<1e4){
		dist=tSea; vec3 q=ro+rd*tSea; vec2 l=q.xz-off;
		float depth=abs(slide)<6.&&dist<14.?-land(l):.4;
		float fade=1./(1.+dist*dist*.02);
		vec2 u=q.xz*9.+vec2(time*.22,time*.1);
		float a0=fbm(u), ax=fbm(u+vec2(.08,0)), ay=fbm(u+vec2(0,.08));
		vec3 n=normalize(vec3((a0-ax)*1.5*fade,1.,(a0-ay)*1.5*fade));
		float fr=.03+.97*pow(1.-max(dot(n,-rd),0.),5.);
		vec3 day=vec3(.12,.66,.68)*(SUNC*.55+LOW*.4);
		vec3 water=mix(DEEP,day,exp(-max(depth,0.)*17.));
		water=mix(water,vec3(.62,.86,.76)*(SUNC*.55+LOW*.4),exp(-max(depth,0.)*75.)*.75);
		c=mix(water,sky(reflect(rd,n))*.9,min(fr,.75));
		vec3 r=reflect(rd,normalize(n+vec3((n2(u*7.)-.5)*.16,0,(n2(u*7.+9.)-.5)*.16)));
		c+=SUNC*pow(max(dot(r,SUN),0.),180.)*1.6;
		float foam=smoothstep(.012,.0,abs(depth-.006-.006*sin(time*.6+fbm(l*8.)*9.)))*step(.4,n2(l*24.+time*.1));
		c+=foam*(SUNC*.5+LOW*.3)*.8;
		if(kind==3&&NIGHT>.1){ }
	} else { dist=60.; c=sky(rd); }
	if(dist<59.) c=mix(c,sky(normalize(vec3(rd.x,.015,rd.z))),1.-exp(-dist*dist*.0022));
	// clouds below and beside us
	float ta=rd.y<-.001?(ro.y-1.1)/-rd.y:2.; float alpha=0.; vec3 cc=vec3(0);
	float stepv=rd.y<-.001?(.3/-rd.y)/16.:.4; stepv=min(stepv,.5);
	float jitter=h1(gl_FragCoord.xy); 
	for(int i=0;i<16;i++){
		float tt=ta+(float(i)+jitter)*stepv; if(tt>min(dist,24.)||alpha>.96) break;
		vec3 q=ro+rd*tt; if(q.y>1.1||q.y<.8) continue;
		vec3 w=vec3(q.x+time*.035,q.y*2.4,q.z)*1.25;
		float shape=smoothstep(.0,.12,q.y-.8)*smoothstep(1.1,.96,q.y);
		float clear=1.-smoothstep(1.3,2.6,length((q.xz-off-vec2(0,-.9))*vec2(1.,.8)));
		float d=smoothstep(.62,.76,puff(w)-clear*.5+fbm(w.xz*.33+4.)*.5-.21)*shape;
		if(d>.01){ float d2=smoothstep(.62,.76,puff(w+SUN*.16)+fbm(w.xz*.33+4.)*.5-.21); vec3 col=mix(SUNC*1.02+LOW*.22,mix(TOP,LOW,.6)*.85,d2*.75); float a=d*min(stepv*9.,.8); cc+=(1.-alpha)*a*col; alpha+=(1.-alpha)*a; }
	}
	c=c*(1.-alpha)+cc;
	return c;
}
vec3 engine(vec2 p, vec3 c){
	// The high wing, its engine and the propeller, close to the glass.
	p-=vec2(.04,-.075)-eye*.02;
	vec3 metal=mix(vec3(.9),LOW,.25)*(SUNC*.42+LOW*.36+.02);
	float slope=p.y-(.41+p.x*.05);
	c=mix(c,metal*(.42+smoothstep(.0,.12,slope)*.35),smoothstep(-.002,.002,slope));
	c=mix(c,metal*.2,smoothstep(.004,.0,abs(slope-.035))*.6);
	vec2 q=(p-vec2(-.13,.375))*1.25; float body=box(q,vec2(.21,.062),.06);
	float round_=clamp(q.y/.062,-1.,1.);
	vec3 paint=mix(metal,vec3(.86,.22,.14)*(SUNC*.55+LOW*.4),step(q.y,-.012)*step(-.035,q.y));
	c=mix(c,paint*(.55+.5*round_+.12),smoothstep(.002,-.002,body));
	vec2 s=q-vec2(.225,0); float spin=length(s/vec2(.045,.034))-1.;
	c=mix(c,vec3(.96,.72,.22)*(SUNC*.6+LOW*.3)*(.65+s.y*9.),smoothstep(.05,-.05,spin)*step(-.02,s.x));
	vec2 b=(q-vec2(.212,0))/vec2(.02,.27); float blur=1.-smoothstep(.92,1.,length(b));
	c=mix(c,LOW*.7,blur*(.16+.1*sin(atan(b.y,b.x)*2.+time*21.)));
	return c;
}
void main(){
	hours();
	vec2 px=vec2(gl_FragCoord.x,gl_FragCoord.y), p=(px-win)/half_.y;  // window: y in -1..1
	float gap=half_.x/half_.y*2.+ .62; float id=wide>.5?max(floor(p.x/gap+.5),0.):0.; 
	vec2 w=p; w.x-=id*gap;
	float ratio=half_.x/half_.y;
	float d=box(w,vec2(ratio,1.),ratio*.78);
	float night=NIGHT;
	// the wall, lit from the windows
	vec3 warm=mix(vec3(.83,.8,.75),vec3(.9,.78,.68),smoothstep(0.,1.,1.-abs(mod(hour,3.)-1.))*.55);
	warm=mix(warm,vec3(.115,.12,.165),night);
	float open_=1.-shut;
	float glow=exp(-max(d,0.)*1.7)*open_;
	vec3 wall=warm*(.9+.05*p.y)+SUNC*glow*mix(.075,.05,night);
	wall*=1.-.13*smoothstep(1.4,2.1,abs(p.y+.1));
	float seam=abs(abs(w.x)-gap*.5); if(wide>.5||id==0.) wall*=1.-.13*smoothstep(.008,.0,seam)*(wide);
	wall+=(h1(px)-.5)*.012;
	vec3 c=wall;
	if(d<.16){
		// moulded frame: light catches the lower lip
		vec2 g=normalize(vec2(box(w+vec2(.01,0),vec2(ratio,1.),ratio*.78)-d,box(w+vec2(0,.01),vec2(ratio,1.),ratio*.78)-d)+1e-6);
		float k=smoothstep(.16,.0,d);
		vec3 lip=warm*(1.02-.2*k*g.y)+SUNC*open_*k*max(-g.y,0.)*.07;
		c=mix(c,lip,smoothstep(.162,.15,d));
		c*=1.-.22*smoothstep(.02,.0,abs(d-.155))*smoothstep(-.7,.2,g.y);
	}
	if(d<0.){
		vec2 v=w-eye*.06;
		float inner=box(v,vec2(ratio-.07,.93),ratio*.74);
		vec2 g=normalize(vec2(box(w+vec2(.01,0),vec2(ratio,1.),ratio*.78)-d,box(w+vec2(0,.01),vec2(ratio,1.),ratio*.78)-d)+1e-6);
		c=warm*(.62-.26*g.y)+SUNC*open_*max(-g.y,0.)*.16;
		float edge=1.-shut*2.02; // where the shade ends
		if(inner<0.){
			vec3 o=vec3(0);
			if(v.y<edge+.02){
				vec2 look_=vec2((w.x+id*gap*.35)*.43,w.y*.43);
				o=outside(look_);
				if(id==0.) o=engine(w*.43,o);
				o=o*1.06/(1.+o*.28); o=pow(max(o,0.),vec3(.4545)); 
				o=mix(o,o*o*(3.-2.*o),.35);
				o+=.045*smoothstep(.25,.0,abs(w.x*.7+w.y*.35-.25))*open_; // the glass
				o*=1.-.35*smoothstep(-.06,.0,inner);
			}
			if(v.y>edge){
				float rib=.5+.5*sin(v.y*62.); float up=v.y-edge;
				vec3 blind=warm*(.92+.07*rib)+SUNC*.05*open_; blind*=1.-.25*smoothstep(-.1,.0,inner);
				blind=mix(blind,warm*1.09,smoothstep(.115,.11,up));
				float grip=box(v-vec2(0,edge+.058),vec2(.17,.013),.013); blind*=1.-.42*smoothstep(.006,-.004,grip);
				o=mix(o,blind,smoothstep(edge,edge+.006,v.y));
			} else o*=1.-.4*smoothstep(.07,.0,edge-v.y)*step(.01,shut);
			c=mix(c,o,smoothstep(0.,-.008,inner));
		}
	}
	c+=(h1(px+fract(time))-.5)*.014;
	color=vec4(c,1);
}`;

const canvas = $("canvas");
const gl = canvas.getContext("webgl2", { antialias: false });
const program = gl.createProgram();

for (const [type, source] of [
	[
		gl.VERTEX_SHADER,
		"#version 300 es\nvoid main(){ vec2 p=vec2(gl_VertexID<<1&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }",
	],
	[gl.FRAGMENT_SHADER, FRAGMENT],
]) {
	const shader = gl.createShader(type);
	gl.shaderSource(shader, source);
	gl.compileShader(shader);

	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {console.error(gl.getShaderInfoLog(shader));}
	gl.attachShader(program, shader);
}

gl.linkProgram(program);
gl.useProgram(program);
gl.bindVertexArray(gl.createVertexArray());
const u = (name) => gl.getUniformLocation(program, name);
const at = Object.fromEntries(
	["size", "eye", "win", "half_", "time", "shut", "hour", "slide", "wide", "kind"].map((n) => [
		n,
		u(n),
	]),
);

// What you see from this seat, in the crew's own words.
const SEEN = {
	maravelle: "Painted roofs first, then the harbour",
	soleya: "The long white line is Soleya",
	montalba: "We pass close enough to see the crater",
	"brisa-cay": "Look down now, or you’ll miss Brisa Cay",
	cocorane: "Everything green down there is cocoa",
	"isla-perdida": "After this one, only open sea",
};
let quality = Math.min(devicePixelRatio, 1.5),
	box = { x: 0, y: 0, w: 0, h: 0 };
function resize() {
	canvas.width = innerWidth * quality;
	canvas.height = innerHeight * quality;
	const phone = innerWidth <= 760;
	const h = phone ? innerHeight * 0.205 : Math.min(innerHeight * 0.36, innerWidth * 0.27);
	const w = h * (phone ? 0.84 : 0.76);
	box = {
		x: phone ? innerWidth / 2 : innerWidth * 0.715,
		y: phone ? innerHeight * 0.315 : innerHeight * 0.48,
		w,
		h,
	};
	gl.viewport(0, 0, canvas.width, canvas.height);
	gl.uniform2f(at.size, canvas.width, canvas.height);
	gl.uniform2f(at.win, box.x * quality, (innerHeight - box.y) * quality);
	gl.uniform2f(at.half_, w * quality, h * quality);
	gl.uniform1f(at.wide, phone ? 0 : 1);
}

addEventListener("resize", resize);
resize();

let chosen = 2,
	shown = 2,
	slide = 2.6,
	leaving = false;
const stops = ISLANDS.map((island, i) => {
	const button = document.createElement("button");
	button.type = "button";
	button.innerHTML = `<span>${island.name}</span>`;
	button.addEventListener("click", () => choose(i));
	$("#stops").append(button);

	return button;
});
function choose(i) {
	leaving = i !== shown;
	chosen = i;
	stops.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
	const island = ISLANDS[i];
	$("#words").innerHTML = `<h1>${SEEN[island.slug]}</h1><p>${island.description}</p>`;
}

choose(2);

let pull = 0,
	shut = 0,
	hour = 1,
	wantHour = 1,
	wasShut = false,
	drag = null;
const range = $("#shade");
range.addEventListener("input", () => (pull = range.value / 100));
canvas.addEventListener("pointerdown", (e) => {
	if (Math.abs(e.clientX - box.x) > box.w || Math.abs(e.clientY - box.y) > box.h) {return;}
	drag = { y: e.clientY, from: pull };
	canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
	const over = Math.abs(e.clientX - box.x) < box.w && Math.abs(e.clientY - box.y) < box.h;
	canvas.style.cursor = drag ? "grabbing" : over ? "grab" : "";

	if (drag) {pull = clamp(drag.from + (e.clientY - drag.y) / (box.h * 1.7));}
});
const drop = () => {
	if (!drag) {return;}
	drag = null;
	// Left almost closed or almost open, it finishes by itself.
	pull = pull > 0.82 ? 1 : pull < 0.12 ? 0 : pull;
};

canvas.addEventListener("pointerup", drop);
canvas.addEventListener("pointercancel", drop);

const mouse = { x: 0, y: 0 },
	eye = { x: 0, y: 0 };
addEventListener("pointermove", (e) => {
	mouse.x = (e.clientX / innerWidth) * 2 - 1;
	mouse.y = 1 - (e.clientY / innerHeight) * 2;
});
let slow = 0;
loop((dt, time) => {
	shut = ease(shut, pull, drag ? 30 : 7, dt);

	if (shut > 0.96 && !wasShut) {
		wasShut = true;
		wantHour = Math.round(wantHour) + 1;
		hour = wantHour;
		document.body.classList.toggle("night", wantHour % 3 === 2);
		document.body.classList.add("used");
	}

	if (shut < 0.8) {wasShut = false;}
	if (leaving) {
		slide -= dt * (still ? 60 : 4.6);

		if (slide < -7) {
			shown = chosen;
			slide = still ? 0 : 6;
			leaving = false;
		}
	} else {slide = ease(slide, Math.sin(time * 0.05) * 0.25, 1.1, dt);}
	eye.x = ease(eye.x, still ? 0 : mouse.x, 3, dt);
	eye.y = ease(eye.y, still ? 0 : mouse.y, 3, dt);
	gl.uniform1f(at.time, still ? 10 : time);
	gl.uniform1f(at.shut, shut);
	gl.uniform1f(at.hour, hour);
	gl.uniform1f(at.slide, slide);
	gl.uniform1i(at.kind, shown);
	gl.uniform2f(at.eye, eye.x, eye.y);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	// Fewer pixels on a slower computer.
	slow = dt > 0.028 ? slow + 1 : Math.max(0, slow - 0.5);

	if (slow > 20 && quality > 0.6) {
		quality *= 0.8;
		slow = 0;
		resize();
	}
});
