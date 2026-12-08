"use client";

import type { VisualizationProps } from "@workspace/trace";
import { useEffect, useRef, useState } from "react";
import { cameraOf } from "./iso/iso-kit";
import Store, { DOOR, FLOOR, H, P, SERVED, SHELF, TOP_Z, W, WALL_H } from "./store";
import { story, WALK } from "./story";

// The camera in GLSL, from the anatomy kit's gl.mjs: view-box pixels ↔ world points on the floor and on walls.
const FRAGMENT = `precision highp float;
uniform vec2 uCanvas;uniform vec2 uOrigin;uniform float uK;uniform vec4 uCam;uniform float uTime;
uniform vec3 uLamp;uniform vec3 uServedAt;uniform vec4 uRoom;uniform float uDoor;uniform vec4 uShelf;
uniform float uHeat;uniform float uServed;
vec2 viewOf(vec2 f){return vec2(f.x,uCanvas.y-f.y)*(${W.toFixed(1)}/uCanvas.x);}
vec2 project(vec3 p){return uOrigin+uK*vec2(p.x*uCam.x-p.y*uCam.y,(p.x*uCam.y+p.y*uCam.x)*uCam.z-p.z*uCam.w);}
vec3 onFloor(vec2 vb){vec2 q=(vb-uOrigin)/uK;float b=q.y/uCam.z;return vec3(q.x*uCam.x+b*uCam.y,-q.x*uCam.y+b*uCam.x,0.);}
vec3 onWallY(vec2 vb,float y){vec2 q=(vb-uOrigin)/uK;float x=(q.x+y*uCam.y)/uCam.x;return vec3(x,y,((x*uCam.y+y*uCam.x)*uCam.z-q.y)/uCam.w);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float box(vec2 p,vec2 a,vec2 b,float soft){vec2 s=smoothstep(a-soft,a+soft,p)*(1.-smoothstep(b-soft,b+soft,p));return s.x*s.y;}
void main(){
  vec2 vb=viewOf(gl_FragCoord.xy);
  // The lamp over the stockroom door: a pool on the stockroom floor, falling off like a real bulb (cos/r²).
  vec3 f=onFloor(vb);vec3 d=uLamp-f;
  // The partition blocks it behind the door; in front, it spills through the doorway.
  float room=box(f.xy,uRoom.xy,uRoom.zw,3.)*max(smoothstep(uRoom.x-3.,uRoom.x+3.,f.x),smoothstep(uDoor-4.,uDoor+4.,f.y));
  float pool=pow(uLamp.z*uLamp.z/dot(d,d),1.5)*room;
  float bulb=exp(-length(vb-project(uLamp))*.45);
  // The stock heats while the clerk counts: the front of the rack glows, shimmering upward.
  vec3 s=onWallY(vb,uShelf.y+uShelf.w);
  float rack=box(s.xz,vec2(uShelf.x,0.),vec2(uShelf.z,${SHELF.h.toFixed(1)}),2.);
  float shimmer=pow(noise(vec2(s.x*.12,s.z*.1-uTime*1.6)),1.5);
  float heat=uHeat*(rack*(.12+.3*shimmer)+.3*exp(-length(vb-project(vec3((uShelf.x+uShelf.z)*.5,uShelf.y+uShelf.w,25.)))*.03));
  // The "served" lamp blooms once the response ends.
  float served=uServed*exp(-length(vb-project(uServedAt))*.22);
  vec3 c=vec3(1.,.7,.36)*(pool*.32+bulb*.7)+vec3(.98,.96,.1)*heat+vec3(1.,.93,.3)*served*.9;
  float a=clamp(max(c.r,max(c.g,c.b)),0.,1.);
  gl_FragColor=vec4(c/max(a,1e-4)*a,a);
}`;

type Layer = { draw: (heat: number, served: number, time: number) => void };

