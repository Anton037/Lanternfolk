// The table renderer: one WebGL2 context drawing the lantern-lit table with a sun shadow pass, the painterly cel
// surface, glowing pieces and a bloom + tone-map post chain. Frame pacing steps the resolution down on slow devices.
import { Color, Vec3, Mat4 } from "./math.js";
import { _makeShadowFallbackTex, _initShadowTarget, _computeLightSpace } from "./shadow-pass.js";
import {
  _createMsaaTarget,
  _createColorTarget,
  _deleteTarget,
  _initPostTargets,
  resetAdaptivePacing,
  updateAdaptiveScale,
} from "./post-pipeline.js";
import {
  shadowProgram,
  stylizedProgram,
  emissiveProgram,
  particleProgram,
  bloomPrefilterProgram,
  bloomKawaseProgram,
  postCompositeProgram,
  directOutputShader,
} from "./shaders.js";
import { FRAME_FLOATS } from "./shader-parts.js";
import { _syncTexture, _ensureGeometry } from "./gpu-meshes.js";
import { Node } from "./scene-nodes.js";

// Painted finishes: [surface atlas column, row (tools/build-art.py), rim, specular power, ink, detail kind
// (0 none, 1 wood grain, 2 stone/snow, 3 brushed metal, 5 woven cloth)]
const SURFACE_SPEC = {
  metal: [0, 0, 0.36, 56, 0.56, 3],
  cloth: [1, 0, 0.16, 12, 0.5, 5],
  organic: [2, 0, 0.24, 24, 0.58, 0],
  paper: [0, 1, 0.1, 14, 0.3, 0],
  wood: [1, 1, 0.18, 20, 0.5, 1],
  stone: [1, 1, 0.2, 26, 0.46, 2],
  ice: [2, 1, 0.44, 72, 0.32, 0],
  crystal: [2, 1, 0.48, 84, 0.34, 0],
  // the whittled toys: lacquered paint over wood, and bare carved wood (grain along the toy's height)
  paint: [2, 0, 0.26, 34, 0.42, 6],
  carved: [1, 1, 0.2, 22, 0.46, 7],
};

function _sortOpaque(a, b) {
  return a.renderOrder - b.renderOrder || a._cachedProg.id - b._cachedProg.id;
}

function _sortTrans(a, b) {
  return (
    a.renderOrder - b.renderOrder ||
    a.material._blendRank - b.material._blendRank ||
    a._cachedProg.id - b._cachedProg.id
  );
}

function _extractFrustumPlanes(mat, out) {
  const m = mat.elements;
  // Left, Right, Bottom, Top, Near, Far (Gribb-Hartmann column-major, zero array allocations)
  out[0] = m[3] + m[0];
  out[1] = m[7] + m[4];
  out[2] = m[11] + m[8];
  out[3] = m[15] + m[12];
  out[4] = m[3] - m[0];
  out[5] = m[7] - m[4];
  out[6] = m[11] - m[8];
  out[7] = m[15] - m[12];
  out[8] = m[3] + m[1];
  out[9] = m[7] + m[5];
  out[10] = m[11] + m[9];
  out[11] = m[15] + m[13];
  out[12] = m[3] - m[1];
  out[13] = m[7] - m[5];
  out[14] = m[11] - m[9];
  out[15] = m[15] - m[13];
  out[16] = m[3] + m[2];
  out[17] = m[7] + m[6];
  out[18] = m[11] + m[10];
  out[19] = m[15] + m[14];
  out[20] = m[3] - m[2];
  out[21] = m[7] - m[6];
  out[22] = m[11] - m[10];
  out[23] = m[15] - m[14];
  for (let i = 0; i < 24; i += 4) {
    const nx = out[i];
    const ny = out[i + 1];
    const nz = out[i + 2];
    const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
    out[i] = nx * inv;
    out[i + 1] = ny * inv;
    out[i + 2] = nz * inv;
    out[i + 3] *= inv;
  }
}

function _sphereInFrustum(planes, s) {
  const x = s.x;
  const y = s.y;
  const z = s.z;
  const negR = -s.r;
  for (let i = 0; i < 24; i += 4) {
    if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < negR) return false;
  }
  return true;
}

