/**
 * Blurs the game behind every `.glass` element, the same way as SY_Hud. CSS backdrop-filter cannot
 * do this: in FiveM the game is not part of the page, so it is drawn again in WebGL.
 */

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

// The game sometimes hands over a picture it is still drawing, with pure black spots. Keep the
// previous picture there. Alpha counts down, so a real fade to black comes through after 10 frames.
const HOLD = `
precision highp float;
uniform sampler2D image;
uniform sampler2D previous;
uniform vec2 size;
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec3 color = texture2D(image, uv).rgb;
  vec4 old = texture2D(previous, uv);
  bool missing = max(color.r, max(color.g, color.b)) < 0.006;
  gl_FragColor = missing ? vec4(old.a > 0.05 ? old.rgb : color, max(old.a - 0.1, 0.0)) : vec4(color, 1.0);
}`;

// A Gaussian along `direction`; it runs once across and once down, at half the screen size
const BLUR = `
precision highp float;
uniform sampler2D image;
uniform vec2 size;
uniform vec2 direction;
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = -8; i <= 8; i++) {
    float weight = exp(-float(i * i) / 25.0);
    sum += texture2D(image, uv + direction * float(i)).rgb * weight;
    total += weight;
  }
  gl_FragColor = vec4(sum / total, 1.0);
}`;

// One rounded box. brightness below 1 dims it, so white text on it stays readable
const PANEL = `
precision highp float;
uniform sampler2D image;
uniform vec2 size;
uniform vec4 box;
uniform float radius;
uniform float brightness;
uniform float opacity;
void main() {
  vec2 q = abs(gl_FragCoord.xy - box.xy) - box.zw + radius;
  float edge = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
  float alpha = clamp(0.5 - edge, 0.0, 1.0) * opacity;
  vec3 color = texture2D(image, gl_FragCoord.xy / size).rgb * brightness + 0.01;
  gl_FragColor = vec4(color * alpha, alpha);
}`;

// One liquid glass box: the edge bends the game behind it like a lens, splits its colours a little
// and catches the light
const LIQUID = `
precision highp float;
uniform sampler2D image;
uniform sampler2D sharp;
uniform vec2 size;
uniform vec4 box;
uniform float radius;
uniform float opacity;
uniform float unit; // one pixel on a 1080-high screen

vec3 game(vec2 point) {
  vec3 sum = vec3(0.0);
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      sum += texture2D(sharp, (point + vec2(x, y) * 1.6 * unit) / size).rgb;
    }
  }
  return sum / 9.0;
}

void main() {
  vec2 p = gl_FragCoord.xy - box.xy;
  vec2 q = abs(p) - box.zw + radius;
  float edge = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
  float alpha = clamp(0.5 - edge, 0.0, 1.0) * opacity;

  vec2 corner = max(q, 0.0);
  vec2 normal = length(corner) > 0.0 ? normalize(corner) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  normal *= sign(p);

  // 0 in the flat middle, 1 at the very edge
  float bend = clamp(1.0 + edge / (34.0 * unit), 0.0, 1.0);
  vec2 shift = -normal * bend * bend * 62.0 * unit;
  vec3 clear = vec3(
    game(gl_FragCoord.xy + shift * 1.12).r,
    game(gl_FragCoord.xy + shift).g,
    game(gl_FragCoord.xy + shift * 0.88).b
  );
  vec3 frosted = texture2D(image, (gl_FragCoord.xy + shift) / size).rgb;
  vec3 color = mix(frosted, clear, 0.6 + 0.4 * bend) * mix(0.68, 0.88, bend);

  // Light from the top left: a thin bright rim there and on the opposite side
  float facing = dot(normal, vec2(-0.6, 0.8));
  float rim = smoothstep(-2.2 * unit, -0.4 * unit, edge);
  color += rim * (0.12 + 0.5 * facing * facing);
  color += pow(bend, 3.0) * max(facing, 0.0) * 0.14;
  gl_FragColor = vec4(min(color, 1.0) * alpha, alpha);
}`;