function layerOf(canvas: HTMLCanvasElement): Layer | null {
	const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true });
	if (!gl) return null;
	const shader = (type: number, source: string) => {
		const s = gl.createShader(type);
		if (!s) return null;
		gl.shaderSource(s, source);
		gl.compileShader(s);
		return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
	};
	const vs = shader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}");
	const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
	const program = gl.createProgram();
	if (!vs || !fs || !program) return null;
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	const u = (name: string) => gl.getUniformLocation(program, name);
	const cam = cameraOf(P);
	gl.uniform2f(u("uOrigin"), P.origin[0], P.origin[1]);
	gl.uniform1f(u("uK"), cam.k);
	gl.uniform4f(u("uCam"), cam.sinA, cam.cosA, cam.sinE, cam.cosE);
	gl.uniform3f(u("uLamp"), DOOR.x + 2, DOOR.from - 10, WALL_H - 3);
	gl.uniform3f(u("uServedAt"), SERVED.x, SERVED.y, TOP_Z + 3.8);
	gl.uniform1f(u("uDoor"), DOOR.from);
	gl.uniform4f(u("uRoom"), DOOR.x + 4, FLOOR.y, FLOOR.x + FLOOR.w, FLOOR.y + FLOOR.d);
	gl.uniform4f(u("uShelf"), SHELF.x, SHELF.y, SHELF.x + SHELF.w, SHELF.d);
	const canvasAt = u("uCanvas");
	const heatAt = u("uHeat");
	const servedAt = u("uServed");
	const timeAt = u("uTime");
	return {
		draw(heat, served, time) {
			const ratio = Math.min(1.5, window.devicePixelRatio || 1);
			const { width, height } = canvas.getBoundingClientRect();
			canvas.width = Math.max(1, Math.round(width * ratio));
			canvas.height = Math.max(1, Math.round(height * ratio));
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(canvasAt, canvas.width, canvas.height);
			gl.uniform1f(heatAt, heat);
			gl.uniform1f(servedAt, served);
			gl.uniform1f(timeAt, time);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
}

/** The anatomy store, lit by WebGL: a lamp in the stockroom, and stock that glows for as long as the Trace says the hole took. */
export default function Glow(props: VisualizationProps) {
	const { stage, done, shellT, holeT } = story(props);
	const counting = holeT - shellT; // how long the server took to make the hole, from the Trace
	const canvas = useRef<HTMLCanvasElement>(null);
	const [layer, setLayer] = useState<Layer | null>(null);
	const heat = useRef(0);
	const served = useRef(0);

	useEffect(() => {
		if (canvas.current) setLayer(layerOf(canvas.current));
	}, []);

	useEffect(() => {
		if (!layer || !canvas.current) return;
		const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
		const start = performance.now();
		// The clerk reaches the rack after two legs of the walk, then counts for exactly `counting` ms.
		const heatAt = (age: number) =>
			stage === 2 && (still || (age >= WALK * 2 && age < WALK * 2 + counting)) ? 1 : 0;
		const servedTo = done ? 1 : 0;
		let last = start;
		let frame = 0;
		const tick = (now: number) => {
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			const age = now - start;
			const follow = still ? 1 : 1 - Math.exp(-dt / 0.08); // exponential follow: stepping retargets
			heat.current += (heatAt(age) - heat.current) * follow;
			served.current += (servedTo - served.current) * follow;
			layer.draw(heat.current, served.current, still ? 0 : now / 1000);
			const settled =
				Math.abs(heatAt(age) - heat.current) < 0.002 && Math.abs(servedTo - served.current) < 0.002;
			const later = stage === 2 && !still && age < WALK * 2 + counting;
			if (!settled || later || (heat.current > 0.002 && !still))
				frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		const resize = new ResizeObserver(() => layer.draw(heat.current, served.current, last / 1000));
		resize.observe(canvas.current);
		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
		};
	}, [layer, stage, done, counting]);

	return (
		<Store
			{...props}
			overlay={
				<canvas
					aria-hidden="true"
					className={`pointer-events-none absolute inset-0 size-full mix-blend-multiply dark:mix-blend-screen ${layer ? "" : "hidden"}`}
					height={H}
					ref={canvas}
					width={W}
				/>
			}
		/>
	);
}
