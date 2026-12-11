import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceState, useExperienceSelector } from '../../hooks/useExperienceStore';
import { createSeededRandom } from '../../utils/proceduralFallbacks';
import { PERF_PARTICLES, PERF_TIER } from '../../utils/devicePerf';
import { EA_REC_LOGO_PATHS } from '../ui/BrandLogo';

// In front of the filmstrip ribbon (z≈0) so the mark is never occluded
const LOGO_Z = 0.6;
const LOGO_ASPECT =
  EA_REC_LOGO_PATHS.viewBox.width / EA_REC_LOGO_PATHS.viewBox.height;

const LOGO_PLANE_VERTEX_SHADER = /* glsl */ `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LOGO_PLANE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uMap;
uniform float uTime;
uniform float uDissolve;
uniform vec2 uLogoCenter;
uniform vec2 uLogoSize;
uniform vec2 uHoverWorld;
uniform float uHoverRadius;
uniform float uHoverStrength;
uniform vec2 uBurstOrigin;
uniform float uBurstRadius;
uniform float uClickBurst;

varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.01) discard;

  float grain = hash21(floor(vUv * vec2(300.0, 54.0)));
  float edgeBias = 1.0 - clamp(abs(vUv.x - 0.5) * 2.0, 0.0, 1.0);
  float threshold = clamp(grain * 0.72 + edgeBias * 0.28, 0.0, 1.0);

  vec2 fragWorld = uLogoCenter + vec2((vUv.x - 0.5) * uLogoSize.x, (vUv.y - 0.5) * uLogoSize.y);
  float distMouse = length(fragWorld - uHoverWorld);
  float brushField = smoothstep(uHoverRadius, uHoverRadius * 0.12, distMouse) * uHoverStrength;
  float distBurst = length(fragWorld - uBurstOrigin);
  float burstWave = smoothstep(uBurstRadius, uBurstRadius * 0.05, distBurst) * uClickBurst;

  float d = clamp(max(uDissolve, max(brushField * 1.15, burstWave * 1.25)), 0.0, 1.0);
  float band = d * 1.16;
  float mask = smoothstep(band - 0.14, band, threshold);
  if (mask <= 0.002) discard;

  // Subtle travelling cinema sheen across the solid vector mark
  float sweepPos = fract(uTime * 0.085) * 1.8 - 0.9;
  float nx = vUv.x - 0.5;
  float sheen = exp(-pow((nx - sweepPos) * 7.5, 2.0)) * 0.08 * (1.0 - d);

  // Delicate luminous frontier right along actively dissolving grains
  float activeFrontier = smoothstep(0.01, 0.08, d) * (1.0 - smoothstep(0.92, 0.99, d));
  float sparkEdge = smoothstep(band - 0.18, band - 0.06, threshold) * (1.0 - mask) * activeFrontier;

  vec3 color = tex.rgb + vec3(sheen) + vec3(1.0, 0.35, 0.38) * sparkEdge * 0.65;
  gl_FragColor = vec4(color, tex.a * mask);
}
`;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
precision highp float;

// position.xy = normalized logo coordinate (x in [-0.5, 0.5]), position.z = depth jitter
attribute vec3 aScatterOffset;
attribute float aScale;
attribute float aSeed;
attribute float aMix;

uniform float uTime;
uniform float uProgress;
uniform float uGatherProgress;
uniform float uDissolve;
uniform vec2 uMouse;
uniform vec2 uHalfWorldSize;
uniform float uPointerActive;
uniform float uCamY;
uniform float uLogoWidth;
uniform float uLogoY;
uniform float uLogoZ;
uniform float uLogoPointScale;
uniform float uHalfBufferH;
uniform vec2 uHoverWorld;
uniform float uHoverRadius;
uniform float uHoverStrength;
uniform vec2 uBurstOrigin;
uniform float uBurstRadius;
uniform float uClickBurst;

varying float vAlpha;
varying float vMix;
varying float vSeed;
varying float vLogoFocus;
varying float vShine;

const float PI = 3.14159265;

