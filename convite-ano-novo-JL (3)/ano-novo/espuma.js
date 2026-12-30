/* Espuma de champanhe: desenhada em tempo real na placa de vídeo (WebGL),
   com alternativa em Canvas 2D para aparelhos sem suporte. */
(function () {
  "use strict";

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 uRes,uOrig;uniform float uT,uCover,uDrain,uSlide;",
    /* sorteios lidos de uma textura fixa: iguais em qualquer placa de vídeo, sem emendas */
    "uniform sampler2D uN;",
    "vec4 ale(vec2 i){return texture2D(uN,(i+.5)/256.);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uN,(i+f+.5)/256.).r;}",
    "float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.7;a*=.5;}return s;}",
    /* bolha visível mais alta nesta célula: xy = posição na bolha, z = altura */
    "vec3 bolhas(vec2 p,float dens){vec2 i=floor(p),f=fract(p);vec3 best=vec3(0.);",
    " for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));",
    "  vec4 a=ale(i+g);if(a.b>dens||a.a<uDrain*1.25-.12)continue;vec4 b=ale(i+g+vec2(37.,17.));",
    "  float r=.4+.54*b.g*b.b;vec2 c=g+.05+.9*a.rg+.04*sin(uT*1.7+6.28*a.rg);",
    "  vec2 v=(f-c)/r;float d=dot(v,v);if(d<1.){float z=sqrt(1.-d)*r;if(z>best.z)best=vec3(v,z);}}",
    " return best;}",
    "vec3 pinta(vec3 col,vec3 b,float forca){if(b.z<=0.)return col;",
    " vec3 n=vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy))));vec3 L=normalize(vec3(-.5,.65,.6));",
    " float dif=dot(n,L)*.5+.5;float rim=pow(1.-n.z,2.);",
    " vec3 c=mix(vec3(.80,.69,.47),vec3(1.,.985,.94),dif);",
    " c=mix(c,col*1.03,n.z*.45);",
    " c=mix(c,vec3(.98,.82,.46),rim*smoothstep(.1,-.8,n.y)*.8);",
    " c+=vec3(1.)*pow(max(dot(n,L),0.),38.)*.75;",
    " c+=vec3(1.,.9,.65)*pow(max(dot(n,normalize(vec3(.6,-.6,.5))),0.),24.)*.45;",
    " float e=smoothstep(0.,.12,n.z);return mix(col,c,forca*e);}",
    "void main(){",
    " vec2 p=gl_FragCoord.xy/uRes.y;float asp=uRes.x/uRes.y;vec2 o=uOrig*vec2(asp,1.);",
    /* avanço: a frente nasce no gargalo e cresce em direção à tela */
    " vec2 dv=p-o;float d=length(dv*vec2(1.,.92));",
    " float warp=fbm(p*4.2+vec2(0.,-uT*.6))-.47;",
    " float far=max(max(length(o),length(o-vec2(asp,0.))),max(length(o-vec2(0.,1.)),length(o-vec2(asp,1.))));",
    " float R=uCover*(far+.34);",
    " float cov=smoothstep(R+.015,R-.075,d+warp*.42);",
    " float halo=smoothstep(R+.17,R-.02,d+warp*.42)*step(.001,uCover);",
    " if(halo<=0.){gl_FragColor=vec4(0.);return;}",
    /* escorrimento: cada coluna desce em um ritmo, formando línguas de espuma */
    " float col1=vn(vec2(p.x*9.,3.1)),col2=vn(vec2(p.x*23.,8.7));",
    " vec2 q=p;q.y+=uSlide*(.55+.9*col1+.25*col2);",
    " float zoom=1.+min(uT,6.)*.035;vec2 qc=(q-vec2(asp*.5,.5))/zoom;",
    " float topo=1.22-uDrain*1.85+(col1-.5)*.42+(col2-.5)*.16+(fbm(p*6.+vec2(0.,uT*.25))-.5)*.3;",
    " float resta=smoothstep(topo+.07,topo-.11,p.y);",
    " float furo=fbm(vec2(q.x*5.2,q.y*3.4)+31.);",
    " float k=mix(.02,.86,uDrain);",
    " resta*=smoothstep(k-.05,k+.05,furo+(1.-uDrain)*.22);",
    " resta*=1.-smoothstep(.86,1.,uDrain);",
    /* volume cremoso iluminado */
    " float e=.012;vec2 s=qc*5.5+vec2(0.,uT*.08);",
    " float h=fbm(s),hx=fbm(s+vec2(e*5.5,0.)),hy=fbm(s+vec2(0.,e*5.5));",
    " vec3 n=normalize(vec3((h-hx)*9.,(h-hy)*9.,1.));float dif=max(dot(n,normalize(vec3(-.5,.7,.55))),0.);",
    " vec3 c=mix(vec3(.82,.72,.52),vec3(.995,.975,.915),clamp(dif*.85+h*.35,0.,1.));",
    " c*=.95+.09*vn(qc*150.);",
    " c=pinta(c,bolhas(qc*46.+11.,.92),.62);",
    " c=pinta(c,bolhas(qc*19.+vec2(uT*.05,0.),.6),.72);",
    " vec3 g=bolhas(qc*(8.-min(uT,5.)*.25)+4.,.3);c=pinta(c,g,.8);",
    /* luz dourada na borda e translucidez */
    " float borda=1.-smoothstep(R-.22,R,d+warp*.42);",
    " c=mix(vec3(.93,.76,.42),c,.45+.55*borda);",
    " float a=cov*resta;",
    " float fina=smoothstep(.0,.55,a);",
    " a*=mix(1.,.62+.38*smoothstep(.2,.7,h),uDrain);",
    " if(g.z>0.){float anel=smoothstep(.55,.98,length(g.xy));a*=mix(1.,.55+.45*anel,(1.-fina*.6)*.8);",
    "  a=max(a,(halo-cov)*resta*(.25+.6*anel));}",
    " a=clamp(a,0.,1.);",
    " gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}"
  ].join("\n");

  function criarGL(cv) {
    var gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    function sh(tipo, src) {
      var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!v || !f) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var dados = new Uint8Array(256 * 256 * 4), semente = 20270101;
    for (var k = 0; k < dados.length; k++) { semente = (semente * 48271) % 2147483647; dados[k] = semente >>> 8 & 255; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, dados);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    var U = {};
    ["uRes", "uOrig", "uT", "uCover", "uDrain", "uSlide"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var perdido = false, ultimo = 0, media = 16, qualidade = 1;
    cv.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); perdido = true; });
    return {
      desenhar: function (s) {
        if (perdido) return false;
        /* aparelho mais fraco: reduz a resolução para manter a fluidez */
        var agora = performance.now(), passo = ultimo ? agora - ultimo : 16; ultimo = agora;
        media = media * .9 + Math.min(passo, 100) * .1;
        if (media > 34 && qualidade > .5) { qualidade *= .82; media = 20; }
        var esc = qualidade * Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(520000 / (innerWidth * innerHeight)));
        var w = Math.round(innerWidth * esc), h = Math.round(innerHeight * esc);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
        gl.uniform2f(U.uRes, w, h);
        gl.uniform2f(U.uOrig, s.ox / innerWidth, 1 - s.oy / innerHeight);
        gl.uniform1f(U.uT, s.t); gl.uniform1f(U.uCover, s.cover);
        gl.uniform1f(U.uDrain, s.drain); gl.uniform1f(U.uSlide, s.slide);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return true;
      }
    };
  }

  function criar2D(cv) {
    var c = cv.getContext("2d");
    if (!c) return { desenhar: function () { return false; } };
    var bolha = document.createElement("canvas"); bolha.width = bolha.height = 128;
    var b = bolha.getContext("2d");
    var g = b.createRadialGradient(44, 40, 4, 64, 64, 63);
    g.addColorStop(0, "#fff"); g.addColorStop(.45, "#fbf4e2"); g.addColorStop(.86, "#e3cd98"); g.addColorStop(1, "rgba(212,175,95,0)");
    b.fillStyle = g; b.fillRect(0, 0, 128, 128);
    var lista = [], i;
    for (i = 0; i < 620; i++) lista.push({ x: Math.random(), y: Math.random(), r: .035 + Math.pow(Math.random(), 2) * .09, v: .6 + Math.random(), s: Math.random() });
    return {
      desenhar: function (s) {
        var w = innerWidth, h = innerHeight;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        c.clearRect(0, 0, w, h);
        var lado = Math.max(w, h), alcance = s.cover * Math.hypot(w, h) * 1.15;
        for (var i = 0; i < lista.length; i++) {
          var q = lista[i], x = q.x * w, y = q.y * h;
          var k = Math.min(1, Math.max(0, (alcance - Math.hypot(x - s.ox, y - s.oy)) / (lado * .18)));
          if (!k || q.s < s.drain * 1.15 - .1) continue;
          var r = q.r * lado * (.4 + .6 * k);
          c.globalAlpha = k * (1 - s.drain * s.drain);
          c.drawImage(bolha, x - r, y + s.slide * q.v * h - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
        return true;
      }
    };
  }

  window.criarEspuma = function (cv) {
    var r = null;
    try { r = criarGL(cv); } catch (e) { console.warn(e); }
    if (r) return r;
    var novo = cv.cloneNode(false); cv.parentNode.replaceChild(novo, cv);
    var d = criar2D(novo); d.canvas = novo;
    return d;
  };
})();
