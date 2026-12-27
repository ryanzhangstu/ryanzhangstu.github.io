/* The studio is a self-contained WebGL 2 renderer. All meshes and markings
   are built locally. Coordinates use a right-handed, Y-up frame. */
(() => {
  'use strict';

  const PI = Math.PI,
    sin = Math.sin,
    cos = Math.cos;
  const unit = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const xRot = (a) => [1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a)];
  const yRot = (a) => [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)];
  const zRot = (a) => [cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const scaled = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const rotate = (m, v) => [
    m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
    m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
    m[2] * v[0] + m[5] * v[1] + m[8] * v[2],
  ];
  const multiply = (a, b) => [
    ...rotate(a, b.slice(0, 3)),
    ...rotate(a, b.slice(3, 6)),
    ...rotate(a, b.slice(6, 9)),
  ];
  const orientation = (pitch, yaw, roll) => multiply(zRot(roll), multiply(xRot(pitch), yRot(yaw)));
  const faces = [unit, yRot(PI / 2), xRot(-PI / 2), yRot(PI), yRot(-PI / 2), xRot(PI / 2)];

  // One interleaved indexed mesh, animated by the individual modules' transforms.
  function makeMesh() {
    const data = [],
      indices = [],
      centers = [];
    let id = -1,
      origin = [0, 0, 0],
      frame = unit;
    const joint = (p) => {
      id++;
      centers.push(p);
    };
    const local = (p, r, draw) => {
      const previous = [origin, frame];
      origin = add(origin, rotate(frame, p));
      frame = multiply(frame, r);
      draw();
      [origin, frame] = previous;
    };
    const face = (side, draw, distance = 0.48) =>
      local(rotate(faces[side], [0, 0, distance]), faces[side], draw);

    function vertex(p, n, finish, tile = 0, u = 0, v = 0) {
      data.push(...add(origin, rotate(frame, p)), ...rotate(frame, n), id, finish, tile, u, v);
    }
    function quad(a, b, c, d) {
      indices.push(a, b, d, b, c, d);
    }

    // Each face meets its neighbours at 45 degrees, including on spherical corners.
    function box(size, radius, finish, tiles = [], segments = 6) {
      const span = size.map((s) => s / 2 - radius);
      const slope = [];
      for (let sign of [-1, 1])
        for (let j = 0; j <= segments; j++) {
          slope.push([sign, sign * Math.tan(((sign < 0 ? segments - j : j) * PI) / (4 * segments))]);
        }
      const n = slope.length;
      for (let side = 0; side < 6; side++) {
        const r = faces[side];
        const ext = rotate(r, span).map(Math.abs);
        const dims = rotate(r, size).map(Math.abs);
        const start = data.length / 11;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const [sx, a] = slope[i],
              [sy, b] = slope[j];
            const normal = scaled([a, b, 1], 1 / Math.hypot(a, b, 1));
            const pos = add([sx * ext[0], sy * ext[1], ext[2]], scaled(normal, radius));
            vertex(
              rotate(r, pos),
              rotate(r, normal),
              finish,
              tiles[side],
              0.5 + pos[0] / dims[0],
              0.5 - pos[1] / dims[1]
            );
            const k = start + j * n + i;
            if (i && j) quad(k - n - 1, k - n, k, k - 1);
          }
      }
    }

    // Turn a chamfered circular push button or a dial around its local Z axis.
    function disc(radius, height, bevel, finish, tile = 0, teeth = 0) {
      const steps = teeth ? teeth * 4 : 64,
        top = radius - bevel;
      const profile = [[radius, 0, 1, 0]];
      for (let k = 0; k <= 5; k++) {
        const t = (PI * k) / 10;
        profile.push([top + bevel * cos(t), height - bevel + bevel * sin(t), cos(t), sin(t)]);
      }
      profile.push([0, height, 0, 1]);
      const start = data.length / 11;
      for (let j = 0; j < profile.length; j++) {
        const [r, z, nr, nz] = profile[j];
        for (let i = 0; i <= steps; i++) {
          const a = (2 * PI * i) / steps;
          const rr = teeth && j < 4 ? r - 0.006 * (1 + cos(teeth * a)) : r;
          const b = a + (teeth && j < 4 ? -0.45 * sin(teeth * a) : 0);
          vertex(
            [rr * cos(a), rr * sin(a), z],
            [nr * cos(b), nr * sin(b), nz],
            finish,
            tile,
            0.5 + (0.5 * r * cos(a)) / radius,
            0.5 - (0.5 * r * sin(a)) / radius
          );
          const k = start + j * (steps + 1) + i;
          if (i && j) quad(k - steps - 2, k - steps - 1, k, k - 1);
        }
      }
    }
    return { data, indices, centers, joint, local, face, box, disc };
  }

  const ivory = 0,
    ink = 1,
    accent = 2,
    alloy = 3,
    rubber = 4,
    lamp = 5,
    porcelain = 6;
  const star = 1,
    speaker = 2,
    code = 3,
    vents = 4,
    ring = 5,
    tick = 6,
    fastener = 7,
    label = 8,
    orbital = 9,
    grid = 10,
    slots = 11,
    wordmark = 12,
    wave = 13,
    bars = 14,
    dots = 15;

  function instrument() {
    const m = makeMesh();
    const { joint, local, face, box, disc } = m;
    const types = [
      // Back, middle and front planes, each specified top row first.
      [alloy, ink, ivory, ivory, accent, ink, accent, porcelain, ivory],
      [ivory, alloy, ink, ink, rubber, ivory, ivory, ink, accent],
      [ivory, porcelain, accent, alloy, accent, ink, ink, ivory, porcelain],
    ];
    const prints = [
      [
        [0, 0, 0, code, 0],
        [0, 0, vents],
        [0, 0, 0, label],
        [0, 0, 0, vents],
        [0, 0, 0, orbital],
        [0, speaker, 0, 0],
        [0, 0, 0, grid, 0, bars],
        [0, 0, 0, 0, 0, wave],
        [0, 0, 0, slots],
      ],
      [
        [0, 0, grid, 0, star],
        [0, 0, speaker],
        [0, 0, 0],
        [0, 0, 0, 0, dots],
        [],
        [0, vents],
        [0, 0, 0, 0, code],
        [],
        [0, 0, 0, 0, 0, grid],
      ],
      [
        [code, 0, 0, 0, vents],
        [0, 0, slots],
        [0, label, 0],
        [speaker],
        [star],
        [0, ring],
        [0, 0, 0, 0, wordmark],
        [0, 0, 0, 0, 0, slots],
        [vents, 0, 0, 0, 0, star],
      ],
    ];

    const screw = (x, y) =>
      local([x, y, -0.003], zRot(0.8 + x * 4), () => {
        disc(0.047, 0.009, 0.004, rubber);
        disc(0.039, 0.013, 0.004, alloy, fastener);
      });
    const dial = () => {
      disc(0.328, 0.018, 0.008, rubber);
      disc(0.294, 0.043, 0.009, alloy);
      local([0, 0, 0.035], zRot(-0.48), () => disc(0.277, 0.109, 0.015, ink, tick, 52));
    };
    const button = (finish, print) => {
      disc(0.333, 0.022, 0.01, rubber);
      disc(0.305, 0.083, 0.038, finish, print);
    };
    const ribs = () => {
      for (let i = -3; i <= 3; i++)
        local([0, i * 0.1, 0.012], unit, () => box([0.712, 0.061, 0.058], 0.024, ink, [], 3));
    };
    for (let plane = 0; plane < 3; plane++)
      for (let i = 0; i < 9; i++) {
        joint([(i % 3) - 1, 1 - Math.floor(i / 3), plane - 1]);
        box([0.96, 0.96, 0.96], 0.125, types[plane][i], prints[plane][i]);
        if (plane === 2 && i === 5) {
          face(1, dial);
          face(0, () =>
            local([-0.225, -0.236, -0.008], unit, () => {
              disc(0.053, 0.015, 0.005, rubber);
              disc(0.036, 0.025, 0.012, lamp);
            })
          );
        }
        if (plane === 2 && i === 6) face(0, ribs);
        if (plane === 2 && i === 7)
          face(0, () => {
            screw(-0.318, -0.31);
            screw(0.318, 0.31);
          });
        if (plane === 2 && i === 8)
          face(1, () => {
            screw(0.31, -0.31);
          });
        if (plane === 1 && i === 2) face(2, () => button(accent, 0));
        if (plane === 1 && i === 3) face(4, () => button(alloy, tick));
        if (plane === 0 && i === 6)
          face(4, () => {
            screw(0.3, 0.3);
            screw(-0.3, -0.3);
          });
        if (plane === 0 && i === 1) face(3, ribs);
        if (plane === 1 && i === 7) face(5, dial);
      }
    return m;
  }

  // Channels are masks for black ink, pale ink, and the selected accent.
  function markings() {
    const sheet = document.createElement('canvas'),
      tileSize = 384;
    const ctx = sheet.getContext('2d');
    sheet.width = sheet.height = tileSize * 4;
    const black = '#f00',
      white = '#0f0',
      orange = '#00f';
    const tile = (n, fn) => {
      ctx.save();
      ctx.translate(((n % 4) + 0.5) * tileSize, (Math.floor(n / 4) + 0.5) * tileSize);
      ctx.scale(tileSize / 100, tileSize / 100);
      ctx.fillStyle = ctx.strokeStyle = black;
      fn();
      ctx.restore();
    };
    const dot = (x, y, r, color) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * PI);
      ctx.fillStyle = color;
      ctx.fill();
    };
    const line = (path, width, color = black) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(new Path2D(path));
    };
    tile(star, () => {
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(-4.1, -31, 8.2, 62);
        ctx.rotate(PI / 6);
      }
    });
    tile(speaker, () => {
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const x = i * 9.8,
            y = j * 9.8;
          dot(x, y + 0.5, 3.28, white);
          dot(x, y - 0.32, 3.2, '#a00');
          dot(x, y, 2.92, black);
        }
    });
    tile(code, () => {
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      line('M-18 -11 L-30 0 -18 11 M18 -11 L30 0 18 11 M6 -19 L-6 19', 5.8);
    });
    tile(vents, () => {
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 12.5, 0);
        line('M0 -25 V25', 6.4, white);
        line('M0 -26 V24', 6.35, '#a00');
        line('M0 -26 V24', 4.9);
        ctx.restore();
      }
    });
    tile(ring, () => {
      for (let i = -12; i <= 12; i++) {
        ctx.save();
        ctx.rotate((PI * i) / 15);
        ctx.fillStyle = i === 0 ? orange : white;
        ctx.fillRect(-0.55, -41, 1.1, i % 3 === 0 ? 5 : 2.8);
        ctx.restore();
      }
    });
    tile(tick, () => {
      ctx.fillStyle = orange;
      ctx.fillRect(-2.65, -42, 5.3, 22);
    });
    tile(fastener, () => {
      ctx.fillRect(-35, -6, 70, 12);
    });
    tile(label, () => {
      ctx.font = 'bold 9px monospace';
      ctx.fillText('RZ', -32, 29);
      ctx.fillRect(-32, 11, 63, 1.2);
      for (let i = 0; i < 9; i++) ctx.fillRect(i * 3 + 6, 18, i % 3 ? 1 : 2, 10);
    });
    tile(orbital, () => {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 12, 0, 0, 2 * PI);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.rotate(PI / 3);
      }
      dot(0, 0, 4, black);
    });
    tile(grid, () => {
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) dot(i * 14, j * 14, 1.6, black);
    });
    tile(slots, () => {
      for (let i = -4; i <= 4; i++) {
        ctx.save();
        ctx.translate(0, i * 7);
        line('M-31 .9 H31', 2.8, white);
        line('M-31 0 H31', 2.8, '#b00');
        ctx.restore();
      }
    });
    tile(wordmark, () => {
      ctx.fillStyle = white;
      const mark = document.querySelector('#monogram path');
      if (mark) {
        ctx.scale(0.81, 0.81);
        ctx.translate(-37, -20);
        ctx.fill(new Path2D(mark.getAttribute('d')));
      } else {
        ctx.font = 'italic bold 43px Arial,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RZ', 0, 15);
      }
    });
    tile(wave, () => {
      for (let i = -8; i <= 8; i++) {
        const h = 4 + 18 * (1 + 0.9 * cos(i * 0.9)) * 0.5;
        ctx.fillRect(i * 3.6, -h, 1.9, 2 * h);
      }
    });
    tile(bars, () => {
      for (let i = -2; i <= 2; i++) ctx.fillRect(-30, i * 12, 60, 5);
    });
    tile(dots, () => {
      for (let i = -1; i <= 1; i++) dot(i * 16, 0, 5, i === 0 ? orange : white);
    });
    return sheet;
  }

  const vertexSource = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPosition;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec3 aMeta;
    layout(location=3) in vec2 aUV;
    uniform mat3 uBasis[27];
    uniform vec3 uCenter[27];
    uniform mat3 uCamera;
    uniform float uZoom;
    out vec3 vNormal;
    out vec3 vPosition;
    out vec2 vUV;
    flat out ivec3 vMeta;
    void main() {
      vMeta = ivec3(aMeta + 0.5);
      int j = vMeta.x;
      vPosition = uCenter[j] + uBasis[j] * aPosition;
      vNormal = uBasis[j] * aNormal;
      vUV = aUV;
      vec3 view = uCamera * vPosition;
      gl_Position = vec4(view.xy*uZoom, -view.z/6., 1.-view.z/12.5);
    }`;

  const fragmentSource = `#version 300 es
    precision highp float;
    uniform sampler2D uMarks;
    uniform vec3 uAccent;
    uniform mat3 uBasis[27];
    uniform mat3 uCamera;
    uniform vec3 uCenter[27];
    in vec3 vNormal;
    in vec3 vPosition;
    in vec2 vUV;
    flat in ivec3 vMeta;
    out vec4 fragColor;

    // Diffuse occlusion and a broad, soft key shadow from all nearby modules.
    vec3 shadows(vec3 p, vec3 n, vec3 l) {
      float ambient = 0., direct = 0., bounce = 0.;
      for (int i = 0; i < 27; i++) {
        if (i == vMeta.x) continue;
        vec3 d = uCenter[i]-p;
        float sq=dot(d,d);
        if(sq > 3.65) continue;
        float fade=1.-smoothstep(1.65,3.65,sq);
        mat3 rot=uBasis[i];
        vec3 delta=d*rot;
        // Use a nearby point of the rounded housing to account for occlusion
        // along seams, where a center-to-center approximation fails.
        vec3 close=rot*(delta-clamp(delta,vec3(-.355),vec3(.355)));
        float iv = inversesqrt(max(dot(close,close), .015));
        float side=dot(n,close)*iv;
        float weight = min(1.,.205*iv);
        ambient += weight*weight*max(.0,side+weight*.19)*1.18*fade;
        float inv=inversesqrt(sq);
        float r=min(.92,.577*inv);
        float bias=max(0.,dot(n,d)*inv+.32*r);
        ambient += bias*r*r*.68*fade;
        if(i==4 || i==6 || i==17 || i==20 || i==22)
          bounce += fade*r*r*max(0.,side+.48*r);
        vec3 lit=(l*rot);
        float t=max(.0,dot(delta,lit));
        vec3 q=delta-lit*t;
        float dist=length(q-clamp(q,vec3(-.355),vec3(.355)));
        direct += fade*(1.-smoothstep(-.03,.19+.56*t,dist))*smoothstep(-.24,.06,side)*smoothstep(.0,.3,t);
      }
      return vec3(exp(-1.39*ambient),exp(-2.25*direct),min(bounce,1.));
    }

    float grain(vec2 p) {
      return fract(52.982*fract(dot(p,vec2(.06711,.005837))));
    }

    // Rectangular strip lights reflected in the edges of the enclosures.
    float softbox(vec3 v, vec3 center, vec2 size, float blur) {
      vec3 z=normalize(center), x=normalize(cross(z,vec3(0.,1.,0.)));
      vec3 y=cross(x,z);
      vec2 uv=abs(vec2(dot(v,x),dot(v,y)))-size;
      return (1.-smoothstep(-blur,blur,max(uv.x,uv.y)))*step(.0,dot(z,v));
    }

    void main() {
      int mat = vMeta.y;
      float mark = float(vMeta.z);
      vec2 tile = vec2(mod(mark,4.),floor(mark/4.));
      vec3 pigment = texture(uMarks,(tile+clamp(vUV,.009,.991))*.25).rgb;
      vec3 localNormal=normalize(vNormal);
      vec3 n=normalize(uCamera*localNormal);
      vec3 view=normalize(vec3(0.,0.,12.5)-uCamera*vPosition);
      vec3 l=normalize(vec3(-.81,.88,.51));
      vec3 shadow=shadows(vPosition,localNormal,l*uCamera);
      float occlusion=shadow.x;
      vec3 albedo=vec3(.856,.847,.812);
      float spec=.155, rough=.185;
      if (mat==1) { albedo=vec3(.013,.015,.016); spec=.094; rough=.24; }
      if (mat==2) { albedo=pow(uAccent,vec3(2.2)); spec=.153; rough=.145; }
      if (mat==3) { albedo=vec3(.46,.47,.485); spec=.50; rough=.21; }
      if (mat==4) { albedo=vec3(.006); spec=.024; rough=.38; }
      if (mat==5) { albedo=pow(uAccent,vec3(2.2)); spec=.26; rough=.1; }
      if (mat==6) { albedo=vec3(.952,.944,.907); spec=.16; rough=.17; }
      albedo=mix(albedo,vec3(.008),pigment.r);
      albedo=mix(albedo,vec3(.88),pigment.g);
      albedo=mix(albedo,pow(uAccent,vec3(2.2)),pigment.b);
      // Tiny shadows where hardware meets the moulded faces.
      float hardware=1.;
      if(vMeta.z==5) hardware*=.95-.75*(1.-smoothstep(.32,.385,length(vUV-.5)));
      if(vMeta.x==11 && mat==1 && (localNormal*uBasis[11]).y>.95)
        hardware*=1.-.71*(1.-smoothstep(.32,.396,length(vUV-.5)));
      if(vMeta.x==23 && mat==1 && localNormal.z>.98) {
        float radius=distance(vUV,vec2(.266,.746));
        albedo+=.25*pow(uAccent,vec3(2.2))*exp(-34.*radius);
      }
      spec *= 1.-pigment.r*.83;
      vec3 r = reflect(-view,n);
      float key = max(0.,dot(n,l));
      float sky = .5+.5*n.y;
      vec3 irradiance = vec3(.167,.173,.186) + .205*sky;
      irradiance += vec3(.138,.126,.095)*pow(max(0.,-n.y),2.);
      irradiance += vec3(.072,.086,.112)*max(0.,dot(n,normalize(vec3(.85,.3,-.63))));
      irradiance += vec3(.958,.937,.908)*key*shadow.y;
      irradiance *= clamp(1.035+.033*vPosition.y-.039*(uCamera*vPosition).x,.88,1.18);
      vec3 color = albedo*irradiance;
      color += mix(vec3(.018,.02,.021),vec3(.01,.006,.004),albedo.r)*max(0.,n.x);
      float edge = pow(1.-clamp(dot(n,view),0.,1.),4.);
      float specular =
        softbox(r,vec3(-.43,.89,.38),vec2(.7,.29),rough) +
        .8*softbox(r,vec3(.83,.51,-.51),vec2(.105,.79),rough*.65) +
        .84*softbox(r,vec3(-1.1,.73,-.35),vec2(.09,.61),rough*.65) +
        .18*softbox(r,vec3(-1.,.1,-.68),vec2(.17,.75),rough) +
        .095*softbox(r,vec3(.12,-.94,.15),vec2(.69,.19),rough);
      if (mat==3) {
        color *= .63+.35*smoothstep(-.68,.32,r.y);
        color += (.056+.056*sin(9.*r.y+3.2))*vec3(.94,.98,1.)*(1.-pigment.r);
      }
      color += (spec+.235*edge)*specular + .046*edge;
      // Warm plastic near the floor and a cool softbox along the upper rim.
      color += vec3(.13,.12,.11)*max(0.,dot(n,normalize(vec3(.28,-.97,.03))))*albedo;
      color += vec3(.07,.083,.096)*pow(max(0.,dot(n,normalize(vec3(.38,.74,-.64)))),5.);
      color += albedo*vec3(.066,.05,.03)*shadow.z;
      color += (vec3(.016)+albedo*.18)*shadow.z*pow(uAccent,vec3(2.2));
      color *= hardware*occlusion;
      if(mat==2) color += albedo*.12*occlusion;
      if(mat==5) color += albedo*.9 + .12;
      color += (1.-occlusion)*albedo*vec3(.053,.043,.039);
      color = min(color,vec3(.764))+.267*(1.-exp(-max(vec3(.0),color-.764)*3.75));
      vec3 srgb=pow(max(vec3(.001),color),vec3(1./2.2));
      srgb+= (grain(gl_FragCoord.xy)-.5)*(mat==3?.085:.026);
      fragColor = vec4(srgb,1.);
    }`;

  function renderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const program = gl.createProgram();
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER, vertexSource);
    compile(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform = (name) => gl.getUniformLocation(program, name);
    const location = {
      basis: uniform('uBasis[0]'),
      center: uniform('uCenter[0]'),
      camera: uniform('uCamera'),
      zoom: uniform('uZoom'),
      accent: uniform('uAccent'),
    };
    const model = instrument();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(model.data), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(model.indices), gl.STATIC_DRAW);
    [3, 3, 3, 2].forEach((n, i) => {
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, i * 12);
      gl.enableVertexAttribArray(i);
    });

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, markings());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);

    const matrices = new Float32Array(27 * 9),
      positions = new Float32Array(27 * 3);
    const count = model.indices.length,
      centers = model.centers;
    return function draw({ pitch, yaw, roll, spread, accent, twist, zoom }) {
      const camera = orientation(pitch, yaw, roll);
      centers.forEach((p, i) => {
        const axis = yRot(p[1] === 1 ? twist : 0);
        positions.set(rotate(axis, scaled(p, 1 + spread)), 3 * i);
        matrices.set(axis, 9 * i);
      });
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniformMatrix3fv(location.basis, false, matrices);
      gl.uniform3fv(location.center, positions);
      gl.uniform3fv(location.accent, accent);
      gl.uniform1f(location.zoom, zoom);
      gl.uniformMatrix3fv(location.camera, false, camera);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    };
  }
  window.buildStudio = renderer;
})();
