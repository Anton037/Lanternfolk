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

export function _bindBaseAttribs(engine, gl, base) {
  gl.bindBuffer(gl.ARRAY_BUFFER, base.vboPos);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, base.vboNorm);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, base.vboUv);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  if (base.vboCol) {
    gl.bindBuffer(gl.ARRAY_BUFFER, base.vboCol);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
  } else {
    gl.disableVertexAttribArray(3);
    gl.vertexAttrib3f(3, 1, 1, 1);
  }

  if (base.vboPart) {
    gl.bindBuffer(gl.ARRAY_BUFFER, base.vboPart);
    gl.enableVertexAttribArray(10);
    gl.vertexAttribPointer(10, 4, gl.FLOAT, false, 0, 0);
  } else {
    gl.disableVertexAttribArray(10);
    gl.vertexAttrib4f(10, 0, 0, 0, 0);
  }

  if (base.ibo) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, base.ibo);
}

export function _ensureGeometry(engine, geo) {
  const gl = engine.gl;
  const ctxGen = engine._ctxGen;
  if (geo._gpu && geo._gpu.gl === gl && geo._gpu.ctxGen === ctxGen && geo._gpu.version === geo.version) return geo._gpu;
  if (geo._gpu) geo.releaseGpu();

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vboPos = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboPos);
  gl.bufferData(gl.ARRAY_BUFFER, geo.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const vboNorm = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboNorm);
  gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const vboUv = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vboUv);
  gl.bufferData(gl.ARRAY_BUFFER, geo.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

  let vboCol = null;
  if (geo.colors) {
    vboCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboCol);
    gl.bufferData(gl.ARRAY_BUFFER, geo.colors, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
  } else {
    gl.disableVertexAttribArray(3);
    gl.vertexAttrib3f(3, 1, 1, 1);
  }

  let vboPart = null;
  if (geo.partMeta) {
    vboPart = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboPart);
    gl.bufferData(gl.ARRAY_BUFFER, geo.partMeta, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(10);
    gl.vertexAttribPointer(10, 4, gl.FLOAT, false, 0, 0);
  } else {
    gl.disableVertexAttribArray(10);
    gl.vertexAttrib4f(10, 0, 0, 0, 0);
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
    vboPart,
    ibo,
    indexType,
    count,
    version: geo.version,
  };
  engine._geometryUploads.add(geo);
  return geo._gpu;
}

export function _ensureInstanced(engine, node) {
  if (node.isCompactInstanced) return engine._ensureCompactInstanced(node);
  if (node.isGpuRingMesh) return engine._ensureGpuRing(node);

  const gl = engine.gl;
  const ctxGen = engine._ctxGen;
  const base = engine._ensureGeometry(node.geometry);
  if (!node._gpuInst || node._gpuInst.gl !== gl || node._gpuInst.ctxGen !== ctxGen || node._gpuInst.base !== base) {
    if (node._gpuInst) node.dispose();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    engine._bindBaseAttribs(gl, base);

    const matBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, matBuf);
    gl.bufferData(gl.ARRAY_BUFFER, node.instanceMatrix.byteLength, gl.DYNAMIC_DRAW);
    for (let c = 0; c < 4; c++) {
      gl.enableVertexAttribArray(4 + c);
      gl.vertexAttribPointer(4 + c, 4, gl.FLOAT, false, 64, c * 16);
      gl.vertexAttribDivisor(4 + c, 1);
    }

    let colBuf = null;
    if (node.hasColor !== false) {
      colBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.bufferData(gl.ARRAY_BUFFER, node.instanceColor, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(8);
      gl.vertexAttribPointer(8, 3, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(8, 1);
    } else {
      gl.disableVertexAttribArray(8);
      gl.vertexAttrib3f(8, 1, 1, 1);
    }

    let flashBuf = null;
    if (node.hasFlash !== false) {
      flashBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, flashBuf);
      gl.bufferData(gl.ARRAY_BUFFER, node.instanceFlash, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(9);
      gl.vertexAttribPointer(9, 1, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(9, 1);
    } else {
      gl.disableVertexAttribArray(9);
      gl.vertexAttrib1f(9, 0);
    }

    gl.bindVertexArray(null);
    engine._curVao = null;
    node._gpuInst = { engine: engine, gl, ctxGen, vao, matBuf, colBuf, flashBuf, base };
    engine._instanceUploads.add(node);
    node.dirtyCount = Math.max(node.dirtyCount, node.count);
  }

  if (node.dirtyCount > 0) {
    const n = Math.min(node.dirtyCount, node.max);
    const gpu = node._gpuInst;
    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.matBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, node.instanceMatrix, 0, n * 16);
    if (node.hasColor && gpu.colBuf) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.colBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, node.instanceColor, 0, n * 3);
    }
    if (node.hasFlash && gpu.flashBuf) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.flashBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, node.instanceFlash, 0, n);
    }
    node.dirtyCount = 0;
  }
  return node._gpuInst;
}