function _cacheLinearColor(col) {
  if (col._cr !== col.r || col._cg !== col.g || col._cb !== col.b) {
    col._cr = col.r;
    col._cg = col.g;
    col._cb = col.b;
    col._lr = col.r > 0 ? Math.pow(col.r, 2.2) : 0;
    col._lg = col.g > 0 ? Math.pow(col.g, 2.2) : 0;
    col._lb = col.b > 0 ? Math.pow(col.b, 2.2) : 0;
  }
}

function compileShader(gl, type, src, label, cache = null) {
  const key = cache ? `${type}:${src}` : "";
  if (cache) {
    const hit = cache.get(key);
    if (hit) return hit;
  }
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`WebGL2 shader compile failed (${label}): ${info}`);
  }
  if (cache) cache.set(key, s);
  return s;
}

function createProgram(gl, vsSrc, fsSrc, label, cache = null) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc, `${label}:vs`, cache);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, `${label}:fs`, cache);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!cache) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  }
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`WebGL2 program link failed (${label}): ${info}`);
  }
  const uboIdx = gl.getUniformBlockIndex(prog, "FrameUniforms");
  if (uboIdx !== gl.INVALID_INDEX) {
    gl.uniformBlockBinding(prog, uboIdx, 0);
  }
  const uniforms = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i);
    if (!info) continue;
    const loc = gl.getUniformLocation(prog, info.name);
    if (!loc) continue;
    const name = info.name.replace(/\[0\]$/, "");
    uniforms[name] = loc;
  }
  // Bind static sampler texture units once at program link time
  gl.useProgram(prog);
  if (uniforms.uShadowMap) gl.uniform1i(uniforms.uShadowMap, 0);
  if (uniforms.uSurfaceAtlas) gl.uniform1i(uniforms.uSurfaceAtlas, 2);
  if (uniforms.uMap) gl.uniform1i(uniforms.uMap, 6);
  if (uniforms.uSrc) gl.uniform1i(uniforms.uSrc, 0);
  if (uniforms.uScene) gl.uniform1i(uniforms.uScene, 0);
  if (uniforms.uBloom) gl.uniform1i(uniforms.uBloom, 1);
  gl.useProgram(null);
  return { program: prog, uniforms, label, id: 0, cache: Object.create(null), modelIdent: false };
}

function displayChannel(value) {
  const x = value * 0.96;
  const filmic = Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
  return filmic ** (1 / 2.2);
}

function _isMobileDevice() {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)")?.matches ||
      (window.matchMedia?.("(any-pointer: coarse)")?.matches && !window.matchMedia?.("(pointer: fine)")?.matches))
  );
}

function _defaultShadowSize(requested, isMobile) {
  if (requested) return requested;
  return isMobile ? 1024 : 2048;
}

const PROGRAMS = {
  shadow: shadowProgram,
  stylized: stylizedProgram,
  emissive: emissiveProgram,
  particle: particleProgram,
  bloomPrefilter: bloomPrefilterProgram,
  bloomKawase: bloomKawaseProgram,
  postComposite: postCompositeProgram,
};

