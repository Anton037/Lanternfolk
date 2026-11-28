import { plane } from "./geometry.js";

export function _initWakeTargets(engine) {
  const gl = engine.gl;
  engine._deleteTarget(engine.wakeA);
  engine._deleteTarget(engine.wakeB);
  const ws = engine.wakeSize || 256;
  engine.wakeA = engine._createColorTarget(ws, ws, false, false);
  engine.wakeB = engine._createColorTarget(ws, ws, false, false);
  engine.wakeFlip = 0;
  engine.wakeReset = true;

  if (engine._wakeVao) gl.deleteVertexArray(engine._wakeVao);
  if (engine._wakePosBuf) gl.deleteBuffer(engine._wakePosBuf);
  if (engine._wakeIdxBuf) gl.deleteBuffer(engine._wakeIdxBuf);
  if (engine._wakeStampBuf) gl.deleteBuffer(engine._wakeStampBuf);

  const q = plane(1, 1, 1, 1);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, q.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q.indices, gl.STATIC_DRAW);

  const stampBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, stampBuf);
  gl.bufferData(gl.ARRAY_BUFFER, engine._wakeStamps.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribDivisor(4, 1);
  gl.enableVertexAttribArray(5);
  gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16);
  gl.vertexAttribDivisor(5, 1);

  gl.bindVertexArray(null);
  engine._curVao = null;
  engine._wakeVao = vao;
  engine._wakePosBuf = posBuf;
  engine._wakeIdxBuf = idxBuf;
  engine._wakeStampBuf = stampBuf;
}

export function stampWake(
  engine,
  x,
  z,
  radius = 0.8,
  strength = 1,
  track = 0.5,
  ripple = 0.6,
  impulse = 0.6,
  glow = 0.25,
) {
  if (engine._wakeCount >= 128) return;
  const o = engine._wakeCount++ * 8;
  const s = engine._wakeStamps;
  s[o] = x;
  s[o + 1] = z;
  s[o + 2] = radius;
  s[o + 3] = strength;
  s[o + 4] = track;
  s[o + 5] = ripple;
  s[o + 6] = impulse;
  s[o + 7] = glow;
}

export function clearWake(engine) {
  engine.wakeReset = true;
  engine._wakeCount = 0;
}

export function _updateWakeField(engine, scene) {
  if (!engine.wakeA || !engine.wakeB) {
    engine._wakeCount = 0;
    return engine.zeroTex;
  }
  const gl = engine.gl;
  const ws = engine.wakeSize || 256;
  if (engine.wakeReset) {
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, engine.wakeA.fbo);
    gl.viewport(0, 0, ws, ws);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, engine.wakeB.fbo);
    gl.clear(gl.COLOR_BUFFER_BIT);
    engine.wakeReset = false;
    engine._wakeHoldT = 0;
    engine._lastWakeTime = scene.time;
  }

  const dt = Math.min(0.1, Math.max(0, scene.time - engine._lastWakeTime));
  engine._lastWakeTime = scene.time;

  if (engine._wakeCount > 0) {
    engine._wakeHoldT = engine.isMobile ? 6 : 12;
  } else if (engine._wakeHoldT <= 0) {
    return engine.zeroTex;
  } else {
    engine._wakeHoldT = Math.max(0, engine._wakeHoldT - dt);
  }

  const src = engine.wakeFlip === 0 ? engine.wakeA : engine.wakeB;
  if (!dt && !engine._wakeCount) return src.tex;
  const dst = engine.wakeFlip === 0 ? engine.wakeB : engine.wakeA;
  engine.wakeFlip ^= 1;

  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
  if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.FRAMEBUFFER, engine._colorAttach);
  gl.viewport(0, 0, ws, ws);
  gl.disable(gl.DEPTH_TEST);
  gl.depthMask(false);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.BLEND);

  const dec = engine._getProgram("wakeDecay");
  engine._useProgram(dec);
  engine._bindVao(engine.dummyVao);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.uniform4f(
    dec.uniforms.uDecay,
    Math.exp(-dt * 0.52),
    Math.exp(-dt * 2.15),
    Math.exp(-dt * 3.6),
    Math.exp(-dt * 1.35),
  );
  gl.uniform1f(dec.uniforms.uStep, dt * 60);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  if (engine._wakeCount > 0) {
    const st = engine._getProgram("wakeStamp");
    engine._useProgram(st);
    engine._bindVao(engine._wakeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, engine._wakeStampBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, engine._wakeStamps, 0, engine._wakeCount * 8);
    gl.uniform2f(st.uniforms.uWakeHalfSpan, scene.wakeHalf?.x || 22, scene.wakeHalf?.y || 18);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, engine._wakeCount);
    gl.disable(gl.BLEND);
    engine._wakeCount = 0;
  }

  engine._curBlend = "none";
  engine._curDepthTest = false;
  engine._curDepthWrite = false;
  engine._curCull = false;
  return dst.tex;
}
