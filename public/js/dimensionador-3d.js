/* Modelo em corte. O eixo X acompanha o comprimento da peça. */
(() => {
  const turn = Math.PI * 2;
  const cut = [2.62, turn - .30];
  const defaultView = {yaw: -.56, pitch: .60};
  const glandEnds = [-92, 88];
  const glandView = {yaw: -.48, pitch: .65};
  const glandCut = [Math.PI / 2, turn - Math.PI / 6];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const radial = angle => [0, Math.sin(angle), Math.cos(angle)];
  const scale = (v, k) => v.map(n => n * k);
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const subtract = (a, b) => a.map((value, i) => value - b[i]);
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

  function envelope(type) {
    if (type === 'elc') {
      return [-156,156].flatMap(x => [-55,43].flatMap(y => [-65,65].map(z => [x,y,z])));
    }
    const ends = type === 'prensacabo' ? glandEnds : [-156,156];
    const radius = type === 'prensacabo' ? 49 : 64;
    return ends.flatMap(x => Array.from({length:24}, (_, i) => {
      const [,y,z] = radial(turn*i/24);
      return [x,y*radius,z*radius];
    }));
  }

  function makeMesh(type, material, cables) {
    const vertices = [];
    const color = hex => rgb(hex);
    const face = (points, normal, tint, moves = 0) => {
      for (const i of points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
        vertices.push(...points[i], ...normal, ...tint, moves);
      }
    };
    const point = (x, radius, angle, y = 0, z = 0) =>
      [x, y + radius * Math.sin(angle), z + radius * Math.cos(angle)];

    // Abertura real na malha do tubo. Os extremos e a borda do corte têm espessura.
    function tube(start, end, r1, r2, bore, range, tint, facets = 40) {
      const [from, to] = range;
      const xAt = (x, a) => typeof x === 'function' ? x(a) : x;
      for (let i = 0; i < facets; i++) {
        const a = from + (to - from) * i / facets;
        const b = from + (to - from) * (i + 1) / facets;
        const a1 = xAt(start, a), b1 = xAt(start, b), a2 = xAt(end, a), b2 = xAt(end, b);
        const p = point(a1, r1, a), q = point(b1, r1, b);
        const r = point(b2, r2, b), s = point(a2, r2, a);
        const u = point(a1, bore, a), v = point(b1, bore, b);
        const w = point(b2, bore, b), x = point(a2, bore, a);
        const n = radial((a + b) / 2);
        face([p, q, r, s], n, tint);
        face([u, v, w, x], scale(n, -1), scale(tint, .82));
        face([p, q, v, u], [-1, 0, 0], tint);
        face([s, r, w, x], [1, 0, 0], tint);
        if (to - from < turn - .01) {
          if (i === 0) face([p, s, x, u], [0, -Math.cos(a), Math.sin(a)], scale(tint, 1.12));
          if (i === facets - 1) face([q, r, w, v], [0, Math.cos(b), -Math.sin(b)], scale(tint, 1.12));
        }
      }
    }

    function box(x1, x2, y1, y2, z1, z2, tint) {
      const a = [x1,y1,z1], b = [x2,y1,z1], c = [x2,y2,z1], d = [x1,y2,z1];
      const e = [x1,y1,z2], f = [x2,y1,z2], g = [x2,y2,z2], h = [x1,y2,z2];
      face([a,b,c,d],[0,0,-1],tint); face([e,f,g,h],[0,0,1],tint);
      face([a,b,f,e],[0,-1,0],tint); face([d,c,g,h],[0,1,0],tint);
      face([a,d,h,e],[-1,0,0],tint); face([b,c,g,f],[1,0,0],tint);
    }

    function drawCableGland(plastic, cableRadius) {
      const body = color(plastic ? '#394a5c' : '#a9b7c2');
      const nut = color(plastic ? '#46596d' : '#c0cbd2');
      const threads = color(plastic ? '#53677a' : '#90a3b3');
      const rubber = color('#313a43');
      const collet = color('#dfdccc');
      const flat = Math.PI / 3;
      const hexRadius = (radius, angle) => radius * Math.cos(flat / 2) /
        Math.cos((angle % flat) - flat / 2);
      const cutColor = tint => tint.map(channel => .24 + channel * .72);

      // Cada perfil descreve uma peça anular com diâmetro interno próprio.
      // As faces planas e os chanfros da porca fazem parte da malha.
      function profile(rings, tint, range = glandCut, facets = 48) {
        const [from, to] = range;
        function vertex([x, outer, bore, hex], angle, inside) {
          const radius = inside ? bore : hex ? hexRadius(outer, angle) : outer;
          return point(x, radius, angle);
        }
        for (let i = 0; i < rings.length - 1; i++) {
          for (let j = 0; j < facets; j++) {
            const a = from + (to-from)*j/facets;
            const b = from + (to-from)*(j+1)/facets;
            const [p,q,r,s,u,v,w,x] = [false,true].flatMap(inside =>
              [vertex(rings[i],a,inside),vertex(rings[i],b,inside),
               vertex(rings[i+1],b,inside),vertex(rings[i+1],a,inside)]);
            let outward = cross(subtract(s,p), subtract(q,p));
            if (dot(outward, radial((a+b)/2)) < 0) outward = scale(outward,-1);
            face([p,q,r,s],outward,tint);
            face([u,v,w,x],scale(radial((a+b)/2),-1),scale(tint,.84));
            if (i === 0) face([p,q,v,u],[-1,0,0],tint);
            if (i === rings.length - 2) face([s,r,w,x],[1,0,0],tint);
            if (j === 0) face([p,s,x,u],[0,-Math.cos(a),Math.sin(a)],cutColor(tint));
            if (j === facets - 1) face([q,r,w,v],[0,Math.cos(b),-Math.sin(b)],cutColor(tint));
          }
        }
      }

      // Porca de aperto: boca arredondada, transição chanfrada e seis faces de chave.
      profile([
        [-68,24,14.5],[-66,28,17],[-61,31,21],[-53,36,25],[-45,39,30],
        [-39,45,31,true],[-22,45,31,true],[-16,42,31,true]
      ],nut);

      // Vedação comprimida contra o cabo e garras da bucha de pressão.
      const sealBore = cableRadius + .35;
      profile([[-66,16,sealBore],[-62,19,sealBore],[-54,23,sealBore],
        [-44,27,sealBore],[-29,25,sealBore],[-25,23,sealBore]],rubber);
      for (let angle = glandCut[0]; angle < glandCut[1]; angle += Math.PI / 6) {
        const edge = Math.min(angle + Math.PI / 6 - .065, glandCut[1]);
        profile([[-39,29,26],[-29,30,25.5],[-18,29,24]],collet,[angle,edge],6);
      }

      profile([[-15,32,20],[-11,32,20]],rubber);
      profile([[-11,37,20],[-6,46,20,true],[15,46,20,true],[20,36,19]],body);
      profile([[20.5,34,20],[23.5,34,20],[25,32,20]],rubber);

      // Haste de montagem e um filete helicoidal, em vez de anéis sobrepostos.
      profile([[25,27,19],[61,27,19],[66,23.5,19]],body);
      for (let x = 24; x <= 57; x += 5.8) {
        const helix = angle => x + 5.8 * angle / turn;
        tube(helix, angle => helix(angle) + 1.8,29.5,29.5,26.9,glandCut,threads,48);
      }
    }

    let ends = [-156, 156];
    const full = [0, turn];
    if (type === 'elc') {
      const metal = color('#a2b7c8');
      // O fundo tem rasgos abertos entre as longarinas e as travessas.
      for (const [left, right] of [[-63,-39],[-29,29],[39,63]]) box(-156,156,-55,-50,left,right,metal);
      for (let x = -156; x < 156; x += 19) {
        const end = Math.min(x + 7, 156);
        box(x,end,-55,-50,-39,-29,metal); box(x,end,-55,-50,29,39,metal);
      }
      box(-156,156,-55,15,-65,-60,metal);
      box(-156,156,25,42,-65,-60,metal);
      for (let x = -156; x < 156; x += 26) box(x,Math.min(x+10,156),15,25,-65,-60,metal);
      box(149,156,15,25,-65,-60,metal);
      box(-156,156,38,43,-65,-52,metal);
      box(-156,156,-55,-38,60,65,metal);
      for (const [left,right] of [[-156,-141],[141,156]]) {
        box(left,right,-38,42,60,65,metal);
        box(left,right,38,43,52,65,metal);
      }
    } else if (type === 'prensacabo') {
      ends = glandEnds;
      drawCableGland(material === 'Plástico', cables[0]?.radius ?? 12);
    } else {
      const metal = color(type === 'galv' ? '#a7bac9' : type === 'seal' ? '#5c7186' : '#3e556b');
      tube(-148,148,56,56,50,cut,metal);
      tube(-156,-148,58,58,50,full,metal);
      tube(148,156,58,58,50,full,metal);
      if (type === 'pead') {
        for (let x = -145; x <= 138; x += 13) tube(x,x+7,63,63,56,cut,metal,28);
      } else if (type === 'seal') {
        // Cada espira avança na direção X ao percorrer a circunferência.
        const steel = color('#9caebd');
        for (let x = -150; x <= 138; x += 10) {
          const winding = a => x + 10 * a / turn;
          tube(winding,a => winding(a)+2.1,58,58,56,cut,steel,26);
        }
      } else {
        for (let i = 0; i < 4; i++) {
          for (const x of [-147 + i * 5, 129 + i * 5]) tube(x,x+2,57.6,57.6,56,cut,color('#8097ab'),24);
        }
      }
    }

    for (const cable of cables) {
      const [start,end] = ends;
      const tint = color(cable.color);
      const at = (x, r, a) => point(x, r, a, -cable.y, cable.x);
      for (let i = 0; i < 20; i++) {
        const a = i * turn / 20, b = (i + 1) * turn / 20, r = cable.radius;
        face([at(start,r,a),at(start,r,b),at(end,r,b),at(end,r,a)],radial((a+b)/2),tint,1);
        for (const x of ends) {
          const n = [x === start ? -1 : 1,0,0];
          face([at(x,r,a),at(x,r,b),at(x,r*.62,b),at(x,r*.62,a)],n,tint,1);
          face([at(x,r*.62,a),at(x,r*.62,b),at(x,r*.34,b),at(x,r*.34,a)],n,color('#d9e0e7'),1);
          face([at(x,r*.34,a),at(x,r*.34,b),at(x,0,0)],n,color('#bb7846'),1);
        }
      }
    }
    return new Float32Array(vertices);
  }

  function createRenderer() {
    const surface = document.createElement('canvas');
    const gl = surface.getContext('webgl', {alpha: true, antialias: true, preserveDrawingBuffer: true});
    if (!gl) return null;
    const program = gl.createProgram();
    const shader = (type, code) => {
      const source = gl.createShader(type);
      gl.shaderSource(source, code);
      gl.compileShader(source);
      if (!gl.getShaderParameter(source, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(source));
      gl.attachShader(program, source);
      gl.deleteShader(source);
    };
    shader(gl.VERTEX_SHADER, `
      attribute vec3 point, normal, color;
      attribute float cable;
      uniform vec3 right, up;
      uniform mediump vec3 front;
      uniform vec2 zoom, center;
      uniform float progress, entry;
      varying mediump vec3 tint, direction;
      void main() {
        vec3 p = point;
        if (cable > .5) p.x = mix(entry, p.x, progress);
        float depth = 680.0 - dot(p, front);
        vec2 screen = vec2(dot(p, right), dot(p, up)) * zoom - center * depth;
        gl_Position = vec4(screen, depth * 1.625 - 687.5, depth);
        tint = color;
        direction = normal;
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform mediump vec3 front;
      varying mediump vec3 tint, direction;
      void main() {
        vec3 n = normalize(direction);
        vec3 light = normalize(vec3(-.44, .84, .48));
        float diffuse = max(dot(n, light), 0.0);
        float shine = pow(max(dot(n, normalize(light + front)), 0.0), 18.0);
        gl_FragColor = vec4(tint * (.67 + diffuse * .46) + vec3(shine * .14), 1.0);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, size, offset] of [['point',3,0],['normal',3,12],['color',3,24],['cable',1,36]]) {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 40, offset);
    }
    const uniforms = Object.fromEntries(['right','up','front','zoom','center','progress','entry'].map(name => [name, gl.getUniformLocation(program, name)]));
    gl.enable(gl.DEPTH_TEST);
    let lastMesh;
    return (canvas, mesh, outline, view, progress, entry, framing) => {
      if (gl.isContextLost()) return false;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return true;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const width = Math.round(bounds.width * ratio), height = Math.round(bounds.height * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
        gl.viewport(0, 0, width, height);
      }
      if (lastMesh !== mesh) {
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
        lastMesh = mesh;
      }
      const x = Math.cos(view.yaw), z = Math.sin(view.yaw);
      const y = Math.sin(view.pitch), level = Math.cos(view.pitch);
      const front = [z*level, y, x*level], right = [x, 0, -z], up = [-z*y, level, -x*y];
      gl.uniform3fv(uniforms.front, front);
      gl.uniform3fv(uniforms.right, right);
      gl.uniform3fv(uniforms.up, up);
      // Enquadre a peça em todos os ângulos, inclusive com a ponta na vertical.
      const points = outline.map(p => {
        const perspective = 680 / (680 - dot(p,front));
        return [dot(p,right)*perspective, dot(p,up)*perspective];
      });
      const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
      const left = Math.min(...xs), rightEdge = Math.max(...xs);
      const bottom = Math.min(...ys), top = Math.max(...ys);
      const zoom = Math.min(width/framing[0],height/framing[1],width/(rightEdge-left)/1.13,height/(top-bottom)/1.14);
      gl.uniform2f(uniforms.zoom, zoom*1360/width, zoom*1360/height);
      gl.uniform2f(uniforms.center, (rightEdge+left)*zoom/width, (top+bottom)*zoom/height);
      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.entry, entry);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 10);
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(surface, 0, 0);
      return true;
    };
  }

  class ModelView extends HTMLElement {
    connectedCallback() {
      this.canvas = this.querySelector('canvas');
      this.reset = this.querySelector('.dv-reset-view');
      this.initialView = defaultView;
      this.view = {...this.initialView};
      this.progress = 1;
      this.observer = new ResizeObserver(() => this.paint());
      this.observer.observe(this.canvas);
      this.canvas.onpointerdown = event => {
        if (event.button !== 0) return;
        this.canvas.setPointerCapture(event.pointerId);
        this.drag = [event.clientX,event.clientY];
      };
      this.canvas.onpointermove = event => {
        if (!this.drag || !this.canvas.hasPointerCapture(event.pointerId)) return;
        this.rotate((event.clientX - this.drag[0]) * .015, (event.clientY - this.drag[1]) * .013);
        this.drag = [event.clientX,event.clientY];
      };
      this.canvas.onlostpointercapture = () => { this.drag = null; };
      this.canvas.onkeydown = event => {
        const directions = {ArrowLeft:[-.14,0], ArrowRight:[.14,0], ArrowUp:[0,-.13], ArrowDown:[0,.13]};
        if (event.key === 'Home') this.reset.click();
        else if (directions[event.key]) this.rotate(...directions[event.key]);
        else return;
        event.preventDefault();
      };
      this.reset.onclick = () => {
        this.view = {...this.initialView};
        this.paint();
      };
    }
    disconnectedCallback() {
      this.observer?.disconnect();
      cancelAnimationFrame(this.frame);
    }
    setModel(type, material, cables) {
      try {
        if (renderer === undefined) renderer = createRenderer();
        if (!renderer) return;
        const isGland = type === 'prensacabo';
        this.mesh = makeMesh(type, material, cables);
        this.outline = envelope(type);
        this.entry = isGland ? glandEnds[0] : -156;
        this.initialView = isGland ? glandView : defaultView;
        this.framing = isGland ? [245,163] : [365,218];
        this.view = {...this.initialView};
        if (this.paint()) {
          this.dataset.ready = 'true';
          if (cables.length) this.play();
        }
      } catch (error) {
        console.warn('Vista 3D indisponível. Usando o corte longitudinal.', error);
      }
    }
    rotate(yaw, pitch) {
      this.view.yaw = (this.view.yaw + yaw) % turn;
      this.view.pitch = Math.max(-1.35, Math.min(1.35, this.view.pitch + pitch));
      this.paint();
    }
    play() {
      cancelAnimationFrame(this.frame);
      if (motion.matches) {
        this.progress = 1;
        this.paint();
        return;
      }
      const start = performance.now();
      const animate = time => {
        const elapsed = Math.min(1, (time - start) / 1350);
        this.progress = 1 - Math.pow(1 - Math.max(0, elapsed), 2);
        if (this.paint() && elapsed < 1) this.frame = requestAnimationFrame(animate);
      };
      this.progress = 0;
      this.paint();
      this.frame = requestAnimationFrame(animate);
    }
    paint() {
      if (!this.mesh) return false;
      const ready = renderer(this.canvas, this.mesh, this.outline, this.view, Math.max(.0001, this.progress), this.entry, this.framing);
      if (!ready) delete this.dataset.ready;
      return ready;
    }
  }
  customElements.define('dimensionador-modelo', ModelView);
})();
