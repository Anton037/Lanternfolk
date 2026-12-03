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

const FRUSTUM_CORNERS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

export function _computeLightSpace(engine, scene, camera) {
  const size = engine.shadowTarget?.size ?? 2048;
  const sun = scene.sunDir;
  engine._lightEye.copy(sun).multiplyScalar(150);
  engine._lightCam.lookAtCamera(engine._lightEye, engine._lightOrigin, engine._lightUp);
  engine._lightView.copy(engine._lightCam).invert();

  // Project the visible volume above the arena floor into the sun's view.
  // Casters outside the camera view can still shadow receivers inside this footprint.
  const lv = engine._lightView.elements;
  const origin = engine._shadowRayOrigin;
  const ray = engine._shadowRayDirection;
  const eye = camera.position;
  let minX = lv[0] * eye.x + lv[4] * eye.y + lv[8] * eye.z + lv[12];
  let minY = lv[1] * eye.x + lv[5] * eye.y + lv[9] * eye.z + lv[13];
  let minZ = lv[2] * eye.x + lv[6] * eye.y + lv[10] * eye.z + lv[14];
  let maxX = minX;
  let maxY = minY;
  let maxZ = minZ;
  for (const [x, y] of FRUSTUM_CORNERS) {
    camera.unprojectRay(x, y, origin, ray);
    const groundDistance = ray.y < -1e-4 ? Math.max(0, eye.y / -ray.y) : Infinity;
    const distance = Math.min(groundDistance, camera.far, 140);
    const px = eye.x + ray.x * distance;
    const py = eye.y + ray.y * distance;
    const pz = eye.z + ray.z * distance;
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

  // Quantize the bounds and snap the center to texels to keep moving shadows stable.
  const extentX = Math.max(12, Math.ceil((maxX - minX) * 0.27 + 3) * 2);
  const extentY = Math.max(12, Math.ceil((maxY - minY) * 0.27 + 3) * 2);
  const texelX = (2 * extentX) / size;
  const texelY = (2 * extentY) / size;
  const cx = Math.round(((maxX + minX) * 0.5) / texelX) * texelX;
  const cy = Math.round(((maxY + minY) * 0.5) / texelY) * texelY;
  const casterReach = 35 / Math.max(0.35, sun.y);
  const near = Math.max(0.5, -maxZ - casterReach);
  const far = -minZ + 8;
  engine._lightProj.makeOrthographic(cx - extentX, cx + extentX, cy + extentY, cy - extentY, near, far);
  engine._lightSpace.multiplyMatrices(engine._lightProj, engine._lightView);
}
