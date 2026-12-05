// The sun's shadow map: its depth target, a 1x1 fallback, and the light-space matrix fitted to the scene's shadow box.
export function _makeShadowFallbackTex(engine) {
  const gl = engine.gl;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  return tex;
}

export function _initShadowTarget(engine, requestedSize) {
  const gl = engine.gl;
  if (engine.shadowTarget) {
    gl.deleteFramebuffer(engine.shadowTarget.fbo);
    gl.deleteTexture(engine.shadowTarget.depthTex);
    engine.shadowTarget = null;
  }
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
  const size = Math.min(requestedSize || engine.shadowMap.size || 2048, maxTex >= 2048 ? 2048 : 1024);
  const depthTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depthTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok && size > 1024) {
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(depthTex);
    engine.shadowMap.size = 1024;
    return engine._initShadowTarget(1024);
  }
  engine.shadowMap.size = size;
  engine.shadowTarget = ok ? { fbo, depthTex, size } : null;
}

// The sun's shadow map is fitted once to the scene's shadow box (the table and everything on and around it) rather
// than to the camera view: the seated camera barely moves, so the whole map's resolution goes to the table and the
// shadows of cards and figures stay crisp and never swim.
export function _computeLightSpace(engine, scene) {
  const size = engine.shadowTarget?.size ?? 2048;
  const sun = scene.sunDir;
  const box = scene.shadowBox;
  const cx0 = (box.min[0] + box.max[0]) / 2,
    cy0 = (box.min[1] + box.max[1]) / 2,
    cz0 = (box.min[2] + box.max[2]) / 2;
  engine._lightEye.set(cx0 + sun.x * 60, cy0 + sun.y * 60, cz0 + sun.z * 60);
  engine._lightOrigin.set(cx0, cy0, cz0);
  engine._lightCam.lookAtCamera(engine._lightEye, engine._lightOrigin, engine._lightUp);
  engine._lightView.copy(engine._lightCam).invert();

  const lv = engine._lightView.elements;
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (let k = 0; k < 8; k++) {
    const px = k & 1 ? box.max[0] : box.min[0];
    const py = k & 2 ? box.max[1] : box.min[1];
    const pz = k & 4 ? box.max[2] : box.min[2];
    const lx = lv[0] * px + lv[4] * py + lv[8] * pz + lv[12];
    const ly = lv[1] * px + lv[5] * py + lv[9] * pz + lv[13];
    const lz = lv[2] * px + lv[6] * py + lv[10] * pz + lv[14];
    minX = Math.min(minX, lx);
    minY = Math.min(minY, ly);
    minZ = Math.min(minZ, lz);
    maxX = Math.max(maxX, lx);
    maxY = Math.max(maxY, ly);
    maxZ = Math.max(maxZ, lz);
  }
  // snap the centre to whole texels so a moving caster's shadow edge never shimmers
  const ex = (maxX - minX) / 2,
    ey = (maxY - minY) / 2;
  const tx = (2 * ex) / size,
    ty = (2 * ey) / size;
  const cx = Math.round((maxX + minX) / 2 / tx) * tx;
  const cy = Math.round((maxY + minY) / 2 / ty) * ty;
  engine._lightProj.makeOrthographic(cx - ex, cx + ex, cy + ey, cy - ey, Math.max(0.1, -maxZ - 1), -minZ + 1);
  engine._lightSpace.multiplyMatrices(engine._lightProj, engine._lightView);
}