void main() {
  vMix = aMix;
  vSeed = aSeed;

  float p = clamp(uProgress, 0.0, 1.0);

  // Logo holds crisp & solid at top, ignites into particles as scroll begins,
  // and re-gathers into the solid logo above the final CTA.
  float stagger = aSeed * 0.018;
  float expand = smoothstep(0.001 + stagger * 0.35, 0.046 + stagger, p);
  float g = clamp(uGatherProgress, 0.0, 1.0);
  float gather = smoothstep(0.04 + aSeed * 0.14, 0.78 + aSeed * 0.12, g);
  float spread = expand * (1.0 - gather);
  vLogoFocus = 1.0 - spread;

  // Logo target, always framed relative to the camera (same form at start & end)
  vec3 logoPos = vec3(
    position.x * uLogoWidth,
    uCamY + uLogoY + position.y * uLogoWidth,
    uLogoZ + position.z
  );

  // Interactive cursor / touch brush field & click/tap burst on the solid logo
  float distHover = length(logoPos.xy - uHoverWorld);
  float hoverField = smoothstep(uHoverRadius, uHoverRadius * 0.12, distHover) * uHoverStrength * vLogoFocus;
  float distBurst = length(logoPos.xy - uBurstOrigin);
  float burstWave = smoothstep(uBurstRadius, uBurstRadius * 0.05, distBurst) * uClickBurst * vLogoFocus;

  // Granular particle birth synchronized with the solid logo's erosion
  float edgeOrder = 1.0 - clamp(abs(position.x) * 2.0, 0.0, 1.0);
  float birthThreshold = clamp(aSeed * 0.72 + edgeOrder * 0.28, 0.0, 1.0);
  float dNorm = clamp(max(uDissolve, max(hoverField * 1.15, burstWave * 1.25)), 0.0, 1.0);
  float particleBirth = smoothstep(0.0, 0.04, dNorm) *
    smoothstep(birthThreshold - 0.06, birthThreshold + 0.08, dNorm * 1.16);

  // Expanded cinematic cloud riding along with the camera (subtle depth parallax)
  float parallax = 0.965 + aSeed * 0.07;
  vec3 cloudPos = vec3(
    aScatterOffset.x,
    uCamY * parallax + aScatterOffset.y,
    aScatterOffset.z
  );

  vec3 pos = mix(logoPos, cloudPos, spread);

  // Graceful curved flight path: left half arcs down-left, right half arcs down-right
  float side = sign(position.x + 0.0001);
  float arc = sin(spread * PI);
  pos.x += side * arc * (0.32 + aSeed * 0.52);
  pos.y -= arc * (0.24 + aSeed * 0.4);
  pos.z -= arc * (0.3 + aSeed * 0.55);

  // Smooth floating drift only when expanded or actively dissolved (steady when resting)
  float driftAmp = mix(0.016, 0.42, spread) * smoothstep(0.0, 0.06, max(spread, max(hoverField, burstWave)));
  float t = uTime * (0.14 + aSeed * 0.16) + aSeed * 6.283185;
  pos.x += (cos(t) * 0.7 + sin(t * 0.53 + aSeed * 4.2) * 0.3) * driftAmp;
  pos.y += (sin(t * 0.82 + aSeed * 3.1) * 0.75 + cos(t * 0.41) * 0.25) * driftAmp;
  pos.z += sin(t * 0.55 + aSeed * 5.2) * driftAmp * 0.45;

  // Organic scatter & swirl directly under pointer / touch over the logo
  vec2 hoverDir = (logoPos.xy - uHoverWorld) / (distHover + 0.001);
  float swirlAngle = (aSeed - 0.5) * 2.2;
  vec2 swirlVec = vec2(
    hoverDir.x * cos(swirlAngle) - hoverDir.y * sin(swirlAngle),
    hoverDir.x * sin(swirlAngle) + hoverDir.y * cos(swirlAngle)
  );
  float hoverScatter = hoverField * (0.18 + aSeed * 0.30);
  pos.xy += mix(hoverDir, swirlVec, 0.45) * hoverScatter;
  pos.z += hoverField * (aSeed - 0.35) * 0.24;

  // Radial shockwave burst when clicking or tapping the solid logo
  vec2 burstDir = (logoPos.xy - uBurstOrigin) / (distBurst + 0.001);
  float bAngle = (aSeed - 0.5) * 2.8;
  vec2 bSwirl = vec2(
    burstDir.x * cos(bAngle) - burstDir.y * sin(bAngle),
    burstDir.x * sin(bAngle) + burstDir.y * cos(bAngle)
  );
  float burstScatter = burstWave * (0.22 + aSeed * 0.38);
  pos.xy += mix(burstDir, bSwirl, 0.42) * burstScatter;
  pos.z += burstWave * (aSeed - 0.35) * 0.42;

  // Hard Z-plane clamp when expanded so particles never drift in front of 3D rigs (z ~ 0) or filmstrip (z ~ -2.25)
  pos.z = min(pos.z, mix(uLogoZ + 0.1, -2.6, smoothstep(0.2, 0.75, spread)));

  // Gentle cursor & touch dispersion in the expanded cloud
  vec2 mouseWorld = vec2(uMouse.x * uHalfWorldSize.x, uCamY + uMouse.y * uHalfWorldSize.y);
  vec2 delta = pos.xy - mouseWorld;
  float dist = length(delta) + 0.001;
  float repelRadius = mix(0.48, 1.35, spread);
  float repelFactor = smoothstep(repelRadius, 0.0, dist);
  float cloudMask = smoothstep(0.05, 0.35, spread);
  float repel = repelFactor * repelFactor * mix(0.28, 0.26, spread) * uPointerActive * cloudMask;
  pos.xy += (delta / dist) * repel;
  pos.z += repelFactor * 0.12 * vLogoFocus * uPointerActive * cloudMask;

  // Slow light sweep travelling across the logo (cinematic "shine")
  float sweep = fract(uTime * 0.085) * 1.8 - 0.9;
  vShine = exp(-pow((position.x - sweep) * 7.0, 2.0)) * vLogoFocus;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  float depth = max(0.6, -mvPosition.z);

  // World-space point size → fine, crisp pixel-like optical motes (low overdraw, 60 FPS)
  float logoSize = uLogoWidth * uLogoPointScale;
  float cloudSize = 0.046;
  float worldSize = mix(logoSize, cloudSize, spread) * aScale;
  gl_PointSize = clamp(worldSize * projectionMatrix[1][1] * uHalfBufferH / depth, 1.4, 7.5);
  gl_Position = projectionMatrix * mvPosition;

  float nearFade = smoothstep(0.6, 1.8, depth);
  float farFade = 1.0 - smoothstep(11.0, 22.0, depth);
  vAlpha = nearFade * farFade * mix(0.94, 0.46 + 0.22 * aScale, spread) * particleBirth;
}
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;

