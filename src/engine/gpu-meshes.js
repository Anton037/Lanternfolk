// Uploads textures and geometry to the GPU once and re-uploads them when their version changes.
export function _syncTexture(engine, texObj) {
  if (!texObj || !texObj.ready) return engine.whiteTex;
  const gl = engine.gl;
  const ctxGen = engine._ctxGen;
  if (texObj._gpu && texObj._gpu.gl === gl && texObj._gpu.ctxGen === ctxGen && texObj._gpu.version === texObj.version) {
    return texObj._gpu.tex;
  }
  if (texObj._gpu && (texObj._gpu.gl !== gl || texObj._gpu.ctxGen !== ctxGen)) texObj.dispose();
  const tex = texObj._gpu?.tex || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, texObj.flipY ? 1 : 0);
  if (texObj.image) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texObj.image);
    if (texObj.maxMipLevel != null) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, texObj.maxMipLevel);
    gl.generateMipmap(gl.TEXTURE_2D);
  } else if (texObj.data) {
    if (texObj.format === "r8") {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, texObj.width, texObj.height, 0, gl.RED, gl.UNSIGNED_BYTE, texObj.data);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, texObj.width, texObj.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, texObj.data);
    }
  }
  const wrap = texObj.wrap === "clamp" ? gl.CLAMP_TO_EDGE : gl.REPEAT;
  const minF = texObj.image ? gl.LINEAR_MIPMAP_LINEAR : texObj.filter === "nearest" ? gl.NEAREST : gl.LINEAR;
  const magF = texObj.filter === "nearest" ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minF);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, magF);
  texObj._gpu = { engine: engine, gl, ctxGen, tex, version: texObj.version };
  engine._textureUploads.add(texObj);
  return tex;
}

export function _ensureGeometry(engine, geo) {
  const gl = engine.gl;
  const ctxGen = engine._ctxGen;
  if (geo._gpu && geo._gpu.gl === gl && geo._gpu.ctxGen === ctxGen && geo._gpu.version === geo.version) return geo._gpu;
  // a dynamic geometry (particles) keeps its buffers and refreshes only the vertices in use
  if (geo.dynamic && geo._gpu && geo._gpu.gl === gl && geo._gpu.ctxGen === ctxGen) {
    const g = geo._gpu;
    const n = Math.min(geo.vertexCount, geo.usedVertices ?? geo.vertexCount);
    if (n > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.vboPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, geo.positions, 0, n * 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.vboNorm);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, geo.normals, 0, n * 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.vboUv);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, geo.uvs, 0, n * 2);
      if (g.vboCol && geo.colors) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vboCol);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, geo.colors, 0, n * 3);
      }
    }
    g.version = geo.version;
    return g;
  }
  if (geo._gpu) geo.releaseGpu();
  const usage = geo.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vboPos = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboPos);
  gl.bufferData(gl.ARRAY_BUFFER, geo.positions, usage);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const vboNorm = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboNorm);
  gl.bufferData(gl.ARRAY_BUFFER, geo.normals, usage);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const vboUv = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboUv);
  gl.bufferData(gl.ARRAY_BUFFER, geo.uvs, usage);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  let vboCol = null;
  if (geo.colors) {
    vboCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboCol);
    gl.bufferData(gl.ARRAY_BUFFER, geo.colors, usage);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
  } else {
    gl.disableVertexAttribArray(3);
    gl.vertexAttrib3f(3, 1, 1, 1);
  }

  let ibo = null;
  let indexType = gl.UNSIGNED_SHORT;
  let count = geo.vertexCount;
  if (geo.indices) {
    ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);
    indexType = geo.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    count = geo.indices.length;
  }

  gl.bindVertexArray(null);
  engine._curVao = null;
  geo._gpu = {
    engine: engine,
    gl,
    ctxGen,
    vao,
    vboPos,
    vboNorm,
    vboUv,
    vboCol,
    ibo,
    indexType,
    count,
    version: geo.version,
  };
  engine._geometryUploads.add(geo);
  return geo._gpu;
}