const WebGL2Engine = class {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.isMobile = opts.isMobile ?? _isMobileDevice();
    this.dpr = 1;
    this.width = 1;
    this.height = 1;
    this.pixelWidth = 1;
    this.pixelHeight = 1;
    this.renderScale = 1;
    // 0 = full quality; 1-3 = the low-power steps of the adaptive renderer (post-pipeline.js)
    this.powerLevel = 0;
    this.rtWidth = 1;
    this.rtHeight = 1;
    this.adaptiveScale = opts.adaptiveScale !== false;
    this._targetFrameMs = 0;
    this._emaMs = 0;
    this._lastFrameTs = null;
    this._overBudgetStreak = 0;
    this._underBudgetStreak = 0;
    this._lastScaleChangeTs = 0;
    this._scaleRetryAt = 0;
    this._lastUpscaleTs = -Infinity;

    this.clearColor = new Color(0x0b111c);
    this.clearAlpha = 1;
    this.shadowMap = { enabled: true, size: _defaultShadowSize(opts.shadowSize, this.isMobile) };
    this.info = {
      render: {
        frame: 0,
        calls: 0,
        triangles: 0,
        culled: 0,
        programSwitches: 0,
        uboUploads: 0,
        matrixUpdates: 0,
        renderScale: 1,
        powerLevel: 0,
      },
    };
    this.postEnabled = opts.post !== false;
    // surface: the painterly brush/roughness atlas every cel surface samples (triplanar)
    this.textures = { surface: null };

    const gl = canvas.getContext("webgl2", {
      antialias: false,
      // alpha: an offscreen engine (card portraits) clears to transparent
      alpha: !!opts.alpha,
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error("WebGL2 context unavailable");
    this.gl = gl;

    this.floatHdrExt = gl.getExtension("EXT_color_buffer_float");
    this.hdrExt = this.floatHdrExt || gl.getExtension("EXT_color_buffer_half_float");
    this.linearExt = gl.getExtension("OES_texture_half_float_linear");

    this.programs = new Map();
    this._shaderCache = new Map();
    this._geometryUploads = new Set();
    this._textureUploads = new Set();
    this._ctxGen = 1;
    this.dummyVao = gl.createVertexArray();
    this.whiteTex = this._makeSolidTex(255, 255, 255, 255);
    this.zeroTex = this._makeSolidTex(0, 0, 0, 0);
    this.shadowFallbackTex = this._makeShadowFallbackTex();
    this.shadowTarget = null;
    this.msaaTarget = null;
    this.hdrTarget = null;
    this.bloomA = null;
    this.bloomB = null;
    this.bloomC = null;

    // shared std140 FrameUniforms block (layout in shader-parts.js), uploaded once a frame
    this._uboData = new Float32Array(FRAME_FLOATS);
    this.frameUbo = null;

    // Preallocated scratch buffers (zero per-frame allocations)
    this._shadowCasters = [];
    this._opaque = [];
    this._trans = [];
    this._camPlanes = new Float32Array(24);
    this._shadowPlanes = new Float32Array(24);
    this._lightEye = new Vec3();
    this._lightOrigin = new Vec3(0, 0, 0);
    this._lightUp = new Vec3(0, 1, 0);
    this._lightCam = new Mat4();
    this._lightView = new Mat4();
    this._lightProj = new Mat4();
    this._lightSpace = new Mat4();
    this._identity = new Mat4();
    this._nextProgId = 1;

    // Cached GL state
    this._curProg = null;
    this._curVao = null;
    this._curBlend = "";
    this._curDepthWrite = null;
    this._curDepthTest = null;
    this._curCull = null;
    this._shadowDepthAttach = [gl.DEPTH_ATTACHMENT];
    this._msaaInvalidate = [gl.DEPTH_ATTACHMENT, gl.COLOR_ATTACHMENT0];
    this._colorAttach = [gl.COLOR_ATTACHMENT0];

    this._initUbo();
    this._initShadowTarget();
    this._initContextHandlers();
  }

  _initUbo() {
    const gl = this.gl;
    if (this.frameUbo) gl.deleteBuffer(this.frameUbo);
    this.frameUbo = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameUbo);
    gl.bufferData(gl.UNIFORM_BUFFER, this._uboData.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.frameUbo);
  }
  _initContextHandlers() {
    this._onContextLost = (e) => {
      e.preventDefault();
      this._ctxGen++;
      this._releaseUploads();
      this._curProg = null;
      this._curVao = null;
      this._curBlend = "";
      this._curDepthWrite = null;
      this._curDepthTest = null;
      this._curCull = null;
      this.programs.clear();
      this.shadowTarget = null;
      this.msaaTarget = null;
      this.hdrTarget = null;
      this.bloomA = null;
      this.bloomB = null;
      this.bloomC = null;
      this.dummyVao = null;
      this.frameUbo = null;
      this.whiteTex = null;
      this.zeroTex = null;
      this.shadowFallbackTex = null;
      this._shaderCache.clear();
    };
    this._onContextRestored = () => {
      this._ctxGen++;
      this._curVao = null;
      const gl = this.gl;
      this.floatHdrExt = gl.getExtension("EXT_color_buffer_float");
      this.hdrExt = this.floatHdrExt || gl.getExtension("EXT_color_buffer_half_float");
      this.linearExt = gl.getExtension("OES_texture_half_float_linear");
      this.dummyVao = gl.createVertexArray();
      this.whiteTex = this._makeSolidTex(255, 255, 255, 255);
      this.zeroTex = this._makeSolidTex(0, 0, 0, 0);
      this.shadowFallbackTex = this._makeShadowFallbackTex();
      this._initUbo();
      this._initShadowTarget();
      this._initPostTargets();
      this.warmupPrograms();
    };
    this.canvas.addEventListener("webglcontextlost", this._onContextLost);
    this.canvas.addEventListener("webglcontextrestored", this._onContextRestored);
  }

  _releaseUploads() {
    for (const geo of this._geometryUploads) geo.releaseGpu();
    for (const texture of this._textureUploads) texture.dispose();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener("webglcontextlost", this._onContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this._onContextRestored);
    this._releaseUploads();
    const gl = this.gl;
    if (!gl.isContextLost()) {
      for (const target of [
        this.shadowTarget,
        this.msaaTarget,
        this.hdrTarget,
        this.bloomA,
        this.bloomB,
        this.bloomC,
      ]) {
        this._deleteTarget(target);
      }
      for (const tex of [this.whiteTex, this.zeroTex, this.shadowFallbackTex]) if (tex) gl.deleteTexture(tex);
      if (this.dummyVao) gl.deleteVertexArray(this.dummyVao);
      if (this.frameUbo) gl.deleteBuffer(this.frameUbo);
      for (const program of this.programs.values()) gl.deleteProgram(program.program);
      for (const shader of this._shaderCache.values()) gl.deleteShader(shader);
    }
    this.programs.clear();
    this._shaderCache.clear();
  }

  getContext() {
    return this.gl;
  }

  setPixelRatio(dpr) {
    this.dpr = Math.max(1, dpr || 1);
  }

  setClearColor(color, alpha = 1) {
    if (typeof color === "number") this.clearColor.setHex(color);
    else if (color) this.clearColor.copy(color);
    this.clearAlpha = alpha;
  }

  setSize(w, h, updateStyle = true) {
    this.width = Math.max(1, Math.round(w));
    this.height = Math.max(1, Math.round(h));
    const pw = Math.max(1, Math.floor(this.width * this.dpr));
    const ph = Math.max(1, Math.floor(this.height * this.dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    if (updateStyle) {
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    if (this.pixelWidth !== pw || this.pixelHeight !== ph || !this.hdrTarget) {
      this.pixelWidth = pw;
      this.pixelHeight = ph;
      this._initPostTargets();
    }
  }

  _makeSolidTex(r, g, b, a) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  _makeShadowFallbackTex() {
    return _makeShadowFallbackTex(this);
  }

  _initShadowTarget(requestedSize) {
    this._shadowValid = false;
    this._fullShadowSize ??= this.shadowMap.size;
    if (!requestedSize) requestedSize = this.powerLevel >= 2 ? this._fullShadowSize >> 1 : this._fullShadowSize;
    return _initShadowTarget(this, requestedSize);
  }

  _createMsaaTarget(w, h, useHalf) {
    return _createMsaaTarget(this, w, h, useHalf);
  }

  _createColorTarget(w, h, withDepth, forceHalf = null, preferPackedHdr = true) {
    return _createColorTarget(this, w, h, withDepth, forceHalf, preferPackedHdr);
  }

  _deleteTarget(t) {
    return _deleteTarget(this, t);
  }

  _initPostTargets() {
    return _initPostTargets(this);
  }

  resetAdaptivePacing() {
    return resetAdaptivePacing(this);
  }

  updateAdaptiveScale(now, targetMs) {
    return updateAdaptiveScale(this, now, targetMs);
  }

  _getProgram(key) {
    let p = this.programs.get(key);
    if (p) return p;
    const build = PROGRAMS[key];
    if (!build) throw new Error(`Unknown program "${key}"`);
    const src = build();
    const sceneShader = key === "stylized" || key === "emissive" || key === "particle";
    p = createProgram(this.gl, src.vs, sceneShader ? directOutputShader(src.fs) : src.fs, key, this._shaderCache);
    this._curProg = null;
    p.id = this._nextProgId++;
    this.programs.set(key, p);
    return p;
  }

  // Compile every program while the boot screen is up: iOS Safari links GL programs synchronously on
  // first use, which would stall the first frame that shows the table.
  warmupPrograms() {
    for (const key of Object.keys(PROGRAMS)) this._getProgram(key);
  }

  _useProgram(p) {
    if (this._curProg !== p) {
      this.gl.useProgram(p.program);
      this._curProg = p;
      this.info.render.programSwitches++;
    }
  }

  _bindVao(vao) {
    if (this._curVao !== vao) {
      this.gl.bindVertexArray(vao);
      this._curVao = vao;
    }
  }
  _syncTexture(texObj) {
    return _syncTexture(this, texObj);
  }

  _ensureGeometry(geo) {
    return _ensureGeometry(this, geo);
  }

  _setState(mat) {
    const gl = this.gl;
    const blendKey = mat.additive ? "add" : mat.transparent ? "alpha" : "none";
    if (this._curBlend !== blendKey) {
      if (blendKey === "none") {
        gl.disable(gl.BLEND);
      } else {
        gl.enable(gl.BLEND);
        if (blendKey === "add") gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      this._curBlend = blendKey;
    }
    if (this._curDepthWrite !== mat.depthWrite) {
      gl.depthMask(mat.depthWrite);
      this._curDepthWrite = mat.depthWrite;
    }
    if (this._curDepthTest !== mat.depthTest) {
      if (mat.depthTest) gl.enable(gl.DEPTH_TEST);
      else gl.disable(gl.DEPTH_TEST);
      this._curDepthTest = mat.depthTest;
    }
    this._setCull(!mat.doubleSide);
  }

  _setCull(cull) {
    const gl = this.gl;
    if (this._curCull !== cull) {
      if (cull) gl.enable(gl.CULL_FACE);
      else gl.disable(gl.CULL_FACE);
      this._curCull = cull;
    }
  }

  _uniformLinear3(loc, col, prog = this._curProg, key = "") {
    if (!loc || !col) return;
    _cacheLinearColor(col);
    if (prog && key) {
      const c = prog.cache;
      let slot = c[key];
      if (!slot) {
        slot = c[key] = [col._lr, col._lg, col._lb];
        this.gl.uniform3f(loc, col._lr, col._lg, col._lb);
        return;
      }
      if (slot[0] === col._lr && slot[1] === col._lg && slot[2] === col._lb) return;
      slot[0] = col._lr;
      slot[1] = col._lg;
      slot[2] = col._lb;
    }
    this.gl.uniform3f(loc, col._lr, col._lg, col._lb);
  }

  _uploadFrameUbo(scene, camera) {
    const gl = this.gl;
    const u = this._uboData;
    u.set(camera.viewProjMatrix.elements, 0);
    u.set(this._lightSpace.elements, 16);
    const put3 = (o, col, w) => {
      _cacheLinearColor(col);
      u[o] = col._lr;
      u[o + 1] = col._lg;
      u[o + 2] = col._lb;
      u[o + 3] = w;
    };
    u[32] = camera.position.x;
    u[33] = camera.position.y;
    u[34] = camera.position.z;
    u[35] = scene.time;
    u[36] = scene.sunDir.x;
    u[37] = scene.sunDir.y;
    u[38] = scene.sunDir.z;
    u[39] = scene.sunIntensity;
    put3(40, scene.sunColor, this.shadowMap.enabled && this.shadowTarget ? 1 : 0);
    put3(44, scene.hemiSky, scene.hemiIntensity);
    put3(48, scene.hemiGround, this.textures.surface?.ready ? 1 : 0);
    u[52] = scene.fillDir.x;
    u[53] = scene.fillDir.y;
    u[54] = scene.fillDir.z;
    u[55] = scene.fillIntensity;
    put3(56, scene.fillColor, scene.pool ? scene.pool.radius : 0);
    put3(60, scene.shadowTint, scene.pool ? scene.pool.floor : 1);
    put3(64, scene.rimColor, 0);
    put3(68, scene.fogColor, scene.fogNear);
    u[72] = scene.fogFar;
    u[73] = scene.pool ? scene.pool.x : 0;
    u[74] = scene.pool ? scene.pool.y : 0;
    u[75] = scene.pool ? scene.pool.z : 0;

    let maxActive = 0;
    for (let i = 0; i < 16; i++) {
      const l = scene.pointLights[i];
      const po = 76 + i * 4;
      const co = 140 + i * 4;
      u[po] = l.x;
      u[po + 1] = l.y;
      u[po + 2] = l.z;
      u[po + 3] = l.radius;
      if (l.intensity > 0.001) {
        if (l._cr !== l.r || l._cg !== l.g || l._cb !== l.b) {
          l._cr = l.r;
          l._cg = l.g;
          l._cb = l.b;
          l._lr = l.r > 0 ? Math.pow(l.r, 2.2) : 0;
          l._lg = l.g > 0 ? Math.pow(l.g, 2.2) : 0;
          l._lb = l.b > 0 ? Math.pow(l.b, 2.2) : 0;
        }
        u[co] = l._lr;
        u[co + 1] = l._lg;
        u[co + 2] = l._lb;
        u[co + 3] = l.intensity;
        maxActive = i + 1;
      } else {
        u[co] = u[co + 1] = u[co + 2] = u[co + 3] = 0;
      }
    }
    u[67] = maxActive;

    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameUbo);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, u);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.frameUbo);
    this.info.render.uboUploads = 1;
  }

  _u1f(prog, name, val) {
    const loc = prog.uniforms[name];
    if (loc && prog.cache[name] !== val) {
      prog.cache[name] = val;
      this.gl.uniform1f(loc, val);
    }
  }

  _uModel(prog, node) {
    const loc = prog.uniforms.uModel;
    if (!loc) return;
    if (node._worldIdentity) {
      if (!prog.modelIdent) {
        this.gl.uniformMatrix4fv(loc, false, this._identity.elements);
        prog.modelIdent = true;
      }
      return;
    }
    prog.modelIdent = false;
    this.gl.uniformMatrix4fv(loc, false, node.worldMatrix.elements);
  }

  _drawNode(node) {
    const gl = this.gl;
    const mat = node.material;
    const prog = node._cachedProg;
    this._useProgram(prog);
    this._setState(mat);
    this._u1f(prog, "uDirectOutput", this._directOutput ? 1 : 0);
    const u = prog.uniforms;
    this._uModel(prog, node);
    this._u1f(prog, "uUseVertexColors", mat.vertexColors ? 1 : 0);
    this._u1f(prog, "uOpacity", mat.opacity);
    this._u1f(prog, "uFogEnabled", mat.fog ? 1 : 0);
    this._uniformLinear3(u.uBaseColor, mat.color, prog, "uBaseColor");
    this._u1f(prog, "uEmissiveIntensity", mat.emissiveIntensity);

    if (mat.shader === "stylized") {
      const spec = SURFACE_SPEC[mat.surface] || SURFACE_SPEC.stone;
      if (prog.cache.st0 !== spec[0] || prog.cache.st1 !== spec[1]) {
        prog.cache.st0 = spec[0];
        prog.cache.st1 = spec[1];
        gl.uniform2f(u.uSurfaceTile, spec[0], spec[1]);
      }
      this._uniformLinear3(u.uEmissive, mat.emissive, prog, "uEmissive");
      this._u1f(prog, "uRimStrength", mat.rimStrength ?? spec[2]);
      this._u1f(prog, "uSpecPower", spec[3]);
      this._u1f(prog, "uInkStrength", mat.inkStrength ?? spec[4]);
      this._u1f(prog, "uSurfaceKind", spec[5]);
      // a painted picture on the surface (card faces): texture unit 6, mixed over the base colour by its alpha
      const useMap = mat.map && mat.map.ready ? 1 : 0;
      this._u1f(prog, "uUseMap", useMap);
      if (useMap) {
        gl.activeTexture(gl.TEXTURE6);
        gl.bindTexture(gl.TEXTURE_2D, this._syncTexture(mat.map));
      }
    } else {
      this._u1f(prog, "uAdditive", mat.additive ? 1 : 0);
    }

    const base = this._ensureGeometry(node.geometry);
    // a dynamic mesh (particles) draws only the part of its buffers that is in use this frame
    const count = node.geometry.drawCount ?? base.count;
    if (count <= 0) return;
    this._bindVao(base.vao);
    if (base.ibo) gl.drawElements(gl.TRIANGLES, count, base.indexType, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, count);
    this.info.render.calls++;
    this.info.render.triangles += count / 3;
  }

  _collect(node, checkShadow) {
    if (!node.visible) return;
    if (node.isMesh && node.geometry && node.material) {
      const mat = node.material;
      const casts =
        checkShadow &&
        (node.castShadow ?? mat.shader === "stylized") &&
        mat.depthWrite &&
        !mat.transparent &&
        !mat.additive;

      let camVis = true;
      let shadVis = casts;
      if (node.frustumCulled) {
        const ws = node.getWorldSphere();
        if (ws && ws.r > 0) {
          camVis = _sphereInFrustum(this._camPlanes, ws);
          if (!camVis) this.info.render.culled++;
          if (casts) shadVis = _sphereInFrustum(this._shadowPlanes, ws);
        }
      }
      if (shadVis) this._shadowCasters.push(node);
      if (camVis) {
        if (node._progCtxGen !== this._ctxGen || node._progShader !== mat.shader) {
          node._progShader = mat.shader;
          node._progCtxGen = this._ctxGen;
          node._cachedProg = this._getProgram(mat.shader);
        }
        if (mat.transparent || mat.additive) this._trans.push(node);
        else this._opaque.push(node);
      }
    }
    const ch = node.children;
    for (let i = 0; i < ch.length; i++) this._collect(ch[i], checkShadow);
  }

  _computeLightSpace(scene, camera) {
    return _computeLightSpace(this, scene, camera);
  }

  render(scene, camera) {
    const gl = this.gl;
    if (this.disposed || gl.isContextLost()) return;
    const stats = this.info.render;
    stats.frame++;
    stats.calls = 0;
    stats.triangles = 0;
    stats.culled = 0;
    stats.programSwitches = 0;
    stats.uboUploads = 0;
    stats.renderScale = this.renderScale;
    stats.powerLevel = this.powerLevel;

    Node._matrixUpdates = 0;
    scene.updateWorldMatrix(true);
    stats.matrixUpdates = Node._matrixUpdates;
    camera.updateMatrixWorld();

    const doShadows = !!(this.shadowMap.enabled && this.shadowTarget);
    const renderShadows =
      doShadows &&
      !(
        this._shadowValid &&
        this._shadowScene === scene &&
        // High-refresh phones and power level 3 redraw the shadow map every other frame
        ((this.isMobile && this._targetFrameMs > 0 && this._targetFrameMs < 11) || this.powerLevel >= 3) &&
        (stats.frame & 1) === 0
      );
    if (renderShadows) {
      this._computeLightSpace(scene, camera);
      _extractFrustumPlanes(this._lightSpace, this._shadowPlanes);
      this._shadowValid = true;
      this._shadowScene = scene;
    }
    _extractFrustumPlanes(camera.viewProjMatrix, this._camPlanes);

    // Upload shared FrameUniforms UBO once per frame for all shadow & scene shaders
    this._uploadFrameUbo(scene, camera);

    this._shadowCasters.length = 0;
    this._opaque.length = 0;
    this._trans.length = 0;
    this._collect(scene, renderShadows);

    this._opaque.sort(_sortOpaque);
    this._trans.sort(_sortTrans);

    this._curProg = null;
    this._curVao = null;
    this._curBlend = "";
    this._curDepthWrite = null;
    this._curDepthTest = null;
    this._curCull = null;

    // 1. Sun shadow pass (an ortho map fitted to the table; every other frame on 120 Hz phones and at power level 3)
    if (renderShadows) {
      const sz = this.shadowTarget.size;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTarget.fbo);
      gl.viewport(0, 0, sz, sz);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      this._setCull(true);
      gl.cullFace(gl.BACK);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 1.9);
      gl.clear(gl.DEPTH_BUFFER_BIT);

      if (this._shadowCasters.length) {
        const sp = this._getProgram("shadow");
        this._useProgram(sp);
        for (let i = 0; i < this._shadowCasters.length; i++) {
          const node = this._shadowCasters[i];
          this._setCull(!node.material.doubleSide);
          this._uModel(sp, node);
          const base = this._ensureGeometry(node.geometry);
          this._bindVao(base.vao);
          if (base.ibo) gl.drawElements(gl.TRIANGLES, base.count, base.indexType, 0);
          else gl.drawArrays(gl.TRIANGLES, 0, base.count);
          stats.calls++;
          stats.triangles += base.count / 3;
        }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }

    // texture units: 0 = shadow map, 2 = surface atlas, 6 = a material's own picture (bound per draw)
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, doShadows ? this.shadowTarget.depthTex : this.shadowFallbackTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this._syncTexture(this.textures.surface));

    // 2. Main scene pass (into 4x MSAA HDR renderbuffer when available, else single-sample HDR FBO)
    const usePost = this.postEnabled && this.hdrTarget;
    const useBloom = usePost && scene.bloomStrength > 0 && this.bloomA && this.bloomB;
    this._directOutput = !usePost;
    const mainFbo = usePost ? (this.msaaTarget ? this.msaaTarget.fbo : this.hdrTarget.fbo) : null;
    const mainW = usePost ? this.rtWidth : this.pixelWidth;
    const mainH = usePost ? this.rtHeight : this.pixelHeight;
    gl.bindFramebuffer(gl.FRAMEBUFFER, mainFbo);
    gl.viewport(0, 0, mainW, mainH);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    _cacheLinearColor(this.clearColor);
    const { _lr: red, _lg: green, _lb: blue } = this.clearColor;
    if (usePost) gl.clearColor(red, green, blue, 1);
    else gl.clearColor(displayChannel(red), displayChannel(green), displayChannel(blue), this.clearAlpha);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this._curBlend = "";
    this._curDepthWrite = true;
    this._curDepthTest = true;
    this._curCull = null;

    for (let i = 0; i < this._opaque.length; i++) this._drawNode(this._opaque[i]);
    for (let i = 0; i < this._trans.length; i++) this._drawNode(this._trans[i]);

    // 3. MSAA resolve -> selective dual-Kawase bloom -> ACES tone map and grade (+ edge smoothing fallback)
    if (usePost) {
      if (this.msaaTarget) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaaTarget.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdrTarget.fbo);
        if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, this._colorAttach);
        gl.blitFramebuffer(
          0,
          0,
          this.rtWidth,
          this.rtHeight,
          0,
          0,
          this.rtWidth,
          this.rtHeight,
          gl.COLOR_BUFFER_BIT,
          gl.NEAREST,
        );
        if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, this._msaaInvalidate);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      } else if (gl.invalidateFramebuffer) {
        gl.invalidateFramebuffer(gl.FRAMEBUFFER, this._shadowDepthAttach);
      }
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      this._bindVao(this.dummyVao);

      const bloomRange = useBloom && !this.bloomA.isHalf ? 1.85 : 1;
      if (useBloom) {
        // Prefilter bright emissives -> bloomA (half-res on desktop, quarter-res on mobile)
        const pre = this._getProgram("bloomPrefilter");
        this._useProgram(pre);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
        if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, this._colorAttach);
        gl.viewport(0, 0, this.bloomA.width, this.bloomA.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.hdrTarget.tex);
        const bloomThresh = this.hdrTarget.isHalf ? scene.bloomThreshold : Math.min(scene.bloomThreshold, 0.78);
        gl.uniform1f(pre.uniforms.uThreshold, bloomThresh);
        gl.uniform1f(pre.uniforms.uRange, bloomRange);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // Kawase downsample 1 -> bloomB
        const kaw = this._getProgram("bloomKawase");
        this._useProgram(kaw);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
        if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, this._colorAttach);
        gl.viewport(0, 0, this.bloomB.width, this.bloomB.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
        gl.uniform1f(kaw.uniforms.uOffset, 1.15);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // Kawase downsample 2 -> bloomC (desktop eighth-res) -> upsample -> bloomB
        if (this.bloomC) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomC.fbo);
          if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, this._colorAttach);
          gl.viewport(0, 0, this.bloomC.width, this.bloomC.height);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this.bloomB.tex);
          gl.uniform1f(kaw.uniforms.uOffset, 1.45);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
          if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, this._colorAttach);
          gl.viewport(0, 0, this.bloomB.width, this.bloomB.height);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this.bloomC.tex);
          gl.uniform1f(kaw.uniforms.uOffset, 1.65);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        // Kawase final upsample -> bloomA
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
        if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, this._colorAttach);
        gl.viewport(0, 0, this.bloomA.width, this.bloomA.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.bloomB.tex);
        gl.uniform1f(kaw.uniforms.uOffset, 1.55);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // Final ACES tone-mapped composite -> full-DPR canvas backbuffer
      const comp = this._getProgram("postComposite");
      this._useProgram(comp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.pixelWidth, this.pixelHeight);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.hdrTarget.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, useBloom ? this.bloomA.tex : this.zeroTex);
      gl.uniform1f(comp.uniforms.uBloomStrength, useBloom ? scene.bloomStrength * bloomRange : 0);
      const grade = scene.grade;
      gl.uniform3fv(comp.uniforms.uGradeShadow, grade.shadow);
      gl.uniform3fv(comp.uniforms.uGradeHigh, grade.high);
      gl.uniform2f(comp.uniforms.uGradeSatCon, grade.sat, grade.con);
      gl.uniform1f(comp.uniforms.uVignette, grade.vignette ?? 1);
      const sceneDpr = this.dpr * this.renderScale;
      const aaStrength = sceneDpr >= 1.6 ? 0.68 : 1;
      gl.uniform1f(comp.uniforms.uAaFallback, this.msaaTarget ? 0 : aaStrength);
      if (comp.uniforms.uSharpen) {
        const scaleDeficit = Math.max(0, Math.min(1, (1 - this.renderScale) * 4));
        gl.uniform1f(comp.uniforms.uSharpen, 0.24 + scaleDeficit * 0.32);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    this._bindVao(null);
  }
};

export { WebGL2Engine };
