import React, { useState, useEffect, useRef } from 'react';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';


const lin = c => new T.Color(c).convertSRGBToLinear();
const rnd = Math.random, MODELS = { machine: '', porta: '', tamper: '', gauge: '', pull: '', latte: '' }; // .glb URL yozing
const cache = {};
const tex = (w, h, f, color = true, key) => { if (key && cache[key]) return cache[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (color) t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (key) cache[key] = t; return t };
function normalFrom(src, k, key) { return tex(src.width, src.height, (x, w, h) => { const s = src.getContext('2d').getImageData(0, 0, w, h).data, o = x.createImageData(w, h), g = (i, j) => s[(((j + h) % h) * w + (i + w) % w) * 4] / 255; for (let j = 0; j < h; j++)for (let i = 0; i < w; i++) { const dx = (g(i - 1, j) - g(i + 1, j)) * k, dy = (g(i, j + 1) - g(i, j - 1)) * k, l = Math.hypot(dx, dy, 1), p = (j * w + i) * 4; o.data[p] = (dx / l + 1) * 127.5; o.data[p + 1] = (dy / l + 1) * 127.5; o.data[p + 2] = (1 / l + 1) * 127.5; o.data[p + 3] = 255 } x.putImageData(o, 0, 0) }, false, key) }
const brushed = () => tex(512, 512, (x, w, h) => {
  x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 110 + rnd() * 145 | 0; x.strokeStyle = `rgba(${v},${v},${v},.35)`; x.beginPath(); const a = rnd() * w, b = rnd() * h; x.moveTo(a, b); x.lineTo(a + 30 + rnd() * 200, b); x.stroke() }
  for (let f = 0; f < 5; f++) { const a = rnd() * w, b = rnd() * h; x.strokeStyle = 'rgba(255,255,255,.12)'; for (let r = 4; r < 34; r += 4) { x.beginPath(); x.ellipse(a, b, r * .7, r, .5, 0, 7); x.stroke() } }
}, false, 'brush');
const walnutT = () => tex(512, 512, (x, w, h) => { x.fillStyle = '#5a321b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.strokeStyle = rnd() < .6 ? 'rgba(30,14,6,.35)' : 'rgba(166,104,55,.3)'; x.lineWidth = rnd() * 4; const y = rnd() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + rnd() * 30 - 15, w * .6, y + rnd() * 30 - 15, w, y); x.stroke() } }, true, 'walnut');
const grain = (base, key, n = 9000) => tex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.09)'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2) } }, true, key);
const phys = o => new T.MeshPhysicalMaterial(o);
function metal(c, rough, cc = 0) { const b = brushed(); return phys({ color: lin(c), metalness: .88, roughness: rough, roughnessMap: b, normalMap: normalFrom(b.image, .6, 'bn'), normalScale: new T.Vector2(.25, .25), clearcoat: cc, clearcoatRoughness: .12, envMapIntensity: 1.15 }) }
const chrome = () => metal('#e6e8ec', .24), cobalt = () => metal('#1a46a8', .46, .6), wood = () => phys({ map: walnutT(), roughness: .48, clearcoat: .5, clearcoatRoughness: .25 });
const coffee = () => { const t = grain('#3b1d0d', 'ground', 16000); return phys({ map: t, normalMap: normalFrom(t.image, 2, 'gn'), roughness: .82 }) };
const porcelain = () => phys({ color: lin('#f4efe6'), roughness: .16, clearcoat: 1, side: 2 });
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o };
const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 72);
const puck = (r, h, b = .06) => lathe([[0, -h / 2], [r - b, -h / 2], [r - b * .3, -h / 2 + b * .3], [r, -h / 2 + b], [r, h / 2 - b], [r - b * .3, h / 2 - b * .3], [r - b, h / 2], [0, h / 2]]);
const ring = (r, t) => new T.TorusGeometry(r, t, 20, 80).rotateX(Math.PI / 2);
const tube = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, r, 20);
function slab(w, h, d, r) { const s = new T.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const g = new T.ExtrudeGeometry(s, { depth: h - .1, bevelThickness: .05, bevelSize: .05, bevelSegments: 4, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + .05, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++)uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); return g }
function contact(g, y, r) { const t = tex(256, 256, x => { const q = x.createRadialGradient(128, 128, 8, 128, 128, 128); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.5, 'rgba(0,0,0,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256) }, true, 'contact'); const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 1.4), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m) }
function steam(g, y, s = 1) {
  const u = { t: { value: 0 } }, m = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;p.x+=sin(uv.y*5.-t*1.6)*.18*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 v;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float a=n(v*vec2(4.,3.)-vec2(0,t*.7))*n(v*vec2(9.,6.)-vec2(t*.2,t));a*=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*smoothstep(0.,.15,v.y)*(1.-v.y);gl_FragColor=vec4(vec3(1.),a*.9);}'
  });
  const p = new T.Mesh(new T.PlaneGeometry(1.2 * s, 2.2 * s, 12, 30), m); p.position.y = y + 1.1 * s; g.add(p); (g.userData.u = g.userData.u || []).push(u)
}
const cremaT = () => tex(512, 512, (x) => { const q = x.createRadialGradient(256, 256, 20, 256, 256, 256); q.addColorStop(0, '#c99256'); q.addColorStop(.8, '#9a5a26'); q.addColorStop(1, '#4d240d'); x.fillStyle = q; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2200; i++) { x.fillStyle = rnd() < .5 ? 'rgba(255,226,180,.35)' : 'rgba(70,30,8,.25)'; x.beginPath(); x.arc(rnd() * 512, rnd() * 512, rnd() * rnd() * 6, 0, 7); x.fill() } }, true, 'crema');
const labelT = () => tex(1024, 512, (x) => { x.drawImage(grain('#c49a6c', 'kraft', 14000).image, 0, 0, 1024, 512); x.fillStyle = '#14316e'; x.fillRect(0, 150, 1024, 230); x.fillStyle = '#fff'; x.textAlign = 'center';[256, 768].forEach(i => { x.font = 'bold 112px Georgia'; x.fillText('Jaid’s', i, 285); x.font = '28px Georgia'; x.fillText('COFFEE', i, 340) }) }, true, 'label');
function cup(color, cold, liq = '#8a5a35') {
  const g = new T.Group();
  if (cold) {
    add(g, lathe([[0, -1.05], [.52, -1.05], [.56, -.98], [.73, .9]]), phys({ color: lin(liq), roughness: .2, clearcoat: 1, emissive: lin(liq), emissiveIntensity: .12 }));
    g.userData.liq = add(g, new T.CircleGeometry(.73, 64).rotateX(-Math.PI / 2), phys({ color: lin(liq), roughness: .1, clearcoat: 1 }), 0, .9);
    const glass = phys({ color: lin('#dfefff'), transparent: true, opacity: .2, roughness: .03, clearcoat: 1, side: 2, depthWrite: false, envMapIntensity: 2 }); add(g, lathe([[0, -1.12], [.58, -1.12], [.62, -1.05], [.84, 1.3]]), glass).castShadow = false; add(g, ring(.84, .028), glass, 0, 1.3);
    for (let i = 0; i < 7; i++)add(g, slab(.3, .3, .3, .08), phys({ color: lin('#eaf7ff'), transparent: true, opacity: .55, roughness: .08, clearcoat: 1 }), Math.cos(i * 2.4) * .4, .92 + rnd() * .14, Math.sin(i * 2.4) * .4).rotation.set(rnd(), rnd() * 3, rnd());
    add(g, tube([[.1, -.8, 0], [.3, .9, 0], [.42, 1.75, 0], [.62, 2, 0]], .055), cobalt()); add(g, lathe([[.71, -.45], [.78, .2]]), phys({ map: labelT(), roughness: .85, side: 2 })); contact(g, -1.14, 1.3);
  } else {
    add(g, lathe([[0, -.95], [.56, -.95], [.6, -.9], [.86, .9]]), phys({ map: labelT(), normalMap: normalFrom(grain('#888888', 'paperH').image, 1, 'pn'), roughness: .9 }));
    add(g, lathe([[.84, .9], [.8, .9], [.74, .55]]), porcelain()); add(g, ring(.855, .045), porcelain(), 0, .91);
    g.userData.liq = add(g, new T.CircleGeometry(.8, 64).rotateX(-Math.PI / 2), phys({ map: cremaT(), color: lin(color === '#5a2d14' ? '#b08060' : '#ffffff'), roughness: .38, clearcoat: .6 }), 0, .8); contact(g, -.96, 1.4); steam(g, .85)
  }
  return g
}
function latte() {
  const g = new T.Group(); add(g, lathe([[0, -.55], [.75, -.55], [.9, -.45], [1.3, 0], [1.52, .55], [1.45, .57], [1.25, .1], [.8, -.3], [0, -.35]]), porcelain());
  const art = tex(512, 512, x => { x.drawImage(cremaT().image, 0, 0); x.shadowColor = '#fff3df'; x.shadowBlur = 14; x.fillStyle = '#fbefdc'; for (let i = 0; i < 6; i++) { const y = 380 - i * 48, r = 140 - i * 17; x.beginPath(); x.moveTo(256, y - 18); x.bezierCurveTo(256 - r * 1.4, y - r * .7, 256 - r * .5, y + 40, 256, y + 8); x.bezierCurveTo(256 + r * .5, y + 40, 256 + r * 1.4, y - r * .7, 256, y - 18); x.fill() } x.fillRect(252, 90, 7, 330) });
  add(g, new T.CircleGeometry(1.42, 72).rotateX(-Math.PI / 2), phys({ map: art, roughness: .35, clearcoat: .5 }), 0, .43);
  add(g, tube([[1.38, .3, 0], [1.95, .22, 0], [1.85, -.25, 0], [1.05, -.3, 0]], .11), porcelain()); add(g, lathe([[0, -.72], [1.5, -.72], [2.2, -.5], [2.15, -.46], [1.45, -.62], [0, -.6]]), porcelain()); contact(g, -.74, 2.8); steam(g, .5, 1.3); return g
}
function porta() {
  const g = new T.Group(); add(g, lathe([[0, -.42], [.55, -.4], [.82, -.25], [.9, .25], [1.04, .29], [1.04, .36], [.9, .36], [.87, .2], [0, .2]]), chrome());
  add(g, lathe([[0, .32], [.45, .34], [.87, .28], [.87, .2]]), coffee()); add(g, new T.CylinderGeometry(.13, .17, .75, 32).rotateZ(Math.PI / 2), chrome(), 1.2, .02);
  [-.24, .24].forEach(z => add(g, tube([[0, -.35, z * .5], [0, -.55, z], [0, -.75, z]], .09), chrome())); add(g, lathe([[0, 0], [.17, 0], [.2, .2], [.27, .9], [.3, 1.4], [.24, 1.66], [0, 1.72]]).rotateZ(-Math.PI / 2), wood(), 1.5, .02); add(g, puck(.2, .09, .03).rotateZ(Math.PI / 2), chrome(), 1.55, .02); return g
}
function tamper() { const g = new T.Group(), p = porta(); p.position.y = -1.2; g.add(p); const t = new T.Group(); add(t, puck(.82, .32), chrome()); add(t, lathe([[.55, .15], [.3, .3], [.22, .55], [.3, .66]]), chrome()); add(t, lathe([[.3, .64], [.24, .85], [.22, 1.15], [.34, 1.4], [.46, 1.62], [.4, 1.88], [.22, 2], [0, 2.02]]), wood()); g.add(t); g.userData.t = t; contact(g, -1.98, 2.2); return g }
function gauge() {
  const g = new T.Group(); const face = tex(1024, 1024, x => {
    x.fillStyle = '#f7f1e1'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = x.fillStyle = '#14213d';
    for (let i = 0; i <= 60; i++) { const a = (.75 + i / 60 * 1.5) * Math.PI, m = i % 5 == 0; x.lineWidth = m ? 9 : 3; x.beginPath(); x.moveTo(Math.cos(a) * (m ? 385 : 410), Math.sin(a) * (m ? 385 : 410)); x.lineTo(Math.cos(a) * 445, Math.sin(a) * 445); x.stroke(); if (m) { x.font = 'bold 62px Georgia'; x.fillText(i / 5, Math.cos(a) * 320, Math.sin(a) * 320) } }
    x.strokeStyle = '#c1272d'; x.lineWidth = 18; x.beginPath(); x.arc(0, 0, 462, (.75 + 8 / 12 * 1.5) * Math.PI, (.75 + 10 / 12 * 1.5) * Math.PI); x.stroke(); x.font = 'bold 70px Georgia'; x.fillText('Jaid’s', 0, 180); x.font = '44px Georgia'; x.fillText('bar', 0, 260)
  });
  add(g, lathe([[0, -.3], [1.6, -.3], [1.82, -.15], [1.86, .2], [1.74, .38], [1.6, .34], [1.55, .12]]).rotateX(Math.PI / 2), chrome());
  add(g, new T.CircleGeometry(1.57, 80), phys({ map: face, roughness: .6 }), 0, 0, .13); const n = new T.Group(), s = new T.Shape(); s.moveTo(-.06, -.3); s.lineTo(.06, -.3); s.lineTo(.008, 1.3); s.lineTo(-.008, 1.3); add(n, new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }), phys({ color: lin('#c1121f'), roughness: .3, clearcoat: 1 })); n.position.z = .22; g.add(n); add(g, puck(.14, .12).rotateX(Math.PI / 2), chrome(), 0, 0, .27);
  const d = add(g, new T.SphereGeometry(3.4, 64, 24, 0, Math.PI * 2, 0, Math.asin(1.6 / 3.4)).rotateX(Math.PI / 2), phys({ color: 0xffffff, transparent: true, opacity: .1, roughness: 0, clearcoat: 1, envMapIntensity: 3, depthWrite: false }), 0, 0, -2.67); d.castShadow = false; g.userData.n = n; return g
}
function machine(pour) {
  const g = new T.Group(), bl = cobalt(), ch = chrome(); add(g, lathe([[0, -.95], [.95, -.95], [1.03, -.87], [1.03, 1.62], [.95, 1.73], [0, 1.73]]), bl, -.3);
  [1.66, -.9].forEach(y => add(g, ring(1.04, .07), ch, -.3, y)); add(g, lathe([[1.08, 1.7], [1.02, 1.86], [.7, 2.02], [.2, 2.1], [.12, 2.22], [.22, 2.34], [.14, 2.46], [0, 2.48]]), ch, -.3);
  const ga = gauge(); ga.scale.setScalar(.27); ga.position.set(-.3, .9, 1.05); ga.userData.n.rotation.z = -.8; g.add(ga);
  add(g, slab(.9, .42, .62, .12), ch, .9, .55, .35); add(g, puck(.4, .34), ch, 1.35, .22, .4); const p = porta(); p.scale.setScalar(.36); p.position.set(1.35, -.08, .4); p.rotation.y = -1; g.add(p);
  add(g, tube([[1.1, .75, .35], [1.6, 1.2, .35], [1.95, 1.7, .35]], .07), ch); add(g, lathe([[0, 0], [.1, 0], [.17, .25], [.22, .55], [.15, .72], [0, .75]]), wood(), 1.95, 1.65, .35).rotation.z = -.7;
  add(g, tube([[-1.1, .7, .6], [-1.6, .45, .8], [-1.62, -.3, .85], [-1.5, -.85, .85]], .055), ch); add(g, puck(.2, .22), wood(), -1.2, .72, .62).rotation.z = Math.PI / 2;
  add(g, slab(3.5, .42, 2.3, .35), bl, .3, -1.55); add(g, slab(3.2, .04, 2, .3), ch, .3, -1.32); for (let i = 0; i < 9; i++)add(g, slab(.07, .05, .95, .03), ch, .75 + i * .15, -1.29, .4);
  const c = cup('#b9814f'); c.scale.setScalar(.42); c.position.set(1.35, -.86, .4); g.add(c); g.userData.u = c.userData.u; contact(g, -1.77, 3.2);
  if (pour) g.userData.s = add(g, new T.CylinderGeometry(.022, .035, .45, 16), phys({ color: lin('#3a1704'), roughness: .08, clearcoat: 1 }), 1.35, -.3, .4); return g
}
function beanGeo() { const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0) { z *= .65; z -= .34 * Math.exp(-Math.pow((x - .13 * Math.sin(y * 3.2)) / .1, 2)) * (1 - y * y * .6) } p.setXYZ(i, x * .78, y, z * .6) } g.computeVertexNormals(); return g }
function studio(r) {
  const s = new T.Scene(); s.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: lin('#4a4642'), side: 1 })));
  [[-7, 3, 5, 4, 7, 5], [8, 2, 2, 2, 9, 3], [0, 9, 1, 9, 5, 4], [3, 1, -9, 3, 6, 6], [-9, -1, -3, 1, 8, 2]].forEach(([x, y, z, w, h, k]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }); const p = new T.PMREMGenerator(r), t = p.fromScene(s, .035).texture; p.dispose(); return t
}
function world(el) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.physicallyCorrectLights = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; el.appendChild(r.domElement);
  const s = new T.Scene(), c = new T.PerspectiveCamera(35, 1, .1, 100); s.environment = studio(r); const k = new T.DirectionalLight(lin('#fff1df'), 1.1); k.position.set(3, 6, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0004; k.shadow.normalBias = .02; Object.assign(k.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); s.add(k); const rim = new T.DirectionalLight(lin('#8fb4ff'), 1.4); rim.position.set(-5, 3, -5); s.add(rim);
  const size = () => { const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h); c.aspect = w / h; c.updateProjectionMatrix() }; size(); addEventListener('resize', size); return { r, s, c, end: () => { removeEventListener('resize', size); r.dispose(); r.forceContextLoss(); el.innerHTML = ''; for (const q in cache) cache[q].dispose() } }
}
function external(g, url) { if (!url || false) return; new GLTFLoader().load(url, f => { const o = f.scene, b = new T.Box3().setFromObject(o), k = 3.6 / b.getSize(new T.Vector3()).length() * 1.4; o.scale.setScalar(k); o.position.sub(b.getCenter(new T.Vector3()).multiplyScalar(k)); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); g.clear(); g.userData.u = null; g.add(o) }, undefined, () => console.warn('GLB yuklanmadi:', url)) }
const BG = ['#f3ead9', '#1b3f8b', '#dcc29a', '#0f3d3e', '#27160f', '#ead3b4'];
const L = {
  uz: {
    nav: ['Menyu', 'Manzillar', 'Aloqa'], order: 'Buyurtma', scroll: 'Pastga suring', see: '3D ko‘rish', add: 'Savatga', extra: 'Qo‘shimchalar', sum: 'Jami', name: 'Ismingiz', tel: 'Telefon raqamingiz', br: 'Filial', copy: 'Buyurtmani nusxalash va Instagramga o‘tish', done: 'Nusxalandi. Instagram xabariga joylab yuboring.', empty: 'Savat bo‘sh. Menyudan ichimlik tanlang.', menu: 'Menyu', loc: 'Manzillar', con: 'Bog‘lanish', phone: 'Telefon', map: 'Xaritada ochish', som: 'so‘m', req: 'Ism va telefonni kiriting.', fail: 'Nusxalab bo‘lmadi. Matnni qo‘lda nusxalang:',
    sc: [['Italiya sifati. O‘zbek ruhi.', 'Lavazza ta’mi bilan qahva'], ['O‘lchov', 'Har bir shot 18 grammdan boshlanadi'], ['Zichlash', 'Bir tekis bosim, bir tekis ta’m'], ['Bosim', '9 bar ostida ta’m ochiladi'], ['Quyish', 'Quyuq va xushbo‘y espresso'], ['Latte art', 'Siz his qiladigan qahva']], w: ["JAID’S", '18g', 'ZICH', '9bar', 'QUYISH', 'SALOM'], cat: ['Issiq qahva', 'Sovuq', 'Salqin ichimlik', 'Choy']
  },
  ru: {
    nav: ['Меню', 'Адреса', 'Контакты'], order: 'Заказ', scroll: 'Листайте вниз', see: 'Смотреть в 3D', add: 'В корзину', extra: 'Добавки', sum: 'Итого', name: 'Ваше имя', tel: 'Ваш телефон', br: 'Филиал', copy: 'Скопировать заказ и открыть Instagram', done: 'Скопировано. Вставьте в сообщение Instagram.', empty: 'Корзина пуста. Выберите напиток в меню.', menu: 'Меню', loc: 'Адреса', con: 'Контакты', phone: 'Телефон', map: 'Открыть на карте', som: 'сум', req: 'Введите имя и телефон.', fail: 'Не удалось скопировать. Скопируйте текст вручную:',
    sc: [['Итальянское качество. Узбекская душа.', 'Кофе со вкусом Lavazza'], ['Доза', 'Каждый шот начинается с 18 граммов'], ['Темпер', 'Ровное давление, ровный вкус'], ['Давление', 'Вкус раскрывается под 9 барами'], ['Пролив', 'Густой ароматный эспрессо'], ['Латте-арт', 'Кофе, который ты чувствуешь']], w: ["JAID’S", '18g', 'ТЕМП', '9bar', 'ПРОЛИВ', 'CIAO'], cat: ['Горячий кофе', 'Холодные', 'Напитки', 'Чай']
  }
};
const four = (a) => [200, 300, 400, 500].map((v, i) => [v + ' ml', a[i]]), one = (p, v = '') => [[v, p]];
const P = [[0, 'Kakao', 'Какао', 'a0', four([23, 26, 31, 36])], [0, 'Kapuchino', 'Капучино', 'a1', four([25, 30, 34, 40])], [0, 'Amerikano', 'Американо', 'a2', four([22, 26, 30, 34])], [0, 'Latte', 'Латте', 'a3', four([25, 30, 34, 40])], [0, 'Issiq shokolad', 'Горячий шоколад', 'b0', one(33, '200 ml')], [0, 'Flet uayt', 'Флэт уайт', 'b1', one(29, '200 ml')], [0, 'Jaid’s coffee', 'Jaid’s coffee', 'b2', one(45, '400 ml')], [0, 'Raf', 'Раф', 'b3', one(45, '400 ml')],
[1, 'Ays raf', 'Айс раф', 'd0', one(44), '#d9b98a'], [1, 'Ays kapuchino', 'Айс капучино', 'd1', one(40), '#b98a5c'], [1, 'Bambl', 'Бамбл', 'd2', one(36), '#7a3b12'], [1, 'Ays latte', 'Айс латте', 'e0', one(40), '#cfa574'], [1, 'Frapuchino', 'Фрапучино', 'e1', one(48), '#8b5a3a'], [1, 'Ays amerikano', 'Айс американо', 'e2', one(30), '#4a2410'],
[2, 'Smuzi', 'Смузи', 'c0', ['Sitrus / Цитрус', 'Qovun-tarvuz / Дыня-арбуз', 'Konstruktor / Конструктор'].map(v => [v, 32]), '#f59a23'], [2, 'Milksheyk', 'Милкшейк', 'c1', ['Shokoladli / Шоколадный', 'Bananli / Банановый', 'Klassik / Классический', 'Qulupnayli / Клубничный'].map(v => [v, 42]), '#a8714a'], [2, 'Ays ti', 'Айс ти', 'c2', one(28), '#e08a1e'], [2, 'Limonad', 'Лимонад', 'c3', ['Mango-marakuya / Манго-маракуйя', 'Rezavor / Ягодный', 'Marakuya-rezavor / Маракуйя-ягоды'].map(v => [v, 42]), '#f2b01e'], [2, 'Moxito', 'Мохито', 'c4', one(38), '#cfe58a'],
[3, 'Marokash choyi', 'Марокканский чай', 't', one(32), '#7b6a1f'], [3, 'Klassik choy', 'Чай классический', 'k', one(10, '400 ml'), '#8a3d10'], [3, 'Limonli choy', 'Чай лимонный', 'l', one(12, '400 ml'), '#c98a16'], [3, 'Apelsin-qorag‘at choyi', 'Апельсин-смородина', 'f0', one(32), '#9b1c1c'], [3, 'Chakanda-zanjabil', 'Облепиха-имбирь', 'f1', one(32), '#e8920c'], [3, 'Zanjabilli choy', 'Имбирный чай', 'f2', one(32), '#d8b04a'], [3, 'Rezavor choy', 'Ягодный чай', 'f3', one(32), '#a3123a']];
const EX = [['Sut', 'Молоко', 3], ['Laktozasiz sut', 'Безлактозное молоко', 5], ['Qaymoq', 'Сливки', 5], ['Ko‘pirtirilgan qaymoq', 'Взбитые сливки', 5], ['Sirop', 'Сироп', 3], ['Asal', 'Мёд', 5], ['Yalpiz', 'Мята', 3], ['Limon', 'Лимон', 3], ['Espresso', 'Эспрессо', 22], ['Topping', 'Топпинг', 3]];
const AD = [['ул. Малая Кольцевая Дорога', 'Kichik halqa yo‘li', 'Колледж олимпийского резерва', 'Olimpiya zaxiralari kolleji'], ['ул. Шахрисабз, 1', 'Shahrisabz ko‘chasi, 1', 'напротив Детского мира', 'Detskiy mir ro‘parasida'], ['ул. Катта Хирмонтепа', 'Katta Xirmontepa ko‘chasi', 'Globus', 'Globus savdo markazi'], ['ул. Тансыкбаева', 'Tansiqboyev ko‘chasi', 'после Evos', 'Evos’dan keyin']];
const IG = 'https://www.instagram.com/jaidscoffee.uz/', PHONE = '+998 97 707 07 70';
const money = (n, t) => (n * 1000).toLocaleString('ru-RU') + ' ' + t.som;
function Stage() {
  const ref = useRef(); useEffect(() => {
    const w = world(ref.current), M = [machine(), porta(), tamper(), gauge(), machine(true), latte()]; M.forEach((m, i) => { w.s.add(m); external(m, MODELS[['machine', 'porta', 'tamper', 'gauge', 'pull', 'latte'][i]]) });
    const N = innerWidth < 700 ? 28 : 60, bt = grain('#8a5636', 'bean'), beans = new T.InstancedMesh(beanGeo(), phys({ map: bt, normalMap: normalFrom(bt.image, 1.5, 'beanN'), roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }), N), o = new T.Object3D();
    const B = [...Array(N)].map((_, i) => { beans.setColorAt(i, new T.Color().setScalar(.45 + rnd() * .55)); return { x: (rnd() - .5) * 13, z: -rnd() * 6 + 1.2, y: rnd() * 9, s: .09 + rnd() * .1, a: rnd() * 7, b: rnd() * 7, v: .1 + rnd() * .3 } }); beans.frustumCulled = false; w.s.add(beans);
    let p = 0, mx = 0, my = 0, cx = 0, cy = 0, id; const mm = e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5 }; addEventListener('pointermove', mm);
    const loop = ms => {
      id = requestAnimationFrame(loop); if (scrollY > innerHeight * 6) return; const t = (ms || 0) / 1000; p += (Math.min(5, scrollY / innerHeight) - p) * .08; cx += (mx - cx) * .045; cy += (my - cy) * .045; const tall = w.c.aspect < .9, d0 = tall ? 15.5 : 10, a = cx * .38; w.c.position.set(Math.sin(a) * d0, .7 - cy * 2, Math.cos(a) * d0); w.c.lookAt(0, 0, 0);
      M.forEach((m, i) => { const d = i - p; m.visible = Math.abs(d) < .99; m.position.set(tall ? 0 : 1.4 + d * 3, -d * 8 + (tall ? .5 : 0) + Math.sin(t * .8 + i) * .05, 0); m.rotation.set([.04, .5, .15, 0, .02, .85][i], [-.35, -.4, -.3, Math.sin(t * .4) * .25, -.7, t * .15][i] + d * 2.5, 0); m.scale.setScalar(tall ? .85 : i == 4 ? 1.25 : 1); (m.userData.u || []).forEach(u => u.t.value = t) });
      M[2].userData.t.position.y = .3 + Math.abs(Math.sin(t * 1.2)) * .7; M[3].userData.n.rotation.z = 2.36 - 9 / 12 * 4.71 + Math.sin(t * 9) * .015; M[4].userData.s.scale.x = M[4].userData.s.scale.z = 1 + Math.sin(t * 18) * .2;
      B.forEach((b, i) => { o.position.set(b.x, (((b.y - p * 2.5 + t * b.v * .4) % 9) + 9) % 9 - 4.5, b.z); o.rotation.set(b.a + t * b.v, b.b + t * b.v * .7, b.a); o.scale.setScalar(b.s); o.updateMatrix(); beans.setMatrixAt(i, o.matrix) }); beans.instanceMatrix.needsUpdate = true; w.r.render(w.s, w.c)
    }; loop();
    return () => { cancelAnimationFrame(id); removeEventListener('pointermove', mm); w.end() }
  }, []); return <div ref={ref} className="absolute inset-0" />
}
const IMG = {
  a0: import.meta.env.BASE_URL + 'images/amerikano.jpg',
  a1: import.meta.env.BASE_URL + 'images/kapuchino.jpg',
  a2: import.meta.env.BASE_URL + 'images/amerikano.jpg', // <-- latte.jpg o'rniga (yoki kapuchino.jpg)
  a3: import.meta.env.BASE_URL + 'images/limonad.jpg',
  b0: import.meta.env.BASE_URL + 'images/ays-amerikano.jpg',
  b1: import.meta.env.BASE_URL + 'images/ays-kapuchino.jpg',
  b2: import.meta.env.BASE_URL + 'images/smuzi.jpg',
  b3: import.meta.env.BASE_URL + 'images/ays-raf.jpg',
  c0: import.meta.env.BASE_URL + 'images/raf.jpg',
  c1: import.meta.env.BASE_URL + 'images/bambl.jpg',
  c2: import.meta.env.BASE_URL + 'images/frapuchino.jpg',
  c3: import.meta.env.BASE_URL + 'images/jaids-coffee.jpg',
  c4: import.meta.env.BASE_URL + 'images/milksheyk.jpg',
  t: import.meta.env.BASE_URL + 'images/klassik-choy.jpg',
  f0: import.meta.env.BASE_URL + 'images/limonad.jpg',
  f1: import.meta.env.BASE_URL + 'images/moxito.jpg',
  f2: import.meta.env.BASE_URL + 'images/smuzi.jpg',
  f3: import.meta.env.BASE_URL + 'images/ays-ti.jpg',
  d0: import.meta.env.BASE_URL + 'images/limonli-choy.jpg',
  e0: import.meta.env.BASE_URL + 'images/zanjabilli-choy.jpg',
  d1: import.meta.env.BASE_URL + 'images/marokash-choyi.jpg',
  e1: import.meta.env.BASE_URL + 'images/rezavor-choy.jpg',
  d2: import.meta.env.BASE_URL + 'images/apelsin-qoragat.jpg',
  e2: import.meta.env.BASE_URL + 'images/chakanda-zanjabil.jpg',
  k: import.meta.env.BASE_URL + 'images/kakao.jpg',
  l: import.meta.env.BASE_URL + 'images/issiq-shokolad.jpg',
};
const COVER = ["d1", "d2", "d0", "c3", "t", "l", "f0"];
const Pic = ({ k, alt, fit }) => <img src={IMG[k]} alt={alt} className={COVER.includes(k) ? 'h-full w-full object-cover transition duration-500 group-hover:scale-105' : fit} />;
const wrap = 'mx-auto w-full max-w-[1400px] px-6 md:px-[6vw]';
const Icon = ({ n }) => <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<i class="${n}"></i>` }} />;
const tilt = e => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.transform = `perspective(700px) rotateY(${((e.clientX - r.left) / r.width - .5) * 18}deg) rotateX(${-((e.clientY - r.top) / r.height - .5) * 18}deg)` };
function App() {
  const [lg, setLg] = useState('uz'), [cur, setCur] = useState(0), [cat, setCat] = useState(0), [sel, setSel] = useState(null), [v, setV] = useState(0), [ex, setEx] = useState([]), [cart, setCart] = useState([]), [open, setOpen] = useState(false), [f, setF] = useState({ n: '', t: '', b: 0 }), [msg, setMsg] = useState('');
  useEffect(() => { document.body.addEventListener('touchstart', () => { }, { passive: true }); const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target) } }), { threshold: .12 }); document.querySelectorAll('.rv:not(.in)').forEach(n => o.observe(n)); return () => o.disconnect() }, [cat]);
  const t = L[lg], k = lg == 'uz' ? 0 : 1, nm = p => p[1 + k], vn = s => s.includes(' / ') ? s.split(' / ')[k] : s;
  useEffect(() => { const s = () => setCur(Math.round(scrollY / innerHeight)); addEventListener('scroll', s); return () => removeEventListener('scroll', s) }, []);
  const i = Math.min(cur, 5), light = [0, 2, 5].includes(i), fg = light ? '#10234a' : '#fff4dc', total = cart.reduce((a, c) => a + c.pr * c.q, 0);
  useEffect(() => { const m = e => { const r = document.documentElement.style; r.setProperty('--x', e.clientX / innerWidth - .5); r.setProperty('--y', e.clientY / innerHeight - .5) }; addEventListener('pointermove', m); return () => removeEventListener('pointermove', m) }, []);
  const openP = p => { setSel(p); setV(0); setEx([]) };
  const put = () => { const pr = sel[4][v][1] + ex.reduce((a, j) => a + EX[j][2], 0); setCart([...cart, { p: sel, v: sel[4][v][0], ex, pr, q: 1 }]); setSel(null) };
  const qty = (j, d) => setCart(cart.map((c, x) => x == j ? { ...c, q: c.q + d } : c).filter(c => c.q > 0));
  const send = async () => {
    if (!f.n.trim() || !f.t.trim()) return setMsg(t.req); const text = `Jaid’s Coffee\n${f.n}, ${f.t}\n${t.br}: ${AD[f.b][1 - k]}\n` + cart.map(c => `${c.q} × ${nm(c.p)} ${vn(c.v)}${c.ex.length ? ' + ' + c.ex.map(j => EX[j][k]).join(', ') : ''}`).join('\n') + `\n${t.sum}: ${money(total, t)}`;
    window.open('https://ig.me/m/jaidscoffee.uz', '_blank'); try { await navigator.clipboard.writeText(text); setMsg(t.done) } catch (e) { setMsg(t.fail + '\n' + text) }
  };
  const inp = "w-full rounded-lg border border-[#10234a]/30 bg-white p-3 text-[#10234a]", btn = "rounded-full bg-[#1b3f8b] px-6 py-3 font-extrabold text-white";
  return <div className="w-full">
    <header className="fixed inset-x-0 top-0 z-30 flex w-full items-center justify-between gap-2 px-6 py-3 md:px-[6vw] bg-[#f3ead9]/95 text-[#10234a]"><a href="#top" className="btnx slab rounded-lg px-2 text-xl md:text-2xl">Jaid’s</a>
      <nav className="hidden md:flex gap-8 font-semibold">{['menu', 'loc', 'con'].map((h, j) => <a key={h} href={'#' + h} className="navl">{t.nav[j]}</a>)}</nav>
      <div className="flex gap-2"><button className="btnx rounded-full px-3 font-extrabold" onClick={() => setLg(k ? 'uz' : 'ru')}>{k ? 'UZ' : 'RU'}</button><button key={cart.reduce((a, c) => a + c.q, 0)} className={btn + ' buy !px-4 !py-2'} onClick={() => setOpen(true)}>{t.order} ({cart.reduce((a, c) => a + c.q, 0)})</button></div></header>
    <main id="top" className="relative" style={{ height: '600svh' }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden transition-colors duration-700" style={{ background: `radial-gradient(ellipse at 60% 40%,${BG[i]} 30%,${BG[i]}dd 100%),#000`, color: fg }}>
        <div className="depth slab big absolute inset-x-0 top-[14%] text-center opacity-90" style={{ color: i ? 'rgba(255,200,90,.45)' : '#1b3f8b', fontSize: t.w[i].length > 4 ? 'min(21vw,55vh)' : undefined }}>{t.w[i]}</div>
        <Stage /><div className="vig" />
        <div className="absolute bottom-[7%] left-6 md:left-[6vw] max-w-[90%] md:max-w-md"><h1 className="slab text-3xl md:text-5xl">{t.sc[i][0]}</h1><p className="my-3 font-semibold">{t.sc[i][1]}</p><a href="#menu" className={btn + ' inline-block ring-1 ring-white/50'}>{t.menu}</a></div>
        <div className="absolute bottom-3 right-4 text-sm">{t.scroll}</div></div></main>
    <section id="menu" className="relative w-full scroll-mt-16 overflow-hidden bg-[#f3ead9] py-24"><div className="drift slab pointer-events-none absolute -right-10 top-8 text-[22vw] leading-none text-[#1b3f8b]/[.06]">Jaid’s</div><div className={wrap + ' relative'}><h2 className="rv slab text-5xl md:text-7xl">{t.menu}</h2>
      <div className="my-8 flex flex-wrap gap-2">{t.cat.map((c, j) => <button key={j} onClick={() => setCat(j)} className={'btnx rounded-full px-5 py-2.5 font-bold ' + (cat == j ? 'bg-[#1b3f8b] text-white shadow-lg' : 'bg-white')}>{c}</button>)}</div>
      <div className="grid gap-5 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">{P.filter(p => p[0] == cat).map((p, j) => <div key={p[1]} className="rv" style={{ transitionDelay: (j % 4) * 90 + 'ms' }}><button onClick={() => openP(p)} onPointerMove={tilt} onPointerLeave={e => e.currentTarget.style.transform = ''} className="card group flex h-full w-full flex-col overflow-hidden rounded-[2rem] bg-white text-left">
        <span className="stage relative flex aspect-square w-full items-end justify-center overflow-hidden bg-white"><Pic k={p[3]} alt={nm(p)} fit="relative h-[86%] w-auto max-w-full object-contain transition duration-500 group-hover:scale-105" /></span>
        <span className="block w-full p-4"><b className="block text-lg leading-tight">{nm(p)}</b><span className="mt-3 flex items-center justify-between gap-2"><span className="font-extrabold text-[#1b3f8b]">{money(p[4][0][1], t)}</span><span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#10234a] text-2xl text-white transition group-hover:rotate-90 group-hover:bg-[#1b3f8b]">+</span></span></span></button></div>)}</div></div></section>
    <section id="loc" className="w-full scroll-mt-16 bg-[#1b3f8b] py-24 text-white"><div className={wrap}><h2 className="rv slab mb-10 text-4xl md:text-6xl">{t.loc}</h2><div className="grid gap-5 md:grid-cols-2">{AD.map(a => <a key={a[0]} target="_blank" rel="noreferrer" href={'https://yandex.uz/maps/?text=' + encodeURIComponent('Ташкент, ' + a[0])} className="rv group flex gap-4 rounded-3xl bg-white/10 p-6 ring-1 ring-white/20 transition hover:-translate-y-1 hover:bg-white hover:text-[#10234a]">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f3ead9] text-2xl text-[#1b3f8b]"><Icon n="fa-solid fa-location-dot" /></span><span><b className="block text-xl">{a[1 - k]}</b><span className="block opacity-80">{k ? a[2] : a[3]}</span><span className="mt-3 inline-flex items-center gap-2 font-bold"><Icon n="fa-solid fa-map" />{t.map}</span></span></a>)}</div></div></section>
    <footer id="con" className="w-full scroll-mt-16 overflow-hidden bg-[#10234a] pt-20 text-white">
      <div className={wrap}>
        <h2 className="rv slab mb-8 text-4xl md:text-6xl">{t.con}</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {[
            ['fa-solid fa-phone', t.phone || 'Telefon', '+998 97 707 07 70', 'tel:+998977070770'],
            ['fa-brands fa-instagram', 'Instagram', '@jaidscoffee.uz', IG],
          ].map(([ic, a, b, h]) => (
            <a
              key={ic}
              href={h}
              target={h == IG ? '_blank' : undefined}
              rel="noreferrer"
              className="rv flex items-center gap-4 rounded-3xl bg-white/10 p-6 ring-1 ring-white/15 transition hover:bg-white/20"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f3ead9] text-2xl text-[#1b3f8b]">
                <Icon n={ic} />
              </span>
              <span>
                <span className="block opacity-70">{a}</span>
                <b className="text-xl md:text-2xl">{b}</b>
              </span>
            </a>
          ))}
        </div>
        <svg viewBox="0 0 1000 260" className="rv mt-14 block w-full pb-6" aria-hidden="true">
          <text x="10" y="235" textLength="980" lengthAdjust="spacingAndGlyphs" className="slab" fontSize="290" fill="#ffffff2e">
            JAID’S
          </text>
        </svg>
      </div>
    </footer>
    {sel && <div className="fixed inset-0 z-40 flex items-end md:items-center justify-center bg-black/60" onClick={() => setSel(null)}><div onClick={e => e.stopPropagation()} className="max-h-[92vh] w-full md:w-[60vw] overflow-auto rounded-t-3xl md:rounded-3xl bg-[#f3ead9] p-5"><button className="float-right text-2xl" aria-label="close" onClick={() => setSel(null)}>✕</button><h3 className="slab text-3xl">{nm(sel)}</h3><div className="my-4 flex h-[34vh] items-end justify-center overflow-hidden rounded-2xl bg-white"><Pic k={sel[3]} alt={nm(sel)} fit="pop h-[92%] max-h-52 w-auto object-contain" /></div>
      <div className="flex flex-wrap gap-2">{sel[4].map((o, j) => o[0] && <button key={j} onClick={() => setV(j)} className={'rounded-full border border-[#1b3f8b] px-3 py-1 ' + (v == j ? 'bg-[#1b3f8b] text-white' : '')}>{vn(o[0])} · {money(o[1], t)}</button>)}</div>
      <p className="mt-4 mb-2 font-bold">{t.extra}</p><div className="flex flex-wrap gap-2">{EX.map((e, j) => <button key={j} onClick={() => setEx(ex.includes(j) ? ex.filter(x => x != j) : [...ex, j])} className={'rounded-full border px-3 py-1 text-sm ' + (ex.includes(j) ? 'bg-[#10234a] text-white' : 'border-[#10234a]/40')}>{e[k]} +{money(e[2], t)}</button>)}</div>
      <button className={btn + ' mt-5 w-full'} onClick={put}>{t.add} · {money(sel[4][v][1] + ex.reduce((a, j) => a + EX[j][2], 0), t)}</button></div></div>}
    {open && <div className="fixed inset-0 z-40 flex justify-end bg-black/60" onClick={() => setOpen(false)}><aside onClick={e => e.stopPropagation()} className="h-full w-full sm:w-[440px] overflow-auto bg-[#f3ead9] p-5 space-y-3"><button className="float-right text-2xl" aria-label="close" onClick={() => setOpen(false)}>✕</button><h3 className="slab text-3xl">{t.order}</h3>
      {!cart.length ? <p>{t.empty}</p> : <>{cart.map((c, j) => <div key={j} className="flex justify-between gap-2 border-b border-[#10234a]/20 pb-2"><div><b>{nm(c.p)}</b> {vn(c.v)}<div className="text-sm">{c.ex.map(x => EX[x][k]).join(', ')}</div>{money(c.pr * c.q, t)}</div><div className="flex items-center gap-3 text-xl"><button onClick={() => qty(j, -1)}>−</button>{c.q}<button onClick={() => qty(j, 1)}>+</button></div></div>)}
        <p className="slab text-2xl">{t.sum}: {money(total, t)}</p><input className={inp} placeholder={t.name} value={f.n} onChange={e => setF({ ...f, n: e.target.value })} /><input className={inp} type="tel" placeholder={t.tel} value={f.t} onChange={e => setF({ ...f, t: e.target.value })} />
        <select className={inp} value={f.b} onChange={e => setF({ ...f, b: +e.target.value })}>{AD.map((a, j) => <option key={j} value={j}>{a[1 - k]}</option>)}</select><button className={btn + ' w-full'} onClick={send}>{t.copy}</button><p className="whitespace-pre-wrap font-semibold">{msg}</p></>}</aside></div>}
  </div>
}
export default App;
