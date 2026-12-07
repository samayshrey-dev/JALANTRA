import { useEffect, useRef } from 'react';

function hexToRgb(hex) {
  const clean = String(hex || '#1677FF').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [22 / 255, 119 / 255, 1];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;

  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_mouse;
  uniform vec3 u_color;
  uniform float u_scale;
  uniform float u_rotation;
  uniform float u_flow;
  uniform float u_warp;
  uniform float u_variation;
  uniform float u_sheen;
  uniform float u_glow;
  uniform float u_brightness;
  uniform float u_grain;
  uniform float u_fade;
  uniform float u_mouseStrength;
  uniform float u_intro;
  uniform float u_lightMode;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 uv = (v_uv - 0.5) * aspect / max(u_scale, 0.2);

    float cs = cos(u_rotation);
    float sn = sin(u_rotation);
    uv = mat2(cs, -sn, sn, cs) * uv;

    vec2 mouseOffset = (u_mouse - 0.5) * aspect;
    float mouseDist = length(uv - mouseOffset);
    float mouseWave = exp(-mouseDist * 2.6) * u_mouseStrength * 0.18;
    uv += normalize(uv - mouseOffset + 0.0001) * mouseWave;

    float t = u_time * u_flow;
    vec2 q = vec2(
      fbm(uv * 1.6 + vec2(t * 0.22, -t * 0.14)),
      fbm(uv * 1.6 + vec2(-t * 0.18 + 3.1, t * 0.2 + 1.7))
    );
    vec2 r = vec2(
      fbm(uv * 2.1 + q * (1.2 + u_warp) + vec2(t * 0.12, 4.2)),
      fbm(uv * 2.1 + q * (1.2 + u_warp) + vec2(-t * 0.15, 2.8))
    );

    float veil = fbm(uv * 1.4 + r * 1.35 + u_variation * 0.4);
    float ridge = smoothstep(0.28, 0.82, veil);
    float ribbon = pow(clamp(1.0 - abs(r.x - 0.52) * 2.4, 0.0, 1.0), 2.2);

    vec3 baseBg = u_lightMode > 0.5 ? vec3(0.95, 0.97, 1.0) : vec3(0.02, 0.043, 0.086);
    vec3 deepBlue = vec3(0.043, 0.122, 0.227);
    vec3 cyanAccent = vec3(0.157, 0.843, 1.0);

    vec3 col = mix(baseBg, deepBlue, ridge * 0.85);
    col += u_color * (ridge * 0.42 + ribbon * (0.28 + u_glow * 0.6));
    col += cyanAccent * ribbon * (0.14 + u_glow * 0.32 + u_sheen * 0.2);
    col += u_color * exp(-mouseDist * 2.8) * (0.16 * u_mouseStrength);

    float vignette = smoothstep(1.25, 0.2, length((v_uv - 0.5) * aspect));
    col *= mix(1.0 - u_fade * 0.5, 1.0, vignette);
    col *= u_brightness * u_intro;

    float g = (hash(gl_FragCoord.xy + fract(u_time) * 100.0) - 0.5) * u_grain;
    col += g;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export default function DarkVeil({
  color = '#1677FF',
  speed = 0.5,
  scale = 1,
  rotation = 0,
  flow = 1,
  warp = 0,
  variation = 0,
  sheen = 0,
  glow = 0.4,
  brightness = 1,
  grain = 0.03,
  quality = 0.5,
  fade = 0,
  opacity = 1,
  mouseInteraction = true,
  mouseStrength = 1,
  intro = true,
  lightMode = false,
  className = '',
}) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rgb = hexToRgb(color);
    let animId = 0;
    let startTime = performance.now();
    let disposed = false;

    const handlePointerMove = (e) => {
      if (!mouseInteraction || prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.tx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      pointerRef.current.ty = Math.min(1, Math.max(0, 1 - (e.clientY - rect.top) / rect.height));
    };

    if (mouseInteraction && !prefersReduced) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });

    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.35, Math.min(1, quality + 0.35));
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    if (gl) {
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const program = vs && fs ? gl.createProgram() : null;

      if (program && vs && fs) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);

          const buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          const posLoc = gl.getAttribLocation(program, 'a_position');
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const uniforms = {
            time: gl.getUniformLocation(program, 'u_time'),
            res: gl.getUniformLocation(program, 'u_resolution'),
            mouse: gl.getUniformLocation(program, 'u_mouse'),
            color: gl.getUniformLocation(program, 'u_color'),
            scale: gl.getUniformLocation(program, 'u_scale'),
            rotation: gl.getUniformLocation(program, 'u_rotation'),
            flow: gl.getUniformLocation(program, 'u_flow'),
            warp: gl.getUniformLocation(program, 'u_warp'),
            variation: gl.getUniformLocation(program, 'u_variation'),
            sheen: gl.getUniformLocation(program, 'u_sheen'),
            glow: gl.getUniformLocation(program, 'u_glow'),
            brightness: gl.getUniformLocation(program, 'u_brightness'),
            grain: gl.getUniformLocation(program, 'u_grain'),
            fade: gl.getUniformLocation(program, 'u_fade'),
            mouseStrength: gl.getUniformLocation(program, 'u_mouseStrength'),
            intro: gl.getUniformLocation(program, 'u_intro'),
            lightMode: gl.getUniformLocation(program, 'u_lightMode'),
          };

          const render = (now) => {
            if (disposed) return;
            const elapsed = prefersReduced ? 1.5 : ((now - startTime) / 1000) * speed;
            const p = pointerRef.current;
            p.x += (p.tx - p.x) * 0.06;
            p.y += (p.ty - p.y) * 0.06;

            const introFactor = intro && !prefersReduced ? Math.min(1, (now - startTime) / 900) : 1;

            gl.uniform1f(uniforms.time, elapsed);
            gl.uniform2f(uniforms.res, canvas.width, canvas.height);
            gl.uniform2f(uniforms.mouse, p.x, p.y);
            gl.uniform3f(uniforms.color, rgb[0], rgb[1], rgb[2]);
            gl.uniform1f(uniforms.scale, scale);
            gl.uniform1f(uniforms.rotation, rotation);
            gl.uniform1f(uniforms.flow, flow);
            gl.uniform1f(uniforms.warp, warp);
            gl.uniform1f(uniforms.variation, variation);
            gl.uniform1f(uniforms.sheen, sheen);
            gl.uniform1f(uniforms.glow, glow);
            gl.uniform1f(uniforms.brightness, brightness);
            gl.uniform1f(uniforms.grain, grain);
            gl.uniform1f(uniforms.fade, fade);
            gl.uniform1f(uniforms.mouseStrength, mouseInteraction ? mouseStrength : 0);
            gl.uniform1f(uniforms.intro, introFactor);
            gl.uniform1f(uniforms.lightMode, lightMode ? 1 : 0);

            gl.drawArrays(gl.TRIANGLES, 0, 6);
            if (!prefersReduced) {
              animId = requestAnimationFrame(render);
            }
          };

          animId = requestAnimationFrame(render);

          return () => {
            disposed = true;
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', handlePointerMove);
          };
        }
      }
    }

    // Graceful Canvas2D atmospheric fallback (also safe in headless/JSDOM)
    const ctx = canvas.getContext('2d');
    const drawFallback = (now) => {
      if (!ctx || disposed) return;
      const w = canvas.width;
      const h = canvas.height;
      const t = prefersReduced ? 0 : ((now - startTime) / 1000) * speed;
      ctx.fillStyle = lightMode ? '#F5F8FF' : '#050B16';
      ctx.fillRect(0, 0, w, h);

      const cx = w * (0.45 + 0.12 * Math.sin(t * 0.6));
      const cy = h * (0.42 + 0.1 * Math.cos(t * 0.5));
      const grad = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.72);
      grad.addColorStop(0, `rgba(40, 215, 255, ${0.22 * glow})`);
      grad.addColorStop(0.45, `rgba(22, 119, 255, ${0.28 * brightness})`);
      grad.addColorStop(1, 'rgba(5, 11, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (!prefersReduced) {
        animId = requestAnimationFrame(drawFallback);
      }
    };

    if (ctx) {
      animId = requestAnimationFrame(drawFallback);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [
    brightness,
    color,
    fade,
    flow,
    glow,
    grain,
    intro,
    lightMode,
    mouseInteraction,
    mouseStrength,
    quality,
    rotation,
    scale,
    sheen,
    speed,
    variation,
    warp,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ opacity }}
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