function build(gl: WebGLRenderingContext, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'position');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Blur shader failed: ${gl.getProgramInfoLog(program)}`);
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };
  return { program, at };
}

/** Returns the function that stops it. `picture` stands in for the game in a normal browser. */
export function startBlur(canvas: HTMLCanvasElement, picture?: HTMLCanvasElement) {
  const context = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!context) {
    console.error('WebGL is unavailable, so the boxes have no blur');
    return () => {};
  }
  const gl = context;
  const hold = build(gl, HOLD);
  const blur = build(gl, BLUR);
  const panel = build(gl, PANEL);
  const liquid = build(gl, LIQUID);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = () => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };

  const game = texture();
  if (picture) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  } else {
    const grey = new Uint8Array([128, 128, 128, 255]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, grey);
    // FiveM recognises exactly this sequence and puts the live game picture in the texture
    for (const wrap of [gl.CLAMP_TO_EDGE, gl.MIRRORED_REPEAT, gl.REPEAT, gl.CLAMP_TO_EDGE]) {
      gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    }
  }

  const target = () => ({ texture: texture(), frame: gl.createFramebuffer() });
  const steps = [target(), target()];
  // The newest complete picture first, the one before it second
  const held = [target(), target()];
  let small = [0, 0];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    small = [Math.ceil(canvas.width / 2), Math.ceil(canvas.height / 2)];
    for (const step of [...steps, ...held]) {
      const [width, height] = steps.includes(step) ? small : [canvas.width, canvas.height];
      gl.bindTexture(gl.TEXTURE_2D, step.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, step.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, step.texture, 0);
    }
  }
  resize();
  window.addEventListener('resize', resize);

  function pass(from: WebGLTexture, to: WebGLFramebuffer, x: number, y: number) {
    gl.bindTexture(gl.TEXTURE_2D, from);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.viewport(0, 0, small[0], small[1]);
    gl.uniform2f(blur.at('size'), small[0], small[1]);
    gl.uniform2f(blur.at('direction'), x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const panels = document.getElementsByClassName('glass') as HTMLCollectionOf<HTMLElement>;
  let empty = true;
  let request = 0;

  function draw() {
    request = requestAnimationFrame(draw);
    // No box on screen: costs nothing
    if (!panels.length && empty) return;
    empty = !panels.length;
    if (empty) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }

    held.reverse();
    gl.disable(gl.BLEND);
    gl.useProgram(hold.program);
    gl.uniform1i(hold.at('previous'), 1);
    gl.uniform2f(hold.at('size'), canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, held[1].texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, game);
    gl.bindFramebuffer(gl.FRAMEBUFFER, held[0].frame);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Free it again: the next frame draws into this texture
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);

    // Distance between samples in the half-size picture; the same look on every resolution
    const spread = canvas.height / 1080;
    gl.useProgram(blur.program);
    pass(held[0].texture, steps[0].frame, spread / small[0], 0);
    pass(steps[0].texture, steps[1].frame, 0, spread / small[1]);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, held[0].texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, steps[1].texture);
    for (const element of panels) {
      const { left, bottom, width, height } = element.getBoundingClientRect();
      const y = canvas.height - bottom;
      const isLiquid = element.classList.contains('liquid');
      const { program, at } = isLiquid ? liquid : panel;
      gl.useProgram(program);
      gl.viewport(
        Math.floor(left) - 1,
        Math.floor(y) - 1,
        Math.ceil(width) + 3,
        Math.ceil(height) + 3
      );
      gl.uniform2f(at('size'), canvas.width, canvas.height);
      gl.uniform4f(at('box'), left + width / 2, y + height / 2, width / 2, height / 2);
      // The blur fades together with the box it belongs to
      const box = element.closest('[data-glass-box]');
      gl.uniform1f(at('opacity'), box ? Number(getComputedStyle(box).opacity) : 1);
      // CSS gives the radius before the box is scaled; the rectangle is already scaled
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius);
      gl.uniform1f(at('radius'), (radius * width) / element.offsetWidth);
      if (isLiquid) {
        gl.uniform1i(at('sharp'), 1);
        gl.uniform1f(at('unit'), canvas.height / 1080);
      } else {
        gl.uniform1f(at('brightness'), element.classList.contains('clear') ? 0.78 : 0.5);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  draw();

  return () => {
    cancelAnimationFrame(request);
    window.removeEventListener('resize', resize);
  };
}
