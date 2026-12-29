/* El agua: trazos de grabado que se mueven, dibujados con WebGL */
window.crearRio = (caja, opciones) => {
  'use strict';
  const lienzo = document.createElement('canvas');
  lienzo.className = 'rio__vivo';
  const gl = lienzo.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 R;uniform float T,E;uniform vec2 S;uniform vec3 papel,tinta,acento;uniform vec4 O[5];uniform float filas,densidad;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/E;vec2 r=R/E;
  float d=clamp(p.y/r.y,0.,1.);
  float olas=0.;
  for(int i=0;i<5;i++){
    vec2 q=p-O[i].xy;q.y*=2.6;float l=length(q),e=O[i].z,k=O[i].w;
    olas+=k*exp(-e*1.1)*sin(l*.11-e*7.)*smoothstep(e*105.+30.,e*105.-30.,l)*exp(-l*.006);
  }
  float v=filas*pow(d+.004,.66)+olas*.55;
  float dv=filas*.66*pow(d+.004,-.34)/r.y/E;
  float f=floor(v),c=abs(fract(v)-.5)+(n(p*vec2(.16,.5))-.5)*.13;
  float dr=pow(max(f+.5,.1)/filas,1.515);
  float esc=mix(30.,120.,dr),s=h(vec2(f,3.));
  float x=(p.x-S.x)/esc;
  float a=n(vec2(x*.55+s*60.+T*(.10+.16*s),f*1.7+T*.09))+olas*.12;
  float g=clamp((a-densidad)*1.7,0.,.34);
  float t=(1.-smoothstep(-dv,dv,c-g))*step(.02,g);
  float ancho=S.y*(.62+.55*dr);
  float b=n(vec2(x*1.5+s*31.-T*.22,f*2.3+T*.35));
  float m=1.-abs(p.x-S.x)/ancho+(b-.55)*.95+olas*.25;
  float z=clamp(m*.95,0.,.60);
  float o=(1.-smoothstep(-dv,dv,c-z))*step(.02,z);
  float b2=n(vec2(x*.9-s*17.+T*.3,f*3.1));
  float gb=clamp((b2-.66)*1.4,0.,.2);
  float br=(1.-smoothstep(-dv,dv,c-gb))*step(.02,gb)*step(.35,m);
  vec3 col=mix(papel,tinta,t*step(m,.42));
  col=mix(col,acento,o);
  col=mix(col,vec3(1.,.90,.70),br);
  gl_FragColor=vec4(col,1.);
}`;
  const hacer = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, hacer(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, hacer(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = {};
  ['R', 'T', 'E', 'S', 'papel', 'tinta', 'acento', 'O', 'filas', 'densidad'].forEach(k => { u[k] = gl.getUniformLocation(prog, k); });
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  gl.uniform3fv(u.papel, rgb(opciones.papel));
  gl.uniform3fv(u.tinta, rgb(opciones.tinta));
  gl.uniform3fv(u.acento, rgb(opciones.acento));
  gl.uniform1f(u.densidad, opciones.densidad || .56);

  const ondas = Array.from({ length: 5 }, () => ({ x: 0, y: 0, t: -99, k: 0 }));
  let turno = 0, ancho = 0, alto = 0, escala = 1, visible = false, cuadro = 0, antes = 0, listo = false;
  const medir = () => {
    escala = Math.min(devicePixelRatio || 1, 1.75);
    ancho = caja.clientWidth; alto = caja.clientHeight;
    lienzo.width = Math.round(ancho * escala); lienzo.height = Math.round(alto * escala);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform2f(u.R, lienzo.width, lienzo.height);
    gl.uniform1f(u.E, escala);
    gl.uniform1f(u.filas, opciones.filas || Math.max(10, alto / 9.5));
  };
  const pintar = ms => {
    cuadro = visible ? requestAnimationFrame(pintar) : 0;
    if (ms - antes < 31) return;
    antes = ms;
    const t = ms / 1000, s = opciones.sol();
    gl.uniform1f(u.T, t % 3600);
    gl.uniform2f(u.S, s.x, s.w);
    const datos = [];
    ondas.forEach(o => datos.push(o.x, o.y, Math.min(t - o.t, 20), o.k));
    gl.uniform4fv(u.O, datos);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!listo) { listo = true; lienzo.classList.add('rio__vivo--listo'); }
  };
  caja.append(lienzo);
  medir();
  new ResizeObserver(medir).observe(caja);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible && !cuadro) cuadro = requestAnimationFrame(pintar);
  }).observe(caja);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden && caja.getBoundingClientRect().bottom > 0;
    if (visible && !cuadro) cuadro = requestAnimationFrame(pintar);
  });
  lienzo.addEventListener('webglcontextlost', () => lienzo.remove());

  /* tocar el agua hace ondas */
  let ux = -99, uy = -99;
  const onda = (cx, cy, k) => {
    const b = caja.getBoundingClientRect(), x = cx - b.left, y = cy - b.top;
    if (y < 0 || y > b.height || x < 0 || x > b.width) return;
    if (k < 1 && Math.hypot(x - ux, y - uy) < 46) return;
    ux = x; uy = y;
    ondas[turno = (turno + 1) % 5] = { x, y, t: performance.now() / 1000, k };
  };
  addEventListener('pointermove', e => { if (visible && e.pointerType === 'mouse') onda(e.clientX, e.clientY, .55); }, { passive: true });
  addEventListener('pointerdown', e => { if (visible) onda(e.clientX, e.clientY, 1.2); }, { passive: true });
  return { onda };
};