export function _ensureCompactInstanced(engine, node) {
  const gl = engine.gl;
  const ctxGen = engine._ctxGen;
  const base = engine._ensureGeometry(node.geometry);
  if (!node._gpuInst || node._gpuInst.gl !== gl || node._gpuInst.ctxGen !== ctxGen || node._gpuInst.base !== base) {
    if (node._gpuInst) node.dispose();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    engine._bindBaseAttribs(gl, base);

    const dataBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dataBuf);
    gl.bufferData(gl.ARRAY_BUFFER, node.instanceData.byteLength, gl.DYNAMIC_DRAW);
    for (let c = 0; c < 3; c++) {
      gl.enableVertexAttribArray(4 + c);
      gl.vertexAttribPointer(4 + c, 4, gl.FLOAT, false, 48, c * 16);
      gl.vertexAttribDivisor(4 + c, 1);
    }

    gl.bindVertexArray(null);
    engine._curVao = null;
    node._gpuInst = { engine: engine, gl, ctxGen, vao, dataBuf, base };
    engine._instanceUploads.add(node);
    node.dirtyCount = Math.max(node.dirtyCount, node.count);
  }

  if (node.dirtyCount > 0) {
    const n = Math.min(node.dirtyCount, node.max);
    gl.bindBuffer(gl.ARRAY_BUFFER, node._gpuInst.dataBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, node.instanceData, 0, n * 12);
    node.dirtyCount = 0;
  }
  return node._gpuInst;
}

export function _ensureGpuRing(engine, node) {
  const gl = engine.gl;
  const ctxGen = engine._ctxGen;
  const ring = node.ring;
  const base = engine._ensureGeometry(node.geometry);
  if (!node._gpuInst || node._gpuInst.gl !== gl || node._gpuInst.ctxGen !== ctxGen || node._gpuInst.base !== base) {
    if (node._gpuInst) ring.dispose();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    engine._bindBaseAttribs(gl, base);

    const dataBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dataBuf);
    gl.bufferData(gl.ARRAY_BUFFER, ring.data, gl.DYNAMIC_DRAW);
    for (let c = 0; c < 4; c++) {
      gl.enableVertexAttribArray(4 + c);
      gl.vertexAttribPointer(4 + c, 4, gl.FLOAT, false, 64, c * 16);
      gl.vertexAttribDivisor(4 + c, 1);
    }

    gl.bindVertexArray(null);
    engine._curVao = null;
    node._gpuInst = { engine: engine, gl, ctxGen, vao, dataBuf, base };
    engine._instanceUploads.add(node);
    ring.d0Start = -1;
    ring.d0End = -1;
    ring.d1Start = -1;
    ring.d1End = -1;
    return node._gpuInst;
  }

  if (ring.d0Start >= 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, node._gpuInst.dataBuf);
    const count0 = ring.d0End - ring.d0Start;
    if (count0 > 0) {
      gl.bufferSubData(gl.ARRAY_BUFFER, ring.d0Start * 64, ring.data, ring.d0Start * 16, count0 * 16);
    }
    if (ring.d1Start >= 0) {
      const count1 = ring.d1End - ring.d1Start;
      if (count1 > 0) {
        gl.bufferSubData(gl.ARRAY_BUFFER, ring.d1Start * 64, ring.data, ring.d1Start * 16, count1 * 16);
      }
    }
    ring.d0Start = -1;
    ring.d0End = -1;
    ring.d1Start = -1;
    ring.d1End = -1;
  }
  return node._gpuInst;
}
