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

export function _computeLightSpace(engine, scene, camera) {
  const sz = engine.shadowTarget ? engine.shadowTarget.size : 2048;
  const extent = 23.5;
  engine._lightEye.set(scene.sunDir.x * 44, scene.sunDir.y * 44, scene.sunDir.z * 44);
  engine._lightCam.lookAtCamera(engine._lightEye, engine._lightOrigin, engine._lightUp);
  engine._lightView.copy(engine._lightCam).invert();

  // Center ortho shadow cascade around camera target & snap to exact shadow-texel increments in light space
  const cx = Math.max(-13, Math.min(13, camera.target.x));
  const cz = Math.max(-11, Math.min(11, camera.target.z));
  const lv = engine._lightView.elements;
  let lx = lv[0] * cx + lv[8] * cz + lv[12];
  let ly = lv[1] * cx + lv[9] * cz + lv[13];
  const texelWorld = (2 * extent) / sz;
  lx = Math.round(lx / texelWorld) * texelWorld;
  ly = Math.round(ly / texelWorld) * texelWorld;

  engine._lightProj.makeOrthographic(lx - extent, lx + extent, ly + extent, ly - extent, 4, 96);
  engine._lightSpace.multiplyMatrices(engine._lightProj, engine._lightView);
}