varying float vAlpha;
varying float vMix;
varying float vSeed;
varying float vLogoFocus;
varying float vShine;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c) * 4.0;
  if (r2 > 1.0) discard;

  // Crisp optical pinpoint falloff — sharp premium particle definition
  float k = 1.0 - r2;
  float shape = mix(k * k, pow(k, 1.45), vLogoFocus);

  vec3 recRed = vec3(1.0, 0.035, 0.165) * mix(1.0, 1.55, vLogoFocus); // Vivid #FF0829 crimson
  vec3 offWhite = vec3(0.98, 0.97, 0.96) * mix(1.0, 1.15, vLogoFocus);
  vec3 warmAsh = vec3(0.66, 0.62, 0.57);

  vec3 color = mix(warmAsh, offWhite, smoothstep(0.12, 0.48, vMix));
  color = mix(color, recRed, smoothstep(0.62, 0.90, vMix));

  // Subtle travelling light sweep across the logo
  color += vec3(0.65, 0.58, 0.56) * vShine * 0.35;

  float twinkle = mix(0.88 + 0.12 * sin(uTime * 0.95 + vSeed * 42.0), 0.96, vLogoFocus);
  gl_FragColor = vec4(color * twinkle, shape * vAlpha);
}
`;

interface SampledLogoPoint {
  nx: number;
  ny: number;
  isRed: boolean;
}

/**
 * Rasterizes the official EA•REC SVG paths onto an offscreen canvas and performs
 * jittered stratified sampling so the whole mark is filled uniformly (no banding).
 */
function sampleEaRecLogoPoints(count: number, rng: () => number): SampledLogoPoint[] {
  const { viewBox, ea, recR, recE, recC, recDot } = EA_REC_LOGO_PATHS;
  const aspect = viewBox.width / viewBox.height;

  if (typeof document !== 'undefined' && typeof Path2D !== 'undefined') {
    const canvasW = 480;
    const canvasH = Math.max(48, Math.round(canvasW / aspect));
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (ctx) {
      const scaleX = canvasW / viewBox.width;
      const scaleY = canvasH / viewBox.height;

      const collectPixels = (draw: () => void): { xs: number[]; ys: number[] } => {
        ctx.clearRect(0, 0, canvasW, canvasH);
        ctx.save();
        ctx.scale(scaleX, scaleY);
        ctx.translate(-viewBox.x, -viewBox.y);
        ctx.fillStyle = '#ffffff';
        draw();
        ctx.restore();

        const data = ctx.getImageData(0, 0, canvasW, canvasH).data;
        const xs: number[] = [];
        const ys: number[] = [];
        for (let py = 0; py < canvasH; py++) {
          const ny = (0.5 - py / canvasH) / aspect;
          const rowOffset = py * canvasW;
          for (let px = 0; px < canvasW; px++) {
            if (data[(rowOffset + px) * 4 + 3] > 100) {
              xs.push(px / canvasW - 0.5);
              ys.push(ny);
            }
          }
        }
        return { xs, ys };
      };

      const whitePts = collectPixels(() => {
        ctx.fill(new Path2D(ea), 'evenodd');
      });

      const redPts = collectPixels(() => {
        ctx.fill(new Path2D(recDot));
        ctx.fill(new Path2D(recR), 'evenodd');
        ctx.fill(new Path2D(recE));
        ctx.fill(new Path2D(recC));
      });

      const whiteLen = whitePts.xs.length;
      const redLen = redPts.xs.length;
      if (whiteLen > 0 && redLen > 0) {
        const result: SampledLogoPoint[] = [];
        const whiteTarget = Math.round(count * (whiteLen / (whiteLen + redLen)));
        const redTarget = count - whiteTarget;
        const jitter = 1 / canvasW;

        const pushStratified = (
          pool: { xs: number[]; ys: number[] },
          target: number,
          isRed: boolean
        ) => {
          const len = pool.xs.length;
          for (let i = 0; i < target; i++) {
            const idx = Math.min(len - 1, Math.floor(((i + rng()) / target) * len));
            result.push({
              nx: pool.xs[idx] + (rng() - 0.5) * jitter,
              ny: pool.ys[idx] + (rng() - 0.5) * jitter,
              isRed,
            });
          }
        };

        pushStratified(whitePts, whiteTarget, false);
        pushStratified(redPts, redTarget, true);
        return result;
      }
    }
  }

  const fallback: SampledLogoPoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    fallback.push({
      nx: t - 0.5 + (rng() - 0.5) * 0.02,
      ny: ((rng() - 0.5) * 0.8) / aspect,
      isRed: t > 0.45,
    });
  }
  return fallback;
}

/**
 * Rasterizes the official EA•REC vector paths onto a high-res offscreen
 * canvas texture so the Hero opens with the authentic solid mark before dissolving.
 */
function createEaRecLogoTexture(canvasW = 2048): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' || typeof Path2D === 'undefined') {
    return null;
  }

  const { viewBox, ea, recR, recE, recC, recDot } = EA_REC_LOGO_PATHS;
  const canvasH = Math.max(128, Math.round(canvasW / LOGO_ASPECT));
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.save();
  ctx.scale(canvasW / viewBox.width, canvasH / viewBox.height);
  ctx.translate(-viewBox.x, -viewBox.y);

  ctx.fillStyle = '#F5F3F1';
  ctx.fill(new Path2D(ea), 'evenodd');

  ctx.fillStyle = '#FF0829';
  ctx.fill(new Path2D(recR), 'evenodd');

  ctx.fillStyle = '#FF0D2D';
  ctx.fill(new Path2D(recE));

  ctx.fillStyle = '#FF0829';
  ctx.fill(new Path2D(recC));
  ctx.fill(new Path2D(recDot));
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Cinematic particle system on one continuous scroll path:
 * - Start: crisp original solid EA•REC vector logo framed in the upper hero.
 * - Scroll: solid mark dissolves grain-by-grain into glowing white & red particles
 *   that arc outward into a floating bokeh cloud.
 * - End: particles arc back and re-materialize the original solid EA•REC logo above CTA.
 */
export const ParticlesField = memo(function ParticlesField() {
  const isMobile = useExperienceSelector((s) => s.isMobile);
  const reducedMotion = useExperienceSelector((s) => s.reducedMotion);
  const invalidate = useThree((s) => s.invalidate);
  const count = isMobile
    ? Math.min(PERF_PARTICLES[PERF_TIER], 900)
    : PERF_PARTICLES[PERF_TIER];
  const logoMeshRef = useRef<THREE.Mesh | null>(null);
  const logoMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const smoothedProgressRef = useRef(0);
  const smoothedGatherRef = useRef(0);
  const hoverStrengthRef = useRef(0);
  const hoverWorldRef = useRef(new THREE.Vector2(999, 999));
  const burstTimerRef = useRef(-1);
  const burstValueRef = useRef(0);
  const burstOriginRef = useRef(new THREE.Vector2(0, 0));
  const logoFrameRef = useRef({
    camX: 0,
    camY: 0,
    visibleW: 9,
    visibleH: 5.5,
    logoCenterY: 1.5,
    logoWidth: 3,
    logoH: 0.55,
    dissolve: 0,
  });

  const [logoTexture, setLogoTexture] = useState<THREE.CanvasTexture | null>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  const logoUniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uDissolve: { value: 0 },
      uLogoCenter: { value: new THREE.Vector2(0, 0) },
      uLogoSize: { value: new THREE.Vector2(3, 0.55) },
      uHoverWorld: { value: new THREE.Vector2(999, 999) },
      uHoverRadius: { value: 1.0 },
      uHoverStrength: { value: 0 },
      uBurstOrigin: { value: new THREE.Vector2(0, 0) },
      uBurstRadius: { value: 4.0 },
      uClickBurst: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    const tex = createEaRecLogoTexture(isMobile ? 1024 : 2048);
    logoUniforms.uMap.value = tex;
    if (logoMaterialRef.current) {
      logoMaterialRef.current.uniforms.uMap.value = tex;
    }
    setLogoTexture(tex);
    return () => {
      tex?.dispose();
    };
  }, [isMobile, logoUniforms]);

  useEffect(() => {
    const rng = createSeededRandom(19842026);
    const logoCoords = new Float32Array(count * 3);
    const scatterOffsets = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    const mixes = new Float32Array(count);

    const logoPoints = sampleEaRecLogoPoints(count, rng);
    const spreadX = isMobile ? 4.2 : 7.0;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const lp = logoPoints[i];

      logoCoords[i3] = lp.nx;
      logoCoords[i3 + 1] = lp.ny;
      logoCoords[i3 + 2] = (rng() - 0.5) * 0.05;

      const side = lp.nx >= 0 ? 1 : -1;
      scatterOffsets[i3] = side * (1.4 + Math.pow(rng(), 0.8) * spreadX);
      scatterOffsets[i3 + 1] = (rng() - 0.5) * 8.0;
      // Strictly behind all 3D models (z ~ 0), filmstrip (z = -2.25), and spiral reels
      scatterOffsets[i3 + 2] = -2.8 - rng() * 4.5;

      mixes[i] = lp.isRed ? 0.86 + rng() * 0.14 : 0.32 + rng() * 0.18;
      scales[i] = 0.75 + Math.pow(rng(), 1.3) * 0.6;
      seeds[i] = rng();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(logoCoords, 3));
    geo.setAttribute('aScatterOffset', new THREE.BufferAttribute(scatterOffsets, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aMix', new THREE.BufferAttribute(mixes, 1));
    setGeometry(geo);

    return () => {
      geo.dispose();
    };
  }, [count, isMobile]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uGatherProgress: { value: 0 },
      uDissolve: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uHalfWorldSize: { value: new THREE.Vector2(4.5, 2.8) },
      uPointerActive: { value: 0 },
      uCamY: { value: 0 },
      uLogoWidth: { value: 5.0 },
      uLogoY: { value: 1.5 },
      uLogoZ: { value: LOGO_Z },
      uLogoPointScale: { value: 0.0082 },
      uHalfBufferH: { value: 500 },
      uHoverWorld: { value: new THREE.Vector2(999, 999) },
      uHoverRadius: { value: 1.0 },
      uHoverStrength: { value: 0 },
      uBurstOrigin: { value: new THREE.Vector2(0, 0) },
      uBurstRadius: { value: 4.0 },
      uClickBurst: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (reducedMotion || typeof window === 'undefined') return;
      const frame = logoFrameRef.current;
      if (frame.dissolve >= 0.85) return;

      const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      const wx = frame.camX + nx * (frame.visibleW * 0.5);
      const wy = frame.camY + ny * (frame.visibleH * 0.5);

      if (
        Math.abs(wx) <= frame.logoWidth * 0.62 &&
        Math.abs(wy - frame.logoCenterY) <= Math.max(frame.logoH * 0.95, 0.45)
      ) {
        burstOriginRef.current.set(wx, wy);
        burstTimerRef.current = 0;
        invalidate();
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [reducedMotion, invalidate]);

  useFrame((state, delta) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const dt = Math.min(delta, 1 / 30);

    // Responsive damping so logo erosion & particle dispersion track scroll smoothly
    const pLambda = 1 - Math.exp(-8.5 * dt);
    smoothedProgressRef.current = THREE.MathUtils.lerp(
      smoothedProgressRef.current,
      experienceState.scrollProgress,
      pLambda
    );
    smoothedGatherRef.current = THREE.MathUtils.lerp(
      smoothedGatherRef.current,
      experienceState.postPhotosLogoProgress,
      pLambda
    );

    const p = smoothedProgressRef.current;
    const g = smoothedGatherRef.current;
    const expandDissolve = THREE.MathUtils.smoothstep(p, 0.0008, 0.022);
    const gatherSolid = THREE.MathUtils.smoothstep(g, 0.70, 0.96);
    const dissolve = expandDissolve * (1 - gatherSolid);

    // Frame the logo from the actual frustum at the logo's depth
    const distance = Math.max(1, cam.position.z - LOGO_Z);
    const visibleH = 2 * distance * Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5));
    const visibleW = visibleH * cam.aspect;
    const logoWidth = Math.min(visibleW * (isMobile ? 0.62 : 0.34), 3.25);
    const logoH = logoWidth / LOGO_ASPECT;
    // Center the mark in the upper band, keeping clear of the fixed header
    const logoY = Math.min(visibleH * 0.5 * 0.54, visibleH * 0.5 * 0.78 - logoH * 0.5);
    const logoCenterY = cam.position.y + logoY;
    const elapsedTime = reducedMotion
      ? state.clock.elapsedTime * 0.25
      : state.clock.elapsedTime;

    logoFrameRef.current = {
      camX: cam.position.x,
      camY: cam.position.y,
      visibleW,
      visibleH,
      logoCenterY,
      logoWidth,
      logoH,
      dissolve,
    };

    // Click / tap shockwave burst lifecycle: fast shatter -> brief hold -> smooth reform
    if (burstTimerRef.current >= 0) {
      burstTimerRef.current += dt;
      const bt = burstTimerRef.current;
      if (bt < 0.28) {
        const u = bt / 0.28;
        burstValueRef.current = 1 - Math.pow(1 - u, 3);
      } else if (bt < 0.62) {
        burstValueRef.current = 1;
      } else if (bt < 1.65) {
        const u = (bt - 0.62) / (1.65 - 0.62);
        const eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        burstValueRef.current = 1 - eased;
      } else {
        burstTimerRef.current = -1;
        burstValueRef.current = 0;
      }
    }

    // Interactive cursor / touch dissolve-into-particles over the solid logo (zero-lag raw pointer)
    const hoverRadius = Math.max(0.52, logoWidth * 0.28);
    const burstRadius = logoWidth * 0.78;
    const mouseWorldX = cam.position.x + experienceState.mousePosition.x * (visibleW * 0.5);
    const mouseWorldY = cam.position.y + experienceState.mousePosition.y * (visibleH * 0.5);
    const halfW = logoWidth * 0.5;
    const halfH = logoH * 0.5;
    const dxBox = Math.max(0, Math.abs(mouseWorldX) - halfW);
    const dyBox = Math.max(0, Math.abs(mouseWorldY - logoCenterY) - halfH);
    const distToLogo = Math.hypot(dxBox, dyBox);
    const canInteract =
      !reducedMotion &&
      dissolve < 0.85 &&
      experienceState.pointerActive > 0.05 &&
      distToLogo < hoverRadius * 0.7;

    if (canInteract) {
      if (hoverStrengthRef.current < 0.02) {
        hoverWorldRef.current.set(mouseWorldX, mouseWorldY);
      } else {
        const trackLambda = 1 - Math.exp(-18 * dt);
        hoverWorldRef.current.x = THREE.MathUtils.lerp(
          hoverWorldRef.current.x,
          mouseWorldX,
          trackLambda
        );
        hoverWorldRef.current.y = THREE.MathUtils.lerp(
          hoverWorldRef.current.y,
          mouseWorldY,
          trackLambda
        );
      }
      const attackLambda = 1 - Math.exp(-16 * dt);
      hoverStrengthRef.current = THREE.MathUtils.lerp(
        hoverStrengthRef.current,
        1,
        attackLambda
      );
    } else {
      const releaseLambda = 1 - Math.exp(-3.6 * dt);
      hoverStrengthRef.current = THREE.MathUtils.lerp(
        hoverStrengthRef.current,
        0,
        releaseLambda
      );
      if (hoverStrengthRef.current < 0.002) {
        hoverStrengthRef.current = 0;
      }
    }

    if (logoMeshRef.current && logoMaterialRef.current) {
      logoMeshRef.current.position.set(0, logoCenterY, LOGO_Z);
      logoMeshRef.current.scale.set(logoWidth, logoWidth, 1);
      logoMeshRef.current.visible = Boolean(logoTexture) && dissolve < 0.995;
      const lu = logoMaterialRef.current.uniforms;
      lu.uTime.value = elapsedTime;
      lu.uDissolve.value = dissolve;
      lu.uLogoCenter.value.set(0, logoCenterY);
      lu.uLogoSize.value.set(logoWidth, logoH);
      lu.uHoverWorld.value.copy(hoverWorldRef.current);
      lu.uHoverRadius.value = hoverRadius;
      lu.uHoverStrength.value = hoverStrengthRef.current;
      lu.uBurstOrigin.value.copy(burstOriginRef.current);
      lu.uBurstRadius.value = burstRadius;
      lu.uClickBurst.value = burstValueRef.current;
    }

    if (pointsRef.current) {
      pointsRef.current.visible =
        dissolve > 0.001 ||
        hoverStrengthRef.current > 0.003 ||
        burstValueRef.current > 0.003 ||
        (p > 0.0005 && g < 0.98);
    }

    const mat = materialRef.current;
    if (mat) {
      const u = mat.uniforms;
      const logoPointScale = isMobile ? 0.0085 : 0.0068;

      u.uTime.value = elapsedTime;
      u.uProgress.value = p;
      u.uGatherProgress.value = g;
      u.uDissolve.value = dissolve;
      u.uCamY.value = cam.position.y;
      u.uLogoWidth.value = logoWidth;
      u.uLogoY.value = logoY;
      u.uLogoPointScale.value = logoPointScale;
      u.uHalfBufferH.value = state.size.height * state.viewport.dpr * 0.5;
      u.uMouse.value.set(experienceState.smoothedMouse.x, experienceState.smoothedMouse.y);
      u.uHalfWorldSize.value.set(visibleW * 0.5, visibleH * 0.5);
      u.uPointerActive.value = experienceState.smoothedPointerActive;
      u.uHoverWorld.value.copy(hoverWorldRef.current);
      u.uHoverRadius.value = hoverRadius;
      u.uHoverStrength.value = hoverStrengthRef.current;
      u.uBurstOrigin.value.copy(burstOriginRef.current);
      u.uBurstRadius.value = burstRadius;
      u.uClickBurst.value = burstValueRef.current;
    }

    if (
      hoverStrengthRef.current > 0.002 ||
      burstValueRef.current > 0.002 ||
      burstTimerRef.current >= 0
    ) {
      state.invalidate();
    }
  });

  return (
    <group>
      {logoTexture && (
        <mesh
          ref={logoMeshRef}
          frustumCulled={false}
          renderOrder={0}
        >
          <planeGeometry args={[1, 1 / LOGO_ASPECT]} />
          <shaderMaterial
            ref={logoMaterialRef}
            uniforms={logoUniforms}
            vertexShader={LOGO_PLANE_VERTEX_SHADER}
            fragmentShader={LOGO_PLANE_FRAGMENT_SHADER}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {geometry && (
        <points
          ref={pointsRef}
          geometry={geometry}
          frustumCulled={false}
          renderOrder={1}
          visible={false}
        >
          <shaderMaterial
            ref={materialRef}
            uniforms={uniforms}
            vertexShader={PARTICLE_VERTEX_SHADER}
            fragmentShader={PARTICLE_FRAGMENT_SHADER}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      )}
    </group>
  );
});
