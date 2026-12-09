/*!
 * ONNX Runtime Web v1.20.1
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */
var Hd = Object.create, an = Object.defineProperty, qd = Object.getOwnPropertyDescriptor, jd = Object.getOwnPropertyNames, Xd = Object.getPrototypeOf, Kd = Object.prototype.hasOwnProperty, Co = ((A) => typeof require < "u" ? require : typeof Proxy < "u" ? new Proxy(A, { get: (g, E) => (typeof require < "u" ? require : g)[E] }) : A)(function(A) {
  if (typeof require < "u") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + A + '" is not supported');
}), O = (A, g) => () => (A && (g = A(A = 0)), g), mt = (A, g) => () => (g || A((g = { exports: {} }).exports, g), g.exports), Or = (A, g) => {
  for (var E in g) an(A, E, { get: g[E], enumerable: !0 });
}, Qa = (A, g, E, Q) => {
  if (g && typeof g == "object" || typeof g == "function") for (let R of jd(g)) !Kd.call(A, R) && R !== E && an(A, R, { get: () => g[R], enumerable: !(Q = qd(g, R)) || Q.enumerable });
  return A;
}, rr = (A, g, E) => (E = A != null ? Hd(Xd(A)) : {}, Qa(!A || !A.__esModule ? an(E, "default", { value: A, enumerable: !0 }) : E, A)), sn = (A) => Qa(an({}, "__esModule", { value: !0 }), A), un, ke, nr, Jd, ln, fn = O(() => {
  un = /* @__PURE__ */ new Map(), ke = [], nr = (A, g, E) => {
    if (g && typeof g.init == "function" && typeof g.createInferenceSessionHandler == "function") {
      let Q = un.get(A);
      if (Q === void 0) un.set(A, { backend: g, priority: E });
      else {
        if (Q.priority > E) return;
        if (Q.priority === E && Q.backend !== g) throw new Error(`cannot register backend "${A}" using priority ${E}`);
      }
      if (E >= 0) {
        let R = ke.indexOf(A);
        R !== -1 && ke.splice(R, 1);
        for (let C = 0; C < ke.length; C++) if (un.get(ke[C]).priority <= E) {
          ke.splice(C, 0, A);
          return;
        }
        ke.push(A);
      }
      return;
    }
    throw new TypeError("not a valid backend");
  }, Jd = async (A) => {
    let g = un.get(A);
    if (!g) return "backend not found.";
    if (g.initialized) return g.backend;
    if (g.aborted) return g.error;
    {
      let E = !!g.initPromise;
      try {
        return E || (g.initPromise = g.backend.init(A)), await g.initPromise, g.initialized = !0, g.backend;
      } catch (Q) {
        return E || (g.error = `${Q}`, g.aborted = !0), g.error;
      } finally {
        delete g.initPromise;
      }
    }
  }, ln = async (A) => {
    let g = A.executionProviders || [], E = g.map((M) => typeof M == "string" ? M : M.name), Q = E.length === 0 ? ke : E, R, C = [], i = /* @__PURE__ */ new Set();
    for (let M of Q) {
      let I = await Jd(M);
      typeof I == "string" ? C.push({ name: M, err: I }) : (R || (R = I), R === I && i.add(M));
    }
    if (!R) throw new Error(`no available backend found. ERR: ${C.map((M) => `[${M.name}] ${M.err}`).join(", ")}`);
    for (let { name: M, err: I } of C) E.includes(M) && console.warn(`removing requested execution provider "${M}" from session options because it is not available: ${I}`);
    let U = g.filter((M) => i.has(typeof M == "string" ? M : M.name));
    return [R, new Proxy(A, { get: (M, I) => I === "executionProviders" ? U : Reflect.get(M, I) })];
  };
}), ts = O(() => {
  fn();
}), es, rs = O(() => {
  es = "1.20.1";
}), ns, Gt, No = O(() => {
  rs(), ns = "warning", Gt = { wasm: {}, webgl: {}, webgpu: {}, versions: { common: es }, set logLevel(A) {
    if (A !== void 0) {
      if (typeof A != "string" || ["verbose", "info", "warning", "error", "fatal"].indexOf(A) === -1) throw new Error(`Unsupported logging level: ${A}`);
      ns = A;
    }
  }, get logLevel() {
    return ns;
  } }, Object.defineProperty(Gt, "logLevel", { enumerable: !0 });
}), z, os = O(() => {
  No(), z = Gt;
}), is, as, ss = O(() => {
  is = (A, g) => {
    let E = typeof document < "u" ? document.createElement("canvas") : new OffscreenCanvas(1, 1);
    E.width = A.dims[3], E.height = A.dims[2];
    let Q = E.getContext("2d");
    if (Q != null) {
      let R, C;
      g?.tensorLayout !== void 0 && g.tensorLayout === "NHWC" ? (R = A.dims[2], C = A.dims[3]) : (R = A.dims[3], C = A.dims[2]);
      let i = g?.format !== void 0 ? g.format : "RGB", U = g?.norm, M, I;
      U === void 0 || U.mean === void 0 ? M = [255, 255, 255, 255] : typeof U.mean == "number" ? M = [U.mean, U.mean, U.mean, U.mean] : (M = [U.mean[0], U.mean[1], U.mean[2], 0], U.mean[3] !== void 0 && (M[3] = U.mean[3])), U === void 0 || U.bias === void 0 ? I = [0, 0, 0, 0] : typeof U.bias == "number" ? I = [U.bias, U.bias, U.bias, U.bias] : (I = [U.bias[0], U.bias[1], U.bias[2], 0], U.bias[3] !== void 0 && (I[3] = U.bias[3]));
      let o = C * R, N = 0, y = o, S = o * 2, K = -1;
      i === "RGBA" ? (N = 0, y = o, S = o * 2, K = o * 3) : i === "RGB" ? (N = 0, y = o, S = o * 2) : i === "RBG" && (N = 0, S = o, y = o * 2);
      for (let L = 0; L < C; L++) for (let b = 0; b < R; b++) {
        let P = (A.data[N++] - I[0]) * M[0], a = (A.data[y++] - I[1]) * M[1], x = (A.data[S++] - I[2]) * M[2], p = K === -1 ? 255 : (A.data[K++] - I[3]) * M[3];
        Q.fillStyle = "rgba(" + P + "," + a + "," + x + "," + p + ")", Q.fillRect(b, L, 1, 1);
      }
      if ("toDataURL" in E) return E.toDataURL();
      throw new Error("toDataURL is not supported");
    } else throw new Error("Can not access image data");
  }, as = (A, g) => {
    let E = typeof document < "u" ? document.createElement("canvas").getContext("2d") : new OffscreenCanvas(1, 1).getContext("2d"), Q;
    if (E != null) {
      let R, C, i;
      g?.tensorLayout !== void 0 && g.tensorLayout === "NHWC" ? (R = A.dims[2], C = A.dims[1], i = A.dims[3]) : (R = A.dims[3], C = A.dims[2], i = A.dims[1]);
      let U = g !== void 0 && g.format !== void 0 ? g.format : "RGB", M = g?.norm, I, o;
      M === void 0 || M.mean === void 0 ? I = [255, 255, 255, 255] : typeof M.mean == "number" ? I = [M.mean, M.mean, M.mean, M.mean] : (I = [M.mean[0], M.mean[1], M.mean[2], 255], M.mean[3] !== void 0 && (I[3] = M.mean[3])), M === void 0 || M.bias === void 0 ? o = [0, 0, 0, 0] : typeof M.bias == "number" ? o = [M.bias, M.bias, M.bias, M.bias] : (o = [M.bias[0], M.bias[1], M.bias[2], 0], M.bias[3] !== void 0 && (o[3] = M.bias[3]));
      let N = C * R;
      if (g !== void 0 && (g.format !== void 0 && i === 4 && g.format !== "RGBA" || i === 3 && g.format !== "RGB" && g.format !== "BGR")) throw new Error("Tensor format doesn't match input tensor dims");
      let y = 4, S = 0, K = 1, L = 2, b = 3, P = 0, a = N, x = N * 2, p = -1;
      U === "RGBA" ? (P = 0, a = N, x = N * 2, p = N * 3) : U === "RGB" ? (P = 0, a = N, x = N * 2) : U === "RBG" && (P = 0, x = N, a = N * 2), Q = E.createImageData(R, C);
      for (let l = 0; l < C * R; S += y, K += y, L += y, b += y, l++) Q.data[S] = (A.data[P++] - o[0]) * I[0], Q.data[K] = (A.data[a++] - o[1]) * I[1], Q.data[L] = (A.data[x++] - o[2]) * I[2], Q.data[b] = p === -1 ? 255 : (A.data[p++] - o[3]) * I[3];
    } else throw new Error("Can not access image data");
    return Q;
  };
}), Ro, us, ls, fs, cs, ps, ds = O(() => {
  cn(), Ro = (A, g) => {
    if (A === void 0) throw new Error("Image buffer must be defined");
    if (g.height === void 0 || g.width === void 0) throw new Error("Image height and width must be defined");
    if (g.tensorLayout === "NHWC") throw new Error("NHWC Tensor layout is not supported yet");
    let { height: E, width: Q } = g, R = g.norm ?? { mean: 255, bias: 0 }, C, i;
    typeof R.mean == "number" ? C = [R.mean, R.mean, R.mean, R.mean] : C = [R.mean[0], R.mean[1], R.mean[2], R.mean[3] ?? 255], typeof R.bias == "number" ? i = [R.bias, R.bias, R.bias, R.bias] : i = [R.bias[0], R.bias[1], R.bias[2], R.bias[3] ?? 0];
    let U = g.format !== void 0 ? g.format : "RGBA", M = g.tensorFormat !== void 0 && g.tensorFormat !== void 0 ? g.tensorFormat : "RGB", I = E * Q, o = M === "RGBA" ? new Float32Array(I * 4) : new Float32Array(I * 3), N = 4, y = 0, S = 1, K = 2, L = 3, b = 0, P = I, a = I * 2, x = -1;
    U === "RGB" && (N = 3, y = 0, S = 1, K = 2, L = -1), M === "RGBA" ? x = I * 3 : M === "RBG" ? (b = 0, a = I, P = I * 2) : M === "BGR" && (a = 0, P = I, b = I * 2);
    for (let p = 0; p < I; p++, y += N, K += N, S += N, L += N) o[b++] = (A[y] + i[0]) / C[0], o[P++] = (A[S] + i[1]) / C[1], o[a++] = (A[K] + i[2]) / C[2], x !== -1 && L !== -1 && (o[x++] = (A[L] + i[3]) / C[3]);
    return M === "RGBA" ? new St("float32", o, [1, 4, E, Q]) : new St("float32", o, [1, 3, E, Q]);
  }, us = async (A, g) => {
    let E = typeof HTMLImageElement < "u" && A instanceof HTMLImageElement, Q = typeof ImageData < "u" && A instanceof ImageData, R = typeof ImageBitmap < "u" && A instanceof ImageBitmap, C = typeof A == "string", i, U = g ?? {}, M = () => {
      if (typeof document < "u") return document.createElement("canvas");
      if (typeof OffscreenCanvas < "u") return new OffscreenCanvas(1, 1);
      throw new Error("Canvas is not supported");
    }, I = (o) => typeof HTMLCanvasElement < "u" && o instanceof HTMLCanvasElement || o instanceof OffscreenCanvas ? o.getContext("2d") : null;
    if (E) {
      let o = M();
      o.width = A.width, o.height = A.height;
      let N = I(o);
      if (N != null) {
        let y = A.height, S = A.width;
        if (g !== void 0 && g.resizedHeight !== void 0 && g.resizedWidth !== void 0 && (y = g.resizedHeight, S = g.resizedWidth), g !== void 0) {
          if (U = g, g.tensorFormat !== void 0) throw new Error("Image input config format must be RGBA for HTMLImageElement");
          U.tensorFormat = "RGBA", U.height = y, U.width = S;
        } else U.tensorFormat = "RGBA", U.height = y, U.width = S;
        N.drawImage(A, 0, 0), i = N.getImageData(0, 0, S, y).data;
      } else throw new Error("Can not access image data");
    } else if (Q) {
      let o, N;
      if (g !== void 0 && g.resizedWidth !== void 0 && g.resizedHeight !== void 0 ? (o = g.resizedHeight, N = g.resizedWidth) : (o = A.height, N = A.width), g !== void 0 && (U = g), U.format = "RGBA", U.height = o, U.width = N, g !== void 0) {
        let y = M();
        y.width = N, y.height = o;
        let S = I(y);
        if (S != null) S.putImageData(A, 0, 0), i = S.getImageData(0, 0, N, o).data;
        else throw new Error("Can not access image data");
      } else i = A.data;
    } else if (R) {
      if (g === void 0) throw new Error("Please provide image config with format for Imagebitmap");
      let o = M();
      o.width = A.width, o.height = A.height;
      let N = I(o);
      if (N != null) {
        let y = A.height, S = A.width;
        return N.drawImage(A, 0, 0, S, y), i = N.getImageData(0, 0, S, y).data, U.height = y, U.width = S, Ro(i, U);
      } else throw new Error("Can not access image data");
    } else {
      if (C) return new Promise((o, N) => {
        let y = M(), S = I(y);
        if (!A || !S) return N();
        let K = new Image();
        K.crossOrigin = "Anonymous", K.src = A, K.onload = () => {
          y.width = K.width, y.height = K.height, S.drawImage(K, 0, 0, y.width, y.height);
          let L = S.getImageData(0, 0, y.width, y.height);
          U.height = y.height, U.width = y.width, o(Ro(L.data, U));
        };
      });
      throw new Error("Input data provided is not supported - aborted tensor creation");
    }
    if (i !== void 0) return Ro(i, U);
    throw new Error("Input data provided is not supported - aborted tensor creation");
  }, ls = (A, g) => {
    let { width: E, height: Q, download: R, dispose: C } = g, i = [1, Q, E, 4];
    return new St({ location: "texture", type: "float32", texture: A, dims: i, download: R, dispose: C });
  }, fs = (A, g) => {
    let { dataType: E, dims: Q, download: R, dispose: C } = g;
    return new St({ location: "gpu-buffer", type: E ?? "float32", gpuBuffer: A, dims: Q, download: R, dispose: C });
  }, cs = (A, g) => {
    let { dataType: E, dims: Q, download: R, dispose: C } = g;
    return new St({ location: "ml-tensor", type: E ?? "float32", mlTensor: A, dims: Q, download: R, dispose: C });
  }, ps = (A, g, E) => new St({ location: "cpu-pinned", type: A, data: g, dims: E ?? [g.length] });
}), Be, Sr, hs, ms, bs = O(() => {
  Be = /* @__PURE__ */ new Map([["float32", Float32Array], ["uint8", Uint8Array], ["int8", Int8Array], ["uint16", Uint16Array], ["int16", Int16Array], ["int32", Int32Array], ["bool", Uint8Array], ["float64", Float64Array], ["uint32", Uint32Array], ["int4", Uint8Array], ["uint4", Uint8Array]]), Sr = /* @__PURE__ */ new Map([[Float32Array, "float32"], [Uint8Array, "uint8"], [Int8Array, "int8"], [Uint16Array, "uint16"], [Int16Array, "int16"], [Int32Array, "int32"], [Float64Array, "float64"], [Uint32Array, "uint32"]]), hs = !1, ms = () => {
    if (!hs) {
      hs = !0;
      let A = typeof BigInt64Array < "u" && BigInt64Array.from, g = typeof BigUint64Array < "u" && BigUint64Array.from, E = typeof Float16Array < "u" && Float16Array.from;
      A && (Be.set("int64", BigInt64Array), Sr.set(BigInt64Array, "int64")), g && (Be.set("uint64", BigUint64Array), Sr.set(BigUint64Array, "uint64")), E ? (Be.set("float16", Float16Array), Sr.set(Float16Array, "float16")) : Be.set("float16", Uint16Array);
    }
  };
}), gs, ys, xs = O(() => {
  cn(), gs = (A) => {
    let g = 1;
    for (let E = 0; E < A.length; E++) {
      let Q = A[E];
      if (typeof Q != "number" || !Number.isSafeInteger(Q)) throw new TypeError(`dims[${E}] must be an integer, got: ${Q}`);
      if (Q < 0) throw new RangeError(`dims[${E}] must be a non-negative integer, got: ${Q}`);
      g *= Q;
    }
    return g;
  }, ys = (A, g) => {
    switch (A.location) {
      case "cpu":
        return new St(A.type, A.data, g);
      case "cpu-pinned":
        return new St({ location: "cpu-pinned", data: A.data, type: A.type, dims: g });
      case "texture":
        return new St({ location: "texture", texture: A.texture, type: A.type, dims: g });
      case "gpu-buffer":
        return new St({ location: "gpu-buffer", gpuBuffer: A.gpuBuffer, type: A.type, dims: g });
      case "ml-tensor":
        return new St({ location: "ml-tensor", mlTensor: A.mlTensor, type: A.type, dims: g });
      default:
        throw new Error(`tensorReshape: tensor location ${A.location} is not supported`);
    }
  };
}), St, cn = O(() => {
  ss(), ds(), bs(), xs(), St = class {
    constructor(A, g, E) {
      ms();
      let Q, R;
      if (typeof A == "object" && "location" in A) switch (this.dataLocation = A.location, Q = A.type, R = A.dims, A.location) {
        case "cpu-pinned": {
          let i = Be.get(Q);
          if (!i) throw new TypeError(`unsupported type "${Q}" to create tensor from pinned buffer`);
          if (!(A.data instanceof i)) throw new TypeError(`buffer should be of type ${i.name}`);
          this.cpuData = A.data;
          break;
        }
        case "texture": {
          if (Q !== "float32") throw new TypeError(`unsupported type "${Q}" to create tensor from texture`);
          this.gpuTextureData = A.texture, this.downloader = A.download, this.disposer = A.dispose;
          break;
        }
        case "gpu-buffer": {
          if (Q !== "float32" && Q !== "float16" && Q !== "int32" && Q !== "int64" && Q !== "uint32" && Q !== "uint8" && Q !== "bool" && Q !== "uint4" && Q !== "int4") throw new TypeError(`unsupported type "${Q}" to create tensor from gpu buffer`);
          this.gpuBufferData = A.gpuBuffer, this.downloader = A.download, this.disposer = A.dispose;
          break;
        }
        case "ml-tensor": {
          if (Q !== "float32" && Q !== "float16" && Q !== "int32" && Q !== "int64" && Q !== "uint32" && Q !== "uint64" && Q !== "int8" && Q !== "uint8" && Q !== "bool") throw new TypeError(`unsupported type "${Q}" to create tensor from MLTensor`);
          this.mlTensorData = A.mlTensor, this.downloader = A.download, this.disposer = A.dispose;
          break;
        }
        default:
          throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`);
      }
      else {
        let i, U;
        if (typeof A == "string") if (Q = A, U = E, A === "string") {
          if (!Array.isArray(g)) throw new TypeError("A string tensor's data must be a string array.");
          i = g;
        } else {
          let M = Be.get(A);
          if (M === void 0) throw new TypeError(`Unsupported tensor type: ${A}.`);
          if (Array.isArray(g)) {
            if (A === "float16" && M === Uint16Array || A === "uint4" || A === "int4") throw new TypeError(`Creating a ${A} tensor from number array is not supported. Please use ${M.name} as data.`);
            A === "uint64" || A === "int64" ? i = M.from(g, BigInt) : i = M.from(g);
          } else if (g instanceof M) i = g;
          else if (g instanceof Uint8ClampedArray) if (A === "uint8") i = Uint8Array.from(g);
          else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");
          else throw new TypeError(`A ${Q} tensor's data must be type of ${M}`);
        }
        else if (U = g, Array.isArray(A)) {
          if (A.length === 0) throw new TypeError("Tensor type cannot be inferred from an empty array.");
          let M = typeof A[0];
          if (M === "string") Q = "string", i = A;
          else if (M === "boolean") Q = "bool", i = Uint8Array.from(A);
          else throw new TypeError(`Invalid element type of data array: ${M}.`);
        } else if (A instanceof Uint8ClampedArray) Q = "uint8", i = Uint8Array.from(A);
        else {
          let M = Sr.get(A.constructor);
          if (M === void 0) throw new TypeError(`Unsupported type for tensor data: ${A.constructor}.`);
          Q = M, i = A;
        }
        if (U === void 0) U = [i.length];
        else if (!Array.isArray(U)) throw new TypeError("A tensor's dims must be a number array");
        R = U, this.cpuData = i, this.dataLocation = "cpu";
      }
      let C = gs(R);
      if (this.cpuData && C !== this.cpuData.length && !((Q === "uint4" || Q === "int4") && Math.ceil(C / 2) === this.cpuData.length)) throw new Error(`Tensor's size(${C}) does not match data length(${this.cpuData.length}).`);
      this.type = Q, this.dims = R, this.size = C;
    }
    static async fromImage(A, g) {
      return us(A, g);
    }
    static fromTexture(A, g) {
      return ls(A, g);
    }
    static fromGpuBuffer(A, g) {
      return fs(A, g);
    }
    static fromMLTensor(A, g) {
      return cs(A, g);
    }
    static fromPinnedBuffer(A, g, E) {
      return ps(A, g, E);
    }
    toDataURL(A) {
      return is(this, A);
    }
    toImageData(A) {
      return as(this, A);
    }
    get data() {
      if (this.ensureValid(), !this.cpuData) throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");
      return this.cpuData;
    }
    get location() {
      return this.dataLocation;
    }
    get texture() {
      if (this.ensureValid(), !this.gpuTextureData) throw new Error("The data is not stored as a WebGL texture.");
      return this.gpuTextureData;
    }
    get gpuBuffer() {
      if (this.ensureValid(), !this.gpuBufferData) throw new Error("The data is not stored as a WebGPU buffer.");
      return this.gpuBufferData;
    }
    get mlTensor() {
      if (this.ensureValid(), !this.mlTensorData) throw new Error("The data is not stored as a WebNN MLTensor.");
      return this.mlTensorData;
    }
    async getData(A) {
      switch (this.ensureValid(), this.dataLocation) {
        case "cpu":
        case "cpu-pinned":
          return this.data;
        case "texture":
        case "gpu-buffer":
        case "ml-tensor": {
          if (!this.downloader) throw new Error("The current tensor is not created with a specified data downloader.");
          if (this.isDownloading) throw new Error("The current tensor is being downloaded.");
          try {
            this.isDownloading = !0;
            let g = await this.downloader();
            return this.downloader = void 0, this.dataLocation = "cpu", this.cpuData = g, A && this.disposer && (this.disposer(), this.disposer = void 0), g;
          } finally {
            this.isDownloading = !1;
          }
        }
        default:
          throw new Error(`cannot get data from location: ${this.dataLocation}`);
      }
    }
    dispose() {
      if (this.isDownloading) throw new Error("The current tensor is being downloaded.");
      this.disposer && (this.disposer(), this.disposer = void 0), this.cpuData = void 0, this.gpuTextureData = void 0, this.gpuBufferData = void 0, this.mlTensorData = void 0, this.downloader = void 0, this.isDownloading = void 0, this.dataLocation = "none";
    }
    ensureValid() {
      if (this.dataLocation === "none") throw new Error("The tensor is disposed.");
    }
    reshape(A) {
      if (this.ensureValid(), this.downloader || this.disposer) throw new Error("Cannot reshape a tensor that owns GPU resource.");
      return ys(this, A);
    }
  };
}), yt, pn = O(() => {
  cn(), yt = St;
}), Ts, ws, Fe, Ce, Go = O(() => {
  No(), Ts = (A, g) => {
    (typeof Gt.trace > "u" ? !Gt.wasm.trace : !Gt.trace) || console.timeStamp(`${A}::ORT::${g}`);
  }, ws = (A, g) => {
    let E = new Error().stack?.split(/\r\n|\r|\n/g) || [], Q = !1;
    for (let R = 0; R < E.length; R++) {
      if (Q && !E[R].includes("TRACE_FUNC")) {
        let C = `FUNC_${A}::${E[R].trim().split(" ")[1]}`;
        g && (C += `::${g}`), Ts("CPU", C);
        return;
      }
      E[R].includes("TRACE_FUNC") && (Q = !0);
    }
  }, Fe = (A) => {
    (typeof Gt.trace > "u" ? !Gt.wasm.trace : !Gt.trace) || ws("BEGIN", A);
  }, Ce = (A) => {
    (typeof Gt.trace > "u" ? !Gt.wasm.trace : !Gt.trace) || ws("END", A);
  };
}), dn, vs = O(() => {
  fn(), pn(), Go(), dn = class Zg {
    constructor(g) {
      this.handler = g;
    }
    async run(g, E, Q) {
      Fe();
      let R = {}, C = {};
      if (typeof g != "object" || g === null || g instanceof yt || Array.isArray(g)) throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");
      let i = !0;
      if (typeof E == "object") {
        if (E === null) throw new TypeError("Unexpected argument[1]: cannot be null.");
        if (E instanceof yt) throw new TypeError("'fetches' cannot be a Tensor");
        if (Array.isArray(E)) {
          if (E.length === 0) throw new TypeError("'fetches' cannot be an empty array.");
          i = !1;
          for (let I of E) {
            if (typeof I != "string") throw new TypeError("'fetches' must be a string array or an object.");
            if (this.outputNames.indexOf(I) === -1) throw new RangeError(`'fetches' contains invalid output name: ${I}.`);
            R[I] = null;
          }
          if (typeof Q == "object" && Q !== null) C = Q;
          else if (typeof Q < "u") throw new TypeError("'options' must be an object.");
        } else {
          let I = !1, o = Object.getOwnPropertyNames(E);
          for (let N of this.outputNames) if (o.indexOf(N) !== -1) {
            let y = E[N];
            (y === null || y instanceof yt) && (I = !0, i = !1, R[N] = y);
          }
          if (I) {
            if (typeof Q == "object" && Q !== null) C = Q;
            else if (typeof Q < "u") throw new TypeError("'options' must be an object.");
          } else C = E;
        }
      } else if (typeof E < "u") throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");
      for (let I of this.inputNames) if (typeof g[I] > "u") throw new Error(`input '${I}' is missing in 'feeds'.`);
      if (i) for (let I of this.outputNames) R[I] = null;
      let U = await this.handler.run(g, R, C), M = {};
      for (let I in U) if (Object.hasOwnProperty.call(U, I)) {
        let o = U[I];
        o instanceof yt ? M[I] = o : M[I] = new yt(o.type, o.data, o.dims);
      }
      return Ce(), M;
    }
    async release() {
      return this.handler.dispose();
    }
    static async create(g, E, Q, R) {
      Fe();
      let C, i = {};
      if (typeof g == "string") {
        if (C = g, typeof E == "object" && E !== null) i = E;
        else if (typeof E < "u") throw new TypeError("'options' must be an object.");
      } else if (g instanceof Uint8Array) {
        if (C = g, typeof E == "object" && E !== null) i = E;
        else if (typeof E < "u") throw new TypeError("'options' must be an object.");
      } else if (g instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && g instanceof SharedArrayBuffer) {
        let o = g, N = 0, y = g.byteLength;
        if (typeof E == "object" && E !== null) i = E;
        else if (typeof E == "number") {
          if (N = E, !Number.isSafeInteger(N)) throw new RangeError("'byteOffset' must be an integer.");
          if (N < 0 || N >= o.byteLength) throw new RangeError(`'byteOffset' is out of range [0, ${o.byteLength}).`);
          if (y = g.byteLength - N, typeof Q == "number") {
            if (y = Q, !Number.isSafeInteger(y)) throw new RangeError("'byteLength' must be an integer.");
            if (y <= 0 || N + y > o.byteLength) throw new RangeError(`'byteLength' is out of range (0, ${o.byteLength - N}].`);
            if (typeof R == "object" && R !== null) i = R;
            else if (typeof R < "u") throw new TypeError("'options' must be an object.");
          } else if (typeof Q < "u") throw new TypeError("'byteLength' must be a number.");
        } else if (typeof E < "u") throw new TypeError("'options' must be an object.");
        C = new Uint8Array(o, N, y);
      } else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");
      let [U, M] = await ln(i), I = await U.createInferenceSessionHandler(C, M);
      return Ce(), new Zg(I);
    }
    startProfiling() {
      this.handler.startProfiling();
    }
    endProfiling() {
      this.handler.endProfiling();
    }
    get inputNames() {
      return this.handler.inputNames;
    }
    get outputNames() {
      return this.handler.outputNames;
    }
  };
}), Yd, Is = O(() => {
  vs(), Yd = dn;
}), _s = O(() => {
}), Os = O(() => {
}), Ss = O(() => {
}), As = O(() => {
}), Zd, hn, Ps = O(() => {
  fn(), pn(), Zd = "Training backend could not be resolved. Make sure you're using the correct configuration & WebAssembly files.", hn = class Wg {
    constructor(g, E, Q) {
      this.handler = g, this.hasOptimizerModel = E, this.hasEvalModel = Q;
    }
    get trainingInputNames() {
      return this.handler.inputNames;
    }
    get trainingOutputNames() {
      return this.handler.outputNames;
    }
    get evalInputNames() {
      if (this.hasEvalModel) return this.handler.evalInputNames;
      throw new Error("This training session has no evalModel loaded.");
    }
    get evalOutputNames() {
      if (this.hasEvalModel) return this.handler.evalOutputNames;
      throw new Error("This training session has no evalModel loaded.");
    }
    static async create(g, E) {
      let Q = g.evalModel || "", R = g.optimizerModel || "", C = E || {}, [i, U] = await ln(C);
      if (i.createTrainingSessionHandler) {
        let M = await i.createTrainingSessionHandler(g.checkpointState, g.trainModel, Q, R, U);
        return new Wg(M, !!g.optimizerModel, !!g.evalModel);
      } else throw new Error(Zd);
    }
    typeNarrowingForRunStep(g, E, Q, R, C) {
      let i = {}, U = {};
      if (typeof Q != "object" || Q === null || Q instanceof yt || Array.isArray(Q)) throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");
      let M = !0;
      if (typeof R == "object") {
        if (R === null) throw new TypeError("Unexpected argument[1]: cannot be null.");
        if (R instanceof yt) throw new TypeError("'fetches' cannot be a Tensor");
        if (Array.isArray(R)) {
          if (R.length === 0) throw new TypeError("'fetches' cannot be an empty array.");
          M = !1;
          for (let I of R) {
            if (typeof I != "string") throw new TypeError("'fetches' must be a string array or an object.");
            if (E.indexOf(I) === -1) throw new RangeError(`'fetches' contains invalid output name: ${I}.`);
            i[I] = null;
          }
          if (typeof C == "object" && C !== null) U = C;
          else if (typeof C < "u") throw new TypeError("'options' must be an object.");
        } else {
          let I = !1, o = Object.getOwnPropertyNames(R);
          for (let N of E) if (o.indexOf(N) !== -1) {
            let y = R[N];
            (y === null || y instanceof yt) && (I = !0, M = !1, i[N] = y);
          }
          if (I) {
            if (typeof C == "object" && C !== null) U = C;
            else if (typeof C < "u") throw new TypeError("'options' must be an object.");
          } else U = R;
        }
      } else if (typeof R < "u") throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");
      for (let I of g) if (typeof Q[I] > "u") throw new Error(`input '${I}' is missing in 'feeds'.`);
      if (M) for (let I of E) i[I] = null;
      return [i, U];
    }
    convertHandlerReturnTypeToMapOfTensors(g) {
      let E = {};
      for (let Q in g) if (Object.hasOwnProperty.call(g, Q)) {
        let R = g[Q];
        R instanceof yt ? E[Q] = R : E[Q] = new yt(R.type, R.data, R.dims);
      }
      return E;
    }
    async lazyResetGrad() {
      await this.handler.lazyResetGrad();
    }
    async runTrainStep(g, E, Q) {
      let [R, C] = this.typeNarrowingForRunStep(this.trainingInputNames, this.trainingOutputNames, g, E, Q), i = await this.handler.runTrainStep(g, R, C);
      return this.convertHandlerReturnTypeToMapOfTensors(i);
    }
    async runOptimizerStep(g) {
      if (this.hasOptimizerModel) await this.handler.runOptimizerStep(g || {});
      else throw new Error("This TrainingSession has no OptimizerModel loaded.");
    }
    async runEvalStep(g, E, Q) {
      if (this.hasEvalModel) {
        let [R, C] = this.typeNarrowingForRunStep(this.evalInputNames, this.evalOutputNames, g, E, Q), i = await this.handler.runEvalStep(g, R, C);
        return this.convertHandlerReturnTypeToMapOfTensors(i);
      } else throw new Error("This TrainingSession has no EvalModel loaded.");
    }
    async getParametersSize(g = !0) {
      return this.handler.getParametersSize(g);
    }
    async loadParametersBuffer(g, E = !0) {
      let Q = await this.getParametersSize(E);
      if (g.length !== 4 * Q) throw new Error("Size of the buffer passed into loadParametersBuffer must match the number of parameters in the model. Please use getParametersSize method to check.");
      return this.handler.loadParametersBuffer(g, E);
    }
    async getContiguousParameters(g = !0) {
      return this.handler.getContiguousParameters(g);
    }
    async release() {
      return this.handler.dispose();
    }
  };
}), Qd, Es = O(() => {
  Ps(), Qd = hn;
}), Mo = {};
Or(Mo, { InferenceSession: () => Yd, TRACE: () => Ts, TRACE_FUNC_BEGIN: () => Fe, TRACE_FUNC_END: () => Ce, Tensor: () => yt, TrainingSession: () => Qd, env: () => z, registerBackend: () => nr });
var Yt = O(() => {
  ts(), os(), Is(), pn(), _s(), Os(), Go(), Ss(), As(), Es();
});
function _e(A, g, E, Q) {
  if (g === void 0) return eh(A);
  if (E === void 0) mn(A, g);
  else if (typeof E == "number" && Q === void 0) mn(A, g);
  else if (typeof E == "string" && Q === void 0) mn(A, E, 1, g);
  else if (typeof E == "string" && typeof Q == "number") mn(A, E, Q, g);
  else throw new TypeError("input is valid");
}
function eh(A) {
  return { verbose: _e.verbose.bind(null, A), info: _e.info.bind(null, A), warning: _e.warning.bind(null, A), error: _e.error.bind(null, A), fatal: _e.fatal.bind(null, A) };
}
function mn(A, g, E, Q) {
  let R = Ar[Q || ""] || Ar[""];
  Ls[A] < Ls[R.minimalSeverity] || (R.logDateTime && (g = `${(/* @__PURE__ */ new Date()).toISOString()}|${g}`), R.logSourceLocation, th[R.provider].log(A, g, Q));
}
var Uo, Vo, Ls, th, $s, Ar, tt, gn, yn, xn, bn, Ut = O(() => {
  Uo = class {
    log(A, g, E) {
    }
  }, Vo = class {
    log(A, g, E) {
      console.log(`${this.color(A)} ${E ? "\x1B[35m" + E + "\x1B[0m " : ""}${g}`);
    }
    color(A) {
      switch (A) {
        case "verbose":
          return "\x1B[34;40mv\x1B[0m";
        case "info":
          return "\x1B[32mi\x1B[0m";
        case "warning":
          return "\x1B[30;43mw\x1B[0m";
        case "error":
          return "\x1B[31;40me\x1B[0m";
        case "fatal":
          return "\x1B[101mf\x1B[0m";
        default:
          throw new Error(`unsupported severity: ${A}`);
      }
    }
  }, Ls = { verbose: 1e3, info: 2e3, warning: 4e3, error: 5e3, fatal: 6e3 }, th = { none: new Uo(), console: new Vo() }, $s = { provider: "console", minimalSeverity: "warning", logDateTime: !0, logSourceLocation: !1 }, Ar = { "": $s }, ((A) => {
    function g(I, o) {
      A("verbose", I, o);
    }
    A.verbose = g;
    function E(I, o) {
      A("info", I, o);
    }
    A.info = E;
    function Q(I, o) {
      A("warning", I, o);
    }
    A.warning = Q;
    function R(I, o) {
      A("error", I, o);
    }
    A.error = R;
    function C(I, o) {
      A("fatal", I, o);
    }
    A.fatal = C;
    function i(I) {
      Ar = {}, U("", I || {});
    }
    A.reset = i;
    function U(I, o) {
      if (I === "*") i(o);
      else {
        let N = Ar[I] || $s;
        Ar[I] = { provider: o.provider || N.provider, minimalSeverity: o.minimalSeverity || N.minimalSeverity, logDateTime: o.logDateTime === void 0 ? N.logDateTime : o.logDateTime, logSourceLocation: o.logSourceLocation === void 0 ? N.logSourceLocation : o.logSourceLocation };
      }
    }
    A.set = U;
    function M(I) {
      let o = {};
      I.logLevel && (o.minimalSeverity = I.logLevel), U("", o);
    }
    A.setWithEnv = M;
  })(_e ||= {}), tt = _e, gn = class {
    constructor(A, g, E, Q, R, C) {
      this.category = A, this.name = g, this.startTime = E, this.endCallback = Q, this.timer = R, this.ctx = C;
    }
    async end() {
      return this.endCallback(this);
    }
    async checkTimer() {
      if (this.ctx === void 0 || this.timer === void 0) throw new Error("No webgl timer found");
      return this.ctx.endTimer(), this.ctx.waitForQueryAndGetTime(this.timer);
    }
  }, yn = class {
    constructor(A, g, E, Q) {
      this.category = A, this.name = g, this.startTime = E, this.endTime = Q;
    }
  }, xn = class {
    constructor(A, g, E) {
      this._started = !1, this._flushPointer = 0, this._started = !1, this._maxNumberEvents = A === void 0 ? 1e4 : A, this._flushBatchSize = g === void 0 ? 10 : g, this._flushIntervalInMilliseconds = E === void 0 ? 5e3 : E;
    }
    static create(A) {
      return A === void 0 ? new this() : new this(A.maxNumberEvents, A.flushBatchSize, A.flushIntervalInMilliseconds);
    }
    start() {
      this._started = !0, this._timingEvents = [], this._flushTime = bn(), this._flushPointer = 0;
    }
    stop() {
      for (this._started = !1; this._flushPointer < this._timingEvents.length; this._flushPointer++) this.logOneEvent(this._timingEvents[this._flushPointer]);
    }
    event(A, g, E, Q) {
      let R = this._started ? this.begin(A, g, Q) : void 0, C = !1, i = E();
      if (i && typeof i.then == "function") return C = !0, new Promise((U, M) => {
        i.then(async (I) => {
          R && await R.end(), U(I);
        }, async (I) => {
          R && await R.end(), M(I);
        });
      });
      if (!C && R) {
        let U = R.end();
        if (U && typeof U.then == "function") return new Promise((M, I) => {
          U.then(() => {
            M(i);
          }, (o) => {
            I(o);
          });
        });
      }
      return i;
    }
    begin(A, g, E) {
      if (!this._started) throw new Error("profiler is not started yet");
      if (E === void 0) {
        let Q = bn();
        return this.flush(Q), new gn(A, g, Q, (R) => this.endSync(R));
      } else {
        let Q = E.beginTimer();
        return new gn(A, g, 0, async (R) => this.end(R), Q, E);
      }
    }
    async end(A) {
      let g = await A.checkTimer();
      this._timingEvents.length < this._maxNumberEvents && (this._timingEvents.push(new yn(A.category, A.name, A.startTime, g)), this.flush(g));
    }
    endSync(A) {
      let g = bn();
      this._timingEvents.length < this._maxNumberEvents && (this._timingEvents.push(new yn(A.category, A.name, A.startTime, g)), this.flush(g));
    }
    logOneEvent(A) {
      tt.verbose(`Profiler.${A.category}`, `${(A.endTime - A.startTime).toFixed(2)}ms on event '${A.name}' at ${A.endTime.toFixed(2)}`);
    }
    flush(A) {
      if (this._timingEvents.length - this._flushPointer >= this._flushBatchSize || A - this._flushTime >= this._flushIntervalInMilliseconds) {
        for (let g = this._flushPointer; this._flushPointer < g + this._flushBatchSize && this._flushPointer < this._timingEvents.length; this._flushPointer++) this.logOneEvent(this._timingEvents[this._flushPointer]);
        this._flushTime = bn();
      }
    }
    get started() {
      return this._started;
    }
  }, bn = typeof performance < "u" && performance.now ? () => performance.now() : Date.now;
});
function ks(A, g, E) {
  for (let Q of E) {
    let R = Q[0], C = Q[1], i = Q[2], U = Q[3], M = Q[4];
    if (A.opType === R) {
      for (let I of g) if ((I.domain === C || I.domain === "ai.onnx" && C === "") && rh(I.version, i)) return { opImpl: U, opInit: M };
    }
  }
  throw new TypeError(`cannot resolve operator '${A.opType}' with opsets: ${g.map((Q) => `${Q.domain || "ai.onnx"} v${Q.version}`).join(", ")}`);
}
function rh(A, g) {
  if (g.endsWith("+")) {
    let E = Number.parseInt(g.substring(0, g.length - 1), 10);
    return !isNaN(E) && E <= A;
  } else if (g.split("-").length === 2) {
    let E = g.split("-"), Q = Number.parseInt(E[0], 10), R = Number.parseInt(E[1], 10);
    return !isNaN(Q) && !isNaN(R) && Q <= A && A <= R;
  } else return Number.parseInt(g, 10) === A;
}
var Bs = O(() => {
}), Fs = mt((A) => {
  A.__esModule = !0;
  var g = function() {
    function E(Q) {
      if (!Q) throw new TypeError("Invalid argument; `value` has no value.");
      this.value = E.EMPTY, Q && E.isGuid(Q) && (this.value = Q);
    }
    return E.isGuid = function(Q) {
      var R = Q.toString();
      return Q && (Q instanceof E || E.validator.test(R));
    }, E.create = function() {
      return new E([E.gen(2), E.gen(1), E.gen(1), E.gen(1), E.gen(3)].join("-"));
    }, E.createEmpty = function() {
      return new E("emptyguid");
    }, E.parse = function(Q) {
      return new E(Q);
    }, E.raw = function() {
      return [E.gen(2), E.gen(1), E.gen(1), E.gen(1), E.gen(3)].join("-");
    }, E.gen = function(Q) {
      for (var R = "", C = 0; C < Q; C++) R += ((1 + Math.random()) * 65536 | 0).toString(16).substring(1);
      return R;
    }, E.prototype.equals = function(Q) {
      return E.isGuid(Q) && this.value === Q.toString();
    }, E.prototype.isEmpty = function() {
      return this.value === E.EMPTY;
    }, E.prototype.toString = function() {
      return this.value;
    }, E.prototype.toJSON = function() {
      return { value: this.value };
    }, E.validator = new RegExp("^[a-z0-9]{8}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{12}$", "i"), E.EMPTY = "00000000-0000-0000-0000-000000000000", E;
  }();
  A.Guid = g;
});
function rt(A, g, E) {
  this.low = A | 0, this.high = g | 0, this.unsigned = !!E;
}
function Et(A) {
  return (A && A.__isLong__) === !0;
}
function Cs(A) {
  var g = Math.clz32(A & -A);
  return A ? 31 - g : g;
}
function Ne(A, g) {
  var E, Q, R;
  return g ? (A >>>= 0, (R = 0 <= A && A < 256) && (Q = Rs[A], Q) ? Q : (E = J(A, 0, !0), R && (Rs[A] = E), E)) : (A |= 0, (R = -128 <= A && A < 128) && (Q = Ns[A], Q) ? Q : (E = J(A, A < 0 ? -1 : 0, !1), R && (Ns[A] = E), E));
}
function zt(A, g) {
  if (isNaN(A)) return g ? ye : Zt;
  if (g) {
    if (A < 0) return ye;
    if (A >= Vs) return Hs;
  } else {
    if (A <= -Ms) return Ct;
    if (A + 1 >= Ms) return Ws;
  }
  return A < 0 ? zt(-A, g).neg() : J(A % ir | 0, A / ir | 0, g);
}
function J(A, g, E) {
  return new rt(A, g, E);
}
function Ho(A, g, E) {
  if (A.length === 0) throw Error("empty string");
  if (typeof g == "number" ? (E = g, g = !1) : g = !!g, A === "NaN" || A === "Infinity" || A === "+Infinity" || A === "-Infinity") return g ? ye : Zt;
  if (E = E || 10, E < 2 || 36 < E) throw RangeError("radix");
  var Q;
  if ((Q = A.indexOf("-")) > 0) throw Error("interior hyphen");
  if (Q === 0) return Ho(A.substring(1), g, E).neg();
  for (var R = zt(Tn(E, 8)), C = Zt, i = 0; i < A.length; i += 8) {
    var U = Math.min(8, A.length - i), M = parseInt(A.substring(i, i + U), E);
    if (U < 8) {
      var I = zt(Tn(E, U));
      C = C.mul(I).add(zt(M));
    } else C = C.mul(R), C = C.add(zt(M));
  }
  return C.unsigned = g, C;
}
function Qt(A, g) {
  return typeof A == "number" ? zt(A, g) : typeof A == "string" ? Ho(A, g) : J(A.low, A.high, typeof g == "boolean" ? g : A.unsigned);
}
var Vt, Ns, Rs, Tn, Gs, oh, ir, Vs, Ms, Us, Zt, ye, or, zs, Wo, Ws, Hs, Ct, D, xe, qo = O(() => {
  Vt = null;
  try {
    Vt = new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 13, 2, 96, 0, 1, 127, 96, 4, 127, 127, 127, 127, 1, 127, 3, 7, 6, 0, 1, 1, 1, 1, 1, 6, 6, 1, 127, 1, 65, 0, 11, 7, 50, 6, 3, 109, 117, 108, 0, 1, 5, 100, 105, 118, 95, 115, 0, 2, 5, 100, 105, 118, 95, 117, 0, 3, 5, 114, 101, 109, 95, 115, 0, 4, 5, 114, 101, 109, 95, 117, 0, 5, 8, 103, 101, 116, 95, 104, 105, 103, 104, 0, 0, 10, 191, 1, 6, 4, 0, 35, 0, 11, 36, 1, 1, 126, 32, 0, 173, 32, 1, 173, 66, 32, 134, 132, 32, 2, 173, 32, 3, 173, 66, 32, 134, 132, 126, 34, 4, 66, 32, 135, 167, 36, 0, 32, 4, 167, 11, 36, 1, 1, 126, 32, 0, 173, 32, 1, 173, 66, 32, 134, 132, 32, 2, 173, 32, 3, 173, 66, 32, 134, 132, 127, 34, 4, 66, 32, 135, 167, 36, 0, 32, 4, 167, 11, 36, 1, 1, 126, 32, 0, 173, 32, 1, 173, 66, 32, 134, 132, 32, 2, 173, 32, 3, 173, 66, 32, 134, 132, 128, 34, 4, 66, 32, 135, 167, 36, 0, 32, 4, 167, 11, 36, 1, 1, 126, 32, 0, 173, 32, 1, 173, 66, 32, 134, 132, 32, 2, 173, 32, 3, 173, 66, 32, 134, 132, 129, 34, 4, 66, 32, 135, 167, 36, 0, 32, 4, 167, 11, 36, 1, 1, 126, 32, 0, 173, 32, 1, 173, 66, 32, 134, 132, 32, 2, 173, 32, 3, 173, 66, 32, 134, 132, 130, 34, 4, 66, 32, 135, 167, 36, 0, 32, 4, 167, 11])), {}).exports;
  } catch {
  }
  rt.prototype.__isLong__, Object.defineProperty(rt.prototype, "__isLong__", { value: !0 }), rt.isLong = Et, Ns = {}, Rs = {}, rt.fromInt = Ne, rt.fromNumber = zt, rt.fromBits = J, Tn = Math.pow, rt.fromString = Ho, rt.fromValue = Qt, Gs = 65536, oh = 1 << 24, ir = Gs * Gs, Vs = ir * ir, Ms = Vs / 2, Us = Ne(oh), Zt = Ne(0), rt.ZERO = Zt, ye = Ne(0, !0), rt.UZERO = ye, or = Ne(1), rt.ONE = or, zs = Ne(1, !0), rt.UONE = zs, Wo = Ne(-1), rt.NEG_ONE = Wo, Ws = J(-1, 2147483647, !1), rt.MAX_VALUE = Ws, Hs = J(-1, -1, !0), rt.MAX_UNSIGNED_VALUE = Hs, Ct = J(0, -2147483648, !1), rt.MIN_VALUE = Ct, D = rt.prototype, D.toInt = function() {
    return this.unsigned ? this.low >>> 0 : this.low;
  }, D.toNumber = function() {
    return this.unsigned ? (this.high >>> 0) * ir + (this.low >>> 0) : this.high * ir + (this.low >>> 0);
  }, D.toString = function(A) {
    if (A = A || 10, A < 2 || 36 < A) throw RangeError("radix");
    if (this.isZero()) return "0";
    if (this.isNegative()) if (this.eq(Ct)) {
      var g = zt(A), E = this.div(g), Q = E.mul(g).sub(this);
      return E.toString(A) + Q.toInt().toString(A);
    } else return "-" + this.neg().toString(A);
    for (var R = zt(Tn(A, 6), this.unsigned), C = this, i = ""; ; ) {
      var U = C.div(R), M = C.sub(U.mul(R)).toInt() >>> 0, I = M.toString(A);
      if (C = U, C.isZero()) return I + i;
      for (; I.length < 6; ) I = "0" + I;
      i = "" + I + i;
    }
  }, D.getHighBits = function() {
    return this.high;
  }, D.getHighBitsUnsigned = function() {
    return this.high >>> 0;
  }, D.getLowBits = function() {
    return this.low;
  }, D.getLowBitsUnsigned = function() {
    return this.low >>> 0;
  }, D.getNumBitsAbs = function() {
    if (this.isNegative()) return this.eq(Ct) ? 64 : this.neg().getNumBitsAbs();
    for (var A = this.high != 0 ? this.high : this.low, g = 31; g > 0 && !(A & 1 << g); g--) ;
    return this.high != 0 ? g + 33 : g + 1;
  }, D.isZero = function() {
    return this.high === 0 && this.low === 0;
  }, D.eqz = D.isZero, D.isNegative = function() {
    return !this.unsigned && this.high < 0;
  }, D.isPositive = function() {
    return this.unsigned || this.high >= 0;
  }, D.isOdd = function() {
    return (this.low & 1) === 1;
  }, D.isEven = function() {
    return (this.low & 1) === 0;
  }, D.equals = function(A) {
    return Et(A) || (A = Qt(A)), this.unsigned !== A.unsigned && this.high >>> 31 === 1 && A.high >>> 31 === 1 ? !1 : this.high === A.high && this.low === A.low;
  }, D.eq = D.equals, D.notEquals = function(A) {
    return !this.eq(A);
  }, D.neq = D.notEquals, D.ne = D.notEquals, D.lessThan = function(A) {
    return this.comp(A) < 0;
  }, D.lt = D.lessThan, D.lessThanOrEqual = function(A) {
    return this.comp(A) <= 0;
  }, D.lte = D.lessThanOrEqual, D.le = D.lessThanOrEqual, D.greaterThan = function(A) {
    return this.comp(A) > 0;
  }, D.gt = D.greaterThan, D.greaterThanOrEqual = function(A) {
    return this.comp(A) >= 0;
  }, D.gte = D.greaterThanOrEqual, D.ge = D.greaterThanOrEqual, D.compare = function(A) {
    if (Et(A) || (A = Qt(A)), this.eq(A)) return 0;
    var g = this.isNegative(), E = A.isNegative();
    return g && !E ? -1 : !g && E ? 1 : this.unsigned ? A.high >>> 0 > this.high >>> 0 || A.high === this.high && A.low >>> 0 > this.low >>> 0 ? -1 : 1 : this.sub(A).isNegative() ? -1 : 1;
  }, D.comp = D.compare, D.negate = function() {
    return !this.unsigned && this.eq(Ct) ? Ct : this.not().add(or);
  }, D.neg = D.negate, D.add = function(A) {
    Et(A) || (A = Qt(A));
    var g = this.high >>> 16, E = this.high & 65535, Q = this.low >>> 16, R = this.low & 65535, C = A.high >>> 16, i = A.high & 65535, U = A.low >>> 16, M = A.low & 65535, I = 0, o = 0, N = 0, y = 0;
    return y += R + M, N += y >>> 16, y &= 65535, N += Q + U, o += N >>> 16, N &= 65535, o += E + i, I += o >>> 16, o &= 65535, I += g + C, I &= 65535, J(N << 16 | y, I << 16 | o, this.unsigned);
  }, D.subtract = function(A) {
    return Et(A) || (A = Qt(A)), this.add(A.neg());
  }, D.sub = D.subtract, D.multiply = function(A) {
    if (this.isZero()) return this;
    if (Et(A) || (A = Qt(A)), Vt) {
      var g = Vt.mul(this.low, this.high, A.low, A.high);
      return J(g, Vt.get_high(), this.unsigned);
    }
    if (A.isZero()) return this.unsigned ? ye : Zt;
    if (this.eq(Ct)) return A.isOdd() ? Ct : Zt;
    if (A.eq(Ct)) return this.isOdd() ? Ct : Zt;
    if (this.isNegative()) return A.isNegative() ? this.neg().mul(A.neg()) : this.neg().mul(A).neg();
    if (A.isNegative()) return this.mul(A.neg()).neg();
    if (this.lt(Us) && A.lt(Us)) return zt(this.toNumber() * A.toNumber(), this.unsigned);
    var E = this.high >>> 16, Q = this.high & 65535, R = this.low >>> 16, C = this.low & 65535, i = A.high >>> 16, U = A.high & 65535, M = A.low >>> 16, I = A.low & 65535, o = 0, N = 0, y = 0, S = 0;
    return S += C * I, y += S >>> 16, S &= 65535, y += R * I, N += y >>> 16, y &= 65535, y += C * M, N += y >>> 16, y &= 65535, N += Q * I, o += N >>> 16, N &= 65535, N += R * M, o += N >>> 16, N &= 65535, N += C * U, o += N >>> 16, N &= 65535, o += E * I + Q * M + R * U + C * i, o &= 65535, J(y << 16 | S, o << 16 | N, this.unsigned);
  }, D.mul = D.multiply, D.divide = function(A) {
    if (Et(A) || (A = Qt(A)), A.isZero()) throw Error("division by zero");
    if (Vt) {
      if (!this.unsigned && this.high === -2147483648 && A.low === -1 && A.high === -1) return this;
      var g = (this.unsigned ? Vt.div_u : Vt.div_s)(this.low, this.high, A.low, A.high);
      return J(g, Vt.get_high(), this.unsigned);
    }
    if (this.isZero()) return this.unsigned ? ye : Zt;
    var E, Q, R;
    if (this.unsigned) {
      if (A.unsigned || (A = A.toUnsigned()), A.gt(this)) return ye;
      if (A.gt(this.shru(1))) return zs;
      R = ye;
    } else {
      if (this.eq(Ct)) {
        if (A.eq(or) || A.eq(Wo)) return Ct;
        if (A.eq(Ct)) return or;
        var C = this.shr(1);
        return E = C.div(A).shl(1), E.eq(Zt) ? A.isNegative() ? or : Wo : (Q = this.sub(A.mul(E)), R = E.add(Q.div(A)), R);
      } else if (A.eq(Ct)) return this.unsigned ? ye : Zt;
      if (this.isNegative()) return A.isNegative() ? this.neg().div(A.neg()) : this.neg().div(A).neg();
      if (A.isNegative()) return this.div(A.neg()).neg();
      R = Zt;
    }
    for (Q = this; Q.gte(A); ) {
      E = Math.max(1, Math.floor(Q.toNumber() / A.toNumber()));
      for (var i = Math.ceil(Math.log(E) / Math.LN2), U = i <= 48 ? 1 : Tn(2, i - 48), M = zt(E), I = M.mul(A); I.isNegative() || I.gt(Q); ) E -= U, M = zt(E, this.unsigned), I = M.mul(A);
      M.isZero() && (M = or), R = R.add(M), Q = Q.sub(I);
    }
    return R;
  }, D.div = D.divide, D.modulo = function(A) {
    if (Et(A) || (A = Qt(A)), Vt) {
      var g = (this.unsigned ? Vt.rem_u : Vt.rem_s)(this.low, this.high, A.low, A.high);
      return J(g, Vt.get_high(), this.unsigned);
    }
    return this.sub(this.div(A).mul(A));
  }, D.mod = D.modulo, D.rem = D.modulo, D.not = function() {
    return J(~this.low, ~this.high, this.unsigned);
  }, D.countLeadingZeros = function() {
    return this.high ? Math.clz32(this.high) : Math.clz32(this.low) + 32;
  }, D.clz = D.countLeadingZeros, D.countTrailingZeros = function() {
    return this.low ? Cs(this.low) : Cs(this.high) + 32;
  }, D.ctz = D.countTrailingZeros, D.and = function(A) {
    return Et(A) || (A = Qt(A)), J(this.low & A.low, this.high & A.high, this.unsigned);
  }, D.or = function(A) {
    return Et(A) || (A = Qt(A)), J(this.low | A.low, this.high | A.high, this.unsigned);
  }, D.xor = function(A) {
    return Et(A) || (A = Qt(A)), J(this.low ^ A.low, this.high ^ A.high, this.unsigned);
  }, D.shiftLeft = function(A) {
    return Et(A) && (A = A.toInt()), (A &= 63) === 0 ? this : A < 32 ? J(this.low << A, this.high << A | this.low >>> 32 - A, this.unsigned) : J(0, this.low << A - 32, this.unsigned);
  }, D.shl = D.shiftLeft, D.shiftRight = function(A) {
    return Et(A) && (A = A.toInt()), (A &= 63) === 0 ? this : A < 32 ? J(this.low >>> A | this.high << 32 - A, this.high >> A, this.unsigned) : J(this.high >> A - 32, this.high >= 0 ? 0 : -1, this.unsigned);
  }, D.shr = D.shiftRight, D.shiftRightUnsigned = function(A) {
    return Et(A) && (A = A.toInt()), (A &= 63) === 0 ? this : A < 32 ? J(this.low >>> A | this.high << 32 - A, this.high >>> A, this.unsigned) : A === 32 ? J(this.high, 0, this.unsigned) : J(this.high >>> A - 32, 0, this.unsigned);
  }, D.shru = D.shiftRightUnsigned, D.shr_u = D.shiftRightUnsigned, D.rotateLeft = function(A) {
    var g;
    return Et(A) && (A = A.toInt()), (A &= 63) === 0 ? this : A === 32 ? J(this.high, this.low, this.unsigned) : A < 32 ? (g = 32 - A, J(this.low << A | this.high >>> g, this.high << A | this.low >>> g, this.unsigned)) : (A -= 32, g = 32 - A, J(this.high << A | this.low >>> g, this.low << A | this.high >>> g, this.unsigned));
  }, D.rotl = D.rotateLeft, D.rotateRight = function(A) {
    var g;
    return Et(A) && (A = A.toInt()), (A &= 63) === 0 ? this : A === 32 ? J(this.high, this.low, this.unsigned) : A < 32 ? (g = 32 - A, J(this.high << g | this.low >>> A, this.low << g | this.high >>> A, this.unsigned)) : (A -= 32, g = 32 - A, J(this.low << g | this.high >>> A, this.high << g | this.low >>> A, this.unsigned));
  }, D.rotr = D.rotateRight, D.toSigned = function() {
    return this.unsigned ? J(this.low, this.high, !1) : this;
  }, D.toUnsigned = function() {
    return this.unsigned ? this : J(this.low, this.high, !0);
  }, D.toBytes = function(A) {
    return A ? this.toBytesLE() : this.toBytesBE();
  }, D.toBytesLE = function() {
    var A = this.high, g = this.low;
    return [g & 255, g >>> 8 & 255, g >>> 16 & 255, g >>> 24, A & 255, A >>> 8 & 255, A >>> 16 & 255, A >>> 24];
  }, D.toBytesBE = function() {
    var A = this.high, g = this.low;
    return [A >>> 24, A >>> 16 & 255, A >>> 8 & 255, A & 255, g >>> 24, g >>> 16 & 255, g >>> 8 & 255, g & 255];
  }, rt.fromBytes = function(A, g, E) {
    return E ? rt.fromBytesLE(A, g) : rt.fromBytesBE(A, g);
  }, rt.fromBytesLE = function(A, g) {
    return new rt(A[0] | A[1] << 8 | A[2] << 16 | A[3] << 24, A[4] | A[5] << 8 | A[6] << 16 | A[7] << 24, g);
  }, rt.fromBytesBE = function(A, g) {
    return new rt(A[4] << 24 | A[5] << 16 | A[6] << 8 | A[7], A[0] << 24 | A[1] << 16 | A[2] << 8 | A[3], g);
  }, xe = rt;
}), w, wn = O(() => {
  w = {}, w.Offset, w.Table, w.SIZEOF_SHORT = 2, w.SIZEOF_INT = 4, w.FILE_IDENTIFIER_LENGTH = 4, w.SIZE_PREFIX_LENGTH = 4, w.Encoding = { UTF8_BYTES: 1, UTF16_STRING: 2 }, w.int32 = new Int32Array(2), w.float32 = new Float32Array(w.int32.buffer), w.float64 = new Float64Array(w.int32.buffer), w.isLittleEndian = new Uint16Array(new Uint8Array([1, 0]).buffer)[0] === 1, w.Long = function(A, g) {
    this.low = A | 0, this.high = g | 0;
  }, w.Long.create = function(A, g) {
    return A == 0 && g == 0 ? w.Long.ZERO : new w.Long(A, g);
  }, w.Long.prototype.toFloat64 = function() {
    return (this.low >>> 0) + this.high * 4294967296;
  }, w.Long.prototype.equals = function(A) {
    return this.low == A.low && this.high == A.high;
  }, w.Long.ZERO = new w.Long(0, 0), w.Builder = function(A) {
    if (A) var g = A;
    else var g = 1024;
    this.bb = w.ByteBuffer.allocate(g), this.space = g, this.minalign = 1, this.vtable = null, this.vtable_in_use = 0, this.isNested = !1, this.object_start = 0, this.vtables = [], this.vector_num_elems = 0, this.force_defaults = !1;
  }, w.Builder.prototype.clear = function() {
    this.bb.clear(), this.space = this.bb.capacity(), this.minalign = 1, this.vtable = null, this.vtable_in_use = 0, this.isNested = !1, this.object_start = 0, this.vtables = [], this.vector_num_elems = 0, this.force_defaults = !1;
  }, w.Builder.prototype.forceDefaults = function(A) {
    this.force_defaults = A;
  }, w.Builder.prototype.dataBuffer = function() {
    return this.bb;
  }, w.Builder.prototype.asUint8Array = function() {
    return this.bb.bytes().subarray(this.bb.position(), this.bb.position() + this.offset());
  }, w.Builder.prototype.prep = function(A, g) {
    A > this.minalign && (this.minalign = A);
    for (var E = ~(this.bb.capacity() - this.space + g) + 1 & A - 1; this.space < E + A + g; ) {
      var Q = this.bb.capacity();
      this.bb = w.Builder.growByteBuffer(this.bb), this.space += this.bb.capacity() - Q;
    }
    this.pad(E);
  }, w.Builder.prototype.pad = function(A) {
    for (var g = 0; g < A; g++) this.bb.writeInt8(--this.space, 0);
  }, w.Builder.prototype.writeInt8 = function(A) {
    this.bb.writeInt8(this.space -= 1, A);
  }, w.Builder.prototype.writeInt16 = function(A) {
    this.bb.writeInt16(this.space -= 2, A);
  }, w.Builder.prototype.writeInt32 = function(A) {
    this.bb.writeInt32(this.space -= 4, A);
  }, w.Builder.prototype.writeInt64 = function(A) {
    this.bb.writeInt64(this.space -= 8, A);
  }, w.Builder.prototype.writeFloat32 = function(A) {
    this.bb.writeFloat32(this.space -= 4, A);
  }, w.Builder.prototype.writeFloat64 = function(A) {
    this.bb.writeFloat64(this.space -= 8, A);
  }, w.Builder.prototype.addInt8 = function(A) {
    this.prep(1, 0), this.writeInt8(A);
  }, w.Builder.prototype.addInt16 = function(A) {
    this.prep(2, 0), this.writeInt16(A);
  }, w.Builder.prototype.addInt32 = function(A) {
    this.prep(4, 0), this.writeInt32(A);
  }, w.Builder.prototype.addInt64 = function(A) {
    this.prep(8, 0), this.writeInt64(A);
  }, w.Builder.prototype.addFloat32 = function(A) {
    this.prep(4, 0), this.writeFloat32(A);
  }, w.Builder.prototype.addFloat64 = function(A) {
    this.prep(8, 0), this.writeFloat64(A);
  }, w.Builder.prototype.addFieldInt8 = function(A, g, E) {
    (this.force_defaults || g != E) && (this.addInt8(g), this.slot(A));
  }, w.Builder.prototype.addFieldInt16 = function(A, g, E) {
    (this.force_defaults || g != E) && (this.addInt16(g), this.slot(A));
  }, w.Builder.prototype.addFieldInt32 = function(A, g, E) {
    (this.force_defaults || g != E) && (this.addInt32(g), this.slot(A));
  }, w.Builder.prototype.addFieldInt64 = function(A, g, E) {
    (this.force_defaults || !g.equals(E)) && (this.addInt64(g), this.slot(A));
  }, w.Builder.prototype.addFieldFloat32 = function(A, g, E) {
    (this.force_defaults || g != E) && (this.addFloat32(g), this.slot(A));
  }, w.Builder.prototype.addFieldFloat64 = function(A, g, E) {
    (this.force_defaults || g != E) && (this.addFloat64(g), this.slot(A));
  }, w.Builder.prototype.addFieldOffset = function(A, g, E) {
    (this.force_defaults || g != E) && (this.addOffset(g), this.slot(A));
  }, w.Builder.prototype.addFieldStruct = function(A, g, E) {
    g != E && (this.nested(g), this.slot(A));
  }, w.Builder.prototype.nested = function(A) {
    if (A != this.offset()) throw new Error("FlatBuffers: struct must be serialized inline.");
  }, w.Builder.prototype.notNested = function() {
    if (this.isNested) throw new Error("FlatBuffers: object serialization must not be nested.");
  }, w.Builder.prototype.slot = function(A) {
    this.vtable[A] = this.offset();
  }, w.Builder.prototype.offset = function() {
    return this.bb.capacity() - this.space;
  }, w.Builder.growByteBuffer = function(A) {
    var g = A.capacity();
    if (g & 3221225472) throw new Error("FlatBuffers: cannot grow buffer beyond 2 gigabytes.");
    var E = g << 1, Q = w.ByteBuffer.allocate(E);
    return Q.setPosition(E - g), Q.bytes().set(A.bytes(), E - g), Q;
  }, w.Builder.prototype.addOffset = function(A) {
    this.prep(w.SIZEOF_INT, 0), this.writeInt32(this.offset() - A + w.SIZEOF_INT);
  }, w.Builder.prototype.startObject = function(A) {
    this.notNested(), this.vtable == null && (this.vtable = []), this.vtable_in_use = A;
    for (var g = 0; g < A; g++) this.vtable[g] = 0;
    this.isNested = !0, this.object_start = this.offset();
  }, w.Builder.prototype.endObject = function() {
    if (this.vtable == null || !this.isNested) throw new Error("FlatBuffers: endObject called without startObject");
    this.addInt32(0);
    for (var A = this.offset(), g = this.vtable_in_use - 1; g >= 0 && this.vtable[g] == 0; g--) ;
    for (var E = g + 1; g >= 0; g--) this.addInt16(this.vtable[g] != 0 ? A - this.vtable[g] : 0);
    var Q = 2;
    this.addInt16(A - this.object_start);
    var R = (E + Q) * w.SIZEOF_SHORT;
    this.addInt16(R);
    var C = 0, i = this.space;
    A: for (g = 0; g < this.vtables.length; g++) {
      var U = this.bb.capacity() - this.vtables[g];
      if (R == this.bb.readInt16(U)) {
        for (var M = w.SIZEOF_SHORT; M < R; M += w.SIZEOF_SHORT) if (this.bb.readInt16(i + M) != this.bb.readInt16(U + M)) continue A;
        C = this.vtables[g];
        break;
      }
    }
    return C ? (this.space = this.bb.capacity() - A, this.bb.writeInt32(this.space, C - A)) : (this.vtables.push(this.offset()), this.bb.writeInt32(this.bb.capacity() - A, this.offset() - A)), this.isNested = !1, A;
  }, w.Builder.prototype.finish = function(A, g, E) {
    var Q = E ? w.SIZE_PREFIX_LENGTH : 0;
    if (g) {
      var R = g;
      if (this.prep(this.minalign, w.SIZEOF_INT + w.FILE_IDENTIFIER_LENGTH + Q), R.length != w.FILE_IDENTIFIER_LENGTH) throw new Error("FlatBuffers: file identifier must be length " + w.FILE_IDENTIFIER_LENGTH);
      for (var C = w.FILE_IDENTIFIER_LENGTH - 1; C >= 0; C--) this.writeInt8(R.charCodeAt(C));
    }
    this.prep(this.minalign, w.SIZEOF_INT + Q), this.addOffset(A), Q && this.addInt32(this.bb.capacity() - this.space), this.bb.setPosition(this.space);
  }, w.Builder.prototype.finishSizePrefixed = function(A, g) {
    this.finish(A, g, !0);
  }, w.Builder.prototype.requiredField = function(A, g) {
    var E = this.bb.capacity() - A, Q = E - this.bb.readInt32(E), R = this.bb.readInt16(Q + g) != 0;
    if (!R) throw new Error("FlatBuffers: field " + g + " must be set");
  }, w.Builder.prototype.startVector = function(A, g, E) {
    this.notNested(), this.vector_num_elems = g, this.prep(w.SIZEOF_INT, A * g), this.prep(E, A * g);
  }, w.Builder.prototype.endVector = function() {
    return this.writeInt32(this.vector_num_elems), this.offset();
  }, w.Builder.prototype.createString = function(A) {
    if (A instanceof Uint8Array) var g = A;
    else for (var g = [], E = 0; E < A.length; ) {
      var Q, R = A.charCodeAt(E++);
      if (R < 55296 || R >= 56320) Q = R;
      else {
        var C = A.charCodeAt(E++);
        Q = (R << 10) + C + -56613888;
      }
      Q < 128 ? g.push(Q) : (Q < 2048 ? g.push(Q >> 6 & 31 | 192) : (Q < 65536 ? g.push(Q >> 12 & 15 | 224) : g.push(Q >> 18 & 7 | 240, Q >> 12 & 63 | 128), g.push(Q >> 6 & 63 | 128)), g.push(Q & 63 | 128));
    }
    this.addInt8(0), this.startVector(1, g.length, 1), this.bb.setPosition(this.space -= g.length);
    for (var E = 0, i = this.space, U = this.bb.bytes(); E < g.length; E++) U[i++] = g[E];
    return this.endVector();
  }, w.Builder.prototype.createLong = function(A, g) {
    return w.Long.create(A, g);
  }, w.ByteBuffer = function(A) {
    this.bytes_ = A, this.position_ = 0;
  }, w.ByteBuffer.allocate = function(A) {
    return new w.ByteBuffer(new Uint8Array(A));
  }, w.ByteBuffer.prototype.clear = function() {
    this.position_ = 0;
  }, w.ByteBuffer.prototype.bytes = function() {
    return this.bytes_;
  }, w.ByteBuffer.prototype.position = function() {
    return this.position_;
  }, w.ByteBuffer.prototype.setPosition = function(A) {
    this.position_ = A;
  }, w.ByteBuffer.prototype.capacity = function() {
    return this.bytes_.length;
  }, w.ByteBuffer.prototype.readInt8 = function(A) {
    return this.readUint8(A) << 24 >> 24;
  }, w.ByteBuffer.prototype.readUint8 = function(A) {
    return this.bytes_[A];
  }, w.ByteBuffer.prototype.readInt16 = function(A) {
    return this.readUint16(A) << 16 >> 16;
  }, w.ByteBuffer.prototype.readUint16 = function(A) {
    return this.bytes_[A] | this.bytes_[A + 1] << 8;
  }, w.ByteBuffer.prototype.readInt32 = function(A) {
    return this.bytes_[A] | this.bytes_[A + 1] << 8 | this.bytes_[A + 2] << 16 | this.bytes_[A + 3] << 24;
  }, w.ByteBuffer.prototype.readUint32 = function(A) {
    return this.readInt32(A) >>> 0;
  }, w.ByteBuffer.prototype.readInt64 = function(A) {
    return new w.Long(this.readInt32(A), this.readInt32(A + 4));
  }, w.ByteBuffer.prototype.readUint64 = function(A) {
    return new w.Long(this.readUint32(A), this.readUint32(A + 4));
  }, w.ByteBuffer.prototype.readFloat32 = function(A) {
    return w.int32[0] = this.readInt32(A), w.float32[0];
  }, w.ByteBuffer.prototype.readFloat64 = function(A) {
    return w.int32[w.isLittleEndian ? 0 : 1] = this.readInt32(A), w.int32[w.isLittleEndian ? 1 : 0] = this.readInt32(A + 4), w.float64[0];
  }, w.ByteBuffer.prototype.writeInt8 = function(A, g) {
    this.bytes_[A] = g;
  }, w.ByteBuffer.prototype.writeUint8 = function(A, g) {
    this.bytes_[A] = g;
  }, w.ByteBuffer.prototype.writeInt16 = function(A, g) {
    this.bytes_[A] = g, this.bytes_[A + 1] = g >> 8;
  }, w.ByteBuffer.prototype.writeUint16 = function(A, g) {
    this.bytes_[A] = g, this.bytes_[A + 1] = g >> 8;
  }, w.ByteBuffer.prototype.writeInt32 = function(A, g) {
    this.bytes_[A] = g, this.bytes_[A + 1] = g >> 8, this.bytes_[A + 2] = g >> 16, this.bytes_[A + 3] = g >> 24;
  }, w.ByteBuffer.prototype.writeUint32 = function(A, g) {
    this.bytes_[A] = g, this.bytes_[A + 1] = g >> 8, this.bytes_[A + 2] = g >> 16, this.bytes_[A + 3] = g >> 24;
  }, w.ByteBuffer.prototype.writeInt64 = function(A, g) {
    this.writeInt32(A, g.low), this.writeInt32(A + 4, g.high);
  }, w.ByteBuffer.prototype.writeUint64 = function(A, g) {
    this.writeUint32(A, g.low), this.writeUint32(A + 4, g.high);
  }, w.ByteBuffer.prototype.writeFloat32 = function(A, g) {
    w.float32[0] = g, this.writeInt32(A, w.int32[0]);
  }, w.ByteBuffer.prototype.writeFloat64 = function(A, g) {
    w.float64[0] = g, this.writeInt32(A, w.int32[w.isLittleEndian ? 0 : 1]), this.writeInt32(A + 4, w.int32[w.isLittleEndian ? 1 : 0]);
  }, w.ByteBuffer.prototype.getBufferIdentifier = function() {
    if (this.bytes_.length < this.position_ + w.SIZEOF_INT + w.FILE_IDENTIFIER_LENGTH) throw new Error("FlatBuffers: ByteBuffer is too short to contain an identifier.");
    for (var A = "", g = 0; g < w.FILE_IDENTIFIER_LENGTH; g++) A += String.fromCharCode(this.readInt8(this.position_ + w.SIZEOF_INT + g));
    return A;
  }, w.ByteBuffer.prototype.__offset = function(A, g) {
    var E = A - this.readInt32(A);
    return g < this.readInt16(E) ? this.readInt16(E + g) : 0;
  }, w.ByteBuffer.prototype.__union = function(A, g) {
    return A.bb_pos = g + this.readInt32(g), A.bb = this, A;
  }, w.ByteBuffer.prototype.__string = function(A, g) {
    A += this.readInt32(A);
    var E = this.readInt32(A), Q = "", R = 0;
    if (A += w.SIZEOF_INT, g === w.Encoding.UTF8_BYTES) return this.bytes_.subarray(A, A + E);
    for (; R < E; ) {
      var C, i = this.readUint8(A + R++);
      if (i < 192) C = i;
      else {
        var U = this.readUint8(A + R++);
        if (i < 224) C = (i & 31) << 6 | U & 63;
        else {
          var M = this.readUint8(A + R++);
          if (i < 240) C = (i & 15) << 12 | (U & 63) << 6 | M & 63;
          else {
            var I = this.readUint8(A + R++);
            C = (i & 7) << 18 | (U & 63) << 12 | (M & 63) << 6 | I & 63;
          }
        }
      }
      C < 65536 ? Q += String.fromCharCode(C) : (C -= 65536, Q += String.fromCharCode((C >> 10) + 55296, (C & 1023) + 56320));
    }
    return Q;
  }, w.ByteBuffer.prototype.__indirect = function(A) {
    return A + this.readInt32(A);
  }, w.ByteBuffer.prototype.__vector = function(A) {
    return A + this.readInt32(A) + w.SIZEOF_INT;
  }, w.ByteBuffer.prototype.__vector_len = function(A) {
    return this.readInt32(A + this.readInt32(A));
  }, w.ByteBuffer.prototype.__has_identifier = function(A) {
    if (A.length != w.FILE_IDENTIFIER_LENGTH) throw new Error("FlatBuffers: file identifier must be length " + w.FILE_IDENTIFIER_LENGTH);
    for (var g = 0; g < w.FILE_IDENTIFIER_LENGTH; g++) if (A.charCodeAt(g) != this.readInt8(this.position_ + w.SIZEOF_INT + g)) return !1;
    return !0;
  }, w.ByteBuffer.prototype.createLong = function(A, g) {
    return w.Long.create(A, g);
  };
}), F, Pr = O(() => {
  wn(), ((A) => {
    ((g) => {
      ((E) => {
        ((Q) => (Q[Q.UNDEFINED = 0] = "UNDEFINED", Q[Q.FLOAT = 1] = "FLOAT", Q[Q.INT = 2] = "INT", Q[Q.STRING = 3] = "STRING", Q[Q.TENSOR = 4] = "TENSOR", Q[Q.GRAPH = 5] = "GRAPH", Q[Q.FLOATS = 6] = "FLOATS", Q[Q.INTS = 7] = "INTS", Q[Q.STRINGS = 8] = "STRINGS", Q[Q.TENSORS = 9] = "TENSORS", Q[Q.GRAPHS = 10] = "GRAPHS", Q[Q.SPARSE_TENSOR = 11] = "SPARSE_TENSOR", Q[Q.SPARSE_TENSORS = 12] = "SPARSE_TENSORS"))(E.AttributeType ||= {});
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        ((Q) => (Q[Q.UNKNOWN = 0] = "UNKNOWN", Q[Q.VALUE = 1] = "VALUE", Q[Q.PARAM = 2] = "PARAM"))(E.DimensionValueType ||= {});
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        ((Q) => (Q[Q.UNDEFINED = 0] = "UNDEFINED", Q[Q.FLOAT = 1] = "FLOAT", Q[Q.UINT8 = 2] = "UINT8", Q[Q.INT8 = 3] = "INT8", Q[Q.UINT16 = 4] = "UINT16", Q[Q.INT16 = 5] = "INT16", Q[Q.INT32 = 6] = "INT32", Q[Q.INT64 = 7] = "INT64", Q[Q.STRING = 8] = "STRING", Q[Q.BOOL = 9] = "BOOL", Q[Q.FLOAT16 = 10] = "FLOAT16", Q[Q.DOUBLE = 11] = "DOUBLE", Q[Q.UINT32 = 12] = "UINT32", Q[Q.UINT64 = 13] = "UINT64", Q[Q.COMPLEX64 = 14] = "COMPLEX64", Q[Q.COMPLEX128 = 15] = "COMPLEX128", Q[Q.BFLOAT16 = 16] = "BFLOAT16", Q[Q.FLOAT8E4M3FN = 17] = "FLOAT8E4M3FN", Q[Q.FLOAT8E4M3FNUZ = 18] = "FLOAT8E4M3FNUZ", Q[Q.FLOAT8E5M2 = 19] = "FLOAT8E5M2", Q[Q.FLOAT8E5M2FNUZ = 20] = "FLOAT8E5M2FNUZ"))(E.TensorDataType ||= {});
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        ((Q) => (Q[Q.Primitive = 0] = "Primitive", Q[Q.Fused = 1] = "Fused"))(E.NodeType ||= {});
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        ((Q) => (Q[Q.NONE = 0] = "NONE", Q[Q.tensor_type = 1] = "tensor_type", Q[Q.sequence_type = 2] = "sequence_type", Q[Q.map_type = 3] = "map_type"))(E.TypeInfoValue ||= {});
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsShape(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsShape(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          dim(C, i) {
            let U = this.bb.__offset(this.bb_pos, 4);
            return U ? (i || new A.experimental.fbs.Dimension()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          dimLength() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startShape(C) {
            C.startObject(1);
          }
          static addDim(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static createDimVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startDimVector(C, i) {
            C.startVector(4, i, 4);
          }
          static endShape(C) {
            return C.endObject();
          }
          static createShape(C, i) {
            return Q.startShape(C), Q.addDim(C, i), Q.endShape(C);
          }
        }
        E.Shape = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsDimension(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsDimension(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          value(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? (C || new A.experimental.fbs.DimensionValue()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          denotation(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          static startDimension(C) {
            C.startObject(2);
          }
          static addValue(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addDenotation(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static endDimension(C) {
            return C.endObject();
          }
          static createDimension(C, i, U) {
            return Q.startDimension(C), Q.addValue(C, i), Q.addDenotation(C, U), Q.endDimension(C);
          }
        }
        E.Dimension = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsDimensionValue(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsDimensionValue(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          dimType() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.readInt8(this.bb_pos + C) : 0;
          }
          dimValue() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.readInt64(this.bb_pos + C) : this.bb.createLong(0, 0);
          }
          dimParam(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          static startDimensionValue(C) {
            C.startObject(3);
          }
          static addDimType(C, i) {
            C.addFieldInt8(0, i, 0);
          }
          static addDimValue(C, i) {
            C.addFieldInt64(1, i, C.createLong(0, 0));
          }
          static addDimParam(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static endDimensionValue(C) {
            return C.endObject();
          }
          static createDimensionValue(C, i, U, M) {
            return Q.startDimensionValue(C), Q.addDimType(C, i), Q.addDimValue(C, U), Q.addDimParam(C, M), Q.endDimensionValue(C);
          }
        }
        E.DimensionValue = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsTensorTypeAndShape(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsTensorTypeAndShape(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          elemType() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.readInt32(this.bb_pos + C) : 0;
          }
          shape(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? (C || new A.experimental.fbs.Shape()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          static startTensorTypeAndShape(C) {
            C.startObject(2);
          }
          static addElemType(C, i) {
            C.addFieldInt32(0, i, 0);
          }
          static addShape(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static endTensorTypeAndShape(C) {
            return C.endObject();
          }
          static createTensorTypeAndShape(C, i, U) {
            return Q.startTensorTypeAndShape(C), Q.addElemType(C, i), Q.addShape(C, U), Q.endTensorTypeAndShape(C);
          }
        }
        E.TensorTypeAndShape = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsMapType(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsMapType(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          keyType() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.readInt32(this.bb_pos + C) : 0;
          }
          valueType(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? (C || new A.experimental.fbs.TypeInfo()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          static startMapType(C) {
            C.startObject(2);
          }
          static addKeyType(C, i) {
            C.addFieldInt32(0, i, 0);
          }
          static addValueType(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static endMapType(C) {
            return C.endObject();
          }
          static createMapType(C, i, U) {
            return Q.startMapType(C), Q.addKeyType(C, i), Q.addValueType(C, U), Q.endMapType(C);
          }
        }
        E.MapType = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsSequenceType(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsSequenceType(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          elemType(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? (C || new A.experimental.fbs.TypeInfo()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          static startSequenceType(C) {
            C.startObject(1);
          }
          static addElemType(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static endSequenceType(C) {
            return C.endObject();
          }
          static createSequenceType(C, i) {
            return Q.startSequenceType(C), Q.addElemType(C, i), Q.endSequenceType(C);
          }
        }
        E.SequenceType = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          nodeIndex() {
            return this.bb.readUint32(this.bb_pos);
          }
          srcArgIndex() {
            return this.bb.readInt32(this.bb_pos + 4);
          }
          dstArgIndex() {
            return this.bb.readInt32(this.bb_pos + 8);
          }
          static createEdgeEnd(C, i, U, M) {
            return C.prep(4, 12), C.writeInt32(M), C.writeInt32(U), C.writeInt32(i), C.offset();
          }
        }
        E.EdgeEnd = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsNodeEdge(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsNodeEdge(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          nodeIndex() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.readUint32(this.bb_pos + C) : 0;
          }
          inputEdges(C, i) {
            let U = this.bb.__offset(this.bb_pos, 6);
            return U ? (i || new A.experimental.fbs.EdgeEnd()).__init(this.bb.__vector(this.bb_pos + U) + C * 12, this.bb) : null;
          }
          inputEdgesLength() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          outputEdges(C, i) {
            let U = this.bb.__offset(this.bb_pos, 8);
            return U ? (i || new A.experimental.fbs.EdgeEnd()).__init(this.bb.__vector(this.bb_pos + U) + C * 12, this.bb) : null;
          }
          outputEdgesLength() {
            let C = this.bb.__offset(this.bb_pos, 8);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startNodeEdge(C) {
            C.startObject(3);
          }
          static addNodeIndex(C, i) {
            C.addFieldInt32(0, i, 0);
          }
          static addInputEdges(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static startInputEdgesVector(C, i) {
            C.startVector(12, i, 4);
          }
          static addOutputEdges(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static startOutputEdgesVector(C, i) {
            C.startVector(12, i, 4);
          }
          static endNodeEdge(C) {
            return C.endObject();
          }
          static createNodeEdge(C, i, U, M) {
            return Q.startNodeEdge(C), Q.addNodeIndex(C, i), Q.addInputEdges(C, U), Q.addOutputEdges(C, M), Q.endNodeEdge(C);
          }
        }
        E.NodeEdge = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsNode(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsNode(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          name(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          docString(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          domain(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          sinceVersion() {
            let C = this.bb.__offset(this.bb_pos, 10);
            return C ? this.bb.readInt32(this.bb_pos + C) : 0;
          }
          index() {
            let C = this.bb.__offset(this.bb_pos, 12);
            return C ? this.bb.readUint32(this.bb_pos + C) : 0;
          }
          opType(C) {
            let i = this.bb.__offset(this.bb_pos, 14);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          type() {
            let C = this.bb.__offset(this.bb_pos, 16);
            return C ? this.bb.readInt32(this.bb_pos + C) : 0;
          }
          executionProviderType(C) {
            let i = this.bb.__offset(this.bb_pos, 18);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          inputs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 20);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          inputsLength() {
            let C = this.bb.__offset(this.bb_pos, 20);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          outputs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 22);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          outputsLength() {
            let C = this.bb.__offset(this.bb_pos, 22);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          attributes(C, i) {
            let U = this.bb.__offset(this.bb_pos, 24);
            return U ? (i || new A.experimental.fbs.Attribute()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          attributesLength() {
            let C = this.bb.__offset(this.bb_pos, 24);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          inputArgCounts(C) {
            let i = this.bb.__offset(this.bb_pos, 26);
            return i ? this.bb.readInt32(this.bb.__vector(this.bb_pos + i) + C * 4) : 0;
          }
          inputArgCountsLength() {
            let C = this.bb.__offset(this.bb_pos, 26);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          inputArgCountsArray() {
            let C = this.bb.__offset(this.bb_pos, 26);
            return C ? new Int32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + C), this.bb.__vector_len(this.bb_pos + C)) : null;
          }
          implicitInputs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 28);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          implicitInputsLength() {
            let C = this.bb.__offset(this.bb_pos, 28);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startNode(C) {
            C.startObject(13);
          }
          static addName(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addDocString(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static addDomain(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static addSinceVersion(C, i) {
            C.addFieldInt32(3, i, 0);
          }
          static addIndex(C, i) {
            C.addFieldInt32(4, i, 0);
          }
          static addOpType(C, i) {
            C.addFieldOffset(5, i, 0);
          }
          static addType(C, i) {
            C.addFieldInt32(6, i, 0);
          }
          static addExecutionProviderType(C, i) {
            C.addFieldOffset(7, i, 0);
          }
          static addInputs(C, i) {
            C.addFieldOffset(8, i, 0);
          }
          static createInputsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startInputsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addOutputs(C, i) {
            C.addFieldOffset(9, i, 0);
          }
          static createOutputsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startOutputsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addAttributes(C, i) {
            C.addFieldOffset(10, i, 0);
          }
          static createAttributesVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startAttributesVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addInputArgCounts(C, i) {
            C.addFieldOffset(11, i, 0);
          }
          static createInputArgCountsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addInt32(i[U]);
            return C.endVector();
          }
          static startInputArgCountsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addImplicitInputs(C, i) {
            C.addFieldOffset(12, i, 0);
          }
          static createImplicitInputsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startImplicitInputsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static endNode(C) {
            return C.endObject();
          }
          static createNode(C, i, U, M, I, o, N, y, S, K, L, b, P, a) {
            return Q.startNode(C), Q.addName(C, i), Q.addDocString(C, U), Q.addDomain(C, M), Q.addSinceVersion(C, I), Q.addIndex(C, o), Q.addOpType(C, N), Q.addType(C, y), Q.addExecutionProviderType(C, S), Q.addInputs(C, K), Q.addOutputs(C, L), Q.addAttributes(C, b), Q.addInputArgCounts(C, P), Q.addImplicitInputs(C, a), Q.endNode(C);
          }
        }
        E.Node = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsValueInfo(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsValueInfo(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          name(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          docString(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          type(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? (C || new A.experimental.fbs.TypeInfo()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          static startValueInfo(C) {
            C.startObject(3);
          }
          static addName(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addDocString(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static addType(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static endValueInfo(C) {
            return C.endObject();
          }
          static createValueInfo(C, i, U, M) {
            return Q.startValueInfo(C), Q.addName(C, i), Q.addDocString(C, U), Q.addType(C, M), Q.endValueInfo(C);
          }
        }
        E.ValueInfo = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsTypeInfo(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsTypeInfo(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          denotation(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          valueType() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.readUint8(this.bb_pos + C) : 0;
          }
          value(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? this.bb.__union(C, this.bb_pos + i) : null;
          }
          static startTypeInfo(C) {
            C.startObject(3);
          }
          static addDenotation(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addValueType(C, i) {
            C.addFieldInt8(1, i, 0);
          }
          static addValue(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static endTypeInfo(C) {
            return C.endObject();
          }
          static createTypeInfo(C, i, U, M) {
            return Q.startTypeInfo(C), Q.addDenotation(C, i), Q.addValueType(C, U), Q.addValue(C, M), Q.endTypeInfo(C);
          }
        }
        E.TypeInfo = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsOperatorSetId(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsOperatorSetId(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          domain(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          version() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.readInt64(this.bb_pos + C) : this.bb.createLong(0, 0);
          }
          static startOperatorSetId(C) {
            C.startObject(2);
          }
          static addDomain(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addVersion(C, i) {
            C.addFieldInt64(1, i, C.createLong(0, 0));
          }
          static endOperatorSetId(C) {
            return C.endObject();
          }
          static createOperatorSetId(C, i, U) {
            return Q.startOperatorSetId(C), Q.addDomain(C, i), Q.addVersion(C, U), Q.endOperatorSetId(C);
          }
        }
        E.OperatorSetId = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsTensor(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsTensor(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          name(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          docString(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          dims(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? this.bb.readInt64(this.bb.__vector(this.bb_pos + i) + C * 8) : this.bb.createLong(0, 0);
          }
          dimsLength() {
            let C = this.bb.__offset(this.bb_pos, 8);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          dataType() {
            let C = this.bb.__offset(this.bb_pos, 10);
            return C ? this.bb.readInt32(this.bb_pos + C) : 0;
          }
          rawData(C) {
            let i = this.bb.__offset(this.bb_pos, 12);
            return i ? this.bb.readUint8(this.bb.__vector(this.bb_pos + i) + C) : 0;
          }
          rawDataLength() {
            let C = this.bb.__offset(this.bb_pos, 12);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          rawDataArray() {
            let C = this.bb.__offset(this.bb_pos, 12);
            return C ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + C), this.bb.__vector_len(this.bb_pos + C)) : null;
          }
          stringData(C, i) {
            let U = this.bb.__offset(this.bb_pos, 14);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          stringDataLength() {
            let C = this.bb.__offset(this.bb_pos, 14);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startTensor(C) {
            C.startObject(6);
          }
          static addName(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addDocString(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static addDims(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static createDimsVector(C, i) {
            C.startVector(8, i.length, 8);
            for (let U = i.length - 1; U >= 0; U--) C.addInt64(i[U]);
            return C.endVector();
          }
          static startDimsVector(C, i) {
            C.startVector(8, i, 8);
          }
          static addDataType(C, i) {
            C.addFieldInt32(3, i, 0);
          }
          static addRawData(C, i) {
            C.addFieldOffset(4, i, 0);
          }
          static createRawDataVector(C, i) {
            C.startVector(1, i.length, 1);
            for (let U = i.length - 1; U >= 0; U--) C.addInt8(i[U]);
            return C.endVector();
          }
          static startRawDataVector(C, i) {
            C.startVector(1, i, 1);
          }
          static addStringData(C, i) {
            C.addFieldOffset(5, i, 0);
          }
          static createStringDataVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startStringDataVector(C, i) {
            C.startVector(4, i, 4);
          }
          static endTensor(C) {
            return C.endObject();
          }
          static createTensor(C, i, U, M, I, o, N) {
            return Q.startTensor(C), Q.addName(C, i), Q.addDocString(C, U), Q.addDims(C, M), Q.addDataType(C, I), Q.addRawData(C, o), Q.addStringData(C, N), Q.endTensor(C);
          }
        }
        E.Tensor = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsSparseTensor(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsSparseTensor(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          values(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? (C || new A.experimental.fbs.Tensor()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          indices(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? (C || new A.experimental.fbs.Tensor()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          dims(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? this.bb.readInt64(this.bb.__vector(this.bb_pos + i) + C * 8) : this.bb.createLong(0, 0);
          }
          dimsLength() {
            let C = this.bb.__offset(this.bb_pos, 8);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startSparseTensor(C) {
            C.startObject(3);
          }
          static addValues(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addIndices(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static addDims(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static createDimsVector(C, i) {
            C.startVector(8, i.length, 8);
            for (let U = i.length - 1; U >= 0; U--) C.addInt64(i[U]);
            return C.endVector();
          }
          static startDimsVector(C, i) {
            C.startVector(8, i, 8);
          }
          static endSparseTensor(C) {
            return C.endObject();
          }
          static createSparseTensor(C, i, U, M) {
            return Q.startSparseTensor(C), Q.addValues(C, i), Q.addIndices(C, U), Q.addDims(C, M), Q.endSparseTensor(C);
          }
        }
        E.SparseTensor = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsAttribute(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsAttribute(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          name(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          docString(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          type() {
            let C = this.bb.__offset(this.bb_pos, 8);
            return C ? this.bb.readInt32(this.bb_pos + C) : 0;
          }
          f() {
            let C = this.bb.__offset(this.bb_pos, 10);
            return C ? this.bb.readFloat32(this.bb_pos + C) : 0;
          }
          i() {
            let C = this.bb.__offset(this.bb_pos, 12);
            return C ? this.bb.readInt64(this.bb_pos + C) : this.bb.createLong(0, 0);
          }
          s(C) {
            let i = this.bb.__offset(this.bb_pos, 14);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          t(C) {
            let i = this.bb.__offset(this.bb_pos, 16);
            return i ? (C || new A.experimental.fbs.Tensor()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          g(C) {
            let i = this.bb.__offset(this.bb_pos, 18);
            return i ? (C || new A.experimental.fbs.Graph()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          floats(C) {
            let i = this.bb.__offset(this.bb_pos, 20);
            return i ? this.bb.readFloat32(this.bb.__vector(this.bb_pos + i) + C * 4) : 0;
          }
          floatsLength() {
            let C = this.bb.__offset(this.bb_pos, 20);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          floatsArray() {
            let C = this.bb.__offset(this.bb_pos, 20);
            return C ? new Float32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + C), this.bb.__vector_len(this.bb_pos + C)) : null;
          }
          ints(C) {
            let i = this.bb.__offset(this.bb_pos, 22);
            return i ? this.bb.readInt64(this.bb.__vector(this.bb_pos + i) + C * 8) : this.bb.createLong(0, 0);
          }
          intsLength() {
            let C = this.bb.__offset(this.bb_pos, 22);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          strings(C, i) {
            let U = this.bb.__offset(this.bb_pos, 24);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          stringsLength() {
            let C = this.bb.__offset(this.bb_pos, 24);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          tensors(C, i) {
            let U = this.bb.__offset(this.bb_pos, 26);
            return U ? (i || new A.experimental.fbs.Tensor()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          tensorsLength() {
            let C = this.bb.__offset(this.bb_pos, 26);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          graphs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 28);
            return U ? (i || new A.experimental.fbs.Graph()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          graphsLength() {
            let C = this.bb.__offset(this.bb_pos, 28);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startAttribute(C) {
            C.startObject(13);
          }
          static addName(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addDocString(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static addType(C, i) {
            C.addFieldInt32(2, i, 0);
          }
          static addF(C, i) {
            C.addFieldFloat32(3, i, 0);
          }
          static addI(C, i) {
            C.addFieldInt64(4, i, C.createLong(0, 0));
          }
          static addS(C, i) {
            C.addFieldOffset(5, i, 0);
          }
          static addT(C, i) {
            C.addFieldOffset(6, i, 0);
          }
          static addG(C, i) {
            C.addFieldOffset(7, i, 0);
          }
          static addFloats(C, i) {
            C.addFieldOffset(8, i, 0);
          }
          static createFloatsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addFloat32(i[U]);
            return C.endVector();
          }
          static startFloatsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addInts(C, i) {
            C.addFieldOffset(9, i, 0);
          }
          static createIntsVector(C, i) {
            C.startVector(8, i.length, 8);
            for (let U = i.length - 1; U >= 0; U--) C.addInt64(i[U]);
            return C.endVector();
          }
          static startIntsVector(C, i) {
            C.startVector(8, i, 8);
          }
          static addStrings(C, i) {
            C.addFieldOffset(10, i, 0);
          }
          static createStringsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startStringsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addTensors(C, i) {
            C.addFieldOffset(11, i, 0);
          }
          static createTensorsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startTensorsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addGraphs(C, i) {
            C.addFieldOffset(12, i, 0);
          }
          static createGraphsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startGraphsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static endAttribute(C) {
            return C.endObject();
          }
          static createAttribute(C, i, U, M, I, o, N, y, S, K, L, b, P, a) {
            return Q.startAttribute(C), Q.addName(C, i), Q.addDocString(C, U), Q.addType(C, M), Q.addF(C, I), Q.addI(C, o), Q.addS(C, N), Q.addT(C, y), Q.addG(C, S), Q.addFloats(C, K), Q.addInts(C, L), Q.addStrings(C, b), Q.addTensors(C, P), Q.addGraphs(C, a), Q.endAttribute(C);
          }
        }
        E.Attribute = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsGraph(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsGraph(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          initializers(C, i) {
            let U = this.bb.__offset(this.bb_pos, 4);
            return U ? (i || new A.experimental.fbs.Tensor()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          initializersLength() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          nodeArgs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 6);
            return U ? (i || new A.experimental.fbs.ValueInfo()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          nodeArgsLength() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          nodes(C, i) {
            let U = this.bb.__offset(this.bb_pos, 8);
            return U ? (i || new A.experimental.fbs.Node()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          nodesLength() {
            let C = this.bb.__offset(this.bb_pos, 8);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          maxNodeIndex() {
            let C = this.bb.__offset(this.bb_pos, 10);
            return C ? this.bb.readUint32(this.bb_pos + C) : 0;
          }
          nodeEdges(C, i) {
            let U = this.bb.__offset(this.bb_pos, 12);
            return U ? (i || new A.experimental.fbs.NodeEdge()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          nodeEdgesLength() {
            let C = this.bb.__offset(this.bb_pos, 12);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          inputs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 14);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          inputsLength() {
            let C = this.bb.__offset(this.bb_pos, 14);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          outputs(C, i) {
            let U = this.bb.__offset(this.bb_pos, 16);
            return U ? this.bb.__string(this.bb.__vector(this.bb_pos + U) + C * 4, i) : null;
          }
          outputsLength() {
            let C = this.bb.__offset(this.bb_pos, 16);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          sparseInitializers(C, i) {
            let U = this.bb.__offset(this.bb_pos, 18);
            return U ? (i || new A.experimental.fbs.SparseTensor()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          sparseInitializersLength() {
            let C = this.bb.__offset(this.bb_pos, 18);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startGraph(C) {
            C.startObject(8);
          }
          static addInitializers(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static createInitializersVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startInitializersVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addNodeArgs(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static createNodeArgsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startNodeArgsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addNodes(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static createNodesVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startNodesVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addMaxNodeIndex(C, i) {
            C.addFieldInt32(3, i, 0);
          }
          static addNodeEdges(C, i) {
            C.addFieldOffset(4, i, 0);
          }
          static createNodeEdgesVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startNodeEdgesVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addInputs(C, i) {
            C.addFieldOffset(5, i, 0);
          }
          static createInputsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startInputsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addOutputs(C, i) {
            C.addFieldOffset(6, i, 0);
          }
          static createOutputsVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startOutputsVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addSparseInitializers(C, i) {
            C.addFieldOffset(7, i, 0);
          }
          static createSparseInitializersVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startSparseInitializersVector(C, i) {
            C.startVector(4, i, 4);
          }
          static endGraph(C) {
            return C.endObject();
          }
          static createGraph(C, i, U, M, I, o, N, y, S) {
            return Q.startGraph(C), Q.addInitializers(C, i), Q.addNodeArgs(C, U), Q.addNodes(C, M), Q.addMaxNodeIndex(C, I), Q.addNodeEdges(C, o), Q.addInputs(C, N), Q.addOutputs(C, y), Q.addSparseInitializers(C, S), Q.endGraph(C);
          }
        }
        E.Graph = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsModel(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsModel(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          irVersion() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.readInt64(this.bb_pos + C) : this.bb.createLong(0, 0);
          }
          opsetImport(C, i) {
            let U = this.bb.__offset(this.bb_pos, 6);
            return U ? (i || new A.experimental.fbs.OperatorSetId()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          opsetImportLength() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          producerName(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          producerVersion(C) {
            let i = this.bb.__offset(this.bb_pos, 10);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          domain(C) {
            let i = this.bb.__offset(this.bb_pos, 12);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          modelVersion() {
            let C = this.bb.__offset(this.bb_pos, 14);
            return C ? this.bb.readInt64(this.bb_pos + C) : this.bb.createLong(0, 0);
          }
          docString(C) {
            let i = this.bb.__offset(this.bb_pos, 16);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          graph(C) {
            let i = this.bb.__offset(this.bb_pos, 18);
            return i ? (C || new A.experimental.fbs.Graph()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          graphDocString(C) {
            let i = this.bb.__offset(this.bb_pos, 20);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          static startModel(C) {
            C.startObject(9);
          }
          static addIrVersion(C, i) {
            C.addFieldInt64(0, i, C.createLong(0, 0));
          }
          static addOpsetImport(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static createOpsetImportVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startOpsetImportVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addProducerName(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static addProducerVersion(C, i) {
            C.addFieldOffset(3, i, 0);
          }
          static addDomain(C, i) {
            C.addFieldOffset(4, i, 0);
          }
          static addModelVersion(C, i) {
            C.addFieldInt64(5, i, C.createLong(0, 0));
          }
          static addDocString(C, i) {
            C.addFieldOffset(6, i, 0);
          }
          static addGraph(C, i) {
            C.addFieldOffset(7, i, 0);
          }
          static addGraphDocString(C, i) {
            C.addFieldOffset(8, i, 0);
          }
          static endModel(C) {
            return C.endObject();
          }
          static createModel(C, i, U, M, I, o, N, y, S, K) {
            return Q.startModel(C), Q.addIrVersion(C, i), Q.addOpsetImport(C, U), Q.addProducerName(C, M), Q.addProducerVersion(C, I), Q.addDomain(C, o), Q.addModelVersion(C, N), Q.addDocString(C, y), Q.addGraph(C, S), Q.addGraphDocString(C, K), Q.endModel(C);
          }
        }
        E.Model = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsKernelCreateInfos(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsKernelCreateInfos(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          nodeIndices(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.readUint32(this.bb.__vector(this.bb_pos + i) + C * 4) : 0;
          }
          nodeIndicesLength() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          nodeIndicesArray() {
            let C = this.bb.__offset(this.bb_pos, 4);
            return C ? new Uint32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + C), this.bb.__vector_len(this.bb_pos + C)) : null;
          }
          kernelDefHashes(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? this.bb.readUint64(this.bb.__vector(this.bb_pos + i) + C * 8) : this.bb.createLong(0, 0);
          }
          kernelDefHashesLength() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startKernelCreateInfos(C) {
            C.startObject(2);
          }
          static addNodeIndices(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static createNodeIndicesVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addInt32(i[U]);
            return C.endVector();
          }
          static startNodeIndicesVector(C, i) {
            C.startVector(4, i, 4);
          }
          static addKernelDefHashes(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static createKernelDefHashesVector(C, i) {
            C.startVector(8, i.length, 8);
            for (let U = i.length - 1; U >= 0; U--) C.addInt64(i[U]);
            return C.endVector();
          }
          static startKernelDefHashesVector(C, i) {
            C.startVector(8, i, 8);
          }
          static endKernelCreateInfos(C) {
            return C.endObject();
          }
          static createKernelCreateInfos(C, i, U) {
            return Q.startKernelCreateInfos(C), Q.addNodeIndices(C, i), Q.addKernelDefHashes(C, U), Q.endKernelCreateInfos(C);
          }
        }
        E.KernelCreateInfos = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsSubGraphSessionState(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsSubGraphSessionState(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          graphId(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          sessionState(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? (C || new A.experimental.fbs.SessionState()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          static startSubGraphSessionState(C) {
            C.startObject(2);
          }
          static addGraphId(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addSessionState(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static endSubGraphSessionState(C) {
            let i = C.endObject();
            return C.requiredField(i, 4), i;
          }
          static createSubGraphSessionState(C, i, U) {
            return Q.startSubGraphSessionState(C), Q.addGraphId(C, i), Q.addSessionState(C, U), Q.endSubGraphSessionState(C);
          }
        }
        E.SubGraphSessionState = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsSessionState(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsSessionState(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          kernels(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? (C || new A.experimental.fbs.KernelCreateInfos()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          subGraphSessionStates(C, i) {
            let U = this.bb.__offset(this.bb_pos, 6);
            return U ? (i || new A.experimental.fbs.SubGraphSessionState()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + U) + C * 4), this.bb) : null;
          }
          subGraphSessionStatesLength() {
            let C = this.bb.__offset(this.bb_pos, 6);
            return C ? this.bb.__vector_len(this.bb_pos + C) : 0;
          }
          static startSessionState(C) {
            C.startObject(2);
          }
          static addKernels(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addSubGraphSessionStates(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static createSubGraphSessionStatesVector(C, i) {
            C.startVector(4, i.length, 4);
            for (let U = i.length - 1; U >= 0; U--) C.addOffset(i[U]);
            return C.endVector();
          }
          static startSubGraphSessionStatesVector(C, i) {
            C.startVector(4, i, 4);
          }
          static endSessionState(C) {
            return C.endObject();
          }
          static createSessionState(C, i, U) {
            return Q.startSessionState(C), Q.addKernels(C, i), Q.addSubGraphSessionStates(C, U), Q.endSessionState(C);
          }
        }
        E.SessionState = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {}), ((A) => {
    ((g) => {
      ((E) => {
        class Q {
          constructor() {
            this.bb = null, this.bb_pos = 0;
          }
          __init(C, i) {
            return this.bb_pos = C, this.bb = i, this;
          }
          static getRootAsInferenceSession(C, i) {
            return (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static getSizePrefixedRootAsInferenceSession(C, i) {
            return C.setPosition(C.position() + w.SIZE_PREFIX_LENGTH), (i || new Q()).__init(C.readInt32(C.position()) + C.position(), C);
          }
          static bufferHasIdentifier(C) {
            return C.__has_identifier("ORTM");
          }
          ortVersion(C) {
            let i = this.bb.__offset(this.bb_pos, 4);
            return i ? this.bb.__string(this.bb_pos + i, C) : null;
          }
          model(C) {
            let i = this.bb.__offset(this.bb_pos, 6);
            return i ? (C || new A.experimental.fbs.Model()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          sessionState(C) {
            let i = this.bb.__offset(this.bb_pos, 8);
            return i ? (C || new A.experimental.fbs.SessionState()).__init(this.bb.__indirect(this.bb_pos + i), this.bb) : null;
          }
          static startInferenceSession(C) {
            C.startObject(3);
          }
          static addOrtVersion(C, i) {
            C.addFieldOffset(0, i, 0);
          }
          static addModel(C, i) {
            C.addFieldOffset(1, i, 0);
          }
          static addSessionState(C, i) {
            C.addFieldOffset(2, i, 0);
          }
          static endInferenceSession(C) {
            return C.endObject();
          }
          static finishInferenceSessionBuffer(C, i) {
            C.finish(i, "ORTM");
          }
          static finishSizePrefixedInferenceSessionBuffer(C, i) {
            C.finish(i, "ORTM", !0);
          }
          static createInferenceSession(C, i, U, M) {
            return Q.startInferenceSession(C), Q.addOrtVersion(C, i), Q.addModel(C, U), Q.addSessionState(C, M), Q.endInferenceSession(C);
          }
        }
        E.InferenceSession = Q;
      })(g.fbs ||= {});
    })(A.experimental ||= {});
  })(F ||= {});
}), js = mt((A, g) => {
  g.exports = E;
  function E(Q, R) {
    for (var C = new Array(arguments.length - 1), i = 0, U = 2, M = !0; U < arguments.length; ) C[i++] = arguments[U++];
    return new Promise(function(I, o) {
      C[i] = function(N) {
        if (M) if (M = !1, N) o(N);
        else {
          for (var y = new Array(arguments.length - 1), S = 0; S < y.length; ) y[S++] = arguments[S];
          I.apply(null, y);
        }
      };
      try {
        Q.apply(R || null, C);
      } catch (N) {
        M && (M = !1, o(N));
      }
    });
  }
}), Ys = mt((A) => {
  var g = A;
  g.length = function(i) {
    var U = i.length;
    if (!U) return 0;
    for (var M = 0; --U % 4 > 1 && i.charAt(U) === "="; ) ++M;
    return Math.ceil(i.length * 3) / 4 - M;
  };
  var E = new Array(64), Q = new Array(123);
  for (R = 0; R < 64; ) Q[E[R] = R < 26 ? R + 65 : R < 52 ? R + 71 : R < 62 ? R - 4 : R - 59 | 43] = R++;
  var R;
  g.encode = function(i, U, M) {
    for (var I = null, o = [], N = 0, y = 0, S; U < M; ) {
      var K = i[U++];
      switch (y) {
        case 0:
          o[N++] = E[K >> 2], S = (K & 3) << 4, y = 1;
          break;
        case 1:
          o[N++] = E[S | K >> 4], S = (K & 15) << 2, y = 2;
          break;
        case 2:
          o[N++] = E[S | K >> 6], o[N++] = E[K & 63], y = 0;
          break;
      }
      N > 8191 && ((I || (I = [])).push(String.fromCharCode.apply(String, o)), N = 0);
    }
    return y && (o[N++] = E[S], o[N++] = 61, y === 1 && (o[N++] = 61)), I ? (N && I.push(String.fromCharCode.apply(String, o.slice(0, N))), I.join("")) : String.fromCharCode.apply(String, o.slice(0, N));
  };
  var C = "invalid encoding";
  g.decode = function(i, U, M) {
    for (var I = M, o = 0, N, y = 0; y < i.length; ) {
      var S = i.charCodeAt(y++);
      if (S === 61 && o > 1) break;
      if ((S = Q[S]) === void 0) throw Error(C);
      switch (o) {
        case 0:
          N = S, o = 1;
          break;
        case 1:
          U[M++] = N << 2 | (S & 48) >> 4, N = S, o = 2;
          break;
        case 2:
          U[M++] = (N & 15) << 4 | (S & 60) >> 2, N = S, o = 3;
          break;
        case 3:
          U[M++] = (N & 3) << 6 | S, o = 0;
          break;
      }
    }
    if (o === 1) throw Error(C);
    return M - I;
  }, g.test = function(i) {
    return /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(i);
  };
}), Qs = mt((A, g) => {
  g.exports = E;
  function E() {
    this._listeners = {};
  }
  E.prototype.on = function(Q, R, C) {
    return (this._listeners[Q] || (this._listeners[Q] = [])).push({ fn: R, ctx: C || this }), this;
  }, E.prototype.off = function(Q, R) {
    if (Q === void 0) this._listeners = {};
    else if (R === void 0) this._listeners[Q] = [];
    else for (var C = this._listeners[Q], i = 0; i < C.length; ) C[i].fn === R ? C.splice(i, 1) : ++i;
    return this;
  }, E.prototype.emit = function(Q) {
    var R = this._listeners[Q];
    if (R) {
      for (var C = [], i = 1; i < arguments.length; ) C.push(arguments[i++]);
      for (i = 0; i < R.length; ) R[i].fn.apply(R[i++].ctx, C);
    }
    return this;
  };
}), au = mt((A, g) => {
  g.exports = E(E);
  function E(U) {
    return typeof Float32Array < "u" ? function() {
      var M = new Float32Array([-0]), I = new Uint8Array(M.buffer), o = I[3] === 128;
      function N(L, b, P) {
        M[0] = L, b[P] = I[0], b[P + 1] = I[1], b[P + 2] = I[2], b[P + 3] = I[3];
      }
      function y(L, b, P) {
        M[0] = L, b[P] = I[3], b[P + 1] = I[2], b[P + 2] = I[1], b[P + 3] = I[0];
      }
      U.writeFloatLE = o ? N : y, U.writeFloatBE = o ? y : N;
      function S(L, b) {
        return I[0] = L[b], I[1] = L[b + 1], I[2] = L[b + 2], I[3] = L[b + 3], M[0];
      }
      function K(L, b) {
        return I[3] = L[b], I[2] = L[b + 1], I[1] = L[b + 2], I[0] = L[b + 3], M[0];
      }
      U.readFloatLE = o ? S : K, U.readFloatBE = o ? K : S;
    }() : function() {
      function M(o, N, y, S) {
        var K = N < 0 ? 1 : 0;
        if (K && (N = -N), N === 0) o(1 / N > 0 ? 0 : 2147483648, y, S);
        else if (isNaN(N)) o(2143289344, y, S);
        else if (N > 34028234663852886e22) o((K << 31 | 2139095040) >>> 0, y, S);
        else if (N < 11754943508222875e-54) o((K << 31 | Math.round(N / 1401298464324817e-60)) >>> 0, y, S);
        else {
          var L = Math.floor(Math.log(N) / Math.LN2), b = Math.round(N * Math.pow(2, -L) * 8388608) & 8388607;
          o((K << 31 | L + 127 << 23 | b) >>> 0, y, S);
        }
      }
      U.writeFloatLE = M.bind(null, Q), U.writeFloatBE = M.bind(null, R);
      function I(o, N, y) {
        var S = o(N, y), K = (S >> 31) * 2 + 1, L = S >>> 23 & 255, b = S & 8388607;
        return L === 255 ? b ? NaN : K * (1 / 0) : L === 0 ? K * 1401298464324817e-60 * b : K * Math.pow(2, L - 150) * (b + 8388608);
      }
      U.readFloatLE = I.bind(null, C), U.readFloatBE = I.bind(null, i);
    }(), typeof Float64Array < "u" ? function() {
      var M = new Float64Array([-0]), I = new Uint8Array(M.buffer), o = I[7] === 128;
      function N(L, b, P) {
        M[0] = L, b[P] = I[0], b[P + 1] = I[1], b[P + 2] = I[2], b[P + 3] = I[3], b[P + 4] = I[4], b[P + 5] = I[5], b[P + 6] = I[6], b[P + 7] = I[7];
      }
      function y(L, b, P) {
        M[0] = L, b[P] = I[7], b[P + 1] = I[6], b[P + 2] = I[5], b[P + 3] = I[4], b[P + 4] = I[3], b[P + 5] = I[2], b[P + 6] = I[1], b[P + 7] = I[0];
      }
      U.writeDoubleLE = o ? N : y, U.writeDoubleBE = o ? y : N;
      function S(L, b) {
        return I[0] = L[b], I[1] = L[b + 1], I[2] = L[b + 2], I[3] = L[b + 3], I[4] = L[b + 4], I[5] = L[b + 5], I[6] = L[b + 6], I[7] = L[b + 7], M[0];
      }
      function K(L, b) {
        return I[7] = L[b], I[6] = L[b + 1], I[5] = L[b + 2], I[4] = L[b + 3], I[3] = L[b + 4], I[2] = L[b + 5], I[1] = L[b + 6], I[0] = L[b + 7], M[0];
      }
      U.readDoubleLE = o ? S : K, U.readDoubleBE = o ? K : S;
    }() : function() {
      function M(o, N, y, S, K, L) {
        var b = S < 0 ? 1 : 0;
        if (b && (S = -S), S === 0) o(0, K, L + N), o(1 / S > 0 ? 0 : 2147483648, K, L + y);
        else if (isNaN(S)) o(0, K, L + N), o(2146959360, K, L + y);
        else if (S > 17976931348623157e292) o(0, K, L + N), o((b << 31 | 2146435072) >>> 0, K, L + y);
        else {
          var P;
          if (S < 22250738585072014e-324) P = S / 5e-324, o(P >>> 0, K, L + N), o((b << 31 | P / 4294967296) >>> 0, K, L + y);
          else {
            var a = Math.floor(Math.log(S) / Math.LN2);
            a === 1024 && (a = 1023), P = S * Math.pow(2, -a), o(P * 4503599627370496 >>> 0, K, L + N), o((b << 31 | a + 1023 << 20 | P * 1048576 & 1048575) >>> 0, K, L + y);
          }
        }
      }
      U.writeDoubleLE = M.bind(null, Q, 0, 4), U.writeDoubleBE = M.bind(null, R, 4, 0);
      function I(o, N, y, S, K) {
        var L = o(S, K + N), b = o(S, K + y), P = (b >> 31) * 2 + 1, a = b >>> 20 & 2047, x = 4294967296 * (b & 1048575) + L;
        return a === 2047 ? x ? NaN : P * (1 / 0) : a === 0 ? P * 5e-324 * x : P * Math.pow(2, a - 1075) * (x + 4503599627370496);
      }
      U.readDoubleLE = I.bind(null, C, 0, 4), U.readDoubleBE = I.bind(null, i, 4, 0);
    }(), U;
  }
  function Q(U, M, I) {
    M[I] = U & 255, M[I + 1] = U >>> 8 & 255, M[I + 2] = U >>> 16 & 255, M[I + 3] = U >>> 24;
  }
  function R(U, M, I) {
    M[I] = U >>> 24, M[I + 1] = U >>> 16 & 255, M[I + 2] = U >>> 8 & 255, M[I + 3] = U & 255;
  }
  function C(U, M) {
    return (U[M] | U[M + 1] << 8 | U[M + 2] << 16 | U[M + 3] << 24) >>> 0;
  }
  function i(U, M) {
    return (U[M] << 24 | U[M + 1] << 16 | U[M + 2] << 8 | U[M + 3]) >>> 0;
  }
}), su = mt((exports, module) => {
  module.exports = inquire;
  function inquire(moduleName) {
    try {
      var mod = eval("quire".replace(/^/, "re"))(moduleName);
      if (mod && (mod.length || Object.keys(mod).length)) return mod;
    } catch (A) {
    }
    return null;
  }
}), lu = mt((A) => {
  var g = A;
  g.length = function(E) {
    for (var Q = 0, R = 0, C = 0; C < E.length; ++C) R = E.charCodeAt(C), R < 128 ? Q += 1 : R < 2048 ? Q += 2 : (R & 64512) === 55296 && (E.charCodeAt(C + 1) & 64512) === 56320 ? (++C, Q += 4) : Q += 3;
    return Q;
  }, g.read = function(E, Q, R) {
    var C = R - Q;
    if (C < 1) return "";
    for (var i = null, U = [], M = 0, I; Q < R; ) I = E[Q++], I < 128 ? U[M++] = I : I > 191 && I < 224 ? U[M++] = (I & 31) << 6 | E[Q++] & 63 : I > 239 && I < 365 ? (I = ((I & 7) << 18 | (E[Q++] & 63) << 12 | (E[Q++] & 63) << 6 | E[Q++] & 63) - 65536, U[M++] = 55296 + (I >> 10), U[M++] = 56320 + (I & 1023)) : U[M++] = (I & 15) << 12 | (E[Q++] & 63) << 6 | E[Q++] & 63, M > 8191 && ((i || (i = [])).push(String.fromCharCode.apply(String, U)), M = 0);
    return i ? (M && i.push(String.fromCharCode.apply(String, U.slice(0, M))), i.join("")) : String.fromCharCode.apply(String, U.slice(0, M));
  }, g.write = function(E, Q, R) {
    for (var C = R, i, U, M = 0; M < E.length; ++M) i = E.charCodeAt(M), i < 128 ? Q[R++] = i : i < 2048 ? (Q[R++] = i >> 6 | 192, Q[R++] = i & 63 | 128) : (i & 64512) === 55296 && ((U = E.charCodeAt(M + 1)) & 64512) === 56320 ? (i = 65536 + ((i & 1023) << 10) + (U & 1023), ++M, Q[R++] = i >> 18 | 240, Q[R++] = i >> 12 & 63 | 128, Q[R++] = i >> 6 & 63 | 128, Q[R++] = i & 63 | 128) : (Q[R++] = i >> 12 | 224, Q[R++] = i >> 6 & 63 | 128, Q[R++] = i & 63 | 128);
    return R - C;
  };
}), cu = mt((A, g) => {
  g.exports = E;
  function E(Q, R, C) {
    var i = C || 8192, U = i >>> 1, M = null, I = i;
    return function(o) {
      if (o < 1 || o > U) return Q(o);
      I + o > i && (M = Q(i), I = 0);
      var N = R.call(M, I, I += o);
      return I & 7 && (I = (I | 7) + 1), N;
    };
  }
}), du = mt((A, g) => {
  g.exports = Q;
  var E = Se();
  function Q(U, M) {
    this.lo = U >>> 0, this.hi = M >>> 0;
  }
  var R = Q.zero = new Q(0, 0);
  R.toNumber = function() {
    return 0;
  }, R.zzEncode = R.zzDecode = function() {
    return this;
  }, R.length = function() {
    return 1;
  };
  var C = Q.zeroHash = "\0\0\0\0\0\0\0\0";
  Q.fromNumber = function(U) {
    if (U === 0) return R;
    var M = U < 0;
    M && (U = -U);
    var I = U >>> 0, o = (U - I) / 4294967296 >>> 0;
    return M && (o = ~o >>> 0, I = ~I >>> 0, ++I > 4294967295 && (I = 0, ++o > 4294967295 && (o = 0))), new Q(I, o);
  }, Q.from = function(U) {
    if (typeof U == "number") return Q.fromNumber(U);
    if (E.isString(U)) if (E.Long) U = E.Long.fromString(U);
    else return Q.fromNumber(parseInt(U, 10));
    return U.low || U.high ? new Q(U.low >>> 0, U.high >>> 0) : R;
  }, Q.prototype.toNumber = function(U) {
    if (!U && this.hi >>> 31) {
      var M = ~this.lo + 1 >>> 0, I = ~this.hi >>> 0;
      return M || (I = I + 1 >>> 0), -(M + I * 4294967296);
    }
    return this.lo + this.hi * 4294967296;
  }, Q.prototype.toLong = function(U) {
    return E.Long ? new E.Long(this.lo | 0, this.hi | 0, !!U) : { low: this.lo | 0, high: this.hi | 0, unsigned: !!U };
  };
  var i = String.prototype.charCodeAt;
  Q.fromHash = function(U) {
    return U === C ? R : new Q((i.call(U, 0) | i.call(U, 1) << 8 | i.call(U, 2) << 16 | i.call(U, 3) << 24) >>> 0, (i.call(U, 4) | i.call(U, 5) << 8 | i.call(U, 6) << 16 | i.call(U, 7) << 24) >>> 0);
  }, Q.prototype.toHash = function() {
    return String.fromCharCode(this.lo & 255, this.lo >>> 8 & 255, this.lo >>> 16 & 255, this.lo >>> 24, this.hi & 255, this.hi >>> 8 & 255, this.hi >>> 16 & 255, this.hi >>> 24);
  }, Q.prototype.zzEncode = function() {
    var U = this.hi >> 31;
    return this.hi = ((this.hi << 1 | this.lo >>> 31) ^ U) >>> 0, this.lo = (this.lo << 1 ^ U) >>> 0, this;
  }, Q.prototype.zzDecode = function() {
    var U = -(this.lo & 1);
    return this.lo = ((this.lo >>> 1 | this.hi << 31) ^ U) >>> 0, this.hi = (this.hi >>> 1 ^ U) >>> 0, this;
  }, Q.prototype.length = function() {
    var U = this.lo, M = (this.lo >>> 28 | this.hi << 4) >>> 0, I = this.hi >>> 24;
    return I === 0 ? M === 0 ? U < 16384 ? U < 128 ? 1 : 2 : U < 2097152 ? 3 : 4 : M < 16384 ? M < 128 ? 5 : 6 : M < 2097152 ? 7 : 8 : I < 128 ? 9 : 10;
  };
}), Se = mt((A) => {
  var g = A;
  g.asPromise = js(), g.base64 = Ys(), g.EventEmitter = Qs(), g.float = au(), g.inquire = su(), g.utf8 = lu(), g.pool = cu(), g.LongBits = du(), g.isNode = !!(typeof global < "u" && global && global.process && global.process.versions && global.process.versions.node), g.global = g.isNode && global || typeof window < "u" && window || typeof self < "u" && self || A, g.emptyArray = Object.freeze ? Object.freeze([]) : [], g.emptyObject = Object.freeze ? Object.freeze({}) : {}, g.isInteger = Number.isInteger || function(R) {
    return typeof R == "number" && isFinite(R) && Math.floor(R) === R;
  }, g.isString = function(R) {
    return typeof R == "string" || R instanceof String;
  }, g.isObject = function(R) {
    return R && typeof R == "object";
  }, g.isset = g.isSet = function(R, C) {
    var i = R[C];
    return i != null && R.hasOwnProperty(C) ? typeof i != "object" || (Array.isArray(i) ? i.length : Object.keys(i).length) > 0 : !1;
  }, g.Buffer = function() {
    try {
      var R = g.inquire("buffer").Buffer;
      return R.prototype.utf8Write ? R : null;
    } catch {
      return null;
    }
  }(), g._Buffer_from = null, g._Buffer_allocUnsafe = null, g.newBuffer = function(R) {
    return typeof R == "number" ? g.Buffer ? g._Buffer_allocUnsafe(R) : new g.Array(R) : g.Buffer ? g._Buffer_from(R) : typeof Uint8Array > "u" ? R : new Uint8Array(R);
  }, g.Array = typeof Uint8Array < "u" ? Uint8Array : Array, g.Long = g.global.dcodeIO && g.global.dcodeIO.Long || g.global.Long || g.inquire("long"), g.key2Re = /^true|false|0|1$/, g.key32Re = /^-?(?:0|[1-9][0-9]*)$/, g.key64Re = /^(?:[\\x00-\\xff]{8}|-?(?:0|[1-9][0-9]*))$/, g.longToHash = function(R) {
    return R ? g.LongBits.from(R).toHash() : g.LongBits.zeroHash;
  }, g.longFromHash = function(R, C) {
    var i = g.LongBits.fromHash(R);
    return g.Long ? g.Long.fromBits(i.lo, i.hi, C) : i.toNumber(!!C);
  };
  function E(R, C, i) {
    for (var U = Object.keys(C), M = 0; M < U.length; ++M) (R[U[M]] === void 0 || !i) && (R[U[M]] = C[U[M]]);
    return R;
  }
  g.merge = E, g.lcFirst = function(R) {
    return R.charAt(0).toLowerCase() + R.substring(1);
  };
  function Q(R) {
    function C(i, U) {
      if (!(this instanceof C)) return new C(i, U);
      Object.defineProperty(this, "message", { get: function() {
        return i;
      } }), Error.captureStackTrace ? Error.captureStackTrace(this, C) : Object.defineProperty(this, "stack", { value: new Error().stack || "" }), U && E(this, U);
    }
    return C.prototype = Object.create(Error.prototype, { constructor: { value: C, writable: !0, enumerable: !1, configurable: !0 }, name: { get: function() {
      return R;
    }, set: void 0, enumerable: !1, configurable: !0 }, toString: { value: function() {
      return this.name + ": " + this.message;
    }, writable: !0, enumerable: !1, configurable: !0 } }), C;
  }
  g.newError = Q, g.ProtocolError = Q("ProtocolError"), g.oneOfGetter = function(R) {
    for (var C = {}, i = 0; i < R.length; ++i) C[R[i]] = 1;
    return function() {
      for (var U = Object.keys(this), M = U.length - 1; M > -1; --M) if (C[U[M]] === 1 && this[U[M]] !== void 0 && this[U[M]] !== null) return U[M];
    };
  }, g.oneOfSetter = function(R) {
    return function(C) {
      for (var i = 0; i < R.length; ++i) R[i] !== C && delete this[R[i]];
    };
  }, g.toJSONOptions = { longs: String, enums: String, bytes: String, json: !0 }, g._configure = function() {
    var R = g.Buffer;
    if (!R) {
      g._Buffer_from = g._Buffer_allocUnsafe = null;
      return;
    }
    g._Buffer_from = R.from !== Uint8Array.from && R.from || function(C, i) {
      return new R(C, i);
    }, g._Buffer_allocUnsafe = R.allocUnsafe || function(C) {
      return new R(C);
    };
  };
}), ei = mt((A, g) => {
  g.exports = o;
  var E = Se(), Q, R = E.LongBits, C = E.base64, i = E.utf8;
  function U(a, x, p) {
    this.fn = a, this.len = x, this.next = void 0, this.val = p;
  }
  function M() {
  }
  function I(a) {
    this.head = a.head, this.tail = a.tail, this.len = a.len, this.next = a.states;
  }
  function o() {
    this.len = 0, this.head = new U(M, 0, 0), this.tail = this.head, this.states = null;
  }
  var N = function() {
    return E.Buffer ? function() {
      return (o.create = function() {
        return new Q();
      })();
    } : function() {
      return new o();
    };
  };
  o.create = N(), o.alloc = function(a) {
    return new E.Array(a);
  }, E.Array !== Array && (o.alloc = E.pool(o.alloc, E.Array.prototype.subarray)), o.prototype._push = function(a, x, p) {
    return this.tail = this.tail.next = new U(a, x, p), this.len += x, this;
  };
  function y(a, x, p) {
    x[p] = a & 255;
  }
  function S(a, x, p) {
    for (; a > 127; ) x[p++] = a & 127 | 128, a >>>= 7;
    x[p] = a;
  }
  function K(a, x) {
    this.len = a, this.next = void 0, this.val = x;
  }
  K.prototype = Object.create(U.prototype), K.prototype.fn = S, o.prototype.uint32 = function(a) {
    return this.len += (this.tail = this.tail.next = new K((a = a >>> 0) < 128 ? 1 : a < 16384 ? 2 : a < 2097152 ? 3 : a < 268435456 ? 4 : 5, a)).len, this;
  }, o.prototype.int32 = function(a) {
    return a < 0 ? this._push(L, 10, R.fromNumber(a)) : this.uint32(a);
  }, o.prototype.sint32 = function(a) {
    return this.uint32((a << 1 ^ a >> 31) >>> 0);
  };
  function L(a, x, p) {
    for (; a.hi; ) x[p++] = a.lo & 127 | 128, a.lo = (a.lo >>> 7 | a.hi << 25) >>> 0, a.hi >>>= 7;
    for (; a.lo > 127; ) x[p++] = a.lo & 127 | 128, a.lo = a.lo >>> 7;
    x[p++] = a.lo;
  }
  o.prototype.uint64 = function(a) {
    var x = R.from(a);
    return this._push(L, x.length(), x);
  }, o.prototype.int64 = o.prototype.uint64, o.prototype.sint64 = function(a) {
    var x = R.from(a).zzEncode();
    return this._push(L, x.length(), x);
  }, o.prototype.bool = function(a) {
    return this._push(y, 1, a ? 1 : 0);
  };
  function b(a, x, p) {
    x[p] = a & 255, x[p + 1] = a >>> 8 & 255, x[p + 2] = a >>> 16 & 255, x[p + 3] = a >>> 24;
  }
  o.prototype.fixed32 = function(a) {
    return this._push(b, 4, a >>> 0);
  }, o.prototype.sfixed32 = o.prototype.fixed32, o.prototype.fixed64 = function(a) {
    var x = R.from(a);
    return this._push(b, 4, x.lo)._push(b, 4, x.hi);
  }, o.prototype.sfixed64 = o.prototype.fixed64, o.prototype.float = function(a) {
    return this._push(E.float.writeFloatLE, 4, a);
  }, o.prototype.double = function(a) {
    return this._push(E.float.writeDoubleLE, 8, a);
  };
  var P = E.Array.prototype.set ? function(a, x, p) {
    x.set(a, p);
  } : function(a, x, p) {
    for (var l = 0; l < a.length; ++l) x[p + l] = a[l];
  };
  o.prototype.bytes = function(a) {
    var x = a.length >>> 0;
    if (!x) return this._push(y, 1, 0);
    if (E.isString(a)) {
      var p = o.alloc(x = C.length(a));
      C.decode(a, p, 0), a = p;
    }
    return this.uint32(x)._push(P, x, a);
  }, o.prototype.string = function(a) {
    var x = i.length(a);
    return x ? this.uint32(x)._push(i.write, x, a) : this._push(y, 1, 0);
  }, o.prototype.fork = function() {
    return this.states = new I(this), this.head = this.tail = new U(M, 0, 0), this.len = 0, this;
  }, o.prototype.reset = function() {
    return this.states ? (this.head = this.states.head, this.tail = this.states.tail, this.len = this.states.len, this.states = this.states.next) : (this.head = this.tail = new U(M, 0, 0), this.len = 0), this;
  }, o.prototype.ldelim = function() {
    var a = this.head, x = this.tail, p = this.len;
    return this.reset().uint32(p), p && (this.tail.next = a.next, this.tail = x, this.len += p), this;
  }, o.prototype.finish = function() {
    for (var a = this.head.next, x = this.constructor.alloc(this.len), p = 0; a; ) a.fn(a.val, x, p), p += a.len, a = a.next;
    return x;
  }, o._configure = function(a) {
    Q = a, o.create = N(), Q._configure();
  };
}), vu = mt((A, g) => {
  g.exports = R;
  var E = ei();
  (R.prototype = Object.create(E.prototype)).constructor = R;
  var Q = Se();
  function R() {
    E.call(this);
  }
  R._configure = function() {
    R.alloc = Q._Buffer_allocUnsafe, R.writeBytesBuffer = Q.Buffer && Q.Buffer.prototype instanceof Uint8Array && Q.Buffer.prototype.set.name === "set" ? function(i, U, M) {
      U.set(i, M);
    } : function(i, U, M) {
      if (i.copy) i.copy(U, M, 0, i.length);
      else for (var I = 0; I < i.length; ) U[M++] = i[I++];
    };
  }, R.prototype.bytes = function(i) {
    Q.isString(i) && (i = Q._Buffer_from(i, "base64"));
    var U = i.length >>> 0;
    return this.uint32(U), U && this._push(R.writeBytesBuffer, U, i), this;
  };
  function C(i, U, M) {
    i.length < 40 ? Q.utf8.write(i, U, M) : U.utf8Write ? U.utf8Write(i, M) : U.write(i, M);
  }
  R.prototype.string = function(i) {
    var U = Q.Buffer.byteLength(i);
    return this.uint32(U), U && this._push(C, U, i), this;
  }, R._configure();
}), oi = mt((A, g) => {
  g.exports = U;
  var E = Se(), Q, R = E.LongBits, C = E.utf8;
  function i(S, K) {
    return RangeError("index out of range: " + S.pos + " + " + (K || 1) + " > " + S.len);
  }
  function U(S) {
    this.buf = S, this.pos = 0, this.len = S.length;
  }
  var M = typeof Uint8Array < "u" ? function(S) {
    if (S instanceof Uint8Array || Array.isArray(S)) return new U(S);
    throw Error("illegal buffer");
  } : function(S) {
    if (Array.isArray(S)) return new U(S);
    throw Error("illegal buffer");
  }, I = function() {
    return E.Buffer ? function(S) {
      return (U.create = function(K) {
        return E.Buffer.isBuffer(K) ? new Q(K) : M(K);
      })(S);
    } : M;
  };
  U.create = I(), U.prototype._slice = E.Array.prototype.subarray || E.Array.prototype.slice, U.prototype.uint32 = /* @__PURE__ */ function() {
    var S = 4294967295;
    return function() {
      if (S = (this.buf[this.pos] & 127) >>> 0, this.buf[this.pos++] < 128 || (S = (S | (this.buf[this.pos] & 127) << 7) >>> 0, this.buf[this.pos++] < 128) || (S = (S | (this.buf[this.pos] & 127) << 14) >>> 0, this.buf[this.pos++] < 128) || (S = (S | (this.buf[this.pos] & 127) << 21) >>> 0, this.buf[this.pos++] < 128) || (S = (S | (this.buf[this.pos] & 15) << 28) >>> 0, this.buf[this.pos++] < 128)) return S;
      if ((this.pos += 5) > this.len) throw this.pos = this.len, i(this, 10);
      return S;
    };
  }(), U.prototype.int32 = function() {
    return this.uint32() | 0;
  }, U.prototype.sint32 = function() {
    var S = this.uint32();
    return S >>> 1 ^ -(S & 1) | 0;
  };
  function o() {
    var S = new R(0, 0), K = 0;
    if (this.len - this.pos > 4) {
      for (; K < 4; ++K) if (S.lo = (S.lo | (this.buf[this.pos] & 127) << K * 7) >>> 0, this.buf[this.pos++] < 128) return S;
      if (S.lo = (S.lo | (this.buf[this.pos] & 127) << 28) >>> 0, S.hi = (S.hi | (this.buf[this.pos] & 127) >> 4) >>> 0, this.buf[this.pos++] < 128) return S;
      K = 0;
    } else {
      for (; K < 3; ++K) {
        if (this.pos >= this.len) throw i(this);
        if (S.lo = (S.lo | (this.buf[this.pos] & 127) << K * 7) >>> 0, this.buf[this.pos++] < 128) return S;
      }
      return S.lo = (S.lo | (this.buf[this.pos++] & 127) << K * 7) >>> 0, S;
    }
    if (this.len - this.pos > 4) {
      for (; K < 5; ++K) if (S.hi = (S.hi | (this.buf[this.pos] & 127) << K * 7 + 3) >>> 0, this.buf[this.pos++] < 128) return S;
    } else for (; K < 5; ++K) {
      if (this.pos >= this.len) throw i(this);
      if (S.hi = (S.hi | (this.buf[this.pos] & 127) << K * 7 + 3) >>> 0, this.buf[this.pos++] < 128) return S;
    }
    throw Error("invalid varint encoding");
  }
  U.prototype.bool = function() {
    return this.uint32() !== 0;
  };
  function N(S, K) {
    return (S[K - 4] | S[K - 3] << 8 | S[K - 2] << 16 | S[K - 1] << 24) >>> 0;
  }
  U.prototype.fixed32 = function() {
    if (this.pos + 4 > this.len) throw i(this, 4);
    return N(this.buf, this.pos += 4);
  }, U.prototype.sfixed32 = function() {
    if (this.pos + 4 > this.len) throw i(this, 4);
    return N(this.buf, this.pos += 4) | 0;
  };
  function y() {
    if (this.pos + 8 > this.len) throw i(this, 8);
    return new R(N(this.buf, this.pos += 4), N(this.buf, this.pos += 4));
  }
  U.prototype.float = function() {
    if (this.pos + 4 > this.len) throw i(this, 4);
    var S = E.float.readFloatLE(this.buf, this.pos);
    return this.pos += 4, S;
  }, U.prototype.double = function() {
    if (this.pos + 8 > this.len) throw i(this, 4);
    var S = E.float.readDoubleLE(this.buf, this.pos);
    return this.pos += 8, S;
  }, U.prototype.bytes = function() {
    var S = this.uint32(), K = this.pos, L = this.pos + S;
    if (L > this.len) throw i(this, S);
    if (this.pos += S, Array.isArray(this.buf)) return this.buf.slice(K, L);
    if (K === L) {
      var b = E.Buffer;
      return b ? b.alloc(0) : new this.buf.constructor(0);
    }
    return this._slice.call(this.buf, K, L);
  }, U.prototype.string = function() {
    var S = this.bytes();
    return C.read(S, 0, S.length);
  }, U.prototype.skip = function(S) {
    if (typeof S == "number") {
      if (this.pos + S > this.len) throw i(this, S);
      this.pos += S;
    } else do
      if (this.pos >= this.len) throw i(this);
    while (this.buf[this.pos++] & 128);
    return this;
  }, U.prototype.skipType = function(S) {
    switch (S) {
      case 0:
        this.skip();
        break;
      case 1:
        this.skip(8);
        break;
      case 2:
        this.skip(this.uint32());
        break;
      case 3:
        for (; (S = this.uint32() & 7) !== 4; ) this.skipType(S);
        break;
      case 5:
        this.skip(4);
        break;
      default:
        throw Error("invalid wire type " + S + " at offset " + this.pos);
    }
    return this;
  }, U._configure = function(S) {
    Q = S, U.create = I(), Q._configure();
    var K = E.Long ? "toLong" : "toNumber";
    E.merge(U.prototype, { int64: function() {
      return o.call(this)[K](!1);
    }, uint64: function() {
      return o.call(this)[K](!0);
    }, sint64: function() {
      return o.call(this).zzDecode()[K](!1);
    }, fixed64: function() {
      return y.call(this)[K](!0);
    }, sfixed64: function() {
      return y.call(this)[K](!1);
    } });
  };
}), Lu = mt((A, g) => {
  g.exports = R;
  var E = oi();
  (R.prototype = Object.create(E.prototype)).constructor = R;
  var Q = Se();
  function R(C) {
    E.call(this, C);
  }
  R._configure = function() {
    Q.Buffer && (R.prototype._slice = Q.Buffer.prototype.slice);
  }, R.prototype.string = function() {
    var C = this.uint32();
    return this.buf.utf8Slice ? this.buf.utf8Slice(this.pos, this.pos = Math.min(this.pos + C, this.len)) : this.buf.toString("utf-8", this.pos, this.pos = Math.min(this.pos + C, this.len));
  }, R._configure();
}), ku = mt((A, g) => {
  g.exports = Q;
  var E = Se();
  (Q.prototype = Object.create(E.EventEmitter.prototype)).constructor = Q;
  function Q(R, C, i) {
    if (typeof R != "function") throw TypeError("rpcImpl must be a function");
    E.EventEmitter.call(this), this.rpcImpl = R, this.requestDelimited = !!C, this.responseDelimited = !!i;
  }
  Q.prototype.rpcCall = function R(C, i, U, M, I) {
    if (!M) throw TypeError("request must be specified");
    var o = this;
    if (!I) return E.asPromise(R, o, C, i, U, M);
    if (!o.rpcImpl) {
      setTimeout(function() {
        I(Error("already ended"));
      }, 0);
      return;
    }
    try {
      return o.rpcImpl(C, i[o.requestDelimited ? "encodeDelimited" : "encode"](M).finish(), function(N, y) {
        if (N) return o.emit("error", N, C), I(N);
        if (y === null) {
          o.end(!0);
          return;
        }
        if (!(y instanceof U)) try {
          y = U[o.responseDelimited ? "decodeDelimited" : "decode"](y);
        } catch (S) {
          return o.emit("error", S, C), I(S);
        }
        return o.emit("data", y, C), I(null, y);
      });
    } catch (N) {
      o.emit("error", N, C), setTimeout(function() {
        I(N);
      }, 0);
      return;
    }
  }, Q.prototype.end = function(R) {
    return this.rpcImpl && (R || this.rpcImpl(null, null, null), this.rpcImpl = null, this.emit("end").off()), this;
  };
}), Fu = mt((A) => {
  var g = A;
  g.Service = ku();
}), Nu = mt((A, g) => {
  g.exports = {};
}), Mu = mt((A) => {
  var g = A;
  g.build = "minimal", g.Writer = ei(), g.BufferWriter = vu(), g.Reader = oi(), g.BufferReader = Lu(), g.util = Se(), g.rpc = Fu(), g.roots = Nu(), g.configure = E;
  function E() {
    g.util._configure(), g.Writer._configure(g.BufferWriter), g.Reader._configure(g.BufferReader);
  }
  E();
}), Vu = mt((A, g) => {
  g.exports = Mu();
}), sr = mt((A, g) => {
  var E = Vu(), Q = E.Reader, R = E.Writer, C = E.util, i = E.roots.default || (E.roots.default = {});
  i.onnx = function() {
    var U = {};
    return U.Version = function() {
      var M = {}, I = Object.create(M);
      return I[M[0] = "_START_VERSION"] = 0, I[M[1] = "IR_VERSION_2017_10_10"] = 1, I[M[2] = "IR_VERSION_2017_10_30"] = 2, I[M[3] = "IR_VERSION_2017_11_3"] = 3, I[M[4] = "IR_VERSION_2019_1_22"] = 4, I[M[5] = "IR_VERSION_2019_3_18"] = 5, I[M[6] = "IR_VERSION_2019_9_19"] = 6, I[M[7] = "IR_VERSION_2020_5_8"] = 7, I[M[8] = "IR_VERSION_2021_7_30"] = 8, I[M[9] = "IR_VERSION"] = 9, I;
    }(), U.AttributeProto = function() {
      function M(I) {
        if (this.floats = [], this.ints = [], this.strings = [], this.tensors = [], this.graphs = [], this.sparseTensors = [], this.typeProtos = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.name = "", M.prototype.refAttrName = "", M.prototype.docString = "", M.prototype.type = 0, M.prototype.f = 0, M.prototype.i = C.Long ? C.Long.fromBits(0, 0, !1) : 0, M.prototype.s = C.newBuffer([]), M.prototype.t = null, M.prototype.g = null, M.prototype.sparseTensor = null, M.prototype.tp = null, M.prototype.floats = C.emptyArray, M.prototype.ints = C.emptyArray, M.prototype.strings = C.emptyArray, M.prototype.tensors = C.emptyArray, M.prototype.graphs = C.emptyArray, M.prototype.sparseTensors = C.emptyArray, M.prototype.typeProtos = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.name != null && Object.hasOwnProperty.call(I, "name") && o.uint32(10).string(I.name), I.f != null && Object.hasOwnProperty.call(I, "f") && o.uint32(21).float(I.f), I.i != null && Object.hasOwnProperty.call(I, "i") && o.uint32(24).int64(I.i), I.s != null && Object.hasOwnProperty.call(I, "s") && o.uint32(34).bytes(I.s), I.t != null && Object.hasOwnProperty.call(I, "t") && i.onnx.TensorProto.encode(I.t, o.uint32(42).fork()).ldelim(), I.g != null && Object.hasOwnProperty.call(I, "g") && i.onnx.GraphProto.encode(I.g, o.uint32(50).fork()).ldelim(), I.floats != null && I.floats.length) {
          o.uint32(58).fork();
          for (var N = 0; N < I.floats.length; ++N) o.float(I.floats[N]);
          o.ldelim();
        }
        if (I.ints != null && I.ints.length) {
          o.uint32(66).fork();
          for (var N = 0; N < I.ints.length; ++N) o.int64(I.ints[N]);
          o.ldelim();
        }
        if (I.strings != null && I.strings.length) for (var N = 0; N < I.strings.length; ++N) o.uint32(74).bytes(I.strings[N]);
        if (I.tensors != null && I.tensors.length) for (var N = 0; N < I.tensors.length; ++N) i.onnx.TensorProto.encode(I.tensors[N], o.uint32(82).fork()).ldelim();
        if (I.graphs != null && I.graphs.length) for (var N = 0; N < I.graphs.length; ++N) i.onnx.GraphProto.encode(I.graphs[N], o.uint32(90).fork()).ldelim();
        if (I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(106).string(I.docString), I.tp != null && Object.hasOwnProperty.call(I, "tp") && i.onnx.TypeProto.encode(I.tp, o.uint32(114).fork()).ldelim(), I.typeProtos != null && I.typeProtos.length) for (var N = 0; N < I.typeProtos.length; ++N) i.onnx.TypeProto.encode(I.typeProtos[N], o.uint32(122).fork()).ldelim();
        if (I.type != null && Object.hasOwnProperty.call(I, "type") && o.uint32(160).int32(I.type), I.refAttrName != null && Object.hasOwnProperty.call(I, "refAttrName") && o.uint32(170).string(I.refAttrName), I.sparseTensor != null && Object.hasOwnProperty.call(I, "sparseTensor") && i.onnx.SparseTensorProto.encode(I.sparseTensor, o.uint32(178).fork()).ldelim(), I.sparseTensors != null && I.sparseTensors.length) for (var N = 0; N < I.sparseTensors.length; ++N) i.onnx.SparseTensorProto.encode(I.sparseTensors[N], o.uint32(186).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.AttributeProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.name = I.string();
              break;
            }
            case 21: {
              y.refAttrName = I.string();
              break;
            }
            case 13: {
              y.docString = I.string();
              break;
            }
            case 20: {
              y.type = I.int32();
              break;
            }
            case 2: {
              y.f = I.float();
              break;
            }
            case 3: {
              y.i = I.int64();
              break;
            }
            case 4: {
              y.s = I.bytes();
              break;
            }
            case 5: {
              y.t = i.onnx.TensorProto.decode(I, I.uint32());
              break;
            }
            case 6: {
              y.g = i.onnx.GraphProto.decode(I, I.uint32());
              break;
            }
            case 22: {
              y.sparseTensor = i.onnx.SparseTensorProto.decode(I, I.uint32());
              break;
            }
            case 14: {
              y.tp = i.onnx.TypeProto.decode(I, I.uint32());
              break;
            }
            case 7: {
              if (y.floats && y.floats.length || (y.floats = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.floats.push(I.float());
              else y.floats.push(I.float());
              break;
            }
            case 8: {
              if (y.ints && y.ints.length || (y.ints = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.ints.push(I.int64());
              else y.ints.push(I.int64());
              break;
            }
            case 9: {
              y.strings && y.strings.length || (y.strings = []), y.strings.push(I.bytes());
              break;
            }
            case 10: {
              y.tensors && y.tensors.length || (y.tensors = []), y.tensors.push(i.onnx.TensorProto.decode(I, I.uint32()));
              break;
            }
            case 11: {
              y.graphs && y.graphs.length || (y.graphs = []), y.graphs.push(i.onnx.GraphProto.decode(I, I.uint32()));
              break;
            }
            case 23: {
              y.sparseTensors && y.sparseTensors.length || (y.sparseTensors = []), y.sparseTensors.push(i.onnx.SparseTensorProto.decode(I, I.uint32()));
              break;
            }
            case 15: {
              y.typeProtos && y.typeProtos.length || (y.typeProtos = []), y.typeProtos.push(i.onnx.TypeProto.decode(I, I.uint32()));
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.name != null && I.hasOwnProperty("name") && !C.isString(I.name)) return "name: string expected";
        if (I.refAttrName != null && I.hasOwnProperty("refAttrName") && !C.isString(I.refAttrName)) return "refAttrName: string expected";
        if (I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString)) return "docString: string expected";
        if (I.type != null && I.hasOwnProperty("type")) switch (I.type) {
          default:
            return "type: enum value expected";
          case 0:
          case 1:
          case 2:
          case 3:
          case 4:
          case 5:
          case 11:
          case 13:
          case 6:
          case 7:
          case 8:
          case 9:
          case 10:
          case 12:
          case 14:
            break;
        }
        if (I.f != null && I.hasOwnProperty("f") && typeof I.f != "number") return "f: number expected";
        if (I.i != null && I.hasOwnProperty("i") && !C.isInteger(I.i) && !(I.i && C.isInteger(I.i.low) && C.isInteger(I.i.high))) return "i: integer|Long expected";
        if (I.s != null && I.hasOwnProperty("s") && !(I.s && typeof I.s.length == "number" || C.isString(I.s))) return "s: buffer expected";
        if (I.t != null && I.hasOwnProperty("t")) {
          var o = i.onnx.TensorProto.verify(I.t);
          if (o) return "t." + o;
        }
        if (I.g != null && I.hasOwnProperty("g")) {
          var o = i.onnx.GraphProto.verify(I.g);
          if (o) return "g." + o;
        }
        if (I.sparseTensor != null && I.hasOwnProperty("sparseTensor")) {
          var o = i.onnx.SparseTensorProto.verify(I.sparseTensor);
          if (o) return "sparseTensor." + o;
        }
        if (I.tp != null && I.hasOwnProperty("tp")) {
          var o = i.onnx.TypeProto.verify(I.tp);
          if (o) return "tp." + o;
        }
        if (I.floats != null && I.hasOwnProperty("floats")) {
          if (!Array.isArray(I.floats)) return "floats: array expected";
          for (var N = 0; N < I.floats.length; ++N) if (typeof I.floats[N] != "number") return "floats: number[] expected";
        }
        if (I.ints != null && I.hasOwnProperty("ints")) {
          if (!Array.isArray(I.ints)) return "ints: array expected";
          for (var N = 0; N < I.ints.length; ++N) if (!C.isInteger(I.ints[N]) && !(I.ints[N] && C.isInteger(I.ints[N].low) && C.isInteger(I.ints[N].high))) return "ints: integer|Long[] expected";
        }
        if (I.strings != null && I.hasOwnProperty("strings")) {
          if (!Array.isArray(I.strings)) return "strings: array expected";
          for (var N = 0; N < I.strings.length; ++N) if (!(I.strings[N] && typeof I.strings[N].length == "number" || C.isString(I.strings[N]))) return "strings: buffer[] expected";
        }
        if (I.tensors != null && I.hasOwnProperty("tensors")) {
          if (!Array.isArray(I.tensors)) return "tensors: array expected";
          for (var N = 0; N < I.tensors.length; ++N) {
            var o = i.onnx.TensorProto.verify(I.tensors[N]);
            if (o) return "tensors." + o;
          }
        }
        if (I.graphs != null && I.hasOwnProperty("graphs")) {
          if (!Array.isArray(I.graphs)) return "graphs: array expected";
          for (var N = 0; N < I.graphs.length; ++N) {
            var o = i.onnx.GraphProto.verify(I.graphs[N]);
            if (o) return "graphs." + o;
          }
        }
        if (I.sparseTensors != null && I.hasOwnProperty("sparseTensors")) {
          if (!Array.isArray(I.sparseTensors)) return "sparseTensors: array expected";
          for (var N = 0; N < I.sparseTensors.length; ++N) {
            var o = i.onnx.SparseTensorProto.verify(I.sparseTensors[N]);
            if (o) return "sparseTensors." + o;
          }
        }
        if (I.typeProtos != null && I.hasOwnProperty("typeProtos")) {
          if (!Array.isArray(I.typeProtos)) return "typeProtos: array expected";
          for (var N = 0; N < I.typeProtos.length; ++N) {
            var o = i.onnx.TypeProto.verify(I.typeProtos[N]);
            if (o) return "typeProtos." + o;
          }
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.AttributeProto) return I;
        var o = new i.onnx.AttributeProto();
        switch (I.name != null && (o.name = String(I.name)), I.refAttrName != null && (o.refAttrName = String(I.refAttrName)), I.docString != null && (o.docString = String(I.docString)), I.type) {
          default:
            if (typeof I.type == "number") {
              o.type = I.type;
              break;
            }
            break;
          case "UNDEFINED":
          case 0:
            o.type = 0;
            break;
          case "FLOAT":
          case 1:
            o.type = 1;
            break;
          case "INT":
          case 2:
            o.type = 2;
            break;
          case "STRING":
          case 3:
            o.type = 3;
            break;
          case "TENSOR":
          case 4:
            o.type = 4;
            break;
          case "GRAPH":
          case 5:
            o.type = 5;
            break;
          case "SPARSE_TENSOR":
          case 11:
            o.type = 11;
            break;
          case "TYPE_PROTO":
          case 13:
            o.type = 13;
            break;
          case "FLOATS":
          case 6:
            o.type = 6;
            break;
          case "INTS":
          case 7:
            o.type = 7;
            break;
          case "STRINGS":
          case 8:
            o.type = 8;
            break;
          case "TENSORS":
          case 9:
            o.type = 9;
            break;
          case "GRAPHS":
          case 10:
            o.type = 10;
            break;
          case "SPARSE_TENSORS":
          case 12:
            o.type = 12;
            break;
          case "TYPE_PROTOS":
          case 14:
            o.type = 14;
            break;
        }
        if (I.f != null && (o.f = Number(I.f)), I.i != null && (C.Long ? (o.i = C.Long.fromValue(I.i)).unsigned = !1 : typeof I.i == "string" ? o.i = parseInt(I.i, 10) : typeof I.i == "number" ? o.i = I.i : typeof I.i == "object" && (o.i = new C.LongBits(I.i.low >>> 0, I.i.high >>> 0).toNumber())), I.s != null && (typeof I.s == "string" ? C.base64.decode(I.s, o.s = C.newBuffer(C.base64.length(I.s)), 0) : I.s.length >= 0 && (o.s = I.s)), I.t != null) {
          if (typeof I.t != "object") throw TypeError(".onnx.AttributeProto.t: object expected");
          o.t = i.onnx.TensorProto.fromObject(I.t);
        }
        if (I.g != null) {
          if (typeof I.g != "object") throw TypeError(".onnx.AttributeProto.g: object expected");
          o.g = i.onnx.GraphProto.fromObject(I.g);
        }
        if (I.sparseTensor != null) {
          if (typeof I.sparseTensor != "object") throw TypeError(".onnx.AttributeProto.sparseTensor: object expected");
          o.sparseTensor = i.onnx.SparseTensorProto.fromObject(I.sparseTensor);
        }
        if (I.tp != null) {
          if (typeof I.tp != "object") throw TypeError(".onnx.AttributeProto.tp: object expected");
          o.tp = i.onnx.TypeProto.fromObject(I.tp);
        }
        if (I.floats) {
          if (!Array.isArray(I.floats)) throw TypeError(".onnx.AttributeProto.floats: array expected");
          o.floats = [];
          for (var N = 0; N < I.floats.length; ++N) o.floats[N] = Number(I.floats[N]);
        }
        if (I.ints) {
          if (!Array.isArray(I.ints)) throw TypeError(".onnx.AttributeProto.ints: array expected");
          o.ints = [];
          for (var N = 0; N < I.ints.length; ++N) C.Long ? (o.ints[N] = C.Long.fromValue(I.ints[N])).unsigned = !1 : typeof I.ints[N] == "string" ? o.ints[N] = parseInt(I.ints[N], 10) : typeof I.ints[N] == "number" ? o.ints[N] = I.ints[N] : typeof I.ints[N] == "object" && (o.ints[N] = new C.LongBits(I.ints[N].low >>> 0, I.ints[N].high >>> 0).toNumber());
        }
        if (I.strings) {
          if (!Array.isArray(I.strings)) throw TypeError(".onnx.AttributeProto.strings: array expected");
          o.strings = [];
          for (var N = 0; N < I.strings.length; ++N) typeof I.strings[N] == "string" ? C.base64.decode(I.strings[N], o.strings[N] = C.newBuffer(C.base64.length(I.strings[N])), 0) : I.strings[N].length >= 0 && (o.strings[N] = I.strings[N]);
        }
        if (I.tensors) {
          if (!Array.isArray(I.tensors)) throw TypeError(".onnx.AttributeProto.tensors: array expected");
          o.tensors = [];
          for (var N = 0; N < I.tensors.length; ++N) {
            if (typeof I.tensors[N] != "object") throw TypeError(".onnx.AttributeProto.tensors: object expected");
            o.tensors[N] = i.onnx.TensorProto.fromObject(I.tensors[N]);
          }
        }
        if (I.graphs) {
          if (!Array.isArray(I.graphs)) throw TypeError(".onnx.AttributeProto.graphs: array expected");
          o.graphs = [];
          for (var N = 0; N < I.graphs.length; ++N) {
            if (typeof I.graphs[N] != "object") throw TypeError(".onnx.AttributeProto.graphs: object expected");
            o.graphs[N] = i.onnx.GraphProto.fromObject(I.graphs[N]);
          }
        }
        if (I.sparseTensors) {
          if (!Array.isArray(I.sparseTensors)) throw TypeError(".onnx.AttributeProto.sparseTensors: array expected");
          o.sparseTensors = [];
          for (var N = 0; N < I.sparseTensors.length; ++N) {
            if (typeof I.sparseTensors[N] != "object") throw TypeError(".onnx.AttributeProto.sparseTensors: object expected");
            o.sparseTensors[N] = i.onnx.SparseTensorProto.fromObject(I.sparseTensors[N]);
          }
        }
        if (I.typeProtos) {
          if (!Array.isArray(I.typeProtos)) throw TypeError(".onnx.AttributeProto.typeProtos: array expected");
          o.typeProtos = [];
          for (var N = 0; N < I.typeProtos.length; ++N) {
            if (typeof I.typeProtos[N] != "object") throw TypeError(".onnx.AttributeProto.typeProtos: object expected");
            o.typeProtos[N] = i.onnx.TypeProto.fromObject(I.typeProtos[N]);
          }
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.floats = [], N.ints = [], N.strings = [], N.tensors = [], N.graphs = [], N.typeProtos = [], N.sparseTensors = []), o.defaults) {
          if (N.name = "", N.f = 0, C.Long) {
            var y = new C.Long(0, 0, !1);
            N.i = o.longs === String ? y.toString() : o.longs === Number ? y.toNumber() : y;
          } else N.i = o.longs === String ? "0" : 0;
          o.bytes === String ? N.s = "" : (N.s = [], o.bytes !== Array && (N.s = C.newBuffer(N.s))), N.t = null, N.g = null, N.docString = "", N.tp = null, N.type = o.enums === String ? "UNDEFINED" : 0, N.refAttrName = "", N.sparseTensor = null;
        }
        if (I.name != null && I.hasOwnProperty("name") && (N.name = I.name), I.f != null && I.hasOwnProperty("f") && (N.f = o.json && !isFinite(I.f) ? String(I.f) : I.f), I.i != null && I.hasOwnProperty("i") && (typeof I.i == "number" ? N.i = o.longs === String ? String(I.i) : I.i : N.i = o.longs === String ? C.Long.prototype.toString.call(I.i) : o.longs === Number ? new C.LongBits(I.i.low >>> 0, I.i.high >>> 0).toNumber() : I.i), I.s != null && I.hasOwnProperty("s") && (N.s = o.bytes === String ? C.base64.encode(I.s, 0, I.s.length) : o.bytes === Array ? Array.prototype.slice.call(I.s) : I.s), I.t != null && I.hasOwnProperty("t") && (N.t = i.onnx.TensorProto.toObject(I.t, o)), I.g != null && I.hasOwnProperty("g") && (N.g = i.onnx.GraphProto.toObject(I.g, o)), I.floats && I.floats.length) {
          N.floats = [];
          for (var S = 0; S < I.floats.length; ++S) N.floats[S] = o.json && !isFinite(I.floats[S]) ? String(I.floats[S]) : I.floats[S];
        }
        if (I.ints && I.ints.length) {
          N.ints = [];
          for (var S = 0; S < I.ints.length; ++S) typeof I.ints[S] == "number" ? N.ints[S] = o.longs === String ? String(I.ints[S]) : I.ints[S] : N.ints[S] = o.longs === String ? C.Long.prototype.toString.call(I.ints[S]) : o.longs === Number ? new C.LongBits(I.ints[S].low >>> 0, I.ints[S].high >>> 0).toNumber() : I.ints[S];
        }
        if (I.strings && I.strings.length) {
          N.strings = [];
          for (var S = 0; S < I.strings.length; ++S) N.strings[S] = o.bytes === String ? C.base64.encode(I.strings[S], 0, I.strings[S].length) : o.bytes === Array ? Array.prototype.slice.call(I.strings[S]) : I.strings[S];
        }
        if (I.tensors && I.tensors.length) {
          N.tensors = [];
          for (var S = 0; S < I.tensors.length; ++S) N.tensors[S] = i.onnx.TensorProto.toObject(I.tensors[S], o);
        }
        if (I.graphs && I.graphs.length) {
          N.graphs = [];
          for (var S = 0; S < I.graphs.length; ++S) N.graphs[S] = i.onnx.GraphProto.toObject(I.graphs[S], o);
        }
        if (I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), I.tp != null && I.hasOwnProperty("tp") && (N.tp = i.onnx.TypeProto.toObject(I.tp, o)), I.typeProtos && I.typeProtos.length) {
          N.typeProtos = [];
          for (var S = 0; S < I.typeProtos.length; ++S) N.typeProtos[S] = i.onnx.TypeProto.toObject(I.typeProtos[S], o);
        }
        if (I.type != null && I.hasOwnProperty("type") && (N.type = o.enums === String ? i.onnx.AttributeProto.AttributeType[I.type] === void 0 ? I.type : i.onnx.AttributeProto.AttributeType[I.type] : I.type), I.refAttrName != null && I.hasOwnProperty("refAttrName") && (N.refAttrName = I.refAttrName), I.sparseTensor != null && I.hasOwnProperty("sparseTensor") && (N.sparseTensor = i.onnx.SparseTensorProto.toObject(I.sparseTensor, o)), I.sparseTensors && I.sparseTensors.length) {
          N.sparseTensors = [];
          for (var S = 0; S < I.sparseTensors.length; ++S) N.sparseTensors[S] = i.onnx.SparseTensorProto.toObject(I.sparseTensors[S], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.AttributeProto";
      }, M.AttributeType = function() {
        var I = {}, o = Object.create(I);
        return o[I[0] = "UNDEFINED"] = 0, o[I[1] = "FLOAT"] = 1, o[I[2] = "INT"] = 2, o[I[3] = "STRING"] = 3, o[I[4] = "TENSOR"] = 4, o[I[5] = "GRAPH"] = 5, o[I[11] = "SPARSE_TENSOR"] = 11, o[I[13] = "TYPE_PROTO"] = 13, o[I[6] = "FLOATS"] = 6, o[I[7] = "INTS"] = 7, o[I[8] = "STRINGS"] = 8, o[I[9] = "TENSORS"] = 9, o[I[10] = "GRAPHS"] = 10, o[I[12] = "SPARSE_TENSORS"] = 12, o[I[14] = "TYPE_PROTOS"] = 14, o;
      }(), M;
    }(), U.ValueInfoProto = function() {
      function M(I) {
        if (I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.name = "", M.prototype.type = null, M.prototype.docString = "", M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        return o || (o = R.create()), I.name != null && Object.hasOwnProperty.call(I, "name") && o.uint32(10).string(I.name), I.type != null && Object.hasOwnProperty.call(I, "type") && i.onnx.TypeProto.encode(I.type, o.uint32(18).fork()).ldelim(), I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(26).string(I.docString), o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.ValueInfoProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.name = I.string();
              break;
            }
            case 2: {
              y.type = i.onnx.TypeProto.decode(I, I.uint32());
              break;
            }
            case 3: {
              y.docString = I.string();
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.name != null && I.hasOwnProperty("name") && !C.isString(I.name)) return "name: string expected";
        if (I.type != null && I.hasOwnProperty("type")) {
          var o = i.onnx.TypeProto.verify(I.type);
          if (o) return "type." + o;
        }
        return I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString) ? "docString: string expected" : null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.ValueInfoProto) return I;
        var o = new i.onnx.ValueInfoProto();
        if (I.name != null && (o.name = String(I.name)), I.type != null) {
          if (typeof I.type != "object") throw TypeError(".onnx.ValueInfoProto.type: object expected");
          o.type = i.onnx.TypeProto.fromObject(I.type);
        }
        return I.docString != null && (o.docString = String(I.docString)), o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        return o.defaults && (N.name = "", N.type = null, N.docString = ""), I.name != null && I.hasOwnProperty("name") && (N.name = I.name), I.type != null && I.hasOwnProperty("type") && (N.type = i.onnx.TypeProto.toObject(I.type, o)), I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.ValueInfoProto";
      }, M;
    }(), U.NodeProto = function() {
      function M(I) {
        if (this.input = [], this.output = [], this.attribute = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.input = C.emptyArray, M.prototype.output = C.emptyArray, M.prototype.name = "", M.prototype.opType = "", M.prototype.domain = "", M.prototype.attribute = C.emptyArray, M.prototype.docString = "", M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.input != null && I.input.length) for (var N = 0; N < I.input.length; ++N) o.uint32(10).string(I.input[N]);
        if (I.output != null && I.output.length) for (var N = 0; N < I.output.length; ++N) o.uint32(18).string(I.output[N]);
        if (I.name != null && Object.hasOwnProperty.call(I, "name") && o.uint32(26).string(I.name), I.opType != null && Object.hasOwnProperty.call(I, "opType") && o.uint32(34).string(I.opType), I.attribute != null && I.attribute.length) for (var N = 0; N < I.attribute.length; ++N) i.onnx.AttributeProto.encode(I.attribute[N], o.uint32(42).fork()).ldelim();
        return I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(50).string(I.docString), I.domain != null && Object.hasOwnProperty.call(I, "domain") && o.uint32(58).string(I.domain), o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.NodeProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.input && y.input.length || (y.input = []), y.input.push(I.string());
              break;
            }
            case 2: {
              y.output && y.output.length || (y.output = []), y.output.push(I.string());
              break;
            }
            case 3: {
              y.name = I.string();
              break;
            }
            case 4: {
              y.opType = I.string();
              break;
            }
            case 7: {
              y.domain = I.string();
              break;
            }
            case 5: {
              y.attribute && y.attribute.length || (y.attribute = []), y.attribute.push(i.onnx.AttributeProto.decode(I, I.uint32()));
              break;
            }
            case 6: {
              y.docString = I.string();
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.input != null && I.hasOwnProperty("input")) {
          if (!Array.isArray(I.input)) return "input: array expected";
          for (var o = 0; o < I.input.length; ++o) if (!C.isString(I.input[o])) return "input: string[] expected";
        }
        if (I.output != null && I.hasOwnProperty("output")) {
          if (!Array.isArray(I.output)) return "output: array expected";
          for (var o = 0; o < I.output.length; ++o) if (!C.isString(I.output[o])) return "output: string[] expected";
        }
        if (I.name != null && I.hasOwnProperty("name") && !C.isString(I.name)) return "name: string expected";
        if (I.opType != null && I.hasOwnProperty("opType") && !C.isString(I.opType)) return "opType: string expected";
        if (I.domain != null && I.hasOwnProperty("domain") && !C.isString(I.domain)) return "domain: string expected";
        if (I.attribute != null && I.hasOwnProperty("attribute")) {
          if (!Array.isArray(I.attribute)) return "attribute: array expected";
          for (var o = 0; o < I.attribute.length; ++o) {
            var N = i.onnx.AttributeProto.verify(I.attribute[o]);
            if (N) return "attribute." + N;
          }
        }
        return I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString) ? "docString: string expected" : null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.NodeProto) return I;
        var o = new i.onnx.NodeProto();
        if (I.input) {
          if (!Array.isArray(I.input)) throw TypeError(".onnx.NodeProto.input: array expected");
          o.input = [];
          for (var N = 0; N < I.input.length; ++N) o.input[N] = String(I.input[N]);
        }
        if (I.output) {
          if (!Array.isArray(I.output)) throw TypeError(".onnx.NodeProto.output: array expected");
          o.output = [];
          for (var N = 0; N < I.output.length; ++N) o.output[N] = String(I.output[N]);
        }
        if (I.name != null && (o.name = String(I.name)), I.opType != null && (o.opType = String(I.opType)), I.domain != null && (o.domain = String(I.domain)), I.attribute) {
          if (!Array.isArray(I.attribute)) throw TypeError(".onnx.NodeProto.attribute: array expected");
          o.attribute = [];
          for (var N = 0; N < I.attribute.length; ++N) {
            if (typeof I.attribute[N] != "object") throw TypeError(".onnx.NodeProto.attribute: object expected");
            o.attribute[N] = i.onnx.AttributeProto.fromObject(I.attribute[N]);
          }
        }
        return I.docString != null && (o.docString = String(I.docString)), o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.input = [], N.output = [], N.attribute = []), o.defaults && (N.name = "", N.opType = "", N.docString = "", N.domain = ""), I.input && I.input.length) {
          N.input = [];
          for (var y = 0; y < I.input.length; ++y) N.input[y] = I.input[y];
        }
        if (I.output && I.output.length) {
          N.output = [];
          for (var y = 0; y < I.output.length; ++y) N.output[y] = I.output[y];
        }
        if (I.name != null && I.hasOwnProperty("name") && (N.name = I.name), I.opType != null && I.hasOwnProperty("opType") && (N.opType = I.opType), I.attribute && I.attribute.length) {
          N.attribute = [];
          for (var y = 0; y < I.attribute.length; ++y) N.attribute[y] = i.onnx.AttributeProto.toObject(I.attribute[y], o);
        }
        return I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), I.domain != null && I.hasOwnProperty("domain") && (N.domain = I.domain), N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.NodeProto";
      }, M;
    }(), U.TrainingInfoProto = function() {
      function M(I) {
        if (this.initializationBinding = [], this.updateBinding = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.initialization = null, M.prototype.algorithm = null, M.prototype.initializationBinding = C.emptyArray, M.prototype.updateBinding = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.initialization != null && Object.hasOwnProperty.call(I, "initialization") && i.onnx.GraphProto.encode(I.initialization, o.uint32(10).fork()).ldelim(), I.algorithm != null && Object.hasOwnProperty.call(I, "algorithm") && i.onnx.GraphProto.encode(I.algorithm, o.uint32(18).fork()).ldelim(), I.initializationBinding != null && I.initializationBinding.length) for (var N = 0; N < I.initializationBinding.length; ++N) i.onnx.StringStringEntryProto.encode(I.initializationBinding[N], o.uint32(26).fork()).ldelim();
        if (I.updateBinding != null && I.updateBinding.length) for (var N = 0; N < I.updateBinding.length; ++N) i.onnx.StringStringEntryProto.encode(I.updateBinding[N], o.uint32(34).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.TrainingInfoProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.initialization = i.onnx.GraphProto.decode(I, I.uint32());
              break;
            }
            case 2: {
              y.algorithm = i.onnx.GraphProto.decode(I, I.uint32());
              break;
            }
            case 3: {
              y.initializationBinding && y.initializationBinding.length || (y.initializationBinding = []), y.initializationBinding.push(i.onnx.StringStringEntryProto.decode(I, I.uint32()));
              break;
            }
            case 4: {
              y.updateBinding && y.updateBinding.length || (y.updateBinding = []), y.updateBinding.push(i.onnx.StringStringEntryProto.decode(I, I.uint32()));
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.initialization != null && I.hasOwnProperty("initialization")) {
          var o = i.onnx.GraphProto.verify(I.initialization);
          if (o) return "initialization." + o;
        }
        if (I.algorithm != null && I.hasOwnProperty("algorithm")) {
          var o = i.onnx.GraphProto.verify(I.algorithm);
          if (o) return "algorithm." + o;
        }
        if (I.initializationBinding != null && I.hasOwnProperty("initializationBinding")) {
          if (!Array.isArray(I.initializationBinding)) return "initializationBinding: array expected";
          for (var N = 0; N < I.initializationBinding.length; ++N) {
            var o = i.onnx.StringStringEntryProto.verify(I.initializationBinding[N]);
            if (o) return "initializationBinding." + o;
          }
        }
        if (I.updateBinding != null && I.hasOwnProperty("updateBinding")) {
          if (!Array.isArray(I.updateBinding)) return "updateBinding: array expected";
          for (var N = 0; N < I.updateBinding.length; ++N) {
            var o = i.onnx.StringStringEntryProto.verify(I.updateBinding[N]);
            if (o) return "updateBinding." + o;
          }
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.TrainingInfoProto) return I;
        var o = new i.onnx.TrainingInfoProto();
        if (I.initialization != null) {
          if (typeof I.initialization != "object") throw TypeError(".onnx.TrainingInfoProto.initialization: object expected");
          o.initialization = i.onnx.GraphProto.fromObject(I.initialization);
        }
        if (I.algorithm != null) {
          if (typeof I.algorithm != "object") throw TypeError(".onnx.TrainingInfoProto.algorithm: object expected");
          o.algorithm = i.onnx.GraphProto.fromObject(I.algorithm);
        }
        if (I.initializationBinding) {
          if (!Array.isArray(I.initializationBinding)) throw TypeError(".onnx.TrainingInfoProto.initializationBinding: array expected");
          o.initializationBinding = [];
          for (var N = 0; N < I.initializationBinding.length; ++N) {
            if (typeof I.initializationBinding[N] != "object") throw TypeError(".onnx.TrainingInfoProto.initializationBinding: object expected");
            o.initializationBinding[N] = i.onnx.StringStringEntryProto.fromObject(I.initializationBinding[N]);
          }
        }
        if (I.updateBinding) {
          if (!Array.isArray(I.updateBinding)) throw TypeError(".onnx.TrainingInfoProto.updateBinding: array expected");
          o.updateBinding = [];
          for (var N = 0; N < I.updateBinding.length; ++N) {
            if (typeof I.updateBinding[N] != "object") throw TypeError(".onnx.TrainingInfoProto.updateBinding: object expected");
            o.updateBinding[N] = i.onnx.StringStringEntryProto.fromObject(I.updateBinding[N]);
          }
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.initializationBinding = [], N.updateBinding = []), o.defaults && (N.initialization = null, N.algorithm = null), I.initialization != null && I.hasOwnProperty("initialization") && (N.initialization = i.onnx.GraphProto.toObject(I.initialization, o)), I.algorithm != null && I.hasOwnProperty("algorithm") && (N.algorithm = i.onnx.GraphProto.toObject(I.algorithm, o)), I.initializationBinding && I.initializationBinding.length) {
          N.initializationBinding = [];
          for (var y = 0; y < I.initializationBinding.length; ++y) N.initializationBinding[y] = i.onnx.StringStringEntryProto.toObject(I.initializationBinding[y], o);
        }
        if (I.updateBinding && I.updateBinding.length) {
          N.updateBinding = [];
          for (var y = 0; y < I.updateBinding.length; ++y) N.updateBinding[y] = i.onnx.StringStringEntryProto.toObject(I.updateBinding[y], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.TrainingInfoProto";
      }, M;
    }(), U.ModelProto = function() {
      function M(I) {
        if (this.opsetImport = [], this.metadataProps = [], this.trainingInfo = [], this.functions = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.irVersion = C.Long ? C.Long.fromBits(0, 0, !1) : 0, M.prototype.opsetImport = C.emptyArray, M.prototype.producerName = "", M.prototype.producerVersion = "", M.prototype.domain = "", M.prototype.modelVersion = C.Long ? C.Long.fromBits(0, 0, !1) : 0, M.prototype.docString = "", M.prototype.graph = null, M.prototype.metadataProps = C.emptyArray, M.prototype.trainingInfo = C.emptyArray, M.prototype.functions = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.irVersion != null && Object.hasOwnProperty.call(I, "irVersion") && o.uint32(8).int64(I.irVersion), I.producerName != null && Object.hasOwnProperty.call(I, "producerName") && o.uint32(18).string(I.producerName), I.producerVersion != null && Object.hasOwnProperty.call(I, "producerVersion") && o.uint32(26).string(I.producerVersion), I.domain != null && Object.hasOwnProperty.call(I, "domain") && o.uint32(34).string(I.domain), I.modelVersion != null && Object.hasOwnProperty.call(I, "modelVersion") && o.uint32(40).int64(I.modelVersion), I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(50).string(I.docString), I.graph != null && Object.hasOwnProperty.call(I, "graph") && i.onnx.GraphProto.encode(I.graph, o.uint32(58).fork()).ldelim(), I.opsetImport != null && I.opsetImport.length) for (var N = 0; N < I.opsetImport.length; ++N) i.onnx.OperatorSetIdProto.encode(I.opsetImport[N], o.uint32(66).fork()).ldelim();
        if (I.metadataProps != null && I.metadataProps.length) for (var N = 0; N < I.metadataProps.length; ++N) i.onnx.StringStringEntryProto.encode(I.metadataProps[N], o.uint32(114).fork()).ldelim();
        if (I.trainingInfo != null && I.trainingInfo.length) for (var N = 0; N < I.trainingInfo.length; ++N) i.onnx.TrainingInfoProto.encode(I.trainingInfo[N], o.uint32(162).fork()).ldelim();
        if (I.functions != null && I.functions.length) for (var N = 0; N < I.functions.length; ++N) i.onnx.FunctionProto.encode(I.functions[N], o.uint32(202).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.ModelProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.irVersion = I.int64();
              break;
            }
            case 8: {
              y.opsetImport && y.opsetImport.length || (y.opsetImport = []), y.opsetImport.push(i.onnx.OperatorSetIdProto.decode(I, I.uint32()));
              break;
            }
            case 2: {
              y.producerName = I.string();
              break;
            }
            case 3: {
              y.producerVersion = I.string();
              break;
            }
            case 4: {
              y.domain = I.string();
              break;
            }
            case 5: {
              y.modelVersion = I.int64();
              break;
            }
            case 6: {
              y.docString = I.string();
              break;
            }
            case 7: {
              y.graph = i.onnx.GraphProto.decode(I, I.uint32());
              break;
            }
            case 14: {
              y.metadataProps && y.metadataProps.length || (y.metadataProps = []), y.metadataProps.push(i.onnx.StringStringEntryProto.decode(I, I.uint32()));
              break;
            }
            case 20: {
              y.trainingInfo && y.trainingInfo.length || (y.trainingInfo = []), y.trainingInfo.push(i.onnx.TrainingInfoProto.decode(I, I.uint32()));
              break;
            }
            case 25: {
              y.functions && y.functions.length || (y.functions = []), y.functions.push(i.onnx.FunctionProto.decode(I, I.uint32()));
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.irVersion != null && I.hasOwnProperty("irVersion") && !C.isInteger(I.irVersion) && !(I.irVersion && C.isInteger(I.irVersion.low) && C.isInteger(I.irVersion.high))) return "irVersion: integer|Long expected";
        if (I.opsetImport != null && I.hasOwnProperty("opsetImport")) {
          if (!Array.isArray(I.opsetImport)) return "opsetImport: array expected";
          for (var o = 0; o < I.opsetImport.length; ++o) {
            var N = i.onnx.OperatorSetIdProto.verify(I.opsetImport[o]);
            if (N) return "opsetImport." + N;
          }
        }
        if (I.producerName != null && I.hasOwnProperty("producerName") && !C.isString(I.producerName)) return "producerName: string expected";
        if (I.producerVersion != null && I.hasOwnProperty("producerVersion") && !C.isString(I.producerVersion)) return "producerVersion: string expected";
        if (I.domain != null && I.hasOwnProperty("domain") && !C.isString(I.domain)) return "domain: string expected";
        if (I.modelVersion != null && I.hasOwnProperty("modelVersion") && !C.isInteger(I.modelVersion) && !(I.modelVersion && C.isInteger(I.modelVersion.low) && C.isInteger(I.modelVersion.high))) return "modelVersion: integer|Long expected";
        if (I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString)) return "docString: string expected";
        if (I.graph != null && I.hasOwnProperty("graph")) {
          var N = i.onnx.GraphProto.verify(I.graph);
          if (N) return "graph." + N;
        }
        if (I.metadataProps != null && I.hasOwnProperty("metadataProps")) {
          if (!Array.isArray(I.metadataProps)) return "metadataProps: array expected";
          for (var o = 0; o < I.metadataProps.length; ++o) {
            var N = i.onnx.StringStringEntryProto.verify(I.metadataProps[o]);
            if (N) return "metadataProps." + N;
          }
        }
        if (I.trainingInfo != null && I.hasOwnProperty("trainingInfo")) {
          if (!Array.isArray(I.trainingInfo)) return "trainingInfo: array expected";
          for (var o = 0; o < I.trainingInfo.length; ++o) {
            var N = i.onnx.TrainingInfoProto.verify(I.trainingInfo[o]);
            if (N) return "trainingInfo." + N;
          }
        }
        if (I.functions != null && I.hasOwnProperty("functions")) {
          if (!Array.isArray(I.functions)) return "functions: array expected";
          for (var o = 0; o < I.functions.length; ++o) {
            var N = i.onnx.FunctionProto.verify(I.functions[o]);
            if (N) return "functions." + N;
          }
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.ModelProto) return I;
        var o = new i.onnx.ModelProto();
        if (I.irVersion != null && (C.Long ? (o.irVersion = C.Long.fromValue(I.irVersion)).unsigned = !1 : typeof I.irVersion == "string" ? o.irVersion = parseInt(I.irVersion, 10) : typeof I.irVersion == "number" ? o.irVersion = I.irVersion : typeof I.irVersion == "object" && (o.irVersion = new C.LongBits(I.irVersion.low >>> 0, I.irVersion.high >>> 0).toNumber())), I.opsetImport) {
          if (!Array.isArray(I.opsetImport)) throw TypeError(".onnx.ModelProto.opsetImport: array expected");
          o.opsetImport = [];
          for (var N = 0; N < I.opsetImport.length; ++N) {
            if (typeof I.opsetImport[N] != "object") throw TypeError(".onnx.ModelProto.opsetImport: object expected");
            o.opsetImport[N] = i.onnx.OperatorSetIdProto.fromObject(I.opsetImport[N]);
          }
        }
        if (I.producerName != null && (o.producerName = String(I.producerName)), I.producerVersion != null && (o.producerVersion = String(I.producerVersion)), I.domain != null && (o.domain = String(I.domain)), I.modelVersion != null && (C.Long ? (o.modelVersion = C.Long.fromValue(I.modelVersion)).unsigned = !1 : typeof I.modelVersion == "string" ? o.modelVersion = parseInt(I.modelVersion, 10) : typeof I.modelVersion == "number" ? o.modelVersion = I.modelVersion : typeof I.modelVersion == "object" && (o.modelVersion = new C.LongBits(I.modelVersion.low >>> 0, I.modelVersion.high >>> 0).toNumber())), I.docString != null && (o.docString = String(I.docString)), I.graph != null) {
          if (typeof I.graph != "object") throw TypeError(".onnx.ModelProto.graph: object expected");
          o.graph = i.onnx.GraphProto.fromObject(I.graph);
        }
        if (I.metadataProps) {
          if (!Array.isArray(I.metadataProps)) throw TypeError(".onnx.ModelProto.metadataProps: array expected");
          o.metadataProps = [];
          for (var N = 0; N < I.metadataProps.length; ++N) {
            if (typeof I.metadataProps[N] != "object") throw TypeError(".onnx.ModelProto.metadataProps: object expected");
            o.metadataProps[N] = i.onnx.StringStringEntryProto.fromObject(I.metadataProps[N]);
          }
        }
        if (I.trainingInfo) {
          if (!Array.isArray(I.trainingInfo)) throw TypeError(".onnx.ModelProto.trainingInfo: array expected");
          o.trainingInfo = [];
          for (var N = 0; N < I.trainingInfo.length; ++N) {
            if (typeof I.trainingInfo[N] != "object") throw TypeError(".onnx.ModelProto.trainingInfo: object expected");
            o.trainingInfo[N] = i.onnx.TrainingInfoProto.fromObject(I.trainingInfo[N]);
          }
        }
        if (I.functions) {
          if (!Array.isArray(I.functions)) throw TypeError(".onnx.ModelProto.functions: array expected");
          o.functions = [];
          for (var N = 0; N < I.functions.length; ++N) {
            if (typeof I.functions[N] != "object") throw TypeError(".onnx.ModelProto.functions: object expected");
            o.functions[N] = i.onnx.FunctionProto.fromObject(I.functions[N]);
          }
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.opsetImport = [], N.metadataProps = [], N.trainingInfo = [], N.functions = []), o.defaults) {
          if (C.Long) {
            var y = new C.Long(0, 0, !1);
            N.irVersion = o.longs === String ? y.toString() : o.longs === Number ? y.toNumber() : y;
          } else N.irVersion = o.longs === String ? "0" : 0;
          if (N.producerName = "", N.producerVersion = "", N.domain = "", C.Long) {
            var y = new C.Long(0, 0, !1);
            N.modelVersion = o.longs === String ? y.toString() : o.longs === Number ? y.toNumber() : y;
          } else N.modelVersion = o.longs === String ? "0" : 0;
          N.docString = "", N.graph = null;
        }
        if (I.irVersion != null && I.hasOwnProperty("irVersion") && (typeof I.irVersion == "number" ? N.irVersion = o.longs === String ? String(I.irVersion) : I.irVersion : N.irVersion = o.longs === String ? C.Long.prototype.toString.call(I.irVersion) : o.longs === Number ? new C.LongBits(I.irVersion.low >>> 0, I.irVersion.high >>> 0).toNumber() : I.irVersion), I.producerName != null && I.hasOwnProperty("producerName") && (N.producerName = I.producerName), I.producerVersion != null && I.hasOwnProperty("producerVersion") && (N.producerVersion = I.producerVersion), I.domain != null && I.hasOwnProperty("domain") && (N.domain = I.domain), I.modelVersion != null && I.hasOwnProperty("modelVersion") && (typeof I.modelVersion == "number" ? N.modelVersion = o.longs === String ? String(I.modelVersion) : I.modelVersion : N.modelVersion = o.longs === String ? C.Long.prototype.toString.call(I.modelVersion) : o.longs === Number ? new C.LongBits(I.modelVersion.low >>> 0, I.modelVersion.high >>> 0).toNumber() : I.modelVersion), I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), I.graph != null && I.hasOwnProperty("graph") && (N.graph = i.onnx.GraphProto.toObject(I.graph, o)), I.opsetImport && I.opsetImport.length) {
          N.opsetImport = [];
          for (var S = 0; S < I.opsetImport.length; ++S) N.opsetImport[S] = i.onnx.OperatorSetIdProto.toObject(I.opsetImport[S], o);
        }
        if (I.metadataProps && I.metadataProps.length) {
          N.metadataProps = [];
          for (var S = 0; S < I.metadataProps.length; ++S) N.metadataProps[S] = i.onnx.StringStringEntryProto.toObject(I.metadataProps[S], o);
        }
        if (I.trainingInfo && I.trainingInfo.length) {
          N.trainingInfo = [];
          for (var S = 0; S < I.trainingInfo.length; ++S) N.trainingInfo[S] = i.onnx.TrainingInfoProto.toObject(I.trainingInfo[S], o);
        }
        if (I.functions && I.functions.length) {
          N.functions = [];
          for (var S = 0; S < I.functions.length; ++S) N.functions[S] = i.onnx.FunctionProto.toObject(I.functions[S], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.ModelProto";
      }, M;
    }(), U.StringStringEntryProto = function() {
      function M(I) {
        if (I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.key = "", M.prototype.value = "", M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        return o || (o = R.create()), I.key != null && Object.hasOwnProperty.call(I, "key") && o.uint32(10).string(I.key), I.value != null && Object.hasOwnProperty.call(I, "value") && o.uint32(18).string(I.value), o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.StringStringEntryProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.key = I.string();
              break;
            }
            case 2: {
              y.value = I.string();
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        return typeof I != "object" || I === null ? "object expected" : I.key != null && I.hasOwnProperty("key") && !C.isString(I.key) ? "key: string expected" : I.value != null && I.hasOwnProperty("value") && !C.isString(I.value) ? "value: string expected" : null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.StringStringEntryProto) return I;
        var o = new i.onnx.StringStringEntryProto();
        return I.key != null && (o.key = String(I.key)), I.value != null && (o.value = String(I.value)), o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        return o.defaults && (N.key = "", N.value = ""), I.key != null && I.hasOwnProperty("key") && (N.key = I.key), I.value != null && I.hasOwnProperty("value") && (N.value = I.value), N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.StringStringEntryProto";
      }, M;
    }(), U.TensorAnnotation = function() {
      function M(I) {
        if (this.quantParameterTensorNames = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.tensorName = "", M.prototype.quantParameterTensorNames = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.tensorName != null && Object.hasOwnProperty.call(I, "tensorName") && o.uint32(10).string(I.tensorName), I.quantParameterTensorNames != null && I.quantParameterTensorNames.length) for (var N = 0; N < I.quantParameterTensorNames.length; ++N) i.onnx.StringStringEntryProto.encode(I.quantParameterTensorNames[N], o.uint32(18).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.TensorAnnotation(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.tensorName = I.string();
              break;
            }
            case 2: {
              y.quantParameterTensorNames && y.quantParameterTensorNames.length || (y.quantParameterTensorNames = []), y.quantParameterTensorNames.push(i.onnx.StringStringEntryProto.decode(I, I.uint32()));
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.tensorName != null && I.hasOwnProperty("tensorName") && !C.isString(I.tensorName)) return "tensorName: string expected";
        if (I.quantParameterTensorNames != null && I.hasOwnProperty("quantParameterTensorNames")) {
          if (!Array.isArray(I.quantParameterTensorNames)) return "quantParameterTensorNames: array expected";
          for (var o = 0; o < I.quantParameterTensorNames.length; ++o) {
            var N = i.onnx.StringStringEntryProto.verify(I.quantParameterTensorNames[o]);
            if (N) return "quantParameterTensorNames." + N;
          }
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.TensorAnnotation) return I;
        var o = new i.onnx.TensorAnnotation();
        if (I.tensorName != null && (o.tensorName = String(I.tensorName)), I.quantParameterTensorNames) {
          if (!Array.isArray(I.quantParameterTensorNames)) throw TypeError(".onnx.TensorAnnotation.quantParameterTensorNames: array expected");
          o.quantParameterTensorNames = [];
          for (var N = 0; N < I.quantParameterTensorNames.length; ++N) {
            if (typeof I.quantParameterTensorNames[N] != "object") throw TypeError(".onnx.TensorAnnotation.quantParameterTensorNames: object expected");
            o.quantParameterTensorNames[N] = i.onnx.StringStringEntryProto.fromObject(I.quantParameterTensorNames[N]);
          }
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.quantParameterTensorNames = []), o.defaults && (N.tensorName = ""), I.tensorName != null && I.hasOwnProperty("tensorName") && (N.tensorName = I.tensorName), I.quantParameterTensorNames && I.quantParameterTensorNames.length) {
          N.quantParameterTensorNames = [];
          for (var y = 0; y < I.quantParameterTensorNames.length; ++y) N.quantParameterTensorNames[y] = i.onnx.StringStringEntryProto.toObject(I.quantParameterTensorNames[y], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.TensorAnnotation";
      }, M;
    }(), U.GraphProto = function() {
      function M(I) {
        if (this.node = [], this.initializer = [], this.sparseInitializer = [], this.input = [], this.output = [], this.valueInfo = [], this.quantizationAnnotation = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.node = C.emptyArray, M.prototype.name = "", M.prototype.initializer = C.emptyArray, M.prototype.sparseInitializer = C.emptyArray, M.prototype.docString = "", M.prototype.input = C.emptyArray, M.prototype.output = C.emptyArray, M.prototype.valueInfo = C.emptyArray, M.prototype.quantizationAnnotation = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.node != null && I.node.length) for (var N = 0; N < I.node.length; ++N) i.onnx.NodeProto.encode(I.node[N], o.uint32(10).fork()).ldelim();
        if (I.name != null && Object.hasOwnProperty.call(I, "name") && o.uint32(18).string(I.name), I.initializer != null && I.initializer.length) for (var N = 0; N < I.initializer.length; ++N) i.onnx.TensorProto.encode(I.initializer[N], o.uint32(42).fork()).ldelim();
        if (I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(82).string(I.docString), I.input != null && I.input.length) for (var N = 0; N < I.input.length; ++N) i.onnx.ValueInfoProto.encode(I.input[N], o.uint32(90).fork()).ldelim();
        if (I.output != null && I.output.length) for (var N = 0; N < I.output.length; ++N) i.onnx.ValueInfoProto.encode(I.output[N], o.uint32(98).fork()).ldelim();
        if (I.valueInfo != null && I.valueInfo.length) for (var N = 0; N < I.valueInfo.length; ++N) i.onnx.ValueInfoProto.encode(I.valueInfo[N], o.uint32(106).fork()).ldelim();
        if (I.quantizationAnnotation != null && I.quantizationAnnotation.length) for (var N = 0; N < I.quantizationAnnotation.length; ++N) i.onnx.TensorAnnotation.encode(I.quantizationAnnotation[N], o.uint32(114).fork()).ldelim();
        if (I.sparseInitializer != null && I.sparseInitializer.length) for (var N = 0; N < I.sparseInitializer.length; ++N) i.onnx.SparseTensorProto.encode(I.sparseInitializer[N], o.uint32(122).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.GraphProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.node && y.node.length || (y.node = []), y.node.push(i.onnx.NodeProto.decode(I, I.uint32()));
              break;
            }
            case 2: {
              y.name = I.string();
              break;
            }
            case 5: {
              y.initializer && y.initializer.length || (y.initializer = []), y.initializer.push(i.onnx.TensorProto.decode(I, I.uint32()));
              break;
            }
            case 15: {
              y.sparseInitializer && y.sparseInitializer.length || (y.sparseInitializer = []), y.sparseInitializer.push(i.onnx.SparseTensorProto.decode(I, I.uint32()));
              break;
            }
            case 10: {
              y.docString = I.string();
              break;
            }
            case 11: {
              y.input && y.input.length || (y.input = []), y.input.push(i.onnx.ValueInfoProto.decode(I, I.uint32()));
              break;
            }
            case 12: {
              y.output && y.output.length || (y.output = []), y.output.push(i.onnx.ValueInfoProto.decode(I, I.uint32()));
              break;
            }
            case 13: {
              y.valueInfo && y.valueInfo.length || (y.valueInfo = []), y.valueInfo.push(i.onnx.ValueInfoProto.decode(I, I.uint32()));
              break;
            }
            case 14: {
              y.quantizationAnnotation && y.quantizationAnnotation.length || (y.quantizationAnnotation = []), y.quantizationAnnotation.push(i.onnx.TensorAnnotation.decode(I, I.uint32()));
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.node != null && I.hasOwnProperty("node")) {
          if (!Array.isArray(I.node)) return "node: array expected";
          for (var o = 0; o < I.node.length; ++o) {
            var N = i.onnx.NodeProto.verify(I.node[o]);
            if (N) return "node." + N;
          }
        }
        if (I.name != null && I.hasOwnProperty("name") && !C.isString(I.name)) return "name: string expected";
        if (I.initializer != null && I.hasOwnProperty("initializer")) {
          if (!Array.isArray(I.initializer)) return "initializer: array expected";
          for (var o = 0; o < I.initializer.length; ++o) {
            var N = i.onnx.TensorProto.verify(I.initializer[o]);
            if (N) return "initializer." + N;
          }
        }
        if (I.sparseInitializer != null && I.hasOwnProperty("sparseInitializer")) {
          if (!Array.isArray(I.sparseInitializer)) return "sparseInitializer: array expected";
          for (var o = 0; o < I.sparseInitializer.length; ++o) {
            var N = i.onnx.SparseTensorProto.verify(I.sparseInitializer[o]);
            if (N) return "sparseInitializer." + N;
          }
        }
        if (I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString)) return "docString: string expected";
        if (I.input != null && I.hasOwnProperty("input")) {
          if (!Array.isArray(I.input)) return "input: array expected";
          for (var o = 0; o < I.input.length; ++o) {
            var N = i.onnx.ValueInfoProto.verify(I.input[o]);
            if (N) return "input." + N;
          }
        }
        if (I.output != null && I.hasOwnProperty("output")) {
          if (!Array.isArray(I.output)) return "output: array expected";
          for (var o = 0; o < I.output.length; ++o) {
            var N = i.onnx.ValueInfoProto.verify(I.output[o]);
            if (N) return "output." + N;
          }
        }
        if (I.valueInfo != null && I.hasOwnProperty("valueInfo")) {
          if (!Array.isArray(I.valueInfo)) return "valueInfo: array expected";
          for (var o = 0; o < I.valueInfo.length; ++o) {
            var N = i.onnx.ValueInfoProto.verify(I.valueInfo[o]);
            if (N) return "valueInfo." + N;
          }
        }
        if (I.quantizationAnnotation != null && I.hasOwnProperty("quantizationAnnotation")) {
          if (!Array.isArray(I.quantizationAnnotation)) return "quantizationAnnotation: array expected";
          for (var o = 0; o < I.quantizationAnnotation.length; ++o) {
            var N = i.onnx.TensorAnnotation.verify(I.quantizationAnnotation[o]);
            if (N) return "quantizationAnnotation." + N;
          }
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.GraphProto) return I;
        var o = new i.onnx.GraphProto();
        if (I.node) {
          if (!Array.isArray(I.node)) throw TypeError(".onnx.GraphProto.node: array expected");
          o.node = [];
          for (var N = 0; N < I.node.length; ++N) {
            if (typeof I.node[N] != "object") throw TypeError(".onnx.GraphProto.node: object expected");
            o.node[N] = i.onnx.NodeProto.fromObject(I.node[N]);
          }
        }
        if (I.name != null && (o.name = String(I.name)), I.initializer) {
          if (!Array.isArray(I.initializer)) throw TypeError(".onnx.GraphProto.initializer: array expected");
          o.initializer = [];
          for (var N = 0; N < I.initializer.length; ++N) {
            if (typeof I.initializer[N] != "object") throw TypeError(".onnx.GraphProto.initializer: object expected");
            o.initializer[N] = i.onnx.TensorProto.fromObject(I.initializer[N]);
          }
        }
        if (I.sparseInitializer) {
          if (!Array.isArray(I.sparseInitializer)) throw TypeError(".onnx.GraphProto.sparseInitializer: array expected");
          o.sparseInitializer = [];
          for (var N = 0; N < I.sparseInitializer.length; ++N) {
            if (typeof I.sparseInitializer[N] != "object") throw TypeError(".onnx.GraphProto.sparseInitializer: object expected");
            o.sparseInitializer[N] = i.onnx.SparseTensorProto.fromObject(I.sparseInitializer[N]);
          }
        }
        if (I.docString != null && (o.docString = String(I.docString)), I.input) {
          if (!Array.isArray(I.input)) throw TypeError(".onnx.GraphProto.input: array expected");
          o.input = [];
          for (var N = 0; N < I.input.length; ++N) {
            if (typeof I.input[N] != "object") throw TypeError(".onnx.GraphProto.input: object expected");
            o.input[N] = i.onnx.ValueInfoProto.fromObject(I.input[N]);
          }
        }
        if (I.output) {
          if (!Array.isArray(I.output)) throw TypeError(".onnx.GraphProto.output: array expected");
          o.output = [];
          for (var N = 0; N < I.output.length; ++N) {
            if (typeof I.output[N] != "object") throw TypeError(".onnx.GraphProto.output: object expected");
            o.output[N] = i.onnx.ValueInfoProto.fromObject(I.output[N]);
          }
        }
        if (I.valueInfo) {
          if (!Array.isArray(I.valueInfo)) throw TypeError(".onnx.GraphProto.valueInfo: array expected");
          o.valueInfo = [];
          for (var N = 0; N < I.valueInfo.length; ++N) {
            if (typeof I.valueInfo[N] != "object") throw TypeError(".onnx.GraphProto.valueInfo: object expected");
            o.valueInfo[N] = i.onnx.ValueInfoProto.fromObject(I.valueInfo[N]);
          }
        }
        if (I.quantizationAnnotation) {
          if (!Array.isArray(I.quantizationAnnotation)) throw TypeError(".onnx.GraphProto.quantizationAnnotation: array expected");
          o.quantizationAnnotation = [];
          for (var N = 0; N < I.quantizationAnnotation.length; ++N) {
            if (typeof I.quantizationAnnotation[N] != "object") throw TypeError(".onnx.GraphProto.quantizationAnnotation: object expected");
            o.quantizationAnnotation[N] = i.onnx.TensorAnnotation.fromObject(I.quantizationAnnotation[N]);
          }
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.node = [], N.initializer = [], N.input = [], N.output = [], N.valueInfo = [], N.quantizationAnnotation = [], N.sparseInitializer = []), o.defaults && (N.name = "", N.docString = ""), I.node && I.node.length) {
          N.node = [];
          for (var y = 0; y < I.node.length; ++y) N.node[y] = i.onnx.NodeProto.toObject(I.node[y], o);
        }
        if (I.name != null && I.hasOwnProperty("name") && (N.name = I.name), I.initializer && I.initializer.length) {
          N.initializer = [];
          for (var y = 0; y < I.initializer.length; ++y) N.initializer[y] = i.onnx.TensorProto.toObject(I.initializer[y], o);
        }
        if (I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), I.input && I.input.length) {
          N.input = [];
          for (var y = 0; y < I.input.length; ++y) N.input[y] = i.onnx.ValueInfoProto.toObject(I.input[y], o);
        }
        if (I.output && I.output.length) {
          N.output = [];
          for (var y = 0; y < I.output.length; ++y) N.output[y] = i.onnx.ValueInfoProto.toObject(I.output[y], o);
        }
        if (I.valueInfo && I.valueInfo.length) {
          N.valueInfo = [];
          for (var y = 0; y < I.valueInfo.length; ++y) N.valueInfo[y] = i.onnx.ValueInfoProto.toObject(I.valueInfo[y], o);
        }
        if (I.quantizationAnnotation && I.quantizationAnnotation.length) {
          N.quantizationAnnotation = [];
          for (var y = 0; y < I.quantizationAnnotation.length; ++y) N.quantizationAnnotation[y] = i.onnx.TensorAnnotation.toObject(I.quantizationAnnotation[y], o);
        }
        if (I.sparseInitializer && I.sparseInitializer.length) {
          N.sparseInitializer = [];
          for (var y = 0; y < I.sparseInitializer.length; ++y) N.sparseInitializer[y] = i.onnx.SparseTensorProto.toObject(I.sparseInitializer[y], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.GraphProto";
      }, M;
    }(), U.TensorProto = function() {
      function M(I) {
        if (this.dims = [], this.floatData = [], this.int32Data = [], this.stringData = [], this.int64Data = [], this.externalData = [], this.doubleData = [], this.uint64Data = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.dims = C.emptyArray, M.prototype.dataType = 0, M.prototype.segment = null, M.prototype.floatData = C.emptyArray, M.prototype.int32Data = C.emptyArray, M.prototype.stringData = C.emptyArray, M.prototype.int64Data = C.emptyArray, M.prototype.name = "", M.prototype.docString = "", M.prototype.rawData = C.newBuffer([]), M.prototype.externalData = C.emptyArray, M.prototype.dataLocation = 0, M.prototype.doubleData = C.emptyArray, M.prototype.uint64Data = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.dims != null && I.dims.length) {
          o.uint32(10).fork();
          for (var N = 0; N < I.dims.length; ++N) o.int64(I.dims[N]);
          o.ldelim();
        }
        if (I.dataType != null && Object.hasOwnProperty.call(I, "dataType") && o.uint32(16).int32(I.dataType), I.segment != null && Object.hasOwnProperty.call(I, "segment") && i.onnx.TensorProto.Segment.encode(I.segment, o.uint32(26).fork()).ldelim(), I.floatData != null && I.floatData.length) {
          o.uint32(34).fork();
          for (var N = 0; N < I.floatData.length; ++N) o.float(I.floatData[N]);
          o.ldelim();
        }
        if (I.int32Data != null && I.int32Data.length) {
          o.uint32(42).fork();
          for (var N = 0; N < I.int32Data.length; ++N) o.int32(I.int32Data[N]);
          o.ldelim();
        }
        if (I.stringData != null && I.stringData.length) for (var N = 0; N < I.stringData.length; ++N) o.uint32(50).bytes(I.stringData[N]);
        if (I.int64Data != null && I.int64Data.length) {
          o.uint32(58).fork();
          for (var N = 0; N < I.int64Data.length; ++N) o.int64(I.int64Data[N]);
          o.ldelim();
        }
        if (I.name != null && Object.hasOwnProperty.call(I, "name") && o.uint32(66).string(I.name), I.rawData != null && Object.hasOwnProperty.call(I, "rawData") && o.uint32(74).bytes(I.rawData), I.doubleData != null && I.doubleData.length) {
          o.uint32(82).fork();
          for (var N = 0; N < I.doubleData.length; ++N) o.double(I.doubleData[N]);
          o.ldelim();
        }
        if (I.uint64Data != null && I.uint64Data.length) {
          o.uint32(90).fork();
          for (var N = 0; N < I.uint64Data.length; ++N) o.uint64(I.uint64Data[N]);
          o.ldelim();
        }
        if (I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(98).string(I.docString), I.externalData != null && I.externalData.length) for (var N = 0; N < I.externalData.length; ++N) i.onnx.StringStringEntryProto.encode(I.externalData[N], o.uint32(106).fork()).ldelim();
        return I.dataLocation != null && Object.hasOwnProperty.call(I, "dataLocation") && o.uint32(112).int32(I.dataLocation), o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.TensorProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              if (y.dims && y.dims.length || (y.dims = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.dims.push(I.int64());
              else y.dims.push(I.int64());
              break;
            }
            case 2: {
              y.dataType = I.int32();
              break;
            }
            case 3: {
              y.segment = i.onnx.TensorProto.Segment.decode(I, I.uint32());
              break;
            }
            case 4: {
              if (y.floatData && y.floatData.length || (y.floatData = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.floatData.push(I.float());
              else y.floatData.push(I.float());
              break;
            }
            case 5: {
              if (y.int32Data && y.int32Data.length || (y.int32Data = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.int32Data.push(I.int32());
              else y.int32Data.push(I.int32());
              break;
            }
            case 6: {
              y.stringData && y.stringData.length || (y.stringData = []), y.stringData.push(I.bytes());
              break;
            }
            case 7: {
              if (y.int64Data && y.int64Data.length || (y.int64Data = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.int64Data.push(I.int64());
              else y.int64Data.push(I.int64());
              break;
            }
            case 8: {
              y.name = I.string();
              break;
            }
            case 12: {
              y.docString = I.string();
              break;
            }
            case 9: {
              y.rawData = I.bytes();
              break;
            }
            case 13: {
              y.externalData && y.externalData.length || (y.externalData = []), y.externalData.push(i.onnx.StringStringEntryProto.decode(I, I.uint32()));
              break;
            }
            case 14: {
              y.dataLocation = I.int32();
              break;
            }
            case 10: {
              if (y.doubleData && y.doubleData.length || (y.doubleData = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.doubleData.push(I.double());
              else y.doubleData.push(I.double());
              break;
            }
            case 11: {
              if (y.uint64Data && y.uint64Data.length || (y.uint64Data = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.uint64Data.push(I.uint64());
              else y.uint64Data.push(I.uint64());
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.dims != null && I.hasOwnProperty("dims")) {
          if (!Array.isArray(I.dims)) return "dims: array expected";
          for (var o = 0; o < I.dims.length; ++o) if (!C.isInteger(I.dims[o]) && !(I.dims[o] && C.isInteger(I.dims[o].low) && C.isInteger(I.dims[o].high))) return "dims: integer|Long[] expected";
        }
        if (I.dataType != null && I.hasOwnProperty("dataType") && !C.isInteger(I.dataType)) return "dataType: integer expected";
        if (I.segment != null && I.hasOwnProperty("segment")) {
          var N = i.onnx.TensorProto.Segment.verify(I.segment);
          if (N) return "segment." + N;
        }
        if (I.floatData != null && I.hasOwnProperty("floatData")) {
          if (!Array.isArray(I.floatData)) return "floatData: array expected";
          for (var o = 0; o < I.floatData.length; ++o) if (typeof I.floatData[o] != "number") return "floatData: number[] expected";
        }
        if (I.int32Data != null && I.hasOwnProperty("int32Data")) {
          if (!Array.isArray(I.int32Data)) return "int32Data: array expected";
          for (var o = 0; o < I.int32Data.length; ++o) if (!C.isInteger(I.int32Data[o])) return "int32Data: integer[] expected";
        }
        if (I.stringData != null && I.hasOwnProperty("stringData")) {
          if (!Array.isArray(I.stringData)) return "stringData: array expected";
          for (var o = 0; o < I.stringData.length; ++o) if (!(I.stringData[o] && typeof I.stringData[o].length == "number" || C.isString(I.stringData[o]))) return "stringData: buffer[] expected";
        }
        if (I.int64Data != null && I.hasOwnProperty("int64Data")) {
          if (!Array.isArray(I.int64Data)) return "int64Data: array expected";
          for (var o = 0; o < I.int64Data.length; ++o) if (!C.isInteger(I.int64Data[o]) && !(I.int64Data[o] && C.isInteger(I.int64Data[o].low) && C.isInteger(I.int64Data[o].high))) return "int64Data: integer|Long[] expected";
        }
        if (I.name != null && I.hasOwnProperty("name") && !C.isString(I.name)) return "name: string expected";
        if (I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString)) return "docString: string expected";
        if (I.rawData != null && I.hasOwnProperty("rawData") && !(I.rawData && typeof I.rawData.length == "number" || C.isString(I.rawData))) return "rawData: buffer expected";
        if (I.externalData != null && I.hasOwnProperty("externalData")) {
          if (!Array.isArray(I.externalData)) return "externalData: array expected";
          for (var o = 0; o < I.externalData.length; ++o) {
            var N = i.onnx.StringStringEntryProto.verify(I.externalData[o]);
            if (N) return "externalData." + N;
          }
        }
        if (I.dataLocation != null && I.hasOwnProperty("dataLocation")) switch (I.dataLocation) {
          default:
            return "dataLocation: enum value expected";
          case 0:
          case 1:
            break;
        }
        if (I.doubleData != null && I.hasOwnProperty("doubleData")) {
          if (!Array.isArray(I.doubleData)) return "doubleData: array expected";
          for (var o = 0; o < I.doubleData.length; ++o) if (typeof I.doubleData[o] != "number") return "doubleData: number[] expected";
        }
        if (I.uint64Data != null && I.hasOwnProperty("uint64Data")) {
          if (!Array.isArray(I.uint64Data)) return "uint64Data: array expected";
          for (var o = 0; o < I.uint64Data.length; ++o) if (!C.isInteger(I.uint64Data[o]) && !(I.uint64Data[o] && C.isInteger(I.uint64Data[o].low) && C.isInteger(I.uint64Data[o].high))) return "uint64Data: integer|Long[] expected";
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.TensorProto) return I;
        var o = new i.onnx.TensorProto();
        if (I.dims) {
          if (!Array.isArray(I.dims)) throw TypeError(".onnx.TensorProto.dims: array expected");
          o.dims = [];
          for (var N = 0; N < I.dims.length; ++N) C.Long ? (o.dims[N] = C.Long.fromValue(I.dims[N])).unsigned = !1 : typeof I.dims[N] == "string" ? o.dims[N] = parseInt(I.dims[N], 10) : typeof I.dims[N] == "number" ? o.dims[N] = I.dims[N] : typeof I.dims[N] == "object" && (o.dims[N] = new C.LongBits(I.dims[N].low >>> 0, I.dims[N].high >>> 0).toNumber());
        }
        if (I.dataType != null && (o.dataType = I.dataType | 0), I.segment != null) {
          if (typeof I.segment != "object") throw TypeError(".onnx.TensorProto.segment: object expected");
          o.segment = i.onnx.TensorProto.Segment.fromObject(I.segment);
        }
        if (I.floatData) {
          if (!Array.isArray(I.floatData)) throw TypeError(".onnx.TensorProto.floatData: array expected");
          o.floatData = [];
          for (var N = 0; N < I.floatData.length; ++N) o.floatData[N] = Number(I.floatData[N]);
        }
        if (I.int32Data) {
          if (!Array.isArray(I.int32Data)) throw TypeError(".onnx.TensorProto.int32Data: array expected");
          o.int32Data = [];
          for (var N = 0; N < I.int32Data.length; ++N) o.int32Data[N] = I.int32Data[N] | 0;
        }
        if (I.stringData) {
          if (!Array.isArray(I.stringData)) throw TypeError(".onnx.TensorProto.stringData: array expected");
          o.stringData = [];
          for (var N = 0; N < I.stringData.length; ++N) typeof I.stringData[N] == "string" ? C.base64.decode(I.stringData[N], o.stringData[N] = C.newBuffer(C.base64.length(I.stringData[N])), 0) : I.stringData[N].length >= 0 && (o.stringData[N] = I.stringData[N]);
        }
        if (I.int64Data) {
          if (!Array.isArray(I.int64Data)) throw TypeError(".onnx.TensorProto.int64Data: array expected");
          o.int64Data = [];
          for (var N = 0; N < I.int64Data.length; ++N) C.Long ? (o.int64Data[N] = C.Long.fromValue(I.int64Data[N])).unsigned = !1 : typeof I.int64Data[N] == "string" ? o.int64Data[N] = parseInt(I.int64Data[N], 10) : typeof I.int64Data[N] == "number" ? o.int64Data[N] = I.int64Data[N] : typeof I.int64Data[N] == "object" && (o.int64Data[N] = new C.LongBits(I.int64Data[N].low >>> 0, I.int64Data[N].high >>> 0).toNumber());
        }
        if (I.name != null && (o.name = String(I.name)), I.docString != null && (o.docString = String(I.docString)), I.rawData != null && (typeof I.rawData == "string" ? C.base64.decode(I.rawData, o.rawData = C.newBuffer(C.base64.length(I.rawData)), 0) : I.rawData.length >= 0 && (o.rawData = I.rawData)), I.externalData) {
          if (!Array.isArray(I.externalData)) throw TypeError(".onnx.TensorProto.externalData: array expected");
          o.externalData = [];
          for (var N = 0; N < I.externalData.length; ++N) {
            if (typeof I.externalData[N] != "object") throw TypeError(".onnx.TensorProto.externalData: object expected");
            o.externalData[N] = i.onnx.StringStringEntryProto.fromObject(I.externalData[N]);
          }
        }
        switch (I.dataLocation) {
          default:
            if (typeof I.dataLocation == "number") {
              o.dataLocation = I.dataLocation;
              break;
            }
            break;
          case "DEFAULT":
          case 0:
            o.dataLocation = 0;
            break;
          case "EXTERNAL":
          case 1:
            o.dataLocation = 1;
            break;
        }
        if (I.doubleData) {
          if (!Array.isArray(I.doubleData)) throw TypeError(".onnx.TensorProto.doubleData: array expected");
          o.doubleData = [];
          for (var N = 0; N < I.doubleData.length; ++N) o.doubleData[N] = Number(I.doubleData[N]);
        }
        if (I.uint64Data) {
          if (!Array.isArray(I.uint64Data)) throw TypeError(".onnx.TensorProto.uint64Data: array expected");
          o.uint64Data = [];
          for (var N = 0; N < I.uint64Data.length; ++N) C.Long ? (o.uint64Data[N] = C.Long.fromValue(I.uint64Data[N])).unsigned = !0 : typeof I.uint64Data[N] == "string" ? o.uint64Data[N] = parseInt(I.uint64Data[N], 10) : typeof I.uint64Data[N] == "number" ? o.uint64Data[N] = I.uint64Data[N] : typeof I.uint64Data[N] == "object" && (o.uint64Data[N] = new C.LongBits(I.uint64Data[N].low >>> 0, I.uint64Data[N].high >>> 0).toNumber(!0));
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.dims = [], N.floatData = [], N.int32Data = [], N.stringData = [], N.int64Data = [], N.doubleData = [], N.uint64Data = [], N.externalData = []), o.defaults && (N.dataType = 0, N.segment = null, N.name = "", o.bytes === String ? N.rawData = "" : (N.rawData = [], o.bytes !== Array && (N.rawData = C.newBuffer(N.rawData))), N.docString = "", N.dataLocation = o.enums === String ? "DEFAULT" : 0), I.dims && I.dims.length) {
          N.dims = [];
          for (var y = 0; y < I.dims.length; ++y) typeof I.dims[y] == "number" ? N.dims[y] = o.longs === String ? String(I.dims[y]) : I.dims[y] : N.dims[y] = o.longs === String ? C.Long.prototype.toString.call(I.dims[y]) : o.longs === Number ? new C.LongBits(I.dims[y].low >>> 0, I.dims[y].high >>> 0).toNumber() : I.dims[y];
        }
        if (I.dataType != null && I.hasOwnProperty("dataType") && (N.dataType = I.dataType), I.segment != null && I.hasOwnProperty("segment") && (N.segment = i.onnx.TensorProto.Segment.toObject(I.segment, o)), I.floatData && I.floatData.length) {
          N.floatData = [];
          for (var y = 0; y < I.floatData.length; ++y) N.floatData[y] = o.json && !isFinite(I.floatData[y]) ? String(I.floatData[y]) : I.floatData[y];
        }
        if (I.int32Data && I.int32Data.length) {
          N.int32Data = [];
          for (var y = 0; y < I.int32Data.length; ++y) N.int32Data[y] = I.int32Data[y];
        }
        if (I.stringData && I.stringData.length) {
          N.stringData = [];
          for (var y = 0; y < I.stringData.length; ++y) N.stringData[y] = o.bytes === String ? C.base64.encode(I.stringData[y], 0, I.stringData[y].length) : o.bytes === Array ? Array.prototype.slice.call(I.stringData[y]) : I.stringData[y];
        }
        if (I.int64Data && I.int64Data.length) {
          N.int64Data = [];
          for (var y = 0; y < I.int64Data.length; ++y) typeof I.int64Data[y] == "number" ? N.int64Data[y] = o.longs === String ? String(I.int64Data[y]) : I.int64Data[y] : N.int64Data[y] = o.longs === String ? C.Long.prototype.toString.call(I.int64Data[y]) : o.longs === Number ? new C.LongBits(I.int64Data[y].low >>> 0, I.int64Data[y].high >>> 0).toNumber() : I.int64Data[y];
        }
        if (I.name != null && I.hasOwnProperty("name") && (N.name = I.name), I.rawData != null && I.hasOwnProperty("rawData") && (N.rawData = o.bytes === String ? C.base64.encode(I.rawData, 0, I.rawData.length) : o.bytes === Array ? Array.prototype.slice.call(I.rawData) : I.rawData), I.doubleData && I.doubleData.length) {
          N.doubleData = [];
          for (var y = 0; y < I.doubleData.length; ++y) N.doubleData[y] = o.json && !isFinite(I.doubleData[y]) ? String(I.doubleData[y]) : I.doubleData[y];
        }
        if (I.uint64Data && I.uint64Data.length) {
          N.uint64Data = [];
          for (var y = 0; y < I.uint64Data.length; ++y) typeof I.uint64Data[y] == "number" ? N.uint64Data[y] = o.longs === String ? String(I.uint64Data[y]) : I.uint64Data[y] : N.uint64Data[y] = o.longs === String ? C.Long.prototype.toString.call(I.uint64Data[y]) : o.longs === Number ? new C.LongBits(I.uint64Data[y].low >>> 0, I.uint64Data[y].high >>> 0).toNumber(!0) : I.uint64Data[y];
        }
        if (I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), I.externalData && I.externalData.length) {
          N.externalData = [];
          for (var y = 0; y < I.externalData.length; ++y) N.externalData[y] = i.onnx.StringStringEntryProto.toObject(I.externalData[y], o);
        }
        return I.dataLocation != null && I.hasOwnProperty("dataLocation") && (N.dataLocation = o.enums === String ? i.onnx.TensorProto.DataLocation[I.dataLocation] === void 0 ? I.dataLocation : i.onnx.TensorProto.DataLocation[I.dataLocation] : I.dataLocation), N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.TensorProto";
      }, M.DataType = function() {
        var I = {}, o = Object.create(I);
        return o[I[0] = "UNDEFINED"] = 0, o[I[1] = "FLOAT"] = 1, o[I[2] = "UINT8"] = 2, o[I[3] = "INT8"] = 3, o[I[4] = "UINT16"] = 4, o[I[5] = "INT16"] = 5, o[I[6] = "INT32"] = 6, o[I[7] = "INT64"] = 7, o[I[8] = "STRING"] = 8, o[I[9] = "BOOL"] = 9, o[I[10] = "FLOAT16"] = 10, o[I[11] = "DOUBLE"] = 11, o[I[12] = "UINT32"] = 12, o[I[13] = "UINT64"] = 13, o[I[14] = "COMPLEX64"] = 14, o[I[15] = "COMPLEX128"] = 15, o[I[16] = "BFLOAT16"] = 16, o[I[17] = "FLOAT8E4M3FN"] = 17, o[I[18] = "FLOAT8E4M3FNUZ"] = 18, o[I[19] = "FLOAT8E5M2"] = 19, o[I[20] = "FLOAT8E5M2FNUZ"] = 20, o;
      }(), M.Segment = function() {
        function I(o) {
          if (o) for (var N = Object.keys(o), y = 0; y < N.length; ++y) o[N[y]] != null && (this[N[y]] = o[N[y]]);
        }
        return I.prototype.begin = C.Long ? C.Long.fromBits(0, 0, !1) : 0, I.prototype.end = C.Long ? C.Long.fromBits(0, 0, !1) : 0, I.create = function(o) {
          return new I(o);
        }, I.encode = function(o, N) {
          return N || (N = R.create()), o.begin != null && Object.hasOwnProperty.call(o, "begin") && N.uint32(8).int64(o.begin), o.end != null && Object.hasOwnProperty.call(o, "end") && N.uint32(16).int64(o.end), N;
        }, I.encodeDelimited = function(o, N) {
          return this.encode(o, N).ldelim();
        }, I.decode = function(o, N) {
          o instanceof Q || (o = Q.create(o));
          for (var y = N === void 0 ? o.len : o.pos + N, S = new i.onnx.TensorProto.Segment(); o.pos < y; ) {
            var K = o.uint32();
            switch (K >>> 3) {
              case 1: {
                S.begin = o.int64();
                break;
              }
              case 2: {
                S.end = o.int64();
                break;
              }
              default:
                o.skipType(K & 7);
                break;
            }
          }
          return S;
        }, I.decodeDelimited = function(o) {
          return o instanceof Q || (o = new Q(o)), this.decode(o, o.uint32());
        }, I.verify = function(o) {
          return typeof o != "object" || o === null ? "object expected" : o.begin != null && o.hasOwnProperty("begin") && !C.isInteger(o.begin) && !(o.begin && C.isInteger(o.begin.low) && C.isInteger(o.begin.high)) ? "begin: integer|Long expected" : o.end != null && o.hasOwnProperty("end") && !C.isInteger(o.end) && !(o.end && C.isInteger(o.end.low) && C.isInteger(o.end.high)) ? "end: integer|Long expected" : null;
        }, I.fromObject = function(o) {
          if (o instanceof i.onnx.TensorProto.Segment) return o;
          var N = new i.onnx.TensorProto.Segment();
          return o.begin != null && (C.Long ? (N.begin = C.Long.fromValue(o.begin)).unsigned = !1 : typeof o.begin == "string" ? N.begin = parseInt(o.begin, 10) : typeof o.begin == "number" ? N.begin = o.begin : typeof o.begin == "object" && (N.begin = new C.LongBits(o.begin.low >>> 0, o.begin.high >>> 0).toNumber())), o.end != null && (C.Long ? (N.end = C.Long.fromValue(o.end)).unsigned = !1 : typeof o.end == "string" ? N.end = parseInt(o.end, 10) : typeof o.end == "number" ? N.end = o.end : typeof o.end == "object" && (N.end = new C.LongBits(o.end.low >>> 0, o.end.high >>> 0).toNumber())), N;
        }, I.toObject = function(o, N) {
          N || (N = {});
          var y = {};
          if (N.defaults) {
            if (C.Long) {
              var S = new C.Long(0, 0, !1);
              y.begin = N.longs === String ? S.toString() : N.longs === Number ? S.toNumber() : S;
            } else y.begin = N.longs === String ? "0" : 0;
            if (C.Long) {
              var S = new C.Long(0, 0, !1);
              y.end = N.longs === String ? S.toString() : N.longs === Number ? S.toNumber() : S;
            } else y.end = N.longs === String ? "0" : 0;
          }
          return o.begin != null && o.hasOwnProperty("begin") && (typeof o.begin == "number" ? y.begin = N.longs === String ? String(o.begin) : o.begin : y.begin = N.longs === String ? C.Long.prototype.toString.call(o.begin) : N.longs === Number ? new C.LongBits(o.begin.low >>> 0, o.begin.high >>> 0).toNumber() : o.begin), o.end != null && o.hasOwnProperty("end") && (typeof o.end == "number" ? y.end = N.longs === String ? String(o.end) : o.end : y.end = N.longs === String ? C.Long.prototype.toString.call(o.end) : N.longs === Number ? new C.LongBits(o.end.low >>> 0, o.end.high >>> 0).toNumber() : o.end), y;
        }, I.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, I.getTypeUrl = function(o) {
          return o === void 0 && (o = "type.googleapis.com"), o + "/onnx.TensorProto.Segment";
        }, I;
      }(), M.DataLocation = function() {
        var I = {}, o = Object.create(I);
        return o[I[0] = "DEFAULT"] = 0, o[I[1] = "EXTERNAL"] = 1, o;
      }(), M;
    }(), U.SparseTensorProto = function() {
      function M(I) {
        if (this.dims = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.values = null, M.prototype.indices = null, M.prototype.dims = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.values != null && Object.hasOwnProperty.call(I, "values") && i.onnx.TensorProto.encode(I.values, o.uint32(10).fork()).ldelim(), I.indices != null && Object.hasOwnProperty.call(I, "indices") && i.onnx.TensorProto.encode(I.indices, o.uint32(18).fork()).ldelim(), I.dims != null && I.dims.length) {
          o.uint32(26).fork();
          for (var N = 0; N < I.dims.length; ++N) o.int64(I.dims[N]);
          o.ldelim();
        }
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.SparseTensorProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.values = i.onnx.TensorProto.decode(I, I.uint32());
              break;
            }
            case 2: {
              y.indices = i.onnx.TensorProto.decode(I, I.uint32());
              break;
            }
            case 3: {
              if (y.dims && y.dims.length || (y.dims = []), (S & 7) === 2) for (var K = I.uint32() + I.pos; I.pos < K; ) y.dims.push(I.int64());
              else y.dims.push(I.int64());
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.values != null && I.hasOwnProperty("values")) {
          var o = i.onnx.TensorProto.verify(I.values);
          if (o) return "values." + o;
        }
        if (I.indices != null && I.hasOwnProperty("indices")) {
          var o = i.onnx.TensorProto.verify(I.indices);
          if (o) return "indices." + o;
        }
        if (I.dims != null && I.hasOwnProperty("dims")) {
          if (!Array.isArray(I.dims)) return "dims: array expected";
          for (var N = 0; N < I.dims.length; ++N) if (!C.isInteger(I.dims[N]) && !(I.dims[N] && C.isInteger(I.dims[N].low) && C.isInteger(I.dims[N].high))) return "dims: integer|Long[] expected";
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.SparseTensorProto) return I;
        var o = new i.onnx.SparseTensorProto();
        if (I.values != null) {
          if (typeof I.values != "object") throw TypeError(".onnx.SparseTensorProto.values: object expected");
          o.values = i.onnx.TensorProto.fromObject(I.values);
        }
        if (I.indices != null) {
          if (typeof I.indices != "object") throw TypeError(".onnx.SparseTensorProto.indices: object expected");
          o.indices = i.onnx.TensorProto.fromObject(I.indices);
        }
        if (I.dims) {
          if (!Array.isArray(I.dims)) throw TypeError(".onnx.SparseTensorProto.dims: array expected");
          o.dims = [];
          for (var N = 0; N < I.dims.length; ++N) C.Long ? (o.dims[N] = C.Long.fromValue(I.dims[N])).unsigned = !1 : typeof I.dims[N] == "string" ? o.dims[N] = parseInt(I.dims[N], 10) : typeof I.dims[N] == "number" ? o.dims[N] = I.dims[N] : typeof I.dims[N] == "object" && (o.dims[N] = new C.LongBits(I.dims[N].low >>> 0, I.dims[N].high >>> 0).toNumber());
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.dims = []), o.defaults && (N.values = null, N.indices = null), I.values != null && I.hasOwnProperty("values") && (N.values = i.onnx.TensorProto.toObject(I.values, o)), I.indices != null && I.hasOwnProperty("indices") && (N.indices = i.onnx.TensorProto.toObject(I.indices, o)), I.dims && I.dims.length) {
          N.dims = [];
          for (var y = 0; y < I.dims.length; ++y) typeof I.dims[y] == "number" ? N.dims[y] = o.longs === String ? String(I.dims[y]) : I.dims[y] : N.dims[y] = o.longs === String ? C.Long.prototype.toString.call(I.dims[y]) : o.longs === Number ? new C.LongBits(I.dims[y].low >>> 0, I.dims[y].high >>> 0).toNumber() : I.dims[y];
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.SparseTensorProto";
      }, M;
    }(), U.TensorShapeProto = function() {
      function M(I) {
        if (this.dim = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.dim = C.emptyArray, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.dim != null && I.dim.length) for (var N = 0; N < I.dim.length; ++N) i.onnx.TensorShapeProto.Dimension.encode(I.dim[N], o.uint32(10).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.TensorShapeProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.dim && y.dim.length || (y.dim = []), y.dim.push(i.onnx.TensorShapeProto.Dimension.decode(I, I.uint32()));
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.dim != null && I.hasOwnProperty("dim")) {
          if (!Array.isArray(I.dim)) return "dim: array expected";
          for (var o = 0; o < I.dim.length; ++o) {
            var N = i.onnx.TensorShapeProto.Dimension.verify(I.dim[o]);
            if (N) return "dim." + N;
          }
        }
        return null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.TensorShapeProto) return I;
        var o = new i.onnx.TensorShapeProto();
        if (I.dim) {
          if (!Array.isArray(I.dim)) throw TypeError(".onnx.TensorShapeProto.dim: array expected");
          o.dim = [];
          for (var N = 0; N < I.dim.length; ++N) {
            if (typeof I.dim[N] != "object") throw TypeError(".onnx.TensorShapeProto.dim: object expected");
            o.dim[N] = i.onnx.TensorShapeProto.Dimension.fromObject(I.dim[N]);
          }
        }
        return o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.dim = []), I.dim && I.dim.length) {
          N.dim = [];
          for (var y = 0; y < I.dim.length; ++y) N.dim[y] = i.onnx.TensorShapeProto.Dimension.toObject(I.dim[y], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.TensorShapeProto";
      }, M.Dimension = function() {
        function I(N) {
          if (N) for (var y = Object.keys(N), S = 0; S < y.length; ++S) N[y[S]] != null && (this[y[S]] = N[y[S]]);
        }
        I.prototype.dimValue = null, I.prototype.dimParam = null, I.prototype.denotation = "";
        var o;
        return Object.defineProperty(I.prototype, "value", { get: C.oneOfGetter(o = ["dimValue", "dimParam"]), set: C.oneOfSetter(o) }), I.create = function(N) {
          return new I(N);
        }, I.encode = function(N, y) {
          return y || (y = R.create()), N.dimValue != null && Object.hasOwnProperty.call(N, "dimValue") && y.uint32(8).int64(N.dimValue), N.dimParam != null && Object.hasOwnProperty.call(N, "dimParam") && y.uint32(18).string(N.dimParam), N.denotation != null && Object.hasOwnProperty.call(N, "denotation") && y.uint32(26).string(N.denotation), y;
        }, I.encodeDelimited = function(N, y) {
          return this.encode(N, y).ldelim();
        }, I.decode = function(N, y) {
          N instanceof Q || (N = Q.create(N));
          for (var S = y === void 0 ? N.len : N.pos + y, K = new i.onnx.TensorShapeProto.Dimension(); N.pos < S; ) {
            var L = N.uint32();
            switch (L >>> 3) {
              case 1: {
                K.dimValue = N.int64();
                break;
              }
              case 2: {
                K.dimParam = N.string();
                break;
              }
              case 3: {
                K.denotation = N.string();
                break;
              }
              default:
                N.skipType(L & 7);
                break;
            }
          }
          return K;
        }, I.decodeDelimited = function(N) {
          return N instanceof Q || (N = new Q(N)), this.decode(N, N.uint32());
        }, I.verify = function(N) {
          if (typeof N != "object" || N === null) return "object expected";
          var y = {};
          if (N.dimValue != null && N.hasOwnProperty("dimValue") && (y.value = 1, !C.isInteger(N.dimValue) && !(N.dimValue && C.isInteger(N.dimValue.low) && C.isInteger(N.dimValue.high)))) return "dimValue: integer|Long expected";
          if (N.dimParam != null && N.hasOwnProperty("dimParam")) {
            if (y.value === 1) return "value: multiple values";
            if (y.value = 1, !C.isString(N.dimParam)) return "dimParam: string expected";
          }
          return N.denotation != null && N.hasOwnProperty("denotation") && !C.isString(N.denotation) ? "denotation: string expected" : null;
        }, I.fromObject = function(N) {
          if (N instanceof i.onnx.TensorShapeProto.Dimension) return N;
          var y = new i.onnx.TensorShapeProto.Dimension();
          return N.dimValue != null && (C.Long ? (y.dimValue = C.Long.fromValue(N.dimValue)).unsigned = !1 : typeof N.dimValue == "string" ? y.dimValue = parseInt(N.dimValue, 10) : typeof N.dimValue == "number" ? y.dimValue = N.dimValue : typeof N.dimValue == "object" && (y.dimValue = new C.LongBits(N.dimValue.low >>> 0, N.dimValue.high >>> 0).toNumber())), N.dimParam != null && (y.dimParam = String(N.dimParam)), N.denotation != null && (y.denotation = String(N.denotation)), y;
        }, I.toObject = function(N, y) {
          y || (y = {});
          var S = {};
          return y.defaults && (S.denotation = ""), N.dimValue != null && N.hasOwnProperty("dimValue") && (typeof N.dimValue == "number" ? S.dimValue = y.longs === String ? String(N.dimValue) : N.dimValue : S.dimValue = y.longs === String ? C.Long.prototype.toString.call(N.dimValue) : y.longs === Number ? new C.LongBits(N.dimValue.low >>> 0, N.dimValue.high >>> 0).toNumber() : N.dimValue, y.oneofs && (S.value = "dimValue")), N.dimParam != null && N.hasOwnProperty("dimParam") && (S.dimParam = N.dimParam, y.oneofs && (S.value = "dimParam")), N.denotation != null && N.hasOwnProperty("denotation") && (S.denotation = N.denotation), S;
        }, I.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, I.getTypeUrl = function(N) {
          return N === void 0 && (N = "type.googleapis.com"), N + "/onnx.TensorShapeProto.Dimension";
        }, I;
      }(), M;
    }(), U.TypeProto = function() {
      function M(o) {
        if (o) for (var N = Object.keys(o), y = 0; y < N.length; ++y) o[N[y]] != null && (this[N[y]] = o[N[y]]);
      }
      M.prototype.tensorType = null, M.prototype.sequenceType = null, M.prototype.mapType = null, M.prototype.optionalType = null, M.prototype.sparseTensorType = null, M.prototype.denotation = "";
      var I;
      return Object.defineProperty(M.prototype, "value", { get: C.oneOfGetter(I = ["tensorType", "sequenceType", "mapType", "optionalType", "sparseTensorType"]), set: C.oneOfSetter(I) }), M.create = function(o) {
        return new M(o);
      }, M.encode = function(o, N) {
        return N || (N = R.create()), o.tensorType != null && Object.hasOwnProperty.call(o, "tensorType") && i.onnx.TypeProto.Tensor.encode(o.tensorType, N.uint32(10).fork()).ldelim(), o.sequenceType != null && Object.hasOwnProperty.call(o, "sequenceType") && i.onnx.TypeProto.Sequence.encode(o.sequenceType, N.uint32(34).fork()).ldelim(), o.mapType != null && Object.hasOwnProperty.call(o, "mapType") && i.onnx.TypeProto.Map.encode(o.mapType, N.uint32(42).fork()).ldelim(), o.denotation != null && Object.hasOwnProperty.call(o, "denotation") && N.uint32(50).string(o.denotation), o.sparseTensorType != null && Object.hasOwnProperty.call(o, "sparseTensorType") && i.onnx.TypeProto.SparseTensor.encode(o.sparseTensorType, N.uint32(66).fork()).ldelim(), o.optionalType != null && Object.hasOwnProperty.call(o, "optionalType") && i.onnx.TypeProto.Optional.encode(o.optionalType, N.uint32(74).fork()).ldelim(), N;
      }, M.encodeDelimited = function(o, N) {
        return this.encode(o, N).ldelim();
      }, M.decode = function(o, N) {
        o instanceof Q || (o = Q.create(o));
        for (var y = N === void 0 ? o.len : o.pos + N, S = new i.onnx.TypeProto(); o.pos < y; ) {
          var K = o.uint32();
          switch (K >>> 3) {
            case 1: {
              S.tensorType = i.onnx.TypeProto.Tensor.decode(o, o.uint32());
              break;
            }
            case 4: {
              S.sequenceType = i.onnx.TypeProto.Sequence.decode(o, o.uint32());
              break;
            }
            case 5: {
              S.mapType = i.onnx.TypeProto.Map.decode(o, o.uint32());
              break;
            }
            case 9: {
              S.optionalType = i.onnx.TypeProto.Optional.decode(o, o.uint32());
              break;
            }
            case 8: {
              S.sparseTensorType = i.onnx.TypeProto.SparseTensor.decode(o, o.uint32());
              break;
            }
            case 6: {
              S.denotation = o.string();
              break;
            }
            default:
              o.skipType(K & 7);
              break;
          }
        }
        return S;
      }, M.decodeDelimited = function(o) {
        return o instanceof Q || (o = new Q(o)), this.decode(o, o.uint32());
      }, M.verify = function(o) {
        if (typeof o != "object" || o === null) return "object expected";
        var N = {};
        if (o.tensorType != null && o.hasOwnProperty("tensorType")) {
          N.value = 1;
          {
            var y = i.onnx.TypeProto.Tensor.verify(o.tensorType);
            if (y) return "tensorType." + y;
          }
        }
        if (o.sequenceType != null && o.hasOwnProperty("sequenceType")) {
          if (N.value === 1) return "value: multiple values";
          N.value = 1;
          {
            var y = i.onnx.TypeProto.Sequence.verify(o.sequenceType);
            if (y) return "sequenceType." + y;
          }
        }
        if (o.mapType != null && o.hasOwnProperty("mapType")) {
          if (N.value === 1) return "value: multiple values";
          N.value = 1;
          {
            var y = i.onnx.TypeProto.Map.verify(o.mapType);
            if (y) return "mapType." + y;
          }
        }
        if (o.optionalType != null && o.hasOwnProperty("optionalType")) {
          if (N.value === 1) return "value: multiple values";
          N.value = 1;
          {
            var y = i.onnx.TypeProto.Optional.verify(o.optionalType);
            if (y) return "optionalType." + y;
          }
        }
        if (o.sparseTensorType != null && o.hasOwnProperty("sparseTensorType")) {
          if (N.value === 1) return "value: multiple values";
          N.value = 1;
          {
            var y = i.onnx.TypeProto.SparseTensor.verify(o.sparseTensorType);
            if (y) return "sparseTensorType." + y;
          }
        }
        return o.denotation != null && o.hasOwnProperty("denotation") && !C.isString(o.denotation) ? "denotation: string expected" : null;
      }, M.fromObject = function(o) {
        if (o instanceof i.onnx.TypeProto) return o;
        var N = new i.onnx.TypeProto();
        if (o.tensorType != null) {
          if (typeof o.tensorType != "object") throw TypeError(".onnx.TypeProto.tensorType: object expected");
          N.tensorType = i.onnx.TypeProto.Tensor.fromObject(o.tensorType);
        }
        if (o.sequenceType != null) {
          if (typeof o.sequenceType != "object") throw TypeError(".onnx.TypeProto.sequenceType: object expected");
          N.sequenceType = i.onnx.TypeProto.Sequence.fromObject(o.sequenceType);
        }
        if (o.mapType != null) {
          if (typeof o.mapType != "object") throw TypeError(".onnx.TypeProto.mapType: object expected");
          N.mapType = i.onnx.TypeProto.Map.fromObject(o.mapType);
        }
        if (o.optionalType != null) {
          if (typeof o.optionalType != "object") throw TypeError(".onnx.TypeProto.optionalType: object expected");
          N.optionalType = i.onnx.TypeProto.Optional.fromObject(o.optionalType);
        }
        if (o.sparseTensorType != null) {
          if (typeof o.sparseTensorType != "object") throw TypeError(".onnx.TypeProto.sparseTensorType: object expected");
          N.sparseTensorType = i.onnx.TypeProto.SparseTensor.fromObject(o.sparseTensorType);
        }
        return o.denotation != null && (N.denotation = String(o.denotation)), N;
      }, M.toObject = function(o, N) {
        N || (N = {});
        var y = {};
        return N.defaults && (y.denotation = ""), o.tensorType != null && o.hasOwnProperty("tensorType") && (y.tensorType = i.onnx.TypeProto.Tensor.toObject(o.tensorType, N), N.oneofs && (y.value = "tensorType")), o.sequenceType != null && o.hasOwnProperty("sequenceType") && (y.sequenceType = i.onnx.TypeProto.Sequence.toObject(o.sequenceType, N), N.oneofs && (y.value = "sequenceType")), o.mapType != null && o.hasOwnProperty("mapType") && (y.mapType = i.onnx.TypeProto.Map.toObject(o.mapType, N), N.oneofs && (y.value = "mapType")), o.denotation != null && o.hasOwnProperty("denotation") && (y.denotation = o.denotation), o.sparseTensorType != null && o.hasOwnProperty("sparseTensorType") && (y.sparseTensorType = i.onnx.TypeProto.SparseTensor.toObject(o.sparseTensorType, N), N.oneofs && (y.value = "sparseTensorType")), o.optionalType != null && o.hasOwnProperty("optionalType") && (y.optionalType = i.onnx.TypeProto.Optional.toObject(o.optionalType, N), N.oneofs && (y.value = "optionalType")), y;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(o) {
        return o === void 0 && (o = "type.googleapis.com"), o + "/onnx.TypeProto";
      }, M.Tensor = function() {
        function o(N) {
          if (N) for (var y = Object.keys(N), S = 0; S < y.length; ++S) N[y[S]] != null && (this[y[S]] = N[y[S]]);
        }
        return o.prototype.elemType = 0, o.prototype.shape = null, o.create = function(N) {
          return new o(N);
        }, o.encode = function(N, y) {
          return y || (y = R.create()), N.elemType != null && Object.hasOwnProperty.call(N, "elemType") && y.uint32(8).int32(N.elemType), N.shape != null && Object.hasOwnProperty.call(N, "shape") && i.onnx.TensorShapeProto.encode(N.shape, y.uint32(18).fork()).ldelim(), y;
        }, o.encodeDelimited = function(N, y) {
          return this.encode(N, y).ldelim();
        }, o.decode = function(N, y) {
          N instanceof Q || (N = Q.create(N));
          for (var S = y === void 0 ? N.len : N.pos + y, K = new i.onnx.TypeProto.Tensor(); N.pos < S; ) {
            var L = N.uint32();
            switch (L >>> 3) {
              case 1: {
                K.elemType = N.int32();
                break;
              }
              case 2: {
                K.shape = i.onnx.TensorShapeProto.decode(N, N.uint32());
                break;
              }
              default:
                N.skipType(L & 7);
                break;
            }
          }
          return K;
        }, o.decodeDelimited = function(N) {
          return N instanceof Q || (N = new Q(N)), this.decode(N, N.uint32());
        }, o.verify = function(N) {
          if (typeof N != "object" || N === null) return "object expected";
          if (N.elemType != null && N.hasOwnProperty("elemType") && !C.isInteger(N.elemType)) return "elemType: integer expected";
          if (N.shape != null && N.hasOwnProperty("shape")) {
            var y = i.onnx.TensorShapeProto.verify(N.shape);
            if (y) return "shape." + y;
          }
          return null;
        }, o.fromObject = function(N) {
          if (N instanceof i.onnx.TypeProto.Tensor) return N;
          var y = new i.onnx.TypeProto.Tensor();
          if (N.elemType != null && (y.elemType = N.elemType | 0), N.shape != null) {
            if (typeof N.shape != "object") throw TypeError(".onnx.TypeProto.Tensor.shape: object expected");
            y.shape = i.onnx.TensorShapeProto.fromObject(N.shape);
          }
          return y;
        }, o.toObject = function(N, y) {
          y || (y = {});
          var S = {};
          return y.defaults && (S.elemType = 0, S.shape = null), N.elemType != null && N.hasOwnProperty("elemType") && (S.elemType = N.elemType), N.shape != null && N.hasOwnProperty("shape") && (S.shape = i.onnx.TensorShapeProto.toObject(N.shape, y)), S;
        }, o.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, o.getTypeUrl = function(N) {
          return N === void 0 && (N = "type.googleapis.com"), N + "/onnx.TypeProto.Tensor";
        }, o;
      }(), M.Sequence = function() {
        function o(N) {
          if (N) for (var y = Object.keys(N), S = 0; S < y.length; ++S) N[y[S]] != null && (this[y[S]] = N[y[S]]);
        }
        return o.prototype.elemType = null, o.create = function(N) {
          return new o(N);
        }, o.encode = function(N, y) {
          return y || (y = R.create()), N.elemType != null && Object.hasOwnProperty.call(N, "elemType") && i.onnx.TypeProto.encode(N.elemType, y.uint32(10).fork()).ldelim(), y;
        }, o.encodeDelimited = function(N, y) {
          return this.encode(N, y).ldelim();
        }, o.decode = function(N, y) {
          N instanceof Q || (N = Q.create(N));
          for (var S = y === void 0 ? N.len : N.pos + y, K = new i.onnx.TypeProto.Sequence(); N.pos < S; ) {
            var L = N.uint32();
            switch (L >>> 3) {
              case 1: {
                K.elemType = i.onnx.TypeProto.decode(N, N.uint32());
                break;
              }
              default:
                N.skipType(L & 7);
                break;
            }
          }
          return K;
        }, o.decodeDelimited = function(N) {
          return N instanceof Q || (N = new Q(N)), this.decode(N, N.uint32());
        }, o.verify = function(N) {
          if (typeof N != "object" || N === null) return "object expected";
          if (N.elemType != null && N.hasOwnProperty("elemType")) {
            var y = i.onnx.TypeProto.verify(N.elemType);
            if (y) return "elemType." + y;
          }
          return null;
        }, o.fromObject = function(N) {
          if (N instanceof i.onnx.TypeProto.Sequence) return N;
          var y = new i.onnx.TypeProto.Sequence();
          if (N.elemType != null) {
            if (typeof N.elemType != "object") throw TypeError(".onnx.TypeProto.Sequence.elemType: object expected");
            y.elemType = i.onnx.TypeProto.fromObject(N.elemType);
          }
          return y;
        }, o.toObject = function(N, y) {
          y || (y = {});
          var S = {};
          return y.defaults && (S.elemType = null), N.elemType != null && N.hasOwnProperty("elemType") && (S.elemType = i.onnx.TypeProto.toObject(N.elemType, y)), S;
        }, o.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, o.getTypeUrl = function(N) {
          return N === void 0 && (N = "type.googleapis.com"), N + "/onnx.TypeProto.Sequence";
        }, o;
      }(), M.Map = function() {
        function o(N) {
          if (N) for (var y = Object.keys(N), S = 0; S < y.length; ++S) N[y[S]] != null && (this[y[S]] = N[y[S]]);
        }
        return o.prototype.keyType = 0, o.prototype.valueType = null, o.create = function(N) {
          return new o(N);
        }, o.encode = function(N, y) {
          return y || (y = R.create()), N.keyType != null && Object.hasOwnProperty.call(N, "keyType") && y.uint32(8).int32(N.keyType), N.valueType != null && Object.hasOwnProperty.call(N, "valueType") && i.onnx.TypeProto.encode(N.valueType, y.uint32(18).fork()).ldelim(), y;
        }, o.encodeDelimited = function(N, y) {
          return this.encode(N, y).ldelim();
        }, o.decode = function(N, y) {
          N instanceof Q || (N = Q.create(N));
          for (var S = y === void 0 ? N.len : N.pos + y, K = new i.onnx.TypeProto.Map(); N.pos < S; ) {
            var L = N.uint32();
            switch (L >>> 3) {
              case 1: {
                K.keyType = N.int32();
                break;
              }
              case 2: {
                K.valueType = i.onnx.TypeProto.decode(N, N.uint32());
                break;
              }
              default:
                N.skipType(L & 7);
                break;
            }
          }
          return K;
        }, o.decodeDelimited = function(N) {
          return N instanceof Q || (N = new Q(N)), this.decode(N, N.uint32());
        }, o.verify = function(N) {
          if (typeof N != "object" || N === null) return "object expected";
          if (N.keyType != null && N.hasOwnProperty("keyType") && !C.isInteger(N.keyType)) return "keyType: integer expected";
          if (N.valueType != null && N.hasOwnProperty("valueType")) {
            var y = i.onnx.TypeProto.verify(N.valueType);
            if (y) return "valueType." + y;
          }
          return null;
        }, o.fromObject = function(N) {
          if (N instanceof i.onnx.TypeProto.Map) return N;
          var y = new i.onnx.TypeProto.Map();
          if (N.keyType != null && (y.keyType = N.keyType | 0), N.valueType != null) {
            if (typeof N.valueType != "object") throw TypeError(".onnx.TypeProto.Map.valueType: object expected");
            y.valueType = i.onnx.TypeProto.fromObject(N.valueType);
          }
          return y;
        }, o.toObject = function(N, y) {
          y || (y = {});
          var S = {};
          return y.defaults && (S.keyType = 0, S.valueType = null), N.keyType != null && N.hasOwnProperty("keyType") && (S.keyType = N.keyType), N.valueType != null && N.hasOwnProperty("valueType") && (S.valueType = i.onnx.TypeProto.toObject(N.valueType, y)), S;
        }, o.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, o.getTypeUrl = function(N) {
          return N === void 0 && (N = "type.googleapis.com"), N + "/onnx.TypeProto.Map";
        }, o;
      }(), M.Optional = function() {
        function o(N) {
          if (N) for (var y = Object.keys(N), S = 0; S < y.length; ++S) N[y[S]] != null && (this[y[S]] = N[y[S]]);
        }
        return o.prototype.elemType = null, o.create = function(N) {
          return new o(N);
        }, o.encode = function(N, y) {
          return y || (y = R.create()), N.elemType != null && Object.hasOwnProperty.call(N, "elemType") && i.onnx.TypeProto.encode(N.elemType, y.uint32(10).fork()).ldelim(), y;
        }, o.encodeDelimited = function(N, y) {
          return this.encode(N, y).ldelim();
        }, o.decode = function(N, y) {
          N instanceof Q || (N = Q.create(N));
          for (var S = y === void 0 ? N.len : N.pos + y, K = new i.onnx.TypeProto.Optional(); N.pos < S; ) {
            var L = N.uint32();
            switch (L >>> 3) {
              case 1: {
                K.elemType = i.onnx.TypeProto.decode(N, N.uint32());
                break;
              }
              default:
                N.skipType(L & 7);
                break;
            }
          }
          return K;
        }, o.decodeDelimited = function(N) {
          return N instanceof Q || (N = new Q(N)), this.decode(N, N.uint32());
        }, o.verify = function(N) {
          if (typeof N != "object" || N === null) return "object expected";
          if (N.elemType != null && N.hasOwnProperty("elemType")) {
            var y = i.onnx.TypeProto.verify(N.elemType);
            if (y) return "elemType." + y;
          }
          return null;
        }, o.fromObject = function(N) {
          if (N instanceof i.onnx.TypeProto.Optional) return N;
          var y = new i.onnx.TypeProto.Optional();
          if (N.elemType != null) {
            if (typeof N.elemType != "object") throw TypeError(".onnx.TypeProto.Optional.elemType: object expected");
            y.elemType = i.onnx.TypeProto.fromObject(N.elemType);
          }
          return y;
        }, o.toObject = function(N, y) {
          y || (y = {});
          var S = {};
          return y.defaults && (S.elemType = null), N.elemType != null && N.hasOwnProperty("elemType") && (S.elemType = i.onnx.TypeProto.toObject(N.elemType, y)), S;
        }, o.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, o.getTypeUrl = function(N) {
          return N === void 0 && (N = "type.googleapis.com"), N + "/onnx.TypeProto.Optional";
        }, o;
      }(), M.SparseTensor = function() {
        function o(N) {
          if (N) for (var y = Object.keys(N), S = 0; S < y.length; ++S) N[y[S]] != null && (this[y[S]] = N[y[S]]);
        }
        return o.prototype.elemType = 0, o.prototype.shape = null, o.create = function(N) {
          return new o(N);
        }, o.encode = function(N, y) {
          return y || (y = R.create()), N.elemType != null && Object.hasOwnProperty.call(N, "elemType") && y.uint32(8).int32(N.elemType), N.shape != null && Object.hasOwnProperty.call(N, "shape") && i.onnx.TensorShapeProto.encode(N.shape, y.uint32(18).fork()).ldelim(), y;
        }, o.encodeDelimited = function(N, y) {
          return this.encode(N, y).ldelim();
        }, o.decode = function(N, y) {
          N instanceof Q || (N = Q.create(N));
          for (var S = y === void 0 ? N.len : N.pos + y, K = new i.onnx.TypeProto.SparseTensor(); N.pos < S; ) {
            var L = N.uint32();
            switch (L >>> 3) {
              case 1: {
                K.elemType = N.int32();
                break;
              }
              case 2: {
                K.shape = i.onnx.TensorShapeProto.decode(N, N.uint32());
                break;
              }
              default:
                N.skipType(L & 7);
                break;
            }
          }
          return K;
        }, o.decodeDelimited = function(N) {
          return N instanceof Q || (N = new Q(N)), this.decode(N, N.uint32());
        }, o.verify = function(N) {
          if (typeof N != "object" || N === null) return "object expected";
          if (N.elemType != null && N.hasOwnProperty("elemType") && !C.isInteger(N.elemType)) return "elemType: integer expected";
          if (N.shape != null && N.hasOwnProperty("shape")) {
            var y = i.onnx.TensorShapeProto.verify(N.shape);
            if (y) return "shape." + y;
          }
          return null;
        }, o.fromObject = function(N) {
          if (N instanceof i.onnx.TypeProto.SparseTensor) return N;
          var y = new i.onnx.TypeProto.SparseTensor();
          if (N.elemType != null && (y.elemType = N.elemType | 0), N.shape != null) {
            if (typeof N.shape != "object") throw TypeError(".onnx.TypeProto.SparseTensor.shape: object expected");
            y.shape = i.onnx.TensorShapeProto.fromObject(N.shape);
          }
          return y;
        }, o.toObject = function(N, y) {
          y || (y = {});
          var S = {};
          return y.defaults && (S.elemType = 0, S.shape = null), N.elemType != null && N.hasOwnProperty("elemType") && (S.elemType = N.elemType), N.shape != null && N.hasOwnProperty("shape") && (S.shape = i.onnx.TensorShapeProto.toObject(N.shape, y)), S;
        }, o.prototype.toJSON = function() {
          return this.constructor.toObject(this, E.util.toJSONOptions);
        }, o.getTypeUrl = function(N) {
          return N === void 0 && (N = "type.googleapis.com"), N + "/onnx.TypeProto.SparseTensor";
        }, o;
      }(), M;
    }(), U.OperatorSetIdProto = function() {
      function M(I) {
        if (I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.domain = "", M.prototype.version = C.Long ? C.Long.fromBits(0, 0, !1) : 0, M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        return o || (o = R.create()), I.domain != null && Object.hasOwnProperty.call(I, "domain") && o.uint32(10).string(I.domain), I.version != null && Object.hasOwnProperty.call(I, "version") && o.uint32(16).int64(I.version), o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.OperatorSetIdProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.domain = I.string();
              break;
            }
            case 2: {
              y.version = I.int64();
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        return typeof I != "object" || I === null ? "object expected" : I.domain != null && I.hasOwnProperty("domain") && !C.isString(I.domain) ? "domain: string expected" : I.version != null && I.hasOwnProperty("version") && !C.isInteger(I.version) && !(I.version && C.isInteger(I.version.low) && C.isInteger(I.version.high)) ? "version: integer|Long expected" : null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.OperatorSetIdProto) return I;
        var o = new i.onnx.OperatorSetIdProto();
        return I.domain != null && (o.domain = String(I.domain)), I.version != null && (C.Long ? (o.version = C.Long.fromValue(I.version)).unsigned = !1 : typeof I.version == "string" ? o.version = parseInt(I.version, 10) : typeof I.version == "number" ? o.version = I.version : typeof I.version == "object" && (o.version = new C.LongBits(I.version.low >>> 0, I.version.high >>> 0).toNumber())), o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if (o.defaults) if (N.domain = "", C.Long) {
          var y = new C.Long(0, 0, !1);
          N.version = o.longs === String ? y.toString() : o.longs === Number ? y.toNumber() : y;
        } else N.version = o.longs === String ? "0" : 0;
        return I.domain != null && I.hasOwnProperty("domain") && (N.domain = I.domain), I.version != null && I.hasOwnProperty("version") && (typeof I.version == "number" ? N.version = o.longs === String ? String(I.version) : I.version : N.version = o.longs === String ? C.Long.prototype.toString.call(I.version) : o.longs === Number ? new C.LongBits(I.version.low >>> 0, I.version.high >>> 0).toNumber() : I.version), N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.OperatorSetIdProto";
      }, M;
    }(), U.OperatorStatus = function() {
      var M = {}, I = Object.create(M);
      return I[M[0] = "EXPERIMENTAL"] = 0, I[M[1] = "STABLE"] = 1, I;
    }(), U.FunctionProto = function() {
      function M(I) {
        if (this.input = [], this.output = [], this.attribute = [], this.attributeProto = [], this.node = [], this.opsetImport = [], I) for (var o = Object.keys(I), N = 0; N < o.length; ++N) I[o[N]] != null && (this[o[N]] = I[o[N]]);
      }
      return M.prototype.name = "", M.prototype.input = C.emptyArray, M.prototype.output = C.emptyArray, M.prototype.attribute = C.emptyArray, M.prototype.attributeProto = C.emptyArray, M.prototype.node = C.emptyArray, M.prototype.docString = "", M.prototype.opsetImport = C.emptyArray, M.prototype.domain = "", M.create = function(I) {
        return new M(I);
      }, M.encode = function(I, o) {
        if (o || (o = R.create()), I.name != null && Object.hasOwnProperty.call(I, "name") && o.uint32(10).string(I.name), I.input != null && I.input.length) for (var N = 0; N < I.input.length; ++N) o.uint32(34).string(I.input[N]);
        if (I.output != null && I.output.length) for (var N = 0; N < I.output.length; ++N) o.uint32(42).string(I.output[N]);
        if (I.attribute != null && I.attribute.length) for (var N = 0; N < I.attribute.length; ++N) o.uint32(50).string(I.attribute[N]);
        if (I.node != null && I.node.length) for (var N = 0; N < I.node.length; ++N) i.onnx.NodeProto.encode(I.node[N], o.uint32(58).fork()).ldelim();
        if (I.docString != null && Object.hasOwnProperty.call(I, "docString") && o.uint32(66).string(I.docString), I.opsetImport != null && I.opsetImport.length) for (var N = 0; N < I.opsetImport.length; ++N) i.onnx.OperatorSetIdProto.encode(I.opsetImport[N], o.uint32(74).fork()).ldelim();
        if (I.domain != null && Object.hasOwnProperty.call(I, "domain") && o.uint32(82).string(I.domain), I.attributeProto != null && I.attributeProto.length) for (var N = 0; N < I.attributeProto.length; ++N) i.onnx.AttributeProto.encode(I.attributeProto[N], o.uint32(90).fork()).ldelim();
        return o;
      }, M.encodeDelimited = function(I, o) {
        return this.encode(I, o).ldelim();
      }, M.decode = function(I, o) {
        I instanceof Q || (I = Q.create(I));
        for (var N = o === void 0 ? I.len : I.pos + o, y = new i.onnx.FunctionProto(); I.pos < N; ) {
          var S = I.uint32();
          switch (S >>> 3) {
            case 1: {
              y.name = I.string();
              break;
            }
            case 4: {
              y.input && y.input.length || (y.input = []), y.input.push(I.string());
              break;
            }
            case 5: {
              y.output && y.output.length || (y.output = []), y.output.push(I.string());
              break;
            }
            case 6: {
              y.attribute && y.attribute.length || (y.attribute = []), y.attribute.push(I.string());
              break;
            }
            case 11: {
              y.attributeProto && y.attributeProto.length || (y.attributeProto = []), y.attributeProto.push(i.onnx.AttributeProto.decode(I, I.uint32()));
              break;
            }
            case 7: {
              y.node && y.node.length || (y.node = []), y.node.push(i.onnx.NodeProto.decode(I, I.uint32()));
              break;
            }
            case 8: {
              y.docString = I.string();
              break;
            }
            case 9: {
              y.opsetImport && y.opsetImport.length || (y.opsetImport = []), y.opsetImport.push(i.onnx.OperatorSetIdProto.decode(I, I.uint32()));
              break;
            }
            case 10: {
              y.domain = I.string();
              break;
            }
            default:
              I.skipType(S & 7);
              break;
          }
        }
        return y;
      }, M.decodeDelimited = function(I) {
        return I instanceof Q || (I = new Q(I)), this.decode(I, I.uint32());
      }, M.verify = function(I) {
        if (typeof I != "object" || I === null) return "object expected";
        if (I.name != null && I.hasOwnProperty("name") && !C.isString(I.name)) return "name: string expected";
        if (I.input != null && I.hasOwnProperty("input")) {
          if (!Array.isArray(I.input)) return "input: array expected";
          for (var o = 0; o < I.input.length; ++o) if (!C.isString(I.input[o])) return "input: string[] expected";
        }
        if (I.output != null && I.hasOwnProperty("output")) {
          if (!Array.isArray(I.output)) return "output: array expected";
          for (var o = 0; o < I.output.length; ++o) if (!C.isString(I.output[o])) return "output: string[] expected";
        }
        if (I.attribute != null && I.hasOwnProperty("attribute")) {
          if (!Array.isArray(I.attribute)) return "attribute: array expected";
          for (var o = 0; o < I.attribute.length; ++o) if (!C.isString(I.attribute[o])) return "attribute: string[] expected";
        }
        if (I.attributeProto != null && I.hasOwnProperty("attributeProto")) {
          if (!Array.isArray(I.attributeProto)) return "attributeProto: array expected";
          for (var o = 0; o < I.attributeProto.length; ++o) {
            var N = i.onnx.AttributeProto.verify(I.attributeProto[o]);
            if (N) return "attributeProto." + N;
          }
        }
        if (I.node != null && I.hasOwnProperty("node")) {
          if (!Array.isArray(I.node)) return "node: array expected";
          for (var o = 0; o < I.node.length; ++o) {
            var N = i.onnx.NodeProto.verify(I.node[o]);
            if (N) return "node." + N;
          }
        }
        if (I.docString != null && I.hasOwnProperty("docString") && !C.isString(I.docString)) return "docString: string expected";
        if (I.opsetImport != null && I.hasOwnProperty("opsetImport")) {
          if (!Array.isArray(I.opsetImport)) return "opsetImport: array expected";
          for (var o = 0; o < I.opsetImport.length; ++o) {
            var N = i.onnx.OperatorSetIdProto.verify(I.opsetImport[o]);
            if (N) return "opsetImport." + N;
          }
        }
        return I.domain != null && I.hasOwnProperty("domain") && !C.isString(I.domain) ? "domain: string expected" : null;
      }, M.fromObject = function(I) {
        if (I instanceof i.onnx.FunctionProto) return I;
        var o = new i.onnx.FunctionProto();
        if (I.name != null && (o.name = String(I.name)), I.input) {
          if (!Array.isArray(I.input)) throw TypeError(".onnx.FunctionProto.input: array expected");
          o.input = [];
          for (var N = 0; N < I.input.length; ++N) o.input[N] = String(I.input[N]);
        }
        if (I.output) {
          if (!Array.isArray(I.output)) throw TypeError(".onnx.FunctionProto.output: array expected");
          o.output = [];
          for (var N = 0; N < I.output.length; ++N) o.output[N] = String(I.output[N]);
        }
        if (I.attribute) {
          if (!Array.isArray(I.attribute)) throw TypeError(".onnx.FunctionProto.attribute: array expected");
          o.attribute = [];
          for (var N = 0; N < I.attribute.length; ++N) o.attribute[N] = String(I.attribute[N]);
        }
        if (I.attributeProto) {
          if (!Array.isArray(I.attributeProto)) throw TypeError(".onnx.FunctionProto.attributeProto: array expected");
          o.attributeProto = [];
          for (var N = 0; N < I.attributeProto.length; ++N) {
            if (typeof I.attributeProto[N] != "object") throw TypeError(".onnx.FunctionProto.attributeProto: object expected");
            o.attributeProto[N] = i.onnx.AttributeProto.fromObject(I.attributeProto[N]);
          }
        }
        if (I.node) {
          if (!Array.isArray(I.node)) throw TypeError(".onnx.FunctionProto.node: array expected");
          o.node = [];
          for (var N = 0; N < I.node.length; ++N) {
            if (typeof I.node[N] != "object") throw TypeError(".onnx.FunctionProto.node: object expected");
            o.node[N] = i.onnx.NodeProto.fromObject(I.node[N]);
          }
        }
        if (I.docString != null && (o.docString = String(I.docString)), I.opsetImport) {
          if (!Array.isArray(I.opsetImport)) throw TypeError(".onnx.FunctionProto.opsetImport: array expected");
          o.opsetImport = [];
          for (var N = 0; N < I.opsetImport.length; ++N) {
            if (typeof I.opsetImport[N] != "object") throw TypeError(".onnx.FunctionProto.opsetImport: object expected");
            o.opsetImport[N] = i.onnx.OperatorSetIdProto.fromObject(I.opsetImport[N]);
          }
        }
        return I.domain != null && (o.domain = String(I.domain)), o;
      }, M.toObject = function(I, o) {
        o || (o = {});
        var N = {};
        if ((o.arrays || o.defaults) && (N.input = [], N.output = [], N.attribute = [], N.node = [], N.opsetImport = [], N.attributeProto = []), o.defaults && (N.name = "", N.docString = "", N.domain = ""), I.name != null && I.hasOwnProperty("name") && (N.name = I.name), I.input && I.input.length) {
          N.input = [];
          for (var y = 0; y < I.input.length; ++y) N.input[y] = I.input[y];
        }
        if (I.output && I.output.length) {
          N.output = [];
          for (var y = 0; y < I.output.length; ++y) N.output[y] = I.output[y];
        }
        if (I.attribute && I.attribute.length) {
          N.attribute = [];
          for (var y = 0; y < I.attribute.length; ++y) N.attribute[y] = I.attribute[y];
        }
        if (I.node && I.node.length) {
          N.node = [];
          for (var y = 0; y < I.node.length; ++y) N.node[y] = i.onnx.NodeProto.toObject(I.node[y], o);
        }
        if (I.docString != null && I.hasOwnProperty("docString") && (N.docString = I.docString), I.opsetImport && I.opsetImport.length) {
          N.opsetImport = [];
          for (var y = 0; y < I.opsetImport.length; ++y) N.opsetImport[y] = i.onnx.OperatorSetIdProto.toObject(I.opsetImport[y], o);
        }
        if (I.domain != null && I.hasOwnProperty("domain") && (N.domain = I.domain), I.attributeProto && I.attributeProto.length) {
          N.attributeProto = [];
          for (var y = 0; y < I.attributeProto.length; ++y) N.attributeProto[y] = i.onnx.AttributeProto.toObject(I.attributeProto[y], o);
        }
        return N;
      }, M.prototype.toJSON = function() {
        return this.constructor.toObject(this, E.util.toJSONOptions);
      }, M.getTypeUrl = function(I) {
        return I === void 0 && (I = "type.googleapis.com"), I + "/onnx.FunctionProto";
      }, M;
    }(), U;
  }(), g.exports = i;
});
function ur(A, g) {
  if (!A) throw new Error(typeof g == "string" ? g : g());
}
function kr(A) {
  return new TextDecoder().decode(A);
}
var ot, Me, ai, kt, Sn, At, Rt, B, $r, Ue, Ve, ze, Y = O(() => {
  wn(), qo(), ot = rr(sr()), We(), Me = class {
    static arraysEqual(A, g) {
      if (A.length !== g.length) return !1;
      for (let E = 0; E < A.length; E++) if (A[E] !== g[E]) return !1;
      return !0;
    }
  }, ai = class {
    static preprocessInputShapes(A, g) {
      let E = A.length === 1 ? [1, A[0]] : A, Q = g.length === 1 ? [g[0], 1] : g;
      return [E, Q];
    }
    static postprocessOutputShape(A, g, E) {
      g === 1 && A.splice(A.length - 2, 1), E === 1 && A.pop();
    }
    static calcMatMulShape(A, g) {
      return A[1] !== g[0] ? void 0 : [A[0], g[1]];
    }
  }, kt = class tA {
    static calcShape(g, E, Q = !1) {
      let R = g.length, C = E.length;
      if (R === 0) return E;
      if (C === 0) return g;
      let i = Math.max(g.length, E.length), U = new Array(i);
      if (Q) {
        if (R < 2 || C < 2) return;
        let M = ai.calcMatMulShape([g[R - 2], g[R - 1]], [E[C - 2], E[C - 1]]);
        if (M === void 0) return;
        [U[i - 2], U[i - 1]] = M;
      }
      for (let M = Q ? 3 : 1; M <= i; M++) {
        let I = R - M < 0 ? 1 : g[R - M], o = C - M < 0 ? 1 : E[C - M];
        if (I !== o && I > 1 && o > 1) return;
        U[i - M] = Math.max(I, o);
      }
      return U;
    }
    static index(g, E) {
      let Q = new Array(E.length);
      return tA.fillIndex(g, E, Q), Q;
    }
    static fillIndex(g, E, Q) {
      let R = g.length - E.length;
      for (let C = 0; C < E.length; C++) Q[C] = g[R + C] % E[C];
    }
    static calc(g, E, Q, R, C) {
      let i = tA.calcShape(g.dims, E.dims);
      if (i) {
        if (R && !B.areEqual(i, g.dims)) return;
        let U = B.size(i), M = R ? g : new bt(i, C || g.type);
        if (i.length === 0) M.set([], Q(g.get([]), E.get([])));
        else {
          let I = new Array(i.length), o = new Array(g.dims.length), N = new Array(E.dims.length), y = 0, S = 0, K = !1, L = !1;
          g.dims.length === 0 && (y = g.get([]), K = !0), E.dims.length === 0 && (S = E.get([]), L = !0);
          let b;
          for (let P = 0; P < U; P++) {
            b = P;
            for (let a = i.length - 1; a >= 0; a--) I[a] = b % i[a], b = Math.floor(b / i[a]);
            K || (tA.fillIndex(I, g.dims, o), y = g.get(o)), L || (tA.fillIndex(I, E.dims, N), S = E.get(N)), M.set(I, Q(y, S));
          }
        }
        return M;
      }
    }
    static isValidBroadcast(g, E) {
      let Q = g.length, R = E.length;
      if (Q > R) return !1;
      for (let C = 1; C <= Q; C++) if (g[Q - C] !== 1 && g[Q - C] !== E[R - C]) return !1;
      return !0;
    }
    static getBroadcastDims(g, E) {
      let Q = g.length, R = [];
      for (let C = 0; C < Q; C++) {
        let i = Q - 1 - C, U = g[i] || 1;
        (E[E.length - 1 - C] || 1) > 1 && U === 1 && R.unshift(i);
      }
      return R;
    }
  }, Sn = class {
    static getShapeOfGemmResult(A, g, E, Q, R) {
      if (A.length !== 2 || E.length !== 2) throw new Error("shape need to be of size 2");
      let C, i, U;
      g ? (C = A[1], i = A[0]) : (C = A[0], i = A[1]);
      let M = -1;
      if (Q ? (U = E[0], M = 1) : (U = E[1], M = 0), E[M] !== i) throw new Error("dimension mismatch");
      if (C <= 0 || U <= 0 || i <= 0) throw new Error("invalid shape specified");
      if (R && !kt.isValidBroadcast(R, [C, U])) throw new Error("gemm: invalid bias shape for broadcast");
      return [C, U, i];
    }
  }, At = class iI {
    static tensorDataTypeFromProto(g) {
      switch (g) {
        case ot.onnx.TensorProto.DataType.INT8:
          return "int8";
        case ot.onnx.TensorProto.DataType.UINT8:
          return "uint8";
        case ot.onnx.TensorProto.DataType.BOOL:
          return "bool";
        case ot.onnx.TensorProto.DataType.INT16:
          return "int16";
        case ot.onnx.TensorProto.DataType.UINT16:
          return "uint16";
        case ot.onnx.TensorProto.DataType.INT32:
          return "int32";
        case ot.onnx.TensorProto.DataType.UINT32:
          return "uint32";
        case ot.onnx.TensorProto.DataType.FLOAT:
          return "float32";
        case ot.onnx.TensorProto.DataType.DOUBLE:
          return "float64";
        case ot.onnx.TensorProto.DataType.STRING:
          return "string";
        case ot.onnx.TensorProto.DataType.INT64:
          return "int32";
        case ot.onnx.TensorProto.DataType.UINT64:
          return "uint32";
        default:
          throw new Error(`unsupported data type: ${ot.onnx.TensorProto.DataType[g]}`);
      }
    }
    static tensorDataTypeStringToEnum(g) {
      switch (g) {
        case "int8":
          return ot.onnx.TensorProto.DataType.INT8;
        case "uint8":
          return ot.onnx.TensorProto.DataType.UINT8;
        case "bool":
          return ot.onnx.TensorProto.DataType.BOOL;
        case "int16":
          return ot.onnx.TensorProto.DataType.INT16;
        case "uint16":
          return ot.onnx.TensorProto.DataType.UINT16;
        case "int32":
          return ot.onnx.TensorProto.DataType.INT32;
        case "uint32":
          return ot.onnx.TensorProto.DataType.UINT32;
        case "float32":
          return ot.onnx.TensorProto.DataType.FLOAT;
        case "float64":
          return ot.onnx.TensorProto.DataType.DOUBLE;
        case "string":
          return ot.onnx.TensorProto.DataType.STRING;
        case "int64":
          return ot.onnx.TensorProto.DataType.INT64;
        case "uint64":
          return ot.onnx.TensorProto.DataType.UINT64;
        default:
          throw new Error(`unsupported data type: ${g}`);
      }
    }
    static tensorDimsFromProto(g) {
      return g.map((E) => xe.isLong(E) ? E.toNumber() : E);
    }
    static tensorValueTypeFromProto(g) {
      return { tensorType: iI.tensorDataTypeFromProto(g.elemType), shape: { dims: iI.tensorDimsFromProto(g.shape.dim.map((E) => E.dimValue)) } };
    }
    static tensorDimsFromORTFormat(g) {
      let E = [];
      for (let Q = 0; Q < g.dimsLength(); Q++) E.push(Rt.longToNumber(g.dims(Q)));
      return E;
    }
    static tensorAttributesFromORTFormat(g) {
      let E = [];
      for (let Q = 0; Q < g.attributesLength(); Q++) E.push(g.attributes(Q));
      return E;
    }
  }, Rt = class {
    static longToNumber(A, g) {
      return xe.isLong(A) ? A.toNumber() : A instanceof w.Long ? xe.fromValue({ low: A.low, high: A.high, unsigned: g ?? !1 }).toNumber() : A;
    }
    static isLong(A) {
      return xe.isLong(A) || A instanceof w.Long;
    }
  }, B = class sA {
    static size(g) {
      return sA.getSizeFromDimensionRange(g, 0, g.length);
    }
    static sizeFromDimension(g, E) {
      if (E < 0 || E > g.length) throw new Error(`invalid dimension of ${E} for sizeFromDimension as Tensor has ${g.length} dimensions.`);
      return sA.getSizeFromDimensionRange(g, E, g.length);
    }
    static sizeToDimension(g, E) {
      if (E < 0 || E > g.length) throw new Error(`invalid dimension of ${E} for sizeToDimension as Tensor has ${g.length} dimensions.`);
      return sA.getSizeFromDimensionRange(g, 0, E);
    }
    static getSizeFromDimensionRange(g, E, Q) {
      let R = 1;
      for (let C = E; C < Q; C++) {
        if (g[C] <= 0) throw new Error("cannot get valid size from specified dimension range. Most likely the range contains 0 or negative values in them.");
        R *= g[C];
      }
      return R;
    }
    static computeStrides(g) {
      let E = g.length;
      if (E === 0) return [];
      if (E === 1) return [1];
      let Q = new Array(E);
      Q[E - 1] = 1, Q[E - 2] = g[E - 1];
      for (let R = E - 3; R >= 0; --R) Q[R] = Q[R + 1] * g[R + 1];
      return Q;
    }
    static transpose(g) {
      return g.slice().reverse();
    }
    static indicesToOffset(g, E, Q) {
      Q === void 0 && (Q = g.length);
      let R = 0;
      for (let C = 0; C < Q; ++C) R += E[C] * g[C];
      return R;
    }
    static offsetToIndices(g, E) {
      let Q = E.length;
      if (Q === 0) return [];
      if (Q === 1) return [g * E[0]];
      let R = new Array(E.length);
      for (let C = 0; C < R.length - 1; ++C) R[C] = Math.floor(g / E[C]), g -= R[C] * E[C];
      return R[R.length - 1] = g, R;
    }
    static normalizeAxis(g, E) {
      if (g < -E && g >= E) throw new Error("unsupported axis for this operation.");
      return g < 0 ? g + E : g;
    }
    static normalizeAxes(g, E) {
      return g.map((Q) => this.normalizeAxis(Q, E));
    }
    static incrementIndex(g, E, Q) {
      if (E.length === 0 || g.length === 0) throw new Error("Index incrementing unsupported for scalar Tensor");
      if (Q === void 0) Q = E.length;
      else if (Q <= 0 || Q > E.length) throw new Error("Incorrect axis to increment on");
      for (let R = Q - 1; R >= 0 && (g[R]++, !(g[R] < E[R])); --R) g[R] = 0;
    }
    static calculateReshapedDims(g, E) {
      if (E.length === 0) {
        if (g.length === 0 || sA.size(g) === 1) return [];
        throw new Error("cannot reshape to a scalar Tensor");
      }
      let Q = E.length, R = new Array(Q), C = -1, i = 1;
      for (let M = 0; M < Q; M++) {
        if (E[M] < -1) throw new Error("a dimension in shape hints cannot be less than -1");
        if (E[M] === -1) {
          if (C !== -1) throw new Error("at most one dimension in shape hints can be -1");
          C = M;
        } else {
          if (E[M] === 0) {
            if (M >= g.length) throw new Error("the dimension with value zero exceeds the dimension size of the input tensor");
            R[M] = g[M];
          } else R[M] = E[M];
          i *= R[M];
        }
      }
      let U = sA.size(g);
      if (C !== -1) {
        if (U % i !== 0) throw new Error(`the input tensor cannot be reshaped to the requested shape. Input shape: [${g}] Output shape: [${E}]`);
        R[C] = U / i;
      } else if (i !== U) throw new Error("reshapedDims and originalDims don't have matching sizes");
      return R;
    }
    static sortBasedOnPerm(g, E) {
      return E ? E.map((Q) => g[Q]) : g.slice().reverse();
    }
    static padShape(g, E) {
      let Q = g.length;
      return g.map((R, C) => R + E[C] + E[C + Q]);
    }
    static areEqual(g, E) {
      return g.length !== E.length ? !1 : g.every((Q, R) => Q === E[R]);
    }
    static validateDimsAndCalcSize(g) {
      if (g.length > 6) throw new TypeError("Only rank 0 to 6 is supported for tensor shape.");
      let E = 1;
      for (let Q of g) {
        if (!Number.isInteger(Q)) throw new TypeError(`Invalid shape: ${Q} is not an integer`);
        if (Q < 0 || Q > 2147483647) throw new TypeError(`Invalid shape: length ${Q} is not allowed`);
        E *= Q;
      }
      return E;
    }
    static flattenShape(g, E) {
      E < 0 && (E += g.length);
      let Q = g.reduce((C, i) => C * i, 1), R = g.slice(E).reduce((C, i) => C * i, 1);
      return [Q / R, R];
    }
    static squeezeShape(g, E) {
      let Q = new Array();
      E = sA.normalizeAxes(E, g.length);
      for (let R = 0; R < g.length; R++) {
        let C = E.indexOf(R) >= 0;
        if (C && g[R] !== 1) throw new Error("squeeze an axis of size different than 1");
        (E.length === 0 && g[R] > 1 || E.length > 0 && !C) && Q.push(g[R]);
      }
      return Q;
    }
    static unsqueezeShape(g, E) {
      let Q = new Array(g.length + E.length);
      Q.fill(0);
      for (let C = 0; C < E.length; C++) {
        let i = sA.normalizeAxis(E[C], Q.length);
        if (i >= Q.length) throw new Error("'axes' has an out of range axis");
        if (Q[i] !== 0) throw new Error("'axes' has a duplicate axis");
        Q[i] = 1;
      }
      let R = 0;
      for (let C = 0; C < Q.length; C++) Q[C] === 0 && (Q[C] = g[R++]);
      if (R !== g.length) throw new Error("the unsqueezed dimension could not be established");
      return Q;
    }
  }, $r = class Vg {
    static splitShape(g, E, Q, R) {
      if (Q.length === 0) {
        if (!R) throw new Error("need to know number of outputs when the 'split' attribute is not specified");
        Vg.determineSplit(g[E], R, Q);
      }
      let C = [], i = [0];
      for (let U = 0; U < Q.length; ++U) {
        U !== 0 && i.push(i[U - 1] + Q[U - 1]);
        let M = g.slice();
        M[E] = Q[U], C.push(M);
      }
      return [C, i];
    }
    static determineSplit(g, E, Q) {
      if (g % E !== 0) throw new Error("cannot split tensor to equal sized parts");
      for (let R = 0; R < E; ++R) Q.push(g / E);
    }
  }, Ue = class PA {
    static adjustPoolAttributes(g, E, Q, R, C, i) {
      if (!g && Q.length !== E.length - 2) throw new Error("length of specified kernel shapes should be 2 less than length of input dimensions");
      if (g) for (let U = 0; U < E.length - 2; U++) U >= Q.length ? Q.push(E[U + 2]) : Q[U] = E[U + 2];
      for (let U = 0; U < Q.length; U++) if (U < R.length) {
        if (R[U] < 0) throw new Error("strides should be greater than or equal to 1");
      } else R.push(1);
      for (let U = 0; U < Q.length; U++) if (U < C.length) {
        if (C[U] < 0) throw new Error("dilations should be greater than or equal to 1");
      } else C.push(1);
      for (let U = 0; U < Q.length * 2; U++) if (U < i.length) {
        if (i[U] < 0) throw new Error("pad should be greater than or equal to 1");
      } else i.push(0);
      for (let U = 0; U < Q.length; U++) {
        if (Q[U] <= 0) throw new Error("kernel shapes need to be greater than 0");
        if (i[U] >= Q[U] || i[U + Q.length] >= Q[U]) throw new Error("pads should be smaller than kernel");
      }
    }
    static adjustPadsBasedOnAutoPad(g, E, Q, R, C, i) {
      if (i) {
        if (C.length !== 2 * (g.length - 2)) throw new Error("length of pads should be twice the length of data dimensions");
        if (E.length !== g.length - 2) throw new Error("length of strides should be the length of data dimensions");
        if (R.length !== g.length - 2) throw new Error("length of kernel shapes should be the length of data dimensions");
        for (let U = 0; U < g.length - 2; U++) PA.adjustPadAndReturnShape(g[U + 2], E[U], Q[U], R[U], C, U, U + g.length - 2, i);
      }
    }
    static computePoolOutputShape(g, E, Q, R, C, i, U) {
      if (E.length <= 0) throw new Error("input shape must be of size greater than 0");
      let M = [E[0], E[1]];
      return PA.computeShapeHelper(g, E, M, Q, R, C, i, U), M;
    }
    static computeConvOutputShape(g, E, Q, R, C, i, U) {
      if (g.length <= 0 || E.length <= 0) throw new Error("invalid input tensor dims or invalid filter tensor dims");
      let M = [g[0], E[0]];
      return PA.computeShapeHelper(!1, g, M, Q, R, C, i, U), M;
    }
    static computeShapeHelper(g, E, Q, R, C, i, U, M) {
      if (g) for (let I = 0; I < E.length - 2; I++) Q.push(1);
      else for (let I = 0; I < E.length - 2; I++) Q.push(PA.adjustPadAndReturnShape(E[I + 2], R[I], C[I], i[I], U, I, I + E.length - 2, M));
    }
    static adjustPadAndReturnShape(g, E, Q, R, C, i, U, M) {
      let I = Q * (R - 1) + 1;
      if (M && M !== "NOTSET") switch (M) {
        case "VALID":
          return C[i] = 0, C[U] = 0, Math.floor((g - I) / E + 1);
        case "SAME_LOWER":
        case "SAME_UPPER":
          if (Q !== 1) throw new Error("Dilation not supported for SAME_UPPER or SAME_LOWER");
          {
            let o = ((g + E - 1) / E - 1) * E + R - g;
            return C[i] = Math.floor(M === "SAME_LOWER" ? (o + 1) / 2 : o / 2), C[U] = o - C[i], Math.floor((g + o - R) / E + 1);
          }
        default:
          throw new Error("Unsupported AutoPad type");
      }
      else return Math.floor((g + C[i] + C[U] - I) / E + 1);
    }
  }, Ve = -34028234663852886e22, ze = 34028234663852886e22;
});
function hh(A) {
  switch (A) {
    case "bool":
    case "int8":
    case "uint8":
      return 1;
    case "int16":
    case "uint16":
      return 2;
    case "int32":
    case "uint32":
    case "float32":
      return 4;
    case "float64":
      return 8;
    default:
      throw new Error(`cannot calculate sizeof() on type ${A}`);
  }
}
function Wu(A) {
  switch (A) {
    case H.onnx.TensorProto.DataType.UINT8:
    case H.onnx.TensorProto.DataType.INT8:
    case H.onnx.TensorProto.DataType.BOOL:
      return 1;
    case H.onnx.TensorProto.DataType.UINT16:
    case H.onnx.TensorProto.DataType.INT16:
      return 2;
    case H.onnx.TensorProto.DataType.FLOAT:
    case H.onnx.TensorProto.DataType.INT32:
    case H.onnx.TensorProto.DataType.UINT32:
      return 4;
    case H.onnx.TensorProto.DataType.INT64:
    case H.onnx.TensorProto.DataType.DOUBLE:
    case H.onnx.TensorProto.DataType.UINT64:
      return 8;
    default:
      throw new Error(`cannot calculate sizeof() on type ${H.onnx.TensorProto.DataType[A]}`);
  }
}
function mh(A, g) {
  return new (ju(g))(A);
}
function ju(A) {
  switch (A) {
    case "bool":
    case "uint8":
      return Uint8Array;
    case "int8":
      return Int8Array;
    case "int16":
      return Int16Array;
    case "uint16":
      return Uint16Array;
    case "int32":
      return Int32Array;
    case "uint32":
      return Uint32Array;
    case "int64":
      return BigInt64Array;
    case "float32":
      return Float32Array;
    case "float64":
      return Float64Array;
    default:
      throw new Error("unspecified error");
  }
}
function ui(A, g) {
  if (g === H.onnx.TensorProto.DataType.INT64 || g === si.TensorDataType.INT64) {
    if (A.greaterThanOrEqual(2147483648) || A.lessThan(-2147483648)) throw new TypeError("int64 is not supported");
  } else if (g === H.onnx.TensorProto.DataType.UINT32 || g === si.TensorDataType.UINT32 || g === H.onnx.TensorProto.DataType.UINT64 || g === si.TensorDataType.UINT64) {
    if (A.greaterThanOrEqual(4294967296) || A.lessThan(0)) throw new TypeError("uint64 is not supported");
  } else throw new TypeError(`not a LONG type: ${H.onnx.TensorProto.DataType[g]}`);
  return A.toNumber();
}
function Hu(A, g, E) {
  switch (g) {
    case H.onnx.TensorProto.DataType.BOOL:
    case H.onnx.TensorProto.DataType.UINT8:
      return A.getUint8(E);
    case H.onnx.TensorProto.DataType.INT8:
      return A.getInt8(E);
    case H.onnx.TensorProto.DataType.UINT16:
      return A.getUint16(E, !0);
    case H.onnx.TensorProto.DataType.INT16:
      return A.getInt16(E, !0);
    case H.onnx.TensorProto.DataType.FLOAT:
      return A.getFloat32(E, !0);
    case H.onnx.TensorProto.DataType.INT32:
      return A.getInt32(E, !0);
    case H.onnx.TensorProto.DataType.UINT32:
      return A.getUint32(E, !0);
    case H.onnx.TensorProto.DataType.INT64:
      return ui(xe.fromBits(A.getUint32(E, !0), A.getUint32(E + 4, !0), !1), g);
    case H.onnx.TensorProto.DataType.DOUBLE:
      return A.getFloat64(E, !0);
    case H.onnx.TensorProto.DataType.UINT64:
      return ui(xe.fromBits(A.getUint32(E, !0), A.getUint32(E + 4, !0), !0), g);
    default:
      throw new Error(`cannot read from DataView for type ${H.onnx.TensorProto.DataType[g]}`);
  }
}
var qu, H, si, bt, We = O(() => {
  qu = rr(Fs()), qo(), Pr(), H = rr(sr()), Y(), si = F.experimental.fbs, bt = class jA {
    constructor(g, E, Q, R, C, i = qu.Guid.create()) {
      this.dims = g, this.type = E, this.dataProvider = Q, this.asyncDataProvider = R, this.cache = C, this.dataId = i, this.size = B.validateDimsAndCalcSize(g);
      let U = this.size, M = Q === void 0 && R === void 0 && C === void 0;
      if (C !== void 0 && C.length !== U) throw new RangeError("Input dims doesn't match data length.");
      if (E === "string") {
        if (C !== void 0 && (!Array.isArray(C) || !C.every((I) => typeof I == "string"))) throw new TypeError("cache should be a string array");
        M && (this.cache = new Array(U));
      } else {
        if (C !== void 0) {
          let I = ju(E);
          if (!(C instanceof I)) throw new TypeError(`cache should be type ${I.name}`);
        }
        if (M) {
          let I = new ArrayBuffer(U * hh(E));
          this.cache = mh(I, E);
        }
      }
    }
    get data() {
      if (this.cache === void 0) {
        let g = this.dataProvider(this.dataId);
        if (g.length !== this.size) throw new Error("Length of data provided by the Data Provider is inconsistent with the dims of this Tensor.");
        this.cache = g;
      }
      return this.cache;
    }
    get stringData() {
      if (this.type !== "string") throw new TypeError("data type is not string");
      return this.data;
    }
    get integerData() {
      switch (this.type) {
        case "uint8":
        case "int8":
        case "uint16":
        case "int16":
        case "int32":
        case "uint32":
        case "bool":
          return this.data;
        default:
          throw new TypeError("data type is not integer (uint8, int8, uint16, int16, int32, uint32, bool)");
      }
    }
    get floatData() {
      switch (this.type) {
        case "float32":
        case "float64":
          return this.data;
        default:
          throw new TypeError("data type is not float (float32, float64)");
      }
    }
    get numberData() {
      if (this.type !== "string") return this.data;
      throw new TypeError("type cannot be non-number (string)");
    }
    get(g) {
      return this.data[B.indicesToOffset(g, this.strides)];
    }
    set(g, E) {
      this.data[B.indicesToOffset(g, this.strides)] = E;
    }
    async getData() {
      return this.cache === void 0 && (this.cache = await this.asyncDataProvider(this.dataId)), this.cache;
    }
    get strides() {
      return this._strides || (this._strides = B.computeStrides(this.dims)), this._strides;
    }
    static fromProto(g) {
      if (!g) throw new Error("cannot construct Value from an empty tensor");
      let E = At.tensorDataTypeFromProto(g.dataType), Q = At.tensorDimsFromProto(g.dims), R = new jA(Q, E);
      if (E === "string") g.stringData.forEach((C, i) => {
        R.data[i] = kr(C);
      });
      else if (g.rawData && typeof g.rawData.byteLength == "number" && g.rawData.byteLength > 0) {
        let C = R.data, i = new DataView(g.rawData.buffer, g.rawData.byteOffset, g.rawData.byteLength), U = Wu(g.dataType), M = g.rawData.byteLength / U;
        if (g.rawData.byteLength % U !== 0) throw new Error("invalid buffer length");
        if (C.length !== M) throw new Error("buffer length mismatch");
        for (let I = 0; I < M; I++) {
          let o = Hu(i, g.dataType, I * U);
          C[I] = o;
        }
      } else {
        let C;
        switch (g.dataType) {
          case H.onnx.TensorProto.DataType.FLOAT:
            C = g.floatData;
            break;
          case H.onnx.TensorProto.DataType.INT32:
          case H.onnx.TensorProto.DataType.INT16:
          case H.onnx.TensorProto.DataType.UINT16:
          case H.onnx.TensorProto.DataType.INT8:
          case H.onnx.TensorProto.DataType.UINT8:
          case H.onnx.TensorProto.DataType.BOOL:
            C = g.int32Data;
            break;
          case H.onnx.TensorProto.DataType.INT64:
            C = g.int64Data;
            break;
          case H.onnx.TensorProto.DataType.DOUBLE:
            C = g.doubleData;
            break;
          case H.onnx.TensorProto.DataType.UINT32:
          case H.onnx.TensorProto.DataType.UINT64:
            C = g.uint64Data;
            break;
          default:
            throw new Error("unspecific error");
        }
        if (C == null) throw new Error("failed to populate data from a tensorproto value");
        let i = R.data;
        if (i.length !== C.length) throw new Error("array length mismatch");
        for (let U = 0; U < C.length; U++) {
          let M = C[U];
          xe.isLong(M) ? i[U] = ui(M, g.dataType) : i[U] = M;
        }
      }
      return R;
    }
    static fromData(g, E, Q) {
      return new jA(E, Q, void 0, void 0, g);
    }
    static fromOrtTensor(g) {
      if (!g) throw new Error("cannot construct Value from an empty tensor");
      let E = At.tensorDimsFromORTFormat(g), Q = At.tensorDataTypeFromProto(g.dataType()), R = new jA(E, Q);
      if (Q === "string") for (let C = 0; C < g.stringDataLength(); C++) R.data[C] = g.stringData(C);
      else if (g.rawDataArray() && typeof g.rawDataLength() == "number" && g.rawDataLength() > 0) {
        let C = R.data, i = new DataView(g.rawDataArray().buffer, g.rawDataArray().byteOffset, g.rawDataLength()), U = Wu(g.dataType()), M = g.rawDataLength() / U;
        if (g.rawDataLength() % U !== 0) throw new Error("invalid buffer length");
        if (C.length !== M) throw new Error("buffer length mismatch");
        for (let I = 0; I < M; I++) {
          let o = Hu(i, g.dataType(), I * U);
          C[I] = o;
        }
      }
      return R;
    }
  };
});
function G(A) {
  return A === 1 ? bh : gh;
}
function Xu(A) {
  let g = G(A);
  return `${g.version}
      precision highp float;
      ${g.attribute} vec3 position;
      ${g.attribute} vec2 textureCoord;

      ${g.varyingVertex} vec2 TexCoords;

      void main()
      {
          gl_Position = vec4(position, 1.0);
          TexCoords = textureCoord;
      }`;
}
function Ku(A) {
  let g = G(A);
  return `${g.version}
    precision highp float;
    precision highp int;
    precision highp sampler2D;
    ${g.varyingFrag} vec2 TexCoords;
    ${g.outputDeclaration}
    const vec2 halfCR = vec2(0.5, 0.5);

    // Custom vector types to handle higher dimenalities.
    struct ivec5
    {
      int x;
      int y;
      int z;
      int w;
      int u;
    };

    struct ivec6
    {
      int x;
      int y;
      int z;
      int w;
      int u;
      int v;
    };

    int imod(int x, int y) {
      return x - y * (x / y);
    }

    `;
}
function Ju(A, g) {
  let E = G(A);
  return `
  void main() {
    int indices[${g}];
    toVec(TexCoords, indices);
    vec4 result = vec4(process(indices));
    ${E.output} = result;
  }
  `;
}
var bh, gh, ut = O(() => {
  bh = { version: "", attribute: "attribute", varyingVertex: "varying", varyingFrag: "varying", texture2D: "texture2D", output: "gl_FragColor", outputDeclaration: "" }, gh = { version: "#version 300 es", attribute: "in", varyingVertex: "out", varyingFrag: "in", texture2D: "texture", output: "outputColor", outputDeclaration: "out vec4 outputColor;" };
}), j = O(() => {
});
async function li(A, g = (Q) => 0, E) {
  return new Promise((Q, R) => {
    let C = 0, i = () => {
      if (A()) {
        Q();
        return;
      }
      C++;
      let U = g(C);
      setTimeout(i, U);
    };
    i();
  });
}
function An(A) {
  return ur(typeof A < "u" && A.length !== 0, () => "empty string found for sampler name"), "get" + A.charAt(0).toUpperCase() + A.slice(1);
}
function Yu(A) {
  return ur(typeof A < "u" && A.length !== 0, () => "empty string found for sampler name"), "get" + A.charAt(0).toUpperCase() + A.slice(1) + "AtOutCoords";
}
function lr(A, g) {
  let E = JSON.parse(JSON.stringify(A));
  return E = g, E;
}
function fr(A, g) {
  return g.map((E) => A[E]).join(", ");
}
function Bt(A) {
  if (A <= 1) return "int";
  if (A === 2) return "ivec2";
  if (A === 3) return "ivec3";
  if (A === 4) return "ivec4";
  if (A === 5) return "ivec5";
  if (A === 6) return "ivec6";
  throw Error(`GPU for rank ${A} is not yet supported`);
}
function ne(A = 6) {
  return ["x", "y", "z", "w", "u", "v"].slice(0, A);
}
var pe = O(() => {
  Y();
});
function yh(A, g) {
  return ne(g).map((E) => `${A}.${E}`);
}
function cr(A, g) {
  return g === 1 ? [A] : yh(A, g);
}
function de() {
  return `
    float getChannel(vec4 frag, int dim) {
      int modCoord = imod(dim, 2);
      return modCoord == 0 ? frag.r : frag.g;
    }

    float getChannel(vec4 frag, vec2 innerDims) {
      vec2 modCoord = mod(innerDims, 2.);
      return modCoord.x == 0. ?
        (modCoord.y == 0. ? frag.r : frag.g) :
        (modCoord.y == 0. ? frag.b : frag.a);
    }
  `;
}
var He = O(() => {
  pe();
});
function Th(A, g, E) {
  if (A === 0) return "false";
  if (A === 1) return `rc > ${g[0]}`;
  let Q = "";
  for (let R = A - 2; R < A; R++) Q += `${E[R]} >= ${g[R - A + 2]}`, R < A - 1 && (Q += "||");
  return Q;
}
function wh(A, g) {
  let E = A.length;
  if (E === 0) return "getA(), 0, 0, 0";
  if (E === 1) return `getA(rc),
            rc + 1 >= ${A[0]} ? 0. : getA(rc + 1),
            0, 0`;
  let Q = "r, c", R = "r, cp1", C = "rp1, c", i = "rp1, cp1", U = "";
  if (E > 2) for (let M = 0; M < E - 2; ++M) U = U + `${g[M]},`;
  return `getA(${U}${Q}),
          rEdge ? 0. : getA(${U}${C}),
          cEdge ? 0. : getA(${U}${R}),
          rEdge || cEdge ? 0. : getA(${U}${i})`;
}
function vh(A, g, E, Q) {
  return A === 0 || A === 1 ? "" : `
    int r = ${g[A - 2]};
    int c = ${g[A - 1]};
    int rp1 = ${g[A - 2]} + 1;
    int cp1 = ${g[A - 1]} + 1;
    bool rEdge = rp1 >= ${Q};
    bool cEdge = cp1 >= ${E};
    `;
}
var Zu, xh, Qu, tl = O(() => {
  ut(), j(), pe(), He(), Zu = { name: "pack", inputNames: ["A"], inputTypes: [1] }, xh = (A, g) => {
    let E = G(A.session.backend.glContext.version), Q = g.dims, R = Q.length, C = g.dims.length, i = Bt(C), U = cr("rc", C), M = vh(C, U, Q[Q.length - 2], Q[Q.length - 1]), I;
    R === 0 ? I = [1, 1] : R === 1 ? I = [Q[0], 1] : I = [Q[C - 1], Q[C - 2]];
    let o = Th(C, I, U), N = wh(Q, U), y = `
        void main() {
          ${i} rc = getOutputCoords();

          if(${o}) {
            ${E.output} = vec4(0);
          } else {
            ${M}

            ${E.output} = vec4(${N});
          }
        }
      `;
    return { ...Zu, hasMain: !0, output: { dims: g.dims, type: g.type, textureType: 2 }, shaderSource: y };
  }, Qu = (A, g) => ({ ...Zu, get: () => xh(A, g) });
});
function fi(A) {
  if (A.length === 0) return [1, 1, 1];
  let g = 1;
  for (let E = 0; E < A.length - 2; ++E) g *= A[E];
  return [g, A.length > 1 ? A[A.length - 2] : 1, A[A.length - 1]];
}
function rl(A, g) {
  let E = !1;
  return A.length === 0 || g.length === 0 ? E = !0 : A.length < 2 || g.length < 2 ? E = A[A.length - 1] === g[g.length - 1] : E = A[A.length - 1] === g[g.length - 1] && A[A.length - 2] === g[g.length - 2], E;
}
function Oh(A) {
  let g = B.computeStrides(A), E = ["b", "r", "c"], Q = "index";
  return `
    ivec3 inputCoordsFromReshapedOutCoords(int index) {
      ${g.map((R, C) => {
    let i = `int ${E[C]} = ${Q} / ${R}`, U = C === g.length - 1 ? `int ${E[C + 1]} = ${Q} - ${E[C]} * ${R}` : `index -= ${E[C]} * ${R}`;
    return `${i}; ${U};`;
  }).join("")}
      return ivec3(b, r, c);
    }
  `;
}
function Sh(A) {
  let g = B.computeStrides(A);
  return `
  int getFlattenedIndex(ivec3 coords) {
    // reverse y, z order
    return coords.x * ${g[0]} + coords.z * ${g[1]} + coords.y;
  }
`;
}
var Ih, _h, el, nl = O(() => {
  Y(), ut(), j(), He(), Ih = (A) => ({ name: "Reshape (packed)", inputTypes: [2], inputNames: ["A"], cacheHint: `${A}` }), _h = (A, g, E, Q) => {
    let R = g.dims, C = Q, i = "";
    for (let I = 0; I < 4; I++) {
      let o = "";
      switch (I) {
        case 0:
          o = "outputCoords = rc;";
          break;
        case 1:
          o = "outputCoords = ivec3(rc.x, rc.y+1, rc.z);";
          break;
        case 2:
          o = "outputCoords = ivec3(rc.x, rc.y, rc.z+1);";
          break;
        case 3:
          o = "outputCoords = ivec3(rc.x, rc.y+1, rc.z+1);";
          break;
        default:
          throw new Error();
      }
      i += `
        ${o}
        ${I > 0 ? "if(outputCoords.y < rows && outputCoords.z < cols){" : ""}
          int flattenedIndex = getFlattenedIndex(outputCoords);

          ivec3 inputRC = inputCoordsFromReshapedOutCoords(flattenedIndex);
          vec2 innerDims = vec2(float(inputRC.y),float(inputRC.z));

          result[${I}] = getChannel(getA(inputRC.x, inputRC.y, inputRC.z), innerDims);

        ${I > 0 ? "}" : ""}
      `;
    }
    let U = G(A.session.backend.glContext.version), M = `
      ${Oh(R)}
      ${Sh(C)}
      ${de()}

      void main() {
        ivec3 rc = getOutputCoords();

        vec4 result = vec4(0.0);

        ivec3 outputCoords;
        int rows = ${C[2]};
        int cols = ${C[1]};

        ${i}
        ${U.output} = result;
      }
    `;
    return { ...E, output: { dims: C, type: g.type, textureType: 2 }, shaderSource: M, hasMain: !0 };
  }, el = (A, g, E) => {
    let Q = Ih(E);
    return { ...Q, get: () => _h(A, g, Q, E) };
  };
}), ci, ol = O(() => {
  ut(), j(), ci = (A, g) => {
    let E = g.shape, Q = G(A.session.backend.glContext.version), R = `
    const float FLOAT_MAX = 1.70141184e38;
    const float FLOAT_MIN = 1.17549435e-38;

    bool isNaN(float val) {
      return (val < 1.0 || 0.0 < val || val == 0.0) ? false : true;
    }

    highp vec4 encodeAsUint8(highp float v) {
      if (isNaN(v)) {
        return vec4(255, 255, 255, 255);
      }

      highp float av = abs(v);

      if(av < FLOAT_MIN) {
        return vec4(0.0, 0.0, 0.0, 0.0);
      } else if(v > FLOAT_MAX) {
        return vec4(0.0, 0.0, 128.0, 127.0) / 255.0;
      } else if(v < -FLOAT_MAX) {
        return vec4(0.0, 0.0,  128.0, 255.0) / 255.0;
      }

      highp vec4 c = vec4(0,0,0,0);

      highp float e = floor(log2(av));
      highp float m = exp2(fract(log2(av))) - 1.0;

      c[2] = floor(128.0 * m);
      m -= c[2] / 128.0;
      c[1] = floor(32768.0 * m);
      m -= c[1] / 32768.0;
      c[0] = floor(8388608.0 * m);

      highp float ebias = e + 127.0;
      c[3] = floor(ebias / 2.0);
      ebias -= c[3] * 2.0;
      c[2] += floor(ebias) * 128.0;

      c[3] += 128.0 * step(0.0, -v);

      return c / 255.0;
    }

    void main() {
      float value = ${Q.texture2D}(X,TexCoords).r;
      ${Q.output} = encodeAsUint8(value);
    }`, C = { name: "Uint8Encode", inputTypes: [0], inputNames: ["X"], output: { dims: E, type: g.tensor.type, textureType: 3 }, shaderSource: R, hasMain: !0 };
    return A.executeProgram(C, [g.tensor]);
  };
});
function Ph(A, g) {
  if (A === 1) return "rc";
  let E = "";
  for (let Q = 0; Q < A; Q++) E += g[Q], Q < A - 1 && (E += ",");
  return E;
}
var il, Ah, al, sl = O(() => {
  ut(), j(), pe(), He(), il = { name: "unpack", inputNames: ["A"], inputTypes: [2] }, Ah = (A, g) => {
    let E = g.dims.length, Q = cr("rc", E), R = Q.slice(-2), C = Bt(E), i = de(), U = g.dims.length === 0 ? "" : Ph(E, Q), M = E <= 1 ? "rc" : `vec2(${R.join(",")})`, I = G(A.session.backend.glContext.version), o = `
    ${i}
    void main() {
      ${C} rc = getOutputCoords();

       // Sample the texture with the coords to get the rgba channel value.
       vec4 packedInput = getA(${U});

       ${I.output} = vec4(getChannel(packedInput, ${M}), 0, 0, 0);
     }
   `;
    return { ...il, hasMain: !0, output: { dims: g.dims, type: g.type, textureType: 0 }, shaderSource: o };
  }, al = (A, g) => ({ ...il, get: () => Ah(A, g) });
}), Pn, Br, En, Fr = O(() => {
  Ut(), Pn = class {
    constructor(A, g = 1) {
      if (g === 1) this.internalFormat = A.R32F, this.format = A.RED, this.textureType = A.FLOAT, this.channelSize = g;
      else if (g === 4) this.internalFormat = A.RGBA32F, this.format = A.RGBA, this.textureType = A.FLOAT, this.channelSize = g;
      else throw new Error(`Invalid number of channels: ${g}`);
    }
    encode(A, g) {
      let E, Q;
      return A.constructor !== Float32Array && (tt.warning("Encoder", "data was not of type Float32; creating new Float32Array"), Q = new Float32Array(A)), g * this.channelSize > A.length ? (tt.warning("Encoder", "Source data too small. Allocating larger array"), Q = A, E = this.allocate(g * this.channelSize), Q.forEach((R, C) => E[C] = R)) : (Q = A, E = Q), E;
    }
    allocate(A) {
      return new Float32Array(A * 4);
    }
    decode(A, g) {
      return this.channelSize === 1 ? A.filter((E, Q) => Q % 4 === 0).subarray(0, g) : A.subarray(0, g);
    }
  }, Br = class {
    constructor(A, g = 1, E) {
      if (g !== 1 && g !== 4) throw new Error(`Invalid number of channels: ${g}`);
      this.internalFormat = A.RGBA, this.format = A.RGBA, this.channelSize = g, this.textureType = E || A.FLOAT;
    }
    encode(A, g) {
      let E = A;
      return this.channelSize === 1 && (tt.verbose("Encoder", "Exploding into a larger array"), E = this.allocate(g), A.forEach((Q, R) => E[R * 4] = Q)), E;
    }
    allocate(A) {
      return new Float32Array(A * 4);
    }
    decode(A, g) {
      return this.channelSize === 1 ? A.filter((E, Q) => Q % 4 === 0).subarray(0, g) : A.subarray(0, g);
    }
  }, En = class {
    constructor(A, g = 1) {
      if (this.channelSize = 4, g === 1) this.internalFormat = A.ALPHA, this.format = A.ALPHA, this.textureType = A.UNSIGNED_BYTE, this.channelSize = g;
      else if (g === 4) this.internalFormat = A.RGBA, this.format = A.RGBA, this.textureType = A.UNSIGNED_BYTE, this.channelSize = g;
      else throw new Error(`Invalid number of channels: ${g}`);
    }
    encode(A, g) {
      return new Uint8Array(A.buffer, A.byteOffset, A.byteLength);
    }
    allocate(A) {
      return new Uint8Array(A * this.channelSize);
    }
    decode(A, g) {
      if (A instanceof Uint8Array) return A.subarray(0, g);
      throw new Error(`Invalid array type: ${A.constructor}`);
    }
  };
}), Cr, ul, pi, ll = O(() => {
  Y(), j(), Cr = (A, g, E) => {
    let Q = E === 0 || E === 1 ? 1 : 4, R = E === 2, C = E === 1 || E === 2, i = E === 4 ? g.length - 1 : void 0, U = E === 4 ? g.map((M, I) => I === g.length - 1 ? M * 4 : M) : void 0;
    return pi(A, g, Q, U, { isPacked: R, reverseWH: C, breakAxis: i });
  }, ul = (A, g, E) => {
    let Q = Cr(A, g, E);
    return [Q.width, Q.height];
  }, pi = (A, g, E = 1, Q, R) => {
    let C = !!(R && R.isPacked), [i, U] = A.computeTextureWH(C && Q || g, R), M = g.length, I = g.slice(0);
    if (M === 0 && (I = [1]), E === 1) Q = g;
    else if (C) {
      if (E !== 4) throw new Error("a packed texture must be 4-channel");
      Q = g, M > 0 && (I[M - 1] = Math.ceil(I[M - 1] / 2)), M > 1 && (I[M - 2] = Math.ceil(I[M - 2] / 2));
    } else if (!Q) throw new Error("Unpacked shape is needed when using channels > 1");
    return { width: i, height: U, channels: E, isPacked: C, shape: I, strides: B.computeStrides(I), unpackedShape: Q, reversedWH: R && R.reverseWH };
  };
}), Dh, Dn, cl = O(() => {
  Ut(), We(), Y(), tl(), nl(), ol(), sl(), Fr(), ll(), j(), Dh = (A, g) => {
    let E = g.map((R) => `${R.unpackedShape.join(",")};${R.width}x${R.height}`).join("_"), Q = A.name;
    return A.cacheHint && (Q += "[" + A.cacheHint + "]"), Q += ":" + E, Q;
  }, Dn = class {
    constructor(A) {
      this.session = A, this.packedTextureDataCache = /* @__PURE__ */ new Map(), this.unpackedTextureDataCache = /* @__PURE__ */ new Map();
    }
    calculateTextureWidthAndHeight(A, g) {
      return ul(this.session.layoutStrategy, A, g);
    }
    executeProgram(A, g) {
      if (g.length < A.inputNames.length) throw new Error(`Input size mustn't be less than ${A.inputNames.length}.`);
      if (A.inputNames.length !== A.inputTypes.length) throw new Error("input names size does not match input types");
      let E = [];
      for (let M = 0; M < A.inputNames.length; ++M) E[M] = this.getOrCreateTextureData(g[M], A.inputTypes[M]);
      let Q = Dh(A, E), R = this.session.programManager.getArtifact(Q), C = R ? R.programInfo : typeof A.get == "function" ? A.get() : A, i = Cr(this.session.layoutStrategy, C.output.dims, C.output.textureType), U = this.createTextureData(i, C.output.type);
      return R || (R = this.session.programManager.build(C, E, U), this.session.programManager.setArtifact(Q, R)), this.runProgram(R, E, U), U;
    }
    run(A, g) {
      return this.executeProgram(A, g).tensor;
    }
    runProgram(A, g, E) {
      for (let Q = 0; Q < g.length; ++Q) if (!!g[Q].isPacked != (A.programInfo.inputTypes[Q] === 2)) throw new Error(`input[${Q}] property packed inconsistent`);
      if (!!E.isPacked != (A.programInfo.output.textureType === 2)) throw new Error("output property packed inconsistent");
      this.session.programManager.run(A, g, E);
    }
    getOrCreateTextureData(A, g) {
      let E = this.getTextureData(A.dataId, g === 2);
      if (!E && (E = this.getTextureData(A.dataId, g !== 2), E)) return g === 2 ? this.pack(E) : this.unpack(E);
      if (!E) {
        let Q = Cr(this.session.layoutStrategy, A.dims, g);
        if (g === 4) {
          let R = A.dims;
          if (R.length === 4) {
            let C = [R[0], Math.ceil(R[1] * R[2] * R[3] / 4)], i = Cr(this.session.layoutStrategy, C, g), U = A.numberData;
            if (R[1] * R[2] * R[3] % 4 !== 0) {
              let M = R[0], I = R[1] * R[2] * R[3], o = Math.ceil(I * 1 / 4) * 4, N = M * o;
              U = new Float32Array(N);
              for (let y = 0; y < M; ++y) {
                let S = y * I, K = y * o + y % 1 * I;
                U.set(A.numberData.subarray(S, S + I), K);
              }
            }
            return this.createTextureData(i, A.type, U, A, 1);
          }
        }
        if (g === 2) {
          let R = pi(this.session.layoutStrategy, A.dims, 1, [], { reverseWH: !0 }), C = this.createTextureData(R, A.type, A.numberData, A, 1);
          E = this.pack(C);
        } else E = this.createTextureData(Q, A.type, A.numberData, A, 1);
      }
      return E;
    }
    createTextureDataFromLayoutBindTensor(A, g, E, Q) {
      return this.createTextureData(A, g, E, Q, 1);
    }
    createTextureData(A, g, E, Q, R) {
      tt.verbose("InferenceHandler", `Creating TextureData: layout:[${JSON.stringify(A)}]`);
      let C = this.session.textureManager.createTextureFromLayout(g, A, E, R);
      return this.createTextureDataFromTexture(A, g, C, Q);
    }
    reshapeUnpacked(A, g) {
      let E = this.getOrCreateTextureData(A, 0), Q = { channels: E.channels, height: E.height, width: E.width, shape: g.length !== 0 ? g : [1], strides: B.computeStrides(g), unpackedShape: g };
      return this.createTextureDataFromTexture(Q, A.type, E.texture).tensor;
    }
    reshapePacked(A, g) {
      let E = this.getOrCreateTextureData(A, 2);
      if (rl(A.dims, g)) {
        let U = { channels: E.channels, height: E.height, width: E.width, shape: g.length !== 0 ? g : [1], strides: B.computeStrides(g), unpackedShape: g, isPacked: !0 };
        return this.createTextureDataFromTexture(U, A.type, E.texture).tensor;
      }
      let Q = fi(A.dims), R = fi(g), C = this.reshapePacked(A, Q), i = this.run(el(this, C, R), [C]);
      return this.reshapePacked(i, g);
    }
    cast(A, g) {
      let E = this.getOrCreateTextureData(A, 0);
      return this.createTextureDataFromTexture(E, g, E.texture).tensor;
    }
    createTextureDataFromTexture(A, g, E, Q, R) {
      let C = { ...A, tensor: Q || new bt(A.unpackedShape, g, (i) => this.readTexture(C), async (i) => this.readTextureAsync(C), void 0, R), texture: E };
      return this.setTextureData(C.tensor.dataId, C, A.isPacked), C;
    }
    getTextureData(A, g = !1) {
      return this.session.isInitializer(A) ? this.session.getTextureData(A, g) : g ? this.packedTextureDataCache.get(A) : this.unpackedTextureDataCache.get(A);
    }
    setTextureData(A, g, E = !1) {
      this.session.isInitializer(A) ? this.session.setTextureData(A, g, E) : (E ? this.packedTextureDataCache : this.unpackedTextureDataCache).set(A, g);
    }
    isTextureLayoutCached(A, g = !1) {
      return !!this.getTextureData(A.dataId, g);
    }
    dispose() {
      this.session.textureManager.clearActiveTextures(), this.packedTextureDataCache.forEach((A) => this.session.textureManager.releaseTexture(A)), this.packedTextureDataCache = /* @__PURE__ */ new Map(), this.unpackedTextureDataCache.forEach((A) => this.session.textureManager.releaseTexture(A)), this.unpackedTextureDataCache = /* @__PURE__ */ new Map();
    }
    readTexture(A) {
      return A.isPacked ? this.readTexture(this.unpack(A)) : this.session.backend.glContext.isFloat32DownloadSupported ? this.session.textureManager.readTexture(A, A.tensor.type, A.channels) : this.session.textureManager.readUint8TextureAsFloat(ci(this, A));
    }
    async readTextureAsync(A) {
      return A.isPacked ? this.readTextureAsync(this.unpack(A)) : this.session.backend.glContext.isFloat32DownloadSupported ? this.session.textureManager.readTextureAsync(A, A.tensor.type, A.channels) : this.session.textureManager.readUint8TextureAsFloat(ci(this, A));
    }
    pack(A) {
      return this.executeProgram(Qu(this, A.tensor), [A.tensor]);
    }
    unpack(A) {
      return this.executeProgram(al(this, A.tensor), [A.tensor]);
    }
  };
}), di, W, It = O(() => {
  di = class {
    constructor(A) {
      Object.assign(this, A);
    }
    get cacheKey() {
      return this.key || (this.key = Object.getOwnPropertyNames(this).sort().map((A) => `${this[A]}`).join(";")), this.key;
    }
  }, W = (A) => new di(A);
}), pl, dl, hl, Lh, $h, ml = O(() => {
  It(), ut(), j(), pl = { name: "BatchNormalization", inputNames: ["A", "Scale", "B", "Mean", "Variance"], inputTypes: [0, 0, 0, 0, 0] }, dl = (A, g, E) => ($h(g), [A.run({ ...pl, cacheHint: E.cacheKey, get: () => Lh(A, g, E) }, g)]), hl = (A) => {
    let g = A.attributes.getFloat("epsilon", 1e-5), E = A.attributes.getFloat("momentum", 0.9), Q = A.attributes.getInt("spatial", 1);
    return W({ epsilon: g, momentum: E, spatial: Q });
  }, Lh = (A, g, E) => {
    let Q = G(A.session.backend.glContext.version), R = g[0].dims.length, [C, i] = A.calculateTextureWidthAndHeight(g[1].dims, 0), U = `
  float process(int[${R}] indices) {
    vec2 position = offsetToCoords(indices[1], ${C}, ${i});
    float scale = getColorAsFloat(${Q.texture2D}(Scale, position));
    float mean = getColorAsFloat(${Q.texture2D}(Mean, position));
    float variance = getColorAsFloat(${Q.texture2D}(Variance, position));
    float b = getColorAsFloat(${Q.texture2D}(B, position));

    return scale * ( (_A(indices) - mean) / sqrt(variance + float(${E.epsilon})) ) + b;
  }`;
    return { ...pl, output: { dims: g[0].dims, type: g[0].type, textureType: 0 }, shaderSource: U };
  }, $h = (A) => {
    if (!A || A.length !== 5) throw new Error("BatchNormalization requires 5 inputs.");
    let g = A[0], E = A[1], Q = A[2], R = A[3], C = A[4];
    if (g.dims.length < 3 || E.dims.length !== 1 || Q.dims.length !== 1 || R.dims.length !== 1 || C.dims.length !== 1) throw new Error("invalid input shape.");
    if (E.dims[0] !== g.dims[1] || Q.dims[0] !== g.dims[1] || R.dims[0] !== g.dims[1] || C.dims[0] !== g.dims[1]) throw new Error("invalid input shape.");
    if (g.type !== "float32" && g.type !== "float64" || E.type !== "float32" && E.type !== "float64" || Q.type !== "float32" && Q.type !== "float64" || R.type !== "float32" && R.type !== "float64" || C.type !== "float32" && C.type !== "float64") throw new Error("invalid input tensor types.");
  };
}), Ln, Ht, k, Nr, $n, Te = O(() => {
  Ln = class {
    constructor(A, g, E, Q) {
      this.glContext = A, this.programInfo = g, this.inputTextureLayouts = E, this.outputTextureLayout = Q;
    }
  }, Ht = class {
    constructor(A) {
      this.context = A;
    }
  }, k = class {
    constructor(A, g) {
      this.routineBody = A, this.dependencies = g;
    }
  }, Nr = class {
    constructor(A, g, E) {
      this.name = A, E ? this.dependencies = E : this.dependencies = [], g && (this.routineBody = g);
    }
    addDependency(A) {
      A && this.dependencies.push(A);
    }
  }, $n = class {
    static returnOrderedNodes(A) {
      if (!A || A.length === 0) return [];
      if (A.length === 1) return A;
      let g = /* @__PURE__ */ new Set(), E = /* @__PURE__ */ new Set(), Q = new Array();
      return this.createOrderedNodes(A, g, E, Q), Q;
    }
    static createOrderedNodes(A, g, E, Q) {
      for (let R = 0; R < A.length; ++R) this.dfsTraverse(A[R], g, E, Q);
    }
    static dfsTraverse(A, g, E, Q) {
      if (!A || E.has(A.name)) return;
      if (g.has(A.name)) throw new Error("Cyclic dependency detected. Can't topologically sort routines needed for shader.");
      g.add(A.name);
      let R = A.dependencies;
      if (R && R.length > 0) for (let C = 0; C < R.length; ++C) this.dfsTraverse(R[C], g, E, Q);
      Q.push(A), E.add(A.name), g.delete(A.name);
    }
  };
});
function Bh() {
  let A = "add_";
  return { body: `
  float ${A}(float a, float b) {
    return a + b;
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return v1 + v2;
  }
  `, name: A, type: 0 };
}
function Fh() {
  let A = "div_";
  return { body: `
  float ${A}(float a, float b) {
    return a / b;
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return v1 / v2;
  }
  `, name: A, type: 0 };
}
function Ch() {
  let A = "mul_";
  return { body: `
  float ${A}(float a, float b) {
    return a * b;
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return v1 * v2;
  }
  `, name: A, type: 0 };
}
function Nh() {
  let A = "sub_";
  return { body: `
  float ${A}(float a, float b) {
    return a - b;
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return v1 - v2;
  }
  `, name: A, type: 0 };
}
function Rh() {
  let A = "equal_";
  return { body: `
  float ${A}(float a, float b) {
    return float(a == b);
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return vec4(equal(v1, v2));
  }
  `, name: A, type: 0 };
}
function Gh() {
  let A = "greater_";
  return { body: `
  float ${A}(float a, float b) {
    return float(a > b);
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return vec4( v1.r > v2.r ,
      v1.g > v2.g,
      v1.b > v2.b,
      v1.a > v2.a );
  }
  `, name: A, type: 0 };
}
function Mh() {
  let A = "less_";
  return { body: `
  float ${A}(float a, float b) {
    return float(a < b);
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return vec4( v1.r < v2.r ,
                v1.g < v2.g,
                v1.b < v2.b,
                v1.a < v2.a );
  }
  `, name: A, type: 0 };
}
function Uh() {
  let A = "and_";
  return { body: `
  float ${A}(float a, float b) {
    return float( bool(a) && bool(b) );
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    bvec4 b1 = bvec4(v1);
    bvec4 b2 = bvec4(v2);
    return vec4( b1.r && b2.r ,
                b1.g && b2.g,
                b1.b && b2.b,
                b1.a && b2.a );
  }
  `, name: A, type: 0 };
}
function Vh() {
  let A = "or_";
  return { body: `
  float ${A}(float a, float b) {
    return float( bool(a) || bool(b) );
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    bvec4 b1 = bvec4(v1);
    bvec4 b2 = bvec4(v2);
    return vec4( b1.r || b2.r ,
                b1.g || b2.g,
                b1.b || b2.b,
                b1.a || b2.a );
  }
  `, name: A, type: 0 };
}
function zh() {
  let A = "xor_";
  return { body: `
  float ${A}(float a, float b) {
    return float( bool(a) ^^ bool(b) );
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    bvec4 b1 = bvec4(v1);
    bvec4 b2 = bvec4(v2);
    return vec4( b1.r ^^ b2.r ,
                b1.g ^^ b2.g,
                b1.b ^^ b2.b,
                b1.a ^^ b2.a );
  }
  `, name: A, type: 0 };
}
function Wh() {
  return qh("pow");
}
function Hh() {
  let A = "prelu_";
  return { body: `
  float ${A}(float a, float b) {
    return a < 0.0 ? a * b: a;
  }
  vec4 ${A}(vec4 v1, vec4 v2) {
    return vec4(
      v1.r < 0.0 ? v1.r * v2.r: v1.r,
      v1.g < 0.0 ? v1.g * v2.g: v1.g,
      v1.b < 0.0 ? v1.b * v2.b: v1.b,
      v1.a < 0.0 ? v1.a * v2.a: v1.a
      );
  }
  `, name: A, type: 0 };
}
function qh(A) {
  let g = `${A}_`;
  return { body: `
  float ${g}(float a, float b) {
    return ${A}(a, b);
  }
  vec4 ${g}(vec4 v1, vec4 v2) {
    return ${A}(v1, v2);
  }
  `, name: g, type: 0 };
}
var qt, jh, bl, gl, yl, xl, Tl, wl, vl, Il, _l, Ol, Sl, Al, Pl = O(() => {
  Y(), Te(), ut(), j(), qt = (A, g, E, Q = g[0].type, R) => {
    let C = A.session.pack ? 2 : 0;
    return { name: E.name, inputNames: ["A", "B"], inputTypes: [C, C], cacheHint: R, get: () => jh(A, g, E, Q) };
  }, jh = (A, g, E, Q = g[0].type) => {
    let R = A.session.pack ? 2 : 0, C = !B.areEqual(g[0].dims, g[1].dims), i = g[0].dims, U = A.session.pack;
    if (C) {
      let o = kt.calcShape(g[0].dims, g[1].dims, !1);
      if (!o) throw new Error("Can't perform binary op on the given tensors");
      i = o;
      let N = i.length, y = g[0].dims.length !== 0 ? g[0].dims.length : 1, S = g[1].dims.length !== 0 ? g[1].dims.length : 1, K = g[0].dims.length !== 0 ? "bcastIndices_A(indices, aindices);" : "aindices[0] = 0;", L = g[1].dims.length !== 0 ? "bcastIndices_B(indices, bindices);" : "bindices[0] = 0;", b = G(A.session.backend.glContext.version), P = U ? `
      ${E.body}
      void main() {
        vec4 a = getAAtOutCoords();
        vec4 b = getBAtOutCoords();
        vec4 result = ${E.name}(a, b);
        ${b.output} = result;
      }` : `
      ${E.body}
      float process(int indices[${N}]) {
        int aindices[${y}];
        int bindices[${S}];
        ${K}
        ${L}
        return ${E.name}(_A(aindices), _B(bindices));
      }`;
      return { name: E.name, inputNames: ["A", "B"], inputTypes: [R, R], output: { dims: i, type: Q, textureType: R }, shaderSource: P, hasMain: U };
    }
    let M = G(A.session.backend.glContext.version), I = `
    ${E.body}
    void main() {
      vec4 v1 = ${M.texture2D}(A, TexCoords);
      vec4 v2 = ${M.texture2D}(B, TexCoords);
      vec4 result = ${E.name}(v1, v2);
      ${M.output} = result;
    }
    `;
    return { name: E.name, inputNames: ["A", "B"], inputTypes: [R, R], output: { dims: g[0].dims, type: Q, textureType: R }, shaderSource: I, hasMain: !0 };
  }, bl = (A, g) => [A.run(qt(A, g, Bh()), g)], gl = (A, g) => [A.run(qt(A, g, Uh(), "bool"), g)], yl = (A, g) => [A.run(qt(A, g, Fh()), g)], xl = (A, g) => [A.run(qt(A, g, Rh(), "bool"), g)], Tl = (A, g) => [A.run(qt(A, g, Gh(), "bool"), g)], wl = (A, g) => [A.run(qt(A, g, Mh(), "bool"), g)], vl = (A, g) => [A.run(qt(A, g, Ch()), g)], Il = (A, g) => [A.run(qt(A, g, Vh(), "bool"), g)], _l = (A, g) => [A.run(qt(A, g, Wh()), g)], Ol = (A, g) => [A.run(qt(A, g, Hh()), g)], Sl = (A, g) => [A.run(qt(A, g, Nh()), g)], Al = (A, g) => [A.run(qt(A, g, zh(), "bool"), g)];
}), El, Dl, Kh, Ll = O(() => {
  Y(), El = (A, g, E) => (Kh(g), [A.cast(g[0], E)]), Dl = (A) => At.tensorDataTypeFromProto(A.attributes.getInt("to")), Kh = (A) => {
    if (!A || A.length !== 1) throw new Error("Cast requires 1 input.");
    if (A[0].type === "string") throw new Error("Invalid input type.");
  };
}), Jh, Yh, $l, kn, kl = O(() => {
  ut(), j(), pe(), He(), Jh = (A, g) => ({ name: "Concat (packed)", inputNames: Array.from({ length: A }, (E, Q) => `X${Q}`), inputTypes: Array(A).fill(2), cacheHint: g }), Yh = (A, g, E, Q) => {
    let R = E[0].dims.slice();
    if (Q >= R.length || Q < -1 * R.length) throw new Error("axis specified for concat doesn't match input dimensionality");
    Q < 0 && (Q = R.length + Q);
    let C = R.slice(0);
    for (let l = 1; l < E.length; l++) {
      let QA = E[l].dims.slice();
      for (let IA = 0; IA < R.length; IA++) if (IA === Q) C[Q] += QA[IA];
      else if (R[IA] !== QA[IA]) throw new Error("non concat dimensions must match");
    }
    let i = C.length, U = cr("coords", i), M = Bt(i), I = de(), o = E.map((l) => l.dims), N = ne(i), y = new Array(o.length - 1);
    y[0] = o[0][Q];
    for (let l = 1; l < y.length; l++) y[l] = y[l - 1] + o[l][Q];
    let S = N[Q], K = N.slice(-2), L = N.join(), b = `if (${S} < ${y[0]}) {
        return getChannel(
            getX0(${L}), vec2(${K.join()}));
        }`;
    for (let l = 1; l < y.length; l++) {
      let QA = y[l - 1];
      b += `
            if (${S} < ${y[l]}  && ${S} >= ${y[l - 1]}) {
              return getChannel(
                getX${l}(${kn(N, S, QA)}),
                vec2(${kn(K, S, QA)}));
            }`;
    }
    let P = y.length, a = y[y.length - 1];
    b += `
            return getChannel(
              getX${P}(${kn(N, S, a)}),
              vec2(${kn(K, S, a)}));`;
    let x = G(A.session.backend.glContext.version), p = `
          ${I}
          float getValue(${N.map((l) => "int " + l)}) {
            ${b}
          }

          void main() {
            ${M} coords = getOutputCoords();
            int lastDim = coords.${N[i - 1]};
            coords.${N[i - 1]} = coords.${N[i - 2]};
            coords.${N[i - 2]} = lastDim;

            vec4 result = vec4(getValue(${U}), 0., 0., 0.);

            ${U[i - 1]} = ${U[i - 1]} + 1;
            if (${U[i - 1]} < ${C[i - 1]}) {
              result.g = getValue(${U});
            }

            ${U[i - 2]} = ${U[i - 2]} + 1;
            if (${U[i - 2]} < ${C[i - 2]}) {
              result.a = getValue(${U});
            }

            ${U[i - 1]} = ${U[i - 1]} - 1;
            if (${U[i - 2]} < ${C[i - 2]} &&
                ${U[i - 1]} < ${C[i - 1]}) {
              result.b = getValue(${U});
            }
            ${x.output} = result;
          }
        `;
    return { ...g, output: { dims: C, type: E[0].type, textureType: 2 }, shaderSource: p, hasMain: !0 };
  }, $l = (A, g, E) => {
    let Q = Jh(g.length, E.cacheKey);
    return { ...Q, get: () => Yh(A, Q, g, E.axis) };
  }, kn = (A, g, E) => {
    let Q = A.indexOf(g);
    return A.map((R, C) => C === Q ? `${R} - ${E}` : R).join();
  };
}), Bl, Zh, Qh, tm, Fl, em, rm, nm, Cl, om, Nl = O(() => {
  It(), j(), kl(), Bl = (A, g, E) => (om(g), A.session.pack && g[0].dims.length > 1 ? [A.run($l(A, g, E), g)] : [A.run(tm(A, g, E), g)]), Zh = (A, g) => ({ name: "Concat", inputNames: Array.from({ length: A }, (E, Q) => `X${Q}`), inputTypes: Array(A).fill(0), cacheHint: g }), Qh = (A, g, E, Q) => {
    let R = E[0].dims.slice();
    if (Q >= R.length || Q < -1 * R.length) throw new Error("axis specified for concat doesn't match input dimensionality");
    Q < 0 && (Q = R.length + Q);
    let C = R.slice(0);
    for (let S = 1; S < E.length; S++) {
      let K = E[S].dims.slice();
      for (let L = 0; L < R.length; L++) if (L === Q) C[Q] += K[L];
      else if (R[L] !== K[L]) throw new Error("non concat dimensions must match");
    }
    let i = C.length, U = new Array(E.length), M = 0;
    for (let S = 0; S < U.length; ++S) M += E[S].dims[Q], U[S] = M;
    let I = "";
    E.length < 5 ? I = Fl(U) : I = em(U);
    let o = rm(E.length, i), N = nm(U), y = `
        ${o}
        ${N}
        ${I}
        float process(int indices[${i}]) {
          int textureIndex = getTextureWhereDataResides (indices[${Q}]);

          if(textureIndex != 0) {
            indices[${Q}] = indices[${Q}] - int(getSizeInConcatAxisValueFromIndex(textureIndex-int(1)));
          }

          return fetchDataFromCorrectTexture(textureIndex, indices);
        }`;
    return { ...g, output: { dims: C, type: E[0].type, textureType: 0 }, shaderSource: y };
  }, tm = (A, g, E) => {
    let Q = Zh(g.length, E.cacheKey);
    return { ...Q, get: () => Qh(A, Q, g, E.axis) };
  }, Fl = (A) => `int getTextureWhereDataResides(int index) {
      ${A.map((g, E) => `if(index<${g}) {return ${E};}
`).join("")}
    }`, em = (A) => Fl(A), rm = (A, g) => {
    let E = [`float fetchDataFromCorrectTexture(int textureIndex, int indices[${g}]) {`];
    for (let Q = 0; Q < A; ++Q) Q === 0 ? E.push(`	if (textureIndex == ${Q}) { return _X${Q}(indices); }`) : Q === A - 1 ? E.push(`	else { return _X${Q}(indices); }`) : E.push(`	else if (textureIndex == ${Q}) { return _X${Q}(indices); }`);
    return E.push("	}"), E.join(`
`);
  }, nm = (A) => {
    let g = ["int getSizeInConcatAxisValueFromIndex(int index) {"];
    for (let E = 0; E < A.length; ++E) E === 0 ? g.push(`	if (index == ${E}) { return ${A[E]}; }`) : E === A.length - 1 ? g.push(`	else { return ${A[E]}; }`) : g.push(`	else if (index == ${E}) { return ${A[E]}; }`);
    return g.push("	}"), g.join(`
`);
  }, Cl = (A) => W({ axis: A.attributes.getInt("axis") }), om = (A) => {
    if (!A || A.length < 1) throw new Error("too few inputs");
    let g = A[0].type, E = A[0].dims.length;
    if (g === "string") throw new Error("string tensor is not supported yet");
    for (let Q of A) {
      if (Q.type !== g) throw new Error("input tensors should be one type");
      if (Q.dims.length !== E) throw new Error("input tensors should have the same shape");
    }
  };
});
function im() {
  return jt("abs");
}
function am() {
  return jt("acos");
}
function sm() {
  return jt("asin");
}
function um() {
  return jt("atan");
}
function lm() {
  return jt("ceil");
}
function fm() {
  return jt("cos");
}
function cm(A) {
  let g = "elu";
  return { body: `
  const float alpha = float(${A});

  float ${g}_(float a) {
    return a >= 0.0 ? a: (exp(a) - 1.0) * alpha;
  }
  vec4 ${g}_(vec4 v) {
    return vec4(${g}_(v.x), ${g}_(v.y), ${g}_(v.z), ${g}_(v.w));
  }
  `, name: g, type: 0 };
}
function pm() {
  return jt("exp");
}
function dm() {
  return jt("floor");
}
function hi(A, g) {
  let E = "clip";
  return { body: `
  const float min = float(${A});
  const float max = float(${g});

  float ${E}_(float a) {
    return clamp(a, min, max);
  }
  vec4 ${E}_(vec4 v) {
    return clamp(v, min, max);
  }
  `, name: E, type: 0 };
}
function hm() {
  let A = "indentity";
  return { body: `
  float ${A}_(float a) {
    return a;
  }
  vec4 ${A}_(vec4 v) {
    return v;
  }
  `, name: A, type: 0 };
}
function mm(A) {
  let g = "leakyRelu";
  return { body: `
  const float alpha = float(${A});

  float ${g}_(float a) {
    return a < 0.0 ? a * alpha : a;
  }
  vec4 ${g}_(vec4 v) {
    return vec4(${g}_(v.x), ${g}_(v.y), ${g}_(v.z), ${g}_(v.w));
  }
  `, name: g, type: 0 };
}
function bm() {
  return jt("log");
}
function gm() {
  let A = "neg";
  return { body: `
  float ${A}_(float a) {
    return -a;
  }
  vec4 ${A}_(vec4 v) {
    return -v;
  }
  `, name: A, type: 0 };
}
function ym() {
  let A = "not";
  return { body: `
  float ${A}_(float a) {
    return float( ! bool(a) );
  }
  bool ${A}_(bool a) {
    return !a;
  }
  vec4 ${A}_(vec4 v) {
    return vec4(!bool(v.x), !bool(v.y), !bool(v.z), !bool(v.w));
  }
  bvec4 ${A}_(bvec4 v) {
    return bvec4(!v.x, !v.y, !v.z, !v.w);
  }
  `, name: A, type: 0 };
}
function xm() {
  return jt("sin");
}
function mi() {
  let A = "relu";
  return { body: `
  float ${A}_(float a) {
    return max( a, 0.0 );
  }
  vec4 ${A}_(vec4 v) {
    return max( v, 0.0 );
  }
  `, name: A, type: 0 };
}
function bi() {
  let A = "sigmoid";
  return { body: `
  float ${A}_(float a) {
    return 1.0 / (1.0 + exp(-a));
  }
  vec4 ${A}_(vec4 v) {
    return 1.0 / (1.0 + exp(-v));
  }
  `, name: A, type: 0 };
}
function Tm() {
  return jt("sqrt");
}
function wm() {
  return jt("tan");
}
function vm() {
  let A = "tanh";
  return { body: `
  float ${A}_(float a) {
    a = clamp(a, -10., 10.);
    a = exp(2.*a);
    return (a - 1.) / (a + 1.);
  }
  vec4 ${A}_(vec4 v) {
    v = clamp(v, -10., 10.);
    v = exp(2.*v);
    return (v - 1.) / (v + 1.);
  }
  `, name: A, type: 0 };
}
function jt(A) {
  return { body: `
  float ${A}_(float a) {
    return ${A}(a);
  }
  vec4 ${A}_(vec4 v) {
    return ${A}(v);
  }
  `, name: A, type: 0 };
}
var Im, dt, Rl, Gl, Ml, Ul, gi, Vl, zl, _m, Wl, Hl, ql, jl, Xl, Kl, yi, Jl, Yl, Zl, Ql, tf, ef, rf, nf, of, af, sf, xi = O(() => {
  It(), Y(), Te(), ut(), j(), Im = (A, g, E, Q) => {
    let R = A.session.pack ? 2 : 0, C = G(A.session.backend.glContext.version);
    return { ...g, output: { dims: E.dims, type: E.type, textureType: R }, shaderSource: `
     ${Q.body}
     void main() {
       vec4 v = ${C.texture2D}(A, TexCoords);
       v = ${Q.name}_(v);
       ${C.output} = v;
     }
     `, hasMain: !0 };
  }, dt = (A, g, E, Q) => {
    let R = A.session.pack ? 2 : 0, C = { name: E.name, inputTypes: [R], inputNames: ["A"], cacheHint: Q };
    return { ...C, get: () => Im(A, C, g, E) };
  }, Rl = (A, g) => [A.run(dt(A, g[0], im()), g)], Gl = (A, g) => [A.run(dt(A, g[0], am()), g)], Ml = (A, g) => [A.run(dt(A, g[0], sm()), g)], Ul = (A, g) => [A.run(dt(A, g[0], um()), g)], gi = (A, g, E) => [A.run(dt(A, g[0], hi(E.min, E.max), E.cacheKey), g)], Vl = (A) => W({ min: A.attributes.getFloat("min", Ve), max: A.attributes.getFloat("max", ze) }), zl = (A, g) => {
    let E = _m(A, g);
    return gi(A, [g[0]], E);
  }, _m = (A, g) => {
    if (g.length >= 3 && (!A.session.isInitializer(g[1].dataId) || !A.session.isInitializer(g[2].dataId))) throw new Error("dynamic clip attributes are not allowed");
    let E = g.length >= 3 ? g[1].numberData[0] : Ve, Q = g.length >= 3 ? g[2].numberData[0] : ze;
    return W({ min: E, max: Q });
  }, Wl = (A, g) => [A.run(dt(A, g[0], lm()), g)], Hl = (A, g) => [A.run(dt(A, g[0], fm()), g)], ql = (A, g, E) => [A.run(dt(A, g[0], cm(E.alpha), E.cacheKey), g)], jl = (A) => W({ alpha: A.attributes.getFloat("alpha", 1) }), Xl = (A, g) => [A.run(dt(A, g[0], pm()), g)], Kl = (A, g) => [A.run(dt(A, g[0], dm()), g)], yi = (A, g) => [A.run(dt(A, g[0], hm()), g)], Jl = (A, g, E) => [A.run(dt(A, g[0], mm(E.alpha), E.cacheKey), g)], Yl = (A) => W({ alpha: A.attributes.getFloat("alpha", 0.01) }), Zl = (A, g) => [A.run(dt(A, g[0], bm()), g)], Ql = (A, g) => [A.run(dt(A, g[0], gm()), g)], tf = (A, g) => [A.run(dt(A, g[0], ym()), g)], ef = (A, g) => [A.run(dt(A, g[0], mi()), g)], rf = (A, g) => [A.run(dt(A, g[0], bi()), g)], nf = (A, g) => [A.run(dt(A, g[0], xm()), g)], of = (A, g) => [A.run(dt(A, g[0], Tm()), g)], af = (A, g) => [A.run(dt(A, g[0], wm()), g)], sf = (A, g) => [A.run(dt(A, g[0], vm()), g)];
});
function he(A) {
  let g;
  switch (A.activation) {
    case "Relu":
      g = mi();
      break;
    case "Sigmoid":
      g = bi();
      break;
    case "Clip":
      g = hi(A.clipMin, A.clipMax);
      break;
    default:
      return { activationFunction: "", applyActivation: "" };
  }
  let E = g.name, Q = g.body, R = `value = ${E}_(value);`;
  return { activationFunction: Q, applyActivation: R };
}
var pr, qe = O(() => {
  Y(), xi(), pr = (A) => {
    let g = A.getString("activation", "");
    if (g === "Clip") {
      let [E, Q] = A.getFloats("activation_params", [Ve, ze]);
      return { activation: g, clipMax: Q, clipMin: E, activationCacheKey: `${g}:${E},${Q}` };
    }
    return { activation: g, activationCacheKey: g };
  };
}), Sm, Am, uf, lf = O(() => {
  Ut(), ut(), j(), Bn(), qe(), Sm = (A, g) => ({ name: "GroupedConv", inputNames: A ? ["X", "W", "Bias"] : ["X", "W"], inputTypes: A ? [0, 0, 0] : [0, 0], cacheHint: g }), Am = (A, g, E, Q) => {
    let R = g.length > 2 ? "value += getBias(output_channel);" : "", C = g[0].dims.slice(), i = g[1].dims.slice(), U = i[0] / Q.group;
    tt.verbose("GroupedConv", `autpPad:${Q.autoPad}, dilations:${Q.dilations}, group:${Q.group}, kernelShape:${Q.kernelShape}, pads:${Q.pads}, strides:${Q.strides}`);
    let M = dr(C, i, Q.dilations, Q.pads, Q.strides), I = G(A.session.backend.glContext.version), { activationFunction: o, applyActivation: N } = he(Q), y = `
  const ivec2 strides = ivec2(${Q.strides[0]}, ${Q.strides[1]});
  const ivec2 pads = ivec2(${Q.pads[0]}, ${Q.pads[1]});
  ${o}
  void main() {
    ivec4 coords = getOutputCoords();
    int batch = coords.x;
    int output_channel = coords.y;
    ivec2 xRCCorner = coords.zw * strides - pads;
    int group_id = output_channel / ${U};

    float value = 0.0;
    for (int wInChannel = 0; wInChannel < ${i[1]}; wInChannel++) {
      int input_channel = group_id * ${i[1]} + wInChannel;
      for (int wHeight = 0; wHeight < ${i[2]}; wHeight++) {
        int xHeight = xRCCorner.x + wHeight * ${Q.dilations[0]};

        if (xHeight < 0 || xHeight >= ${C[2]}) {
          continue;
        }

        for (int wWidth = 0; wWidth < ${i[3]}; wWidth++) {
          int xWidth = xRCCorner.y + wWidth * ${Q.dilations[1]};
          if (xWidth < 0 || xWidth >= ${C[3]}) {
            continue;
          }

          float xVal = getX(batch, input_channel, xWidth, xHeight);
          float wVal = getW(output_channel, wInChannel, wWidth, wHeight);
          value += xVal*wVal;
        }
      }
    }
    ${R}
    ${N}
    ${I.output} = vec4(value, .0, .0, .0);
  }
`;
    return { ...E, output: { dims: M, type: g[0].type, textureType: 0 }, shaderSource: y, hasMain: !0 };
  }, uf = (A, g, E) => {
    let Q = Sm(g.length > 2, E.cacheKey);
    return { ...Q, get: () => Am(A, g, Q, E) };
  };
}), Pm, Em, ff, cf = O(() => {
  ut(), j(), He(), Pm = (A) => ({ name: "Im2Col (packed)", inputNames: ["A"], inputTypes: [2], cacheHint: A }), Em = (A, g, E, Q, R, C) => {
    let i = E.dims, U = Q.dims, M = 2, I = 3, o = R.length, N = [U[1] * U[2] * U[3], R[2] * R[3]], y = U[2] * U[3], S = de(), K = G(A.session.backend.glContext.version), L = "";
    for (let P = 0; P <= 1; P++) for (let a = 0; a <= 1; a++) L += `
            blockIndex = rc.x + ${a};
            pos = rc.y + ${P};

            if(blockIndex < ${N[1]} && pos < ${N[0]}) {
              offsetY = int(blockIndex / (${R[o - 1]})) * ${C.strides[0]} -
                ${C.pads[0]};
              d0 = offsetY + ${C.dilations[0]} * (imod(pos, ${y}) / ${U[2]});

              if(d0 < ${i[M]} && d0 >= 0) {
                offsetX = imod(blockIndex, ${R[o - 1]}) * ${C.strides[1]} -
                  ${C.pads[1]};
                d1 = offsetX + ${C.dilations[1]} * imod(imod(pos, ${y}), ${U[2]});

                if(d1 < ${i[I]} && d1 >= 0) {

                  ch = int(float(pos)/ ${y}.);
                    innerDims = vec2(d0, d1);
                    result[${P * 2 + a}] = getChannel(
                      getA(0, ch, int(innerDims.x),
                      int(innerDims.y)), innerDims);
                }
              }
            }

          `;
    let b = `
      ${S}

      void main() {
        ivec2 rc = getOutputCoords();
          vec4 result = vec4(0.0);
          int blockIndex, pos, offsetY, d0, offsetX, d1, ch;
          vec2 innerDims;
          ${L}
          ${K.output} = result;
      }
            `;
    return { ...g, output: { dims: N, type: E.type, textureType: 2 }, shaderSource: b, hasMain: !0 };
  }, ff = (A, g, E, Q, R) => {
    let C = Pm(R.cacheKey);
    return { ...C, get: () => Em(A, C, g, E, Q, R) };
  };
});
function Lm(A, g, E) {
  let Q = g[0].dims, R = g[1].dims, C = kt.calcShape(Q, R, !0);
  if (!C) throw new Error("Can't use matmul on the given tensors");
  let i = Bt(C.length), U = ne(), { activationFunction: M, applyActivation: I } = he(E), o = g.length > 2, N = o ? "value += getBiasForMatmul();" : "", y = o ? `${wi(i, U, g[2].dims, C, !1)}` : "", S = C.length, K = Q.length, L = R.length, b = Q[Q.length - 1], P = `
    ${M}
    ${y}
    float process(int indices[${S}]) {
        int a[${K}];
        int b[${L}];
        bcastMatmulIndices_A(indices, a);
        bcastMatmulIndices_B(indices, b);

        float value;
        for (int k=0; k<${b}; ++k) {
            a[${K - 1}] = k;
            b[${L - 2}] = k;
            value += _A(a) * _B(b);
        }
        ${N}
        ${I}
        return value;
    }`;
  return { ...A, output: { dims: C, type: g[0].type, textureType: 0 }, shaderSource: P };
}
function Ti(A, g) {
  let E = Dm(A.length > 2, g.activationCacheKey);
  return { ...E, get: () => Lm(E, A, g) };
}
function wi(A, g, E, Q, R) {
  let C = "", i = E.length, U = Q.length, M = U - i;
  U < 2 && i > 0 ? C = "coords" : C = E.map((y, S) => `coords.${g[S + M]}`).join(", ");
  let I = kt.getBroadcastDims(E, Q).map((y) => `coords.${g[y + M]} = 0;`).join(`
`), o = B.size(E) === 1, N = "vec4(outputValue.xx, outputValue.yy)";
  return o && (N = "vec4(outputValue.x)"), R ? `
vec4 getBiasForMatmul() {
  ${A} coords = getOutputCoords();
  ${I}
  vec4 outputValue = getBias(${C});
  return ${N};
}` : `
float getBiasForMatmul() {
  ${A} coords = getOutputCoords();
  ${I}
  return getBias(coords.x);
}`;
}
var pf, df, Dm, $m, Fn = O(() => {
  Y(), j(), pe(), qe(), vi(), pf = (A, g, E) => ($m(g), A.session.pack ? [A.run(Cn(A, g, E), g)] : [A.run(Ti(g, E), g)]), df = (A) => pr(A.attributes), Dm = (A, g) => ({ name: "MatMul", inputNames: A ? ["A", "B", "Bias"] : ["A", "B"], inputTypes: A ? [0, 0, 0] : [0, 0], cacheHint: g }), $m = (A) => {
    if (!A || A.length !== 2) throw new Error("MatMul requires 2 inputs.");
    if (A[0].dims[A[0].dims.length - 1] !== A[1].dims[A[1].dims.length - 2]) throw new Error("shared dimension does not match.");
    if (A[0].type !== "float32" && A[0].type !== "float64" || A[1].type !== "float32" && A[1].type !== "float64") throw new Error("inputs should be float type");
    if (A[0].type !== A[1].type) throw new Error("inputs types should match");
  };
});
function Fm(A, g, E, Q) {
  let R = [], C = [], i = E[0].dims, U = E[1].dims, M = i.length, I = U.length, o = Q.length, N = o - M, y = o - I;
  R = i.map((a, x) => `coords.${g[x + N]}`), R[M - 1] = "i*2", R.join(", "), C = U.map((a, x) => `coords.${g[x + y]}`), C[I - 2] = "i*2", C.join(", ");
  let S = kt.getBroadcastDims(i, Q), K = kt.getBroadcastDims(U, Q), L = S.map((a) => `coords.${g[a + N]} = 0;`).join(`
`), b = K.map((a) => `coords.${g[a + y]} = 0;`).join(`
`), P = `int lastDim = coords.${g[o - 1]};
  coords.${g[o - 1]} = coords.${g[o - 2]};
  coords.${g[o - 2]} = lastDim;`;
  return `
vec4 getAAtOutCoordsMatmul(int i) {
  ${A} coords = getOutputCoords();
  ${P}
  ${L}
  vec4 outputValue = getA(${R});
  return outputValue;
}

vec4 getBAtOutCoordsMatmul(int i) {
  ${A} coords = getOutputCoords();
  ${P}
  ${b}
  vec4 outputValue = getB(${C});
  return outputValue;
}`;
}
function Cm(A, g) {
  let E = "";
  for (let Q = 0; Q < g - 2; Q++) E += `rc.${A[Q]}, `;
  return E += `rc.${A[g - 2]}, i*2`, E;
}
function Nm(A, g) {
  let E = "";
  for (let Q = 0; Q < g - 2; Q++) E += `rc.${A[Q]}, `;
  return E += `i*2, rc.${A[g - 1]}`, E;
}
var km, Bm, Cn, vi = O(() => {
  Y(), ut(), j(), pe(), qe(), Fn(), km = (A, g) => ({ name: "MatMul (packed)", inputNames: A ? ["A", "B", "Bias"] : ["A", "B"], inputTypes: A ? [2, 2, 2] : [2, 2], cacheHint: g }), Bm = (A, g, E, Q) => {
    let R = E.length > 2, C = R ? "value += getBiasForMatmul();" : "", i = E[0].dims, U = E[1].dims, M = kt.calcShape(i, U, !0), I = !B.areEqual(E[0].dims, E[1].dims);
    if (!M) throw new Error("Can't use matmul on the given tensors");
    let o = i[i.length - 1], N = Math.ceil(o / 2), y = i.length, S = U.length, K = G(A.session.backend.glContext.version), L = Bt(M.length), b = M.length, P = ne(), { activationFunction: a, applyActivation: x } = he(Q), p = R ? `${wi(L, P, E[2].dims, M, !0)}` : "", l = I ? `${Fm(L, P, E, M)}` : "", QA = I ? "getAAtOutCoordsMatmul(i)" : `getA(${Cm(P, y)})`, IA = I ? "getBAtOutCoordsMatmul(i)" : `getB(${Nm(P, S)})`, m = I ? "" : `${L} rc =
          getOutputCoords(); int lastDim = rc.${P[b - 1]}; rc.${P[b - 1]} =
          rc.${P[b - 2]}; rc.${P[b - 2]} = lastDim;
      `, BA = `
            ${l}
            ${p}
            ${a}
            void main() {
              ${m}

              vec4 value = vec4(0);
              for (int i = 0; i < ${N}; i++) {
                vec4 a = ${QA};
                vec4 b = ${IA};

                value += (a.rrbb * b.rgrg);
                value += (a.ggaa * b.baba);
              }
              ${C}
              ${x}
              ${K.output} = value;
            }`;
    return { ...g, output: { dims: M, type: E[0].type, textureType: 2 }, shaderSource: BA, hasMain: !0 };
  }, Cn = (A, g, E) => {
    let Q = km(g.length > 2, E.activationCacheKey);
    return { ...Q, get: () => Bm(A, Q, g, E) };
  };
}), hf, mf = O(() => {
  Bn(), cf(), vi(), hf = (A, g, E) => {
    let Q = g[0].dims, R = g[1].dims, C = dr(Q, R, E.dilations, E.pads, E.strides), i = A.run(ff(A, g[0], g[1], C, E), [g[0]]), U = A.reshapePacked(g[1], [R[0], R[1] * R[2] * R[3]]), M = g.length === 3 ? [U, i, g[2]] : [U, i], I = A.run(Cn(A, M, E), M);
    return A.reshapePacked(I, C);
  };
}), Rm, Gm, bf, Ii, _i = O(() => {
  j(), Rm = (A) => ({ name: "Im2Col", inputNames: ["X"], inputTypes: [0], cacheHint: A }), Gm = (A, g, E, Q, R, C) => {
    let i = E.dims, U = Q.dims, M = R.length, I = Ii(i, U, R, 4), o = `
        const int XC = ${i[1]};
        const int XH = ${i[2]};
        const int XW = ${i[3]};
        const int KH = ${C.kernelShape[0]};
        const int KW = ${C.kernelShape[1]};
        const int dilationH = ${C.dilations[0]};
        const int dilationW = ${C.dilations[1]};
        const int strideH = ${C.strides[0]};
        const int strideW = ${C.strides[1]};
        const int padH = ${C.pads[0]};
        const int padW = ${C.pads[1]};
        const int KHKW = KH*KW;
        const int XCKHKW = XC * KHKW;
        const int outputChannels = 4;
        vec4 process(int indices[${M}]) {
          int b  = indices[0]; // batch size
          int oh = indices[1] * strideH - padH; //output height
          int ow = indices[2] * strideW - padW; //output width
          int p = indices[3] * outputChannels; //patch
          vec4 value = vec4(0.0);
          for(int i=0; i < outputChannels; ++i) {
            if(p < XCKHKW) {
              int patchC = p / KHKW;
              int patchH = (p - patchC*KHKW) / KW;
              int patchW = (p - patchC*KHKW) - patchH * KW;
              int xh2 = oh + patchH * dilationH;
              int xw2 = ow + patchW * dilationW;
              int x[${i.length}];
              x[0] = b;
              x[1] = patchC;
              x[2] = xh2;
              x[3] = xw2;
              if(xh2 >= 0 &&
                  xh2 < XH &&
                  xw2 >= 0 &&
                  xw2 < XW) {
                value[i] = _X(x);
              }
            }
            ++p;
          }
          return value;
        }
        `;
    return { ...g, output: { dims: I, type: E.type, textureType: 4 }, shaderSource: o };
  }, bf = (A, g, E, Q, R) => {
    let C = Rm(R.cacheKey);
    return { ...C, get: () => Gm(A, C, g, E, Q, R) };
  }, Ii = (A, g, E, Q = 4) => [E[0], E[2], E[3], Math.ceil(A[1] * g[2] * g[3] / Q)];
}), Mm, Um, gf, yf = O(() => {
  Y(), ut(), j(), qe(), _i(), Mm = (A, g) => ({ name: "ConvDotProduct", inputNames: A ? ["Im2Col", "K", "B"] : ["Im2Col", "K"], inputTypes: A ? [0, 4, 0] : [0, 4], cacheKey: g.activationCacheKey }), Um = (A, g, E, Q, R) => {
    let C = E[0].dims, i = E[1].dims, U = [i[0], Math.ceil(C[1] * i[2] * i[3] / 4)], M = Ii(C, i, Q), [I, o] = A.calculateTextureWidthAndHeight(U, 4), N = B.computeStrides(M), [y, S] = A.calculateTextureWidthAndHeight(M, 4), K = Q.length, L = E.length < 3 ? "0.0" : "_B(b)", b = Math.ceil(C[1] * i[2] * i[3] / 4), { activationFunction: P, applyActivation: a } = he(R), x = G(A.session.backend.glContext.version), p = `
${P}
float process(int indices[${K}]) {
  int b[1];
  b[0] = indices[1];
  int im2col[4];
  im2col[0] = indices[0];
  im2col[1] = indices[2];
  im2col[2] = indices[3];
  int im2colOffset = im2col[0] * ${N[0]} + im2col[1] * ${N[1]} + im2col[2] * ${N[2]};
  int kernelOffset = indices[1] * ${U[1]};
  float value = ${L};
  for (int i = 0; i < ${b}; ++i) {
    vec2 im2colCoords = offsetToCoords(im2colOffset, ${y}, ${S});
    vec2 kernelCoords = offsetToCoords(kernelOffset, ${I}, ${o});
    value += dot(${x.texture2D}(Im2Col, im2colCoords), ${x.texture2D}(K, kernelCoords));
    ++im2colOffset;
    ++kernelOffset;
  }
  ${a}
  return value;
}`;
    return { ...g, output: { dims: Q, type: E[0].type, textureType: 0 }, shaderSource: p };
  }, gf = (A, g, E, Q) => {
    let R = Mm(g.length > 2, Q);
    return { ...R, get: () => Um(A, R, g, E, Q) };
  };
}), dr, Oi, Vm, zm, Wm, Hm, Si, qm, Bn = O(() => {
  It(), Y(), lf(), mf(), yf(), qe(), _i(), Fn(), dr = (A, g, E, Q, R) => {
    let C = A[0], i = A.slice(2), U = i.length, M = g[0], I = g.slice(2).map((N, y) => N + (N - 1) * (E[y] - 1)), o = i.map((N, y) => N + Q[y] + Q[y + U]).map((N, y) => Math.floor((N - I[y] + R[y]) / R[y]));
    return [C, M].concat(...o);
  }, Oi = (A, g, E) => (qm(g, E), Vm(A, g, E)), Vm = (A, g, E) => {
    let Q = Hm(E, g), R = A.session.pack, C = Q.kernelShape[0] === 1 && Q.kernelShape[1] === 1;
    return Q.group > 1 ? [A.run(uf(A, g, Q), g)] : C && R ? [zm(A, g, Q)] : R && g[0].dims.length === 4 && g[0].dims[0] === 1 && !C ? [hf(A, g, Q)] : [Wm(A, g, Q)];
  }, zm = (A, g, E) => {
    let Q = g[0].dims, R = g[1].dims, C = dr(Q, R, E.dilations, E.pads, E.strides), i = A.reshapeUnpacked(g[0], [Q[1], Q[2] * Q[3]]), U = A.reshapeUnpacked(g[1], [R[0], R[1]]), M = g.length > 2 ? [U, i, g[2]] : [U, i], I = A.run(Ti(M, E), M);
    return A.reshapeUnpacked(I, C);
  }, Wm = (A, g, E) => {
    let Q = g[0].dims, R = g[1].dims, C = dr(Q, R, E.dilations, E.pads, E.strides), i = A.run(bf(A, g[0], g[1], C, E), [g[0]]), U = g.length === 3 ? [i, g[1], g[2]] : [i, g[1]];
    return A.run(gf(A, g, C, E), U);
  }, Hm = (A, g) => {
    let E = A.kernelShape.slice();
    if (A.kernelShape.length === 0) for (let C = 2; C < g[1].dims.length; ++C) E.push(g[1].dims[C]);
    let Q = A.pads.slice();
    Ue.adjustPadsBasedOnAutoPad(g[0].dims, A.strides, A.dilations, E, Q, A.autoPad);
    let R = Object.assign({}, A);
    return Object.assign(R, { kernelShape: E, pads: Q, cacheKey: A.cacheKey }), R;
  }, Si = (A) => {
    let g = A.attributes, E = pr(g), Q = g.getString("auto_pad", "NOTSET"), R = g.getInts("dilations", [1, 1]), C = g.getInt("group", 1), i = g.getInts("kernel_shape", []), U = g.getInts("pads", [0, 0, 0, 0]), M = g.getInts("strides", [1, 1]);
    return W({ autoPad: Q, dilations: R, group: C, kernelShape: i, pads: U, strides: M, ...E });
  }, qm = (A, g) => {
    if (!A || A.length !== 2 && A.length !== 3) throw new Error("Conv requires 2 or 3 inputs");
    if (A[0].dims.length !== 4 || A[1].dims.length !== 4) throw new Error("currently only support 2-dimensional conv");
    let E = A[0].dims[1], Q = A[1].dims[1] * g.group;
    if (E !== Q) throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");
    if (A.length === 3 && (A[2].dims.length !== 1 || A[1].dims[0] !== A[2].dims[0])) throw new Error("invalid bias");
    let R = A[0].dims.length - 2;
    if (g.dilations.length !== R) throw new Error(`dilations should be ${R}D`);
    if (g.strides.length !== R) throw new Error(`strides should be ${R}D`);
    if (g.pads.length !== R * 2) throw new Error(`pads should be ${R * 2}D`);
    if (g.kernelShape.length !== 0 && g.kernelShape.length !== A[1].dims.length - 2) throw new Error("invalid kernel shape");
    if (A[0].type !== "float32" || A[1].type !== "float32") throw new Error("Conv input(X,W) should be float tensor");
    if (A.length === 3 && A[2].type !== "float32") throw new Error("Conv input(bias) should be float tensor");
  };
}), jm, Xm, Km, xf, Jm, Ym, Zm, Qm, tb, eb, Tf, rb, wf = O(() => {
  It(), ut(), j(), qe(), jm = (A, g, E, Q, R, C) => (A - 1) * g + E + (Q - 1) * R + 1 - C, Xm = (A, g, E, Q, R) => {
    let C = Math.floor(A / 2);
    g === "SAME_UPPER" ? (E[Q] = C, E[R] = A - C) : g === "SAME_LOWER" && (E[Q] = A - C, E[R] = C);
  }, Km = (A, g, E, Q, R, C, i, U) => {
    let M = A.length - 2, I = U.length === 0;
    for (let o = 0; o < M; ++o) {
      let N = I ? A[o + 2] * C[o] : U[o], y = jm(A[o + 2], C[o], R[o], g[o], E[o], N);
      Xm(y, Q, R, o, o + M), I && U.push(C[o] * (A[o + 2] - 1) + i[o] + (g[o] - 1) * E[o] + 1 - R[o] - R[o + M]);
    }
  }, xf = (A, g, E) => (rb(g, E), Jm(A, g, E)), Jm = (A, g, E) => {
    let Q = eb(E, g);
    return [tb(A, g, Q)];
  }, Ym = (A, g) => ({ name: "ConvTranspose", inputNames: A ? ["X", "W", "B"] : ["X", "W"], inputTypes: A ? [0, 0, 0] : [0, 0], cacheHint: g }), Zm = (A, g, E, Q) => {
    let R = g.length > 2 ? "getB(output_channel)" : "0.0", C = g[0].dims, i = g[1].dims, U = i[1], M = i[0] / Q.group, I = [g[0].dims[0], g[1].dims[1] * Q.group, ...Q.outputShape], o = G(A.session.backend.glContext.version), { activationFunction: N, applyActivation: y } = he(Q), S = `
  const ivec2 strides = ivec2(${Q.strides[0]}, ${Q.strides[1]});
  const ivec2 pads = ivec2(${Q.pads[0]}, ${Q.pads[1]});
  ${N}
  void main() {
    ivec4 coords = getOutputCoords();
    int batch = coords.x;
    int output_channel = coords.y;

    ivec2 loc = coords.zw + pads;

    int group_id = output_channel / ${U};
    int wOutChannel = output_channel - group_id * ${U};

    float value = ${R};
    for (int inChannelOffset = 0; inChannelOffset < ${M}; inChannelOffset++) {
      int input_channel = group_id * ${M} + inChannelOffset;
      for (int wWOff = 0; wWOff < ${i[2]}; wWOff++) {
        for (int wHOff = 0; wHOff < ${i[3]}; wHOff++) {
          ivec2 wOff = ivec2(wWOff * ${Q.dilations[0]}, wHOff * ${Q.dilations[1]});
          ivec2 wLoc = loc - wOff;
          ivec2 wLocIn = wLoc / strides;
          if (
            wLocIn * strides == wLoc &&
            wLocIn.x >= 0 && wLocIn.x < ${C[2]} &&
            wLocIn.y >= 0 && wLocIn.y < ${C[3]}
          ) {
            float xVal = getX(batch, input_channel, wLocIn.y, wLocIn.x);
            float wVal = getW(input_channel, wOutChannel, wHOff, wWOff);
            value += xVal * wVal;
          }
        }
      }
    }
    ${y}
    ${o.output} = vec4(value, .0, .0, .0);
  }
`;
    return { ...E, output: { dims: I, type: g[0].type, textureType: 0 }, shaderSource: S, hasMain: !0 };
  }, Qm = (A, g, E) => {
    let Q = Ym(g.length > 2, E.cacheKey);
    return { ...Q, get: () => Zm(A, g, Q, E) };
  }, tb = (A, g, E) => A.run(Qm(A, g, E), g), eb = (A, g) => {
    let E = A.kernelShape.slice();
    if (A.kernelShape.length === 0) for (let U = 2; U < g[1].dims.length; ++U) E.push(g[1].dims[U]);
    let Q = A.pads.slice(), R = A.outputShape.slice(), C = g[0].dims;
    Km(C, E, A.dilations, A.autoPad, Q, A.strides, A.outputPadding, R);
    let i = Object.assign({}, A);
    return Object.assign(i, { kernelShape: E, pads: Q, outputShape: R, cacheKey: A.cacheKey }), i;
  }, Tf = (A) => {
    let g = A.attributes, E = pr(g), Q = g.getString("auto_pad", "NOTSET"), R = g.getInts("dilations", [1, 1]), C = g.getInt("group", 1), i = g.getInts("kernel_shape", []), U = g.getInts("output_padding", [0, 0]), M = g.getInts("output_shape", []), I = g.getInts("pads", [0, 0, 0, 0]), o = g.getInts("strides", [1, 1]);
    return W({ autoPad: Q, dilations: R, group: C, kernelShape: i, outputPadding: U, outputShape: M, pads: I, strides: o, ...E });
  }, rb = (A, g) => {
    if (!A || A.length !== 2 && A.length !== 3) throw new Error("Conv requires 2 or 3 inputs");
    if (A[0].dims.length !== 4 || A[1].dims.length !== 4) throw new Error("currently only support 2-dimensional conv");
    let E = A[0].dims[1], Q = A[1].dims[0];
    if (E !== Q) throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");
    let R = A[1].dims[1] * g.group;
    if (A.length === 3 && (A[2].dims.length !== 1 || A[2].dims[0] !== R)) throw new Error("invalid bias");
    let C = A[0].dims.length - 2;
    if (g.dilations.length !== C) throw new Error(`dilations should be ${C}D`);
    if (g.strides.length !== C) throw new Error(`strides should be ${C}D`);
    if (g.pads.length !== C * 2) throw new Error(`pads should be ${C * 2}D`);
    if (g.outputPadding.length !== C) throw new Error(`output_padding should be ${C}D`);
    if (g.kernelShape.length !== 0 && g.kernelShape.length !== A[1].dims.length - 2) throw new Error("invalid kernel shape");
    if (g.outputShape.length !== 0 && g.outputShape.length !== A[0].dims.length - 2) throw new Error("invalid output shape");
    if (A[0].type !== "float32" || A[1].type !== "float32") throw new Error("ConvTranspose input(X,W) should be float tensor");
    if (A.length === 3 && A[2].type !== "float32") throw new Error("ConvTranspose input(bias) should be float tensor");
  };
}), vf, je, If, nb, _f, ob, ib, ab, Nn = O(() => {
  It(), Y(), j(), vf = { name: "Transpose", inputNames: ["A"], inputTypes: [0] }, je = (A, g, E) => (ab(g), [A.run({ ...vf, cacheHint: E.cacheKey, get: () => nb(A, g[0], E.perm) }, g)]), If = (A) => W({ perm: A.attributes.getInts("perm", []) }), nb = (A, g, E) => {
    let Q = g.dims;
    E = _f(Q, E);
    let R = ob(Q, E), C = Q.length, i = `
      ${ib("perm", E, C)}
      float process(int indices[${C}]) {
        int a[${C}];
        perm(a, indices);
        return _A(a);
      }`;
    return { ...vf, output: { dims: R, type: g.type, textureType: 0 }, shaderSource: i };
  }, _f = (A, g) => (g && g.length !== A.length && (g = [...A.keys()].reverse()), g), ob = (A, g) => (g = _f(A, g), B.sortBasedOnPerm(A, g)), ib = (A, g, E) => {
    let Q = [];
    Q.push(`void ${A}(out int a[${E}], int src[${E}]) {`);
    for (let R = 0; R < E; ++R) Q.push(`	a[${g[R]}]=src[${R}];`);
    return Q.push("	}"), Q.join(`
`);
  }, ab = (A) => {
    if (!A || A.length !== 1) throw new Error("Transpose requires 1 input.");
    if (A[0].type !== "float32" && A[0].type !== "float64") throw new Error("input should be float tensor");
  };
}), Of, Sf, sb, Af = O(() => {
  Nn(), Of = (A, g, E) => {
    sb(g);
    let Q = E.blocksize, R = Q * Q, C = E.mode === "DCR" ? [0, 3, 4, 1, 5, 2] : [0, 1, 4, 2, 5, 3], i = E.mode === "DCR" ? [g[0].dims[0], Q, Q, g[0].dims[1] / R, g[0].dims[2], g[0].dims[3]] : [g[0].dims[0], g[0].dims[1] / R, Q, Q, g[0].dims[2], g[0].dims[3]], U = A.reshapeUnpacked(g[0], i), M = { perm: C, cacheKey: `${C}` }, [I] = je(A, [U], M), o = [g[0].dims[0], g[0].dims[1] / R, g[0].dims[2] * Q, g[0].dims[3] * Q];
    return [A.reshapeUnpacked(I, o)];
  }, Sf = (A) => {
    let g = A.attributes.getInt("blocksize");
    if (g < 1) throw new Error(`blocksize must be >= 1, but got : ${g} for DepthToSpace`);
    let E = A.attributes.getString("mode", "DCR");
    if (E !== "DCR" && E !== "CRD") throw new Error(`unrecognized mode: ${E} for DepthToSpace`);
    return { mode: E, blocksize: g };
  }, sb = (A) => {
    if (A.length !== 1) throw new Error(`DepthToSpace expect 1 inputs, but got ${A.length}`);
    if (A[0].type === "string" || A[0].dims.length !== 4) throw new TypeError("DepthToSpace input should be a 4-D numeric tensor");
  };
}), Pf, Ef, ub, Df = O(() => {
  Y(), Pf = (A, g, E) => {
    ub(g, E);
    let Q = B.flattenShape(g[0].dims, E);
    return [A.reshapeUnpacked(g[0], Q)];
  }, Ef = (A) => A.attributes.getInt("axis", 1), ub = (A, g) => {
    if (!A || A.length !== 1) throw new Error("Flatten requires 1 input.");
    let E = A[0].dims.length;
    if (E === 0) throw new Error("scalar tensor is not supported.");
    if (g < -E || g > E) throw new Error("Invalid axis");
    if (A[0].type === "string") throw new Error("string tensor is not supported.");
  };
}), Pe, Rr = O(() => {
  Pe = ["float32", "float64", "int32", "int16", "int8", "uint16", "uint32", "uint8"];
}), Lf, $f, lb, fb, cb, pb, kf = O(() => {
  It(), Rr(), Y(), j(), Lf = (A, g, E) => (pb(g, E.axis), [A.run(cb(A, g, E), g)]), $f = (A) => W({ axis: A.attributes.getInt("axis", 0) }), lb = { name: "Gather", inputNames: ["A", "B"], inputTypes: [0, 0] }, fb = (A, g, E, Q) => {
    let R = E[0].dims.slice(), C = E[1].dims.slice(), i = new Array(R.length + C.length - 1);
    Q = B.normalizeAxis(Q, R.length);
    let U = [];
    for (let y = 0; y < i.length; y++) y < Q ? (i[y] = R[y], U.push(`inputIdx[${y}] = outputIdx[${y}];`)) : y < Q + C.length ? (i[y] = C[y - Q], U.push(`indexDataIdx[${y - Q}] = outputIdx[${y}];`)) : (i[y] = R[y - C.length + 1], U.push(`inputIdx[${y - C.length + 1}] = outputIdx[${y}];`));
    let M = i.length || 1, I = R.length, o = C.length || 1, N = `
      float process(int outputIdx[${M}]) {
        int inputIdx[${I}];
        int indexDataIdx[${o}];
        indexDataIdx[0] = 0;
        ${U.join(`
        `)}
        int idx = int(_B(indexDataIdx));
        inputIdx[${Q}] = idx < 0 ? idx + ${R[Q]} : idx;
        return _A(inputIdx);
      }`;
    return { ...g, output: { dims: i, type: E[0].type, textureType: 0 }, shaderSource: N };
  }, cb = (A, g, E) => {
    let Q = { ...lb, cacheHint: E.cacheKey };
    return { ...Q, get: () => fb(A, Q, g, E.axis) };
  }, pb = (A, g) => {
    if (!A || A.length !== 2) throw new Error("Gather requires 2 inputs.");
    let E = A[0].dims.length;
    if (E < 1) throw new Error("Invalid input shape.");
    if (g < -E || g > E - 1) throw new Error("Invalid axis.");
    if (Pe.indexOf(A[0].type) === -1) throw new Error("Invaid input type.");
    if (A[1].type !== "int32" && A[1].type !== "int16") throw new Error("Invaid input type.");
  };
}), Ai, Bf, Ff, Cf, db, hb, mb, Nf = O(() => {
  It(), Y(), j(), Ai = (A, g, E) => (mb(g, E), [A.run(db(g, E), g)]), Bf = (A, g) => {
    let E = A.attributes.getInt("transA", 0) !== 0, Q = A.attributes.getInt("transB", 0) !== 0, R = A.attributes.getFloat("alpha", 1), C = A.attributes.getFloat("beta", 1);
    return W({ transA: E, transB: Q, alpha: R, beta: C, isOptionalC: g });
  }, Ff = (A) => Bf(A, !1), Cf = (A) => Bf(A, !0), db = (A, g) => {
    let E = { name: "Gemm", inputNames: A.length === 3 ? ["A", "B", "C"] : ["A", "B"], inputTypes: A.length === 3 ? [0, 0, 0] : [0, 0], key: g.cacheKey };
    return { ...E, get: () => hb(E, A, g) };
  }, hb = (A, g, E) => {
    let Q = g[0].dims.slice(), R = g[1].dims.slice(), [C, i] = Sn.getShapeOfGemmResult(Q, E.transA, R, E.transB, g.length === 3 ? g[2].dims : void 0), U = [C, i];
    if (!U) throw new Error("Can't use gemm on the given tensors");
    let M = Q[Q.length - 1], I = "";
    E.transA && (M = Q[0]), E.transA && E.transB ? I = "value += _A_T(a) * _B_T(b);" : E.transA && !E.transB ? I = "value += _A_T(a) * _B(b);" : !E.transA && E.transB ? I = "value += _A(a) * _B_T(b);" : !E.transA && !E.transB && (I = "value += _A(a) * _B(b);");
    let o = U.length, N = g.length === 3 ? `int c[${g[2].dims.length}];` : "", y = g.length === 3 ? "bcastIndices_C(indices, c);" : "", S = g.length === 3 ? "value += beta * _C(c);" : "", K = `
      float process(int indices[${o}]) {
          int a[${o}];
          int b[${o}];
          ${N}

          copyVec(indices, a);
          copyVec(indices, b);
          ${y}

          float value = 0.0;
          for (int k=0; k<${M}; ++k) {
              a[${o - 1}] = k;
              b[${o - 2}] = k;
              ${I}
          }

          value = value * alpha;
          ${S}
          return value;
      }`;
    return { ...A, output: { dims: U, type: g[0].type, textureType: 0 }, variables: [{ name: "alpha", type: "float", data: E.alpha }, { name: "beta", type: "float", data: E.beta }], shaderSource: K };
  }, mb = (A, g) => {
    if (!A) throw new Error("Input is missing");
    if (g.isOptionalC && (A.length < 2 || A.length > 3)) throw new Error("Invaid input shape.");
    if (!g.isOptionalC && A.length !== 3) throw new Error("Gemm requires 3 inputs");
    if (A.length === 3 && A[2].dims.length !== 1 && A[2].dims.length !== 2) throw new Error("Invalid input shape of C");
    if (A[0].type !== "float32" && A[0].type !== "float64" || A[1].type !== "float32" && A[1].type !== "float64" || A.length === 3 && A[2].type !== "float32" && A[2].type !== "float64") throw new Error("Invalid input type.");
    if (A[0].type !== A[1].type || A.length === 3 && A[0].type !== A[2].type) throw new Error("Input types are mismatched");
  };
}), Rf, Gf, bb, gb, yb, xb, Tb, Mf = O(() => {
  It(), j(), Rf = (A, g, E) => (Tb(g), [A.run(yb(A, g, E), g)]), Gf = (A) => {
    let g = A.attributes.getFloat("scale"), E = A.attributes.getFloats("bias");
    return W({ scale: g, bias: E });
  }, bb = { name: "ImageScaler", inputNames: ["X"], inputTypes: [0] }, gb = (A, g, E, Q) => {
    let R = E[0].dims.slice(), C = R.length, i = `
      ${xb(Q.bias.length)}
      float process(int indices[${C}]) {
        return _X(indices) * scale + getBias(bias, indices[1]);
      }`;
    return { ...g, output: { dims: R, type: E[0].type, textureType: 0 }, variables: [{ name: "bias", type: "float", arrayLength: Q.bias.length, data: Q.bias }, { name: "scale", type: "float", data: Q.scale }], shaderSource: i };
  }, yb = (A, g, E) => {
    let Q = { ...bb, cacheHint: E.cacheKey };
    return { ...Q, get: () => gb(A, Q, g, E) };
  }, xb = (A) => {
    let g = [`float getBias(float bias[${A}], int channel) {`];
    for (let E = 0; E < A; ++E) E === 0 ? g.push(`	if (channel == ${E}) { return bias[${E}]; }`) : E === A - 1 ? g.push(`	else { return bias[${E}]; }`) : g.push(`	else if (channel == ${E}) { return bias[${E}]; }`);
    return g.push("	}"), g.join(`
`);
  }, Tb = (A) => {
    if (!A || A.length !== 1) throw new Error("ImageScaler requires 1 input.");
    if (A[0].dims.length !== 4) throw new Error("Invalid input shape.");
    if (A[0].type !== "float32" && A[0].type !== "float64") throw new Error("Invalid input type.");
  };
}), Vf, zf, Uf, wb, vb, Ib, _b, Ob, Sb, Wf = O(() => {
  ut(), j(), Vf = (A, g, E) => {
    Sb(g);
    let Q = A.run(vb(g[0]), g);
    return [A.run(Ob(A, g[0], E, Q.dims), [g[0], Q, g[1], g[2]])];
  }, zf = (A) => A.attributes.getFloat("epsilon", 1e-5), Uf = { name: "InstanceNormalization_MeanAndVariance", inputNames: ["X"], inputTypes: [0] }, wb = (A, g) => {
    let E = g.dims.slice(), Q = E[1], R = E[2] * E[3], C = [E[0], Q], i = `
      vec4 process(int[2] indices) {
        vec4 v = vec4(0.0);
        int a[4];
        a[0] = indices[0];
        a[1] = indices[1];
        float temp = 0.0;
        for(int a2=0; a2<${E[2]}; a2++) {
          a[2] = a2;
          for(int a3=0; a3<${E[3]}; a3++) {
            a[3] = a3;
            float x = _X(a);
            temp += x;
          }
        }
        float mean = temp / float(${R});
        temp = 0.0;
        for(int a2=0; a2<${E[2]}; a2++) {
          a[2] = a2;
          for(int a3=0; a3<${E[3]}; a3++) {
            a[3] = a3;
            float x = _X(a);
            temp += (x - mean) * (x - mean);
          }
        }
        v.r = mean;
        v.g = temp / float(${R});

        return v;
      }`;
    return { ...A, output: { dims: C, type: g.type, textureType: 4 }, shaderSource: i };
  }, vb = (A) => ({ ...Uf, get: () => wb(Uf, A) }), Ib = { name: "InstanceNormalization_ComputeOutput", inputNames: ["X", "MeanAndVariance", "Scale", "B"], inputTypes: [0, 4, 0, 0] }, _b = (A, g, E, Q, R) => {
    let C = G(A.session.backend.glContext.version), [i, U] = A.calculateTextureWidthAndHeight(R, 4), [M, I] = [i / 4, U], o = `
      vec4 get_MeanAndVariance(int[2] mv) {
        int offset = indicesToOffset_MeanAndVariance(mv);
        vec2 coords = offsetToCoords(offset, ${M}, ${I});
        return ${C.texture2D}(MeanAndVariance, coords);
      }

      float process(int[4] indices) {
        int mv[2];
        mv[0] = indices[0];
        mv[1] = indices[1];
        vec4 mean_and_variance = get_MeanAndVariance(mv);
        float mean = mean_and_variance.r;
        float variance = mean_and_variance.g;

        int sb[1];
        sb[0] = indices[1];
        float scale = _Scale(sb);
        float b = _B(sb);

        return scale * (_X(indices) - mean) / sqrt(variance + epsilon) + b;
      }`;
    return { ...g, output: { dims: E.dims, type: E.type, textureType: 0 }, variables: [{ name: "epsilon", type: "float", data: Q }], shaderSource: o };
  }, Ob = (A, g, E, Q) => {
    let R = { ...Ib, cacheHint: `${E}` };
    return { ...R, get: () => _b(A, R, g, E, Q) };
  }, Sb = (A) => {
    if (!A || A.length !== 3) throw new Error("InstanceNormalization requires 3 inputs.");
    let g = A[0], E = A[1], Q = A[2];
    if (g.dims.length < 3 || E.dims.length !== 1 || Q.dims.length !== 1) throw new Error("Invalid input shape.");
    if (E.dims[0] !== g.dims[1] || Q.dims[0] !== g.dims[1]) throw new Error("Input shapes are mismatched.");
    if (g.type !== "float32" && g.type !== "float64" || E.type !== "float32" && E.type !== "float64" || Q.type !== "float32" && Q.type !== "float64") throw new Error("Invalid input type.");
    if (A[0].dims.length !== 4) throw new Error("Only support 4-D input shape.");
  };
});
function Ab(A, g) {
  let E = A[0].dims[1], Q = A[0].dims.length, R = -Math.floor((g.size - 1) / 2), C = Math.ceil((g.size - 1) / 2), i = `float(${g.alpha}) / float(${g.size})`, U = `float(${g.bias})`, M = `float(${g.beta})`, I = `
    float process(int indices[${Q}]) {
        int c = indices[1];
        float x = _X(indices);
        float square_sum = 0.0;

        for (int i = ${R}; i <= ${C}; i++) {
          int idx = c + i;
          if (c >= 0 && c < ${E}) {
            indices[1] = idx;
            float j = _X(indices);
            square_sum += j * j;
          }
        }
        return x / pow(${U} + ${i} * square_sum, ${M});
    }`;
  return { ...jf, cacheHint: g.cacheKey, output: { dims: A[0].dims, type: A[0].type, textureType: 0 }, shaderSource: I };
}
function Pb(A, g) {
  return { ...jf, cacheHint: g.cacheKey, get: () => Ab(A, g) };
}
var Hf, qf, jf, Eb, Xf = O(() => {
  It(), j(), Hf = (A, g, E) => (Eb(g), [A.run(Pb(g, E), g)]), qf = (A) => {
    let g = A.attributes.getFloat("alpha", 1e-4), E = A.attributes.getFloat("beta", 0.75), Q = A.attributes.getFloat("bias", 1), R = A.attributes.getInt("size");
    return W({ alpha: g, beta: E, bias: Q, size: R });
  }, jf = { name: "LRN", inputNames: ["X"], inputTypes: [0] }, Eb = (A) => {
    if (!A || A.length !== 1) throw new Error("LRN requires 1 input.");
    if (A[0].dims.length !== 4) throw new Error('currently only support LRN for input with "NCHW" format');
    if (A[0].type !== "float32") throw new Error("input should be float type");
  };
}), Db, Pi, Kf, Jf, Yf, Lb, $b, kb, Bb, Fb, Cb, Nb, Rb, Zf = O(() => {
  It(), Y(), ut(), j(), Db = { name: "Pad", inputNames: ["A"], inputTypes: [0] }, Pi = (A, g, E) => (kb(g), [A.run({ ...Db, cacheHint: E.cacheKey, get: () => $b(A, g[0], E) }, g)]), Kf = (A) => {
    let g = A.attributes.getString("mode", "constant"), E = A.attributes.getFloat("value", 0), Q = A.attributes.getInts("pads");
    return W({ mode: g, value: E, pads: Q });
  }, Jf = (A, g, E) => {
    Bb(g);
    let Q = Lb(A, g, E);
    return Pi(A, [g[0]], Q);
  }, Yf = (A) => A.attributes.getString("mode", "constant"), Lb = (A, g, E) => {
    if (!A.session.isInitializer(g[1].dataId) || g.length >= 3 && !A.session.isInitializer(g[2].dataId)) throw new Error("dynamic pad attributes are not allowed");
    let Q = Array.from(g[1].integerData), R = g.length >= 3 ? g[2].floatData[0] : 0;
    return W({ mode: E, pads: Q, value: R });
  }, $b = (A, g, E) => {
    let Q = B.padShape(g.dims.slice(), E.pads), R = Q.length, C = `
      ${Fb(A, g, E)}
      float process(int[${R}] indices) {
          return padA(indices);
      }`;
    return { name: "Pad", inputNames: ["A"], inputTypes: [0], output: { dims: Q, type: g.type, textureType: 0 }, shaderSource: C };
  }, kb = (A) => {
    if (!A || A.length !== 1) throw new Error("Pad requires 1 input");
    if (A[0].type !== "float32" && A[0].type !== "float64") throw new Error("Invalid input type.");
  }, Bb = (A) => {
    if (!A || A.length !== 2 && A.length !== 3) throw new Error("Pad requires 2 or 3 inputs");
    if (A[1].type !== "int32") throw new Error("Invalid input type.");
    if (A.length >= 3 && A[2].type === "string") throw new Error("Invalid input type.");
  }, Fb = (A, g, E) => {
    let Q = G(A.session.backend.glContext.version), [R, C] = A.calculateTextureWidthAndHeight(g.dims, 0), i = B.computeStrides(g.dims);
    switch (E.mode) {
      case "constant":
        return Cb(Q, g.dims, i, R, C, E.pads, E.value);
      case "reflect":
        return Nb(Q, g.dims, i, R, C, E.pads);
      case "edge":
        return Rb(Q, g.dims, i, R, C, E.pads);
      default:
        throw new Error("Invalid mode");
    }
  }, Cb = (A, g, E, Q, R, C, i) => {
    let U = g.length, M = "";
    for (let I = U - 1; I >= 0; --I) M += `
        k = m[${I}] - ${C[I]};
        if (k < 0)  return constant;
        if (k >= ${g[I]}) return constant;
        offset += k * ${E[I]};
        `;
    return `
      float padA(int m[${U}]) {
        const float constant = float(${i});
        int offset = 0;
        int k = 0;
        ${M}
        vec2 coords = offsetToCoords(offset, ${Q}, ${R});
        float value = getColorAsFloat(${A.texture2D}(A, coords));
        return value;
      }
      `;
  }, Nb = (A, g, E, Q, R, C) => {
    let i = g.length, U = "";
    for (let M = i - 1; M >= 0; --M) U += `
        k = m[${M}] - ${C[M]};
        if (k < 0) { k = -k; }
        {
          const int _2n_1 = ${2 * (g[M] - 1)};
          k = int( mod( float(k), float(_2n_1) ) ) ;
          if(k >= ${g[M]}) { k = _2n_1 - k; }
        }
        offset += k * ${E[M]};
        `;
    return `
      float padA(int m[${i}]) {
        int offset = 0;
        int k = 0;
        ${U}
        vec2 coords = offsetToCoords(offset, ${Q}, ${R});
        float value = getColorAsFloat(${A.texture2D}(A, coords));
        return value;
      }
      `;
  }, Rb = (A, g, E, Q, R, C) => {
    let i = g.length, U = "";
    for (let M = i - 1; M >= 0; --M) U += `
        k = m[${M}] - ${C[M]};
        if (k < 0)  k = 0;
        if (k >= ${g[M]}) k = ${g[M] - 1};
        offset += k * ${E[M]};
      `;
    return `
      float padA(int m[${i}]) {
        int offset = 0;
        int k = 0;
        ${U}
        vec2 coords = offsetToCoords(offset, ${Q}, ${R});
        float value = getColorAsFloat(${A.texture2D}(A, coords));
        return value;
      }
      `;
  };
}), tc, ec, rc, nc, oc, ic, ac, sc, uc, Gb, Qf, lc, Gn, fc, Rn, Mb, cc = O(() => {
  It(), Y(), j(), tc = (A, g, E) => {
    Gn(g);
    let Q = { name: "AveragePool", inputNames: ["X"], inputTypes: [0], cacheHint: E.cacheKey };
    return [A.run({ ...Q, get: () => rc(g, Q, !1, E) }, g)];
  }, ec = (A) => {
    let g = A.attributes.getString("auto_pad", "NOTSET"), E = A.attributes.getInt("ceil_mode", 0), Q = A.attributes.getInt("count_include_pad", 0) !== 0, R = A.attributes.getInts("kernel_shape"), C = A.attributes.getInts("strides", []), i = A.attributes.getInts("pads", []);
    if (E !== 0) throw new Error("using ceil() in shape computation is not yet supported for AveragePool");
    return W({ autoPad: g, ceilMode: E, countIncludePad: Q, kernelShape: R, strides: C, pads: i });
  }, rc = (A, g, E, Q) => {
    let [R, C] = uc(A, Q, E), i = B.size(R.kernelShape), U = "value += _X(x);", M = "";
    R.countIncludePad ? M += `value /= float(${i});` : M += `value /= float(${i} - pad);`;
    let I = `
        ${fc(A[0].dims, R, U, M, "0.0")}
      `;
    return { ...g, output: { dims: C, type: A[0].type, textureType: 0 }, shaderSource: I };
  }, nc = (A, g, E) => {
    Gn(g);
    let Q = { name: "GlobalAveragePool", inputNames: ["X"], inputTypes: [0], cacheHint: `${E.countIncludePad}` };
    return [A.run({ ...Q, get: () => rc(g, Q, !0, E) }, g)];
  }, oc = (A) => {
    let g = A.attributes.getInt("count_include_pad", 0) !== 0;
    return W({ autoPad: "", ceilMode: 0, countIncludePad: g, kernelShape: [], strides: [], pads: [] });
  }, ic = (A, g, E) => {
    Gn(g);
    let Q = { name: "MaxPool", inputNames: ["X"], inputTypes: [0], cacheHint: E.cacheKey };
    return [A.run({ ...Q, get: () => sc(g, Q, !1, E) }, g)];
  }, ac = (A) => {
    let g = A.attributes.getString("auto_pad", "NOTSET"), E = A.attributes.getInt("ceil_mode", 0), Q = A.attributes.getInts("kernel_shape"), R = A.attributes.getInts("strides", []), C = A.attributes.getInts("pads", []), i = A.attributes.getInt("storage_order", 0), U = A.attributes.getInts("dilations", []);
    if (i !== 0) throw new Error("column major storage order is not yet supported for MaxPool");
    if (E !== 0) throw new Error("using ceil() in shape computation is not yet supported for MaxPool");
    return W({ autoPad: g, ceilMode: E, countIncludePad: !1, kernelShape: Q, strides: R, pads: C, storageOrder: i, dilations: U });
  }, sc = (A, g, E, Q) => {
    let [R, C] = uc(A, Q, E), i = `
      value = max(_X(x), value);
    `, U = "", M = `
      ${fc(A[0].dims, R, i, U, "-1e5")}
    `;
    return { ...g, output: { dims: C, type: A[0].type, textureType: 0 }, shaderSource: M };
  }, uc = (A, g, E) => {
    let Q = A[0].dims.slice(), R = Object.hasOwnProperty.call(g, "dilations"), C = g.kernelShape.slice(), i = g.strides.slice(), U = R ? g.dilations.slice() : [], M = g.pads.slice();
    Ue.adjustPoolAttributes(E, Q, C, i, U, M);
    let I = Ue.computePoolOutputShape(E, Q, i, U, C, M, g.autoPad), o = Object.assign({}, g);
    return R ? Object.assign(o, { kernelShape: C, strides: i, pads: M, dilations: U, cacheKey: g.cacheKey }) : Object.assign(o, { kernelShape: C, strides: i, pads: M, cacheKey: g.cacheKey }), [o, I];
  }, Gb = { autoPad: "", ceilMode: 0, countIncludePad: !1, kernelShape: [], strides: [], pads: [], storageOrder: 0, dilations: [], cacheKey: "" }, Qf = { name: "GlobalMaxPool", inputNames: ["X"], inputTypes: [0] }, lc = (A, g) => (Gn(g), [A.run({ ...Qf, get: () => sc(g, Qf, !0, Gb) }, g)]), Gn = (A) => {
    if (!A || A.length !== 1) throw new Error("Pool ops requires 1 input.");
    if (A[0].type !== "float32" && A[0].type !== "float64") throw new Error("Invalid input type.");
  }, fc = (A, g, E, Q, R) => {
    let C = A.length;
    if (g.kernelShape.length <= 2) {
      let i = g.kernelShape[g.kernelShape.length - 1], U = g.strides[g.strides.length - 1], M = g.pads[g.pads.length / 2 - 1], I = g.pads[g.pads.length - 1], o = A[C - 1], N = "", y = "", S = "";
      if (M + I !== 0 ? N = `
          for (int i = 0; i < ${i}; i++) {
            x[${C} - 1] = indices[${C} - 1] * ${U} - ${M} + i;
            if (x[${C} - 1] < 0 || x[${C} - 1] >= ${o}) {
              pad++;
              continue;
            }
            ${E}
          }` : N = `
          for (int i = 0; i < ${i}; i++) {
            x[${C} - 1] = indices[${C} - 1] * ${U} - ${M} + i;
            ${E}
          }`, g.kernelShape.length === 2) {
        let K = g.kernelShape[g.kernelShape.length - 2], L = g.strides[g.strides.length - 2], b = g.pads[g.pads.length / 2 - 2], P = g.pads[g.pads.length - 2], a = A[C - 2];
        b + P !== 0 ? y = `
            for (int j = 0; j < ${K}; j++) {
              x[${C} - 2] = indices[${C} - 2] * ${L} - ${b} + j;
              if (x[${C} - 2] < 0 || x[${C} - 2] >= ${a}) {
                pad+= ${i};
                continue;
              }
          ` : y = `
            for (int j = 0; j < ${K}; j++) {
              x[${C} - 2] = indices[${C} - 2] * ${L} - ${b} + j;
            `, S = `
          }
        `;
      }
      return `
        float process(int indices[${C}]) {
          int x[${C}];
          copyVec(indices, x);

          float value = ${R};
          int pad = 0;
          ${y}
          ${N}
          ${S}
          ${Q}
          return value;
        }
      `;
    } else {
      let i = B.size(g.kernelShape), U = B.computeStrides(g.kernelShape), M = U.length, I = g.pads.length, o = Mb(M), N = Rn(A, "inputDims"), y = Rn(g.pads, "pads"), S = Rn(U, "kernelStrides"), K = Rn(g.strides, "strides"), L = g.pads.reduce((P, a) => P + a), b = "";
      return L ? b = `
            if (x[j] >= inputDims[j] || x[j] < 0) {
              pad++;
              isPad = true;
              break;
            }
          }
          if (!isPad) {
            ${E}
          }` : b = `
          }
          ${E}
        `, `
        ${o}
        float process(int indices[${C}]) {
          int x[${C}];
          copyVec(indices, x);
          int offset[${M}];
          int pads[${I}];
          int inputDims[${C}];
          int kernelStrides[${M}];
          int strides[${M}];
          ${y}
          ${N}
          ${K}
          ${S}

          float value = ${R};
          int pad = 0;
          bool isPad = false;
          for (int i = 0; i < ${i}; i++) {
            offsetToIndices(i, kernelStrides, offset);
            isPad = false;
            for (int j = ${C} - ${M}; j < ${C}; j++) {
              x[j] = indices[j] * strides[j - ${C} + ${M}]
                + offset[j - ${C} + ${M}] - pads[j - 2];
              ${b}
          }
          ${Q}

          return value;
        }
      `;
    }
  }, Rn = (A, g) => {
    let E = "";
    for (let Q = 0; Q < A.length; Q++) E += `
      ${g}[${Q}] = ${A[Q]};
    `;
    return E;
  }, Mb = (A) => `
  void offsetToIndices(int offset, int[${A}] strides, out int[${A}] indices) {
    if (${A} == 0) {
      return;
    }
    for (int i = 0; i < ${A} - 1; ++i) {
      indices[i] = offset / strides[i];
      offset -= indices[i] * strides[i];
    }
    indices[${A} - 1] = offset;
  }`;
}), Xe, Ee, Ub, Vb, pc, dc, hc, mc, bc, gc, yc, xc = O(() => {
  It(), Rr(), Y(), j(), Xe = (A, g, E, Q, R) => {
    Vb(g);
    let C = { name: Q, inputNames: ["A"], inputTypes: [0] };
    return [A.run({ ...C, cacheHint: E.cacheKey, get: () => Ub(A, g, E, Q, R, C) }, g)];
  }, Ee = (A) => {
    let g = A.attributes.getInts("axes", []), E = A.attributes.getInt("keepdims", 1) === 1;
    return W({ axes: g, keepDims: E });
  }, Ub = (A, g, E, Q, R, C) => {
    let i = [], U = g[0].dims.length || 1, M = [], I = B.normalizeAxes(E.axes, g[0].dims.length), o = R(g, I), N = o[1];
    for (let S = 0; S < g[0].dims.length; S++) I.indexOf(S) >= 0 || I.length === 0 ? (E.keepDims && i.push(1), N = `
          for(int j${S} = 0; j${S} < ${g[0].dims[S]}; j${S}++) {
            inputIdx[${S}] = j${S};
            ${N}
          }`) : (M.push(`inputIdx[${S}] = outputIdx[${i.length}];`), i.push(g[0].dims[S]));
    let y = `
      float process(int outputIdx[${i.length || 1}]) {
        float value;                 // final result
        int inputIdx[${U}];      // addressing input data
        ${M.join(`
`)}
        ${o[0]}       // init ops for reduce max/min
        ${N}
        ${o[2]}       // final computation for reduce mean
        return value;
      }`;
    return { ...C, output: { dims: i, type: g[0].type, textureType: 0 }, shaderSource: y };
  }, Vb = (A) => {
    if (!A || A.length !== 1) throw new Error("Reduce op requires 1 input.");
    if (Pe.indexOf(A[0].type) === -1) throw new Error("Invalid input type.");
  }, pc = (A, g, E) => Xe(A, g, E, "ReduceSum", () => ["value = 0.0;", "value += _A(inputIdx);", ""]), dc = (A, g, E) => Xe(A, g, E, "ReduceMean", (Q, R) => {
    let C = 1;
    for (let i = 0; i < Q[0].dims.length; i++) (R.indexOf(i) >= 0 || R.length === 0) && (C *= Q[0].dims[i]);
    return ["value = 0.0;", "value += _A(inputIdx);", `value /= ${C}.;`];
  }), hc = (A, g, E) => Xe(A, g, E, "ReduceMax", (Q, R) => {
    let C = [];
    for (let i = 0; i < Q[0].dims.length; i++) (R.indexOf(i) >= 0 || R.length === 0) && C.push(`inputIdx[${i}] = 0;`);
    return [`${C.join(`
`)}
value = _A(inputIdx);`, "value = max(value, _A(inputIdx));", ""];
  }), mc = (A, g, E) => Xe(A, g, E, "ReduceMin", (Q, R) => {
    let C = [];
    for (let i = 0; i < Q[0].dims.length; i++) (R.indexOf(i) >= 0 || R.length === 0) && C.push(`inputIdx[${i}] = 0;`);
    return [`${C.join(`
`)}
value = _A(inputIdx);`, "value = min(value, _A(inputIdx));", ""];
  }), bc = (A, g, E) => Xe(A, g, E, "ReduceProd", () => ["value = 1.0;", "value *= _A(inputIdx);", ""]), gc = (A, g, E) => Xe(A, g, E, "ReduceLogSum", () => ["value = 0.0;", "value += _A(inputIdx);", "value = log(value);"]), yc = (A, g, E) => Xe(A, g, E, "ReduceLogSumSquare", () => ["float t; value = 0.0;", "t = _A(inputIdx); value += t * t;", ""]);
}), Tc, wc = O(() => {
  Y(), Tc = (A, g) => {
    let E = B.calculateReshapedDims(g[0].dims, g[1].integerData);
    return A.session.pack ? [A.reshapePacked(g[0], E)] : [A.reshapeUnpacked(g[0], E)];
  };
}), vc, Ei, Ic, _c, Gr, zb, Di, Mn, Li = O(() => {
  It(), ut(), j(), vc = { name: "Upsample", inputNames: ["X"], inputTypes: [0] }, Ei = (A, g, E) => (Di(g, E), [A.run({ ...vc, cacheHint: E.cacheKey, get: () => zb(A, g, E) }, g)]), Ic = (A) => Gr(A, 7), _c = (A) => Gr(A, 9), Gr = (A, g) => {
    let E = g >= 10, Q = A.attributes.getString("mode", "nearest");
    if (Q !== "nearest" && Q !== "linear" && (g < 11 || Q !== "cubic")) throw new Error(`unrecognized mode: ${Q}`);
    let R = [];
    g < 9 && (R = A.attributes.getFloats("scales"), Mn(R, Q, E));
    let C = A.attributes.getFloat("extrapolation_value", 0), i = g > 10 ? A.attributes.getString("coordinate_transformation_mode", "half_pixel") : "asymmetric";
    if (["asymmetric", "pytorch_half_pixel", "tf_half_pixel_for_nn", "align_corners", "tf_crop_and_resize", "half_pixel"].indexOf(i) === -1) throw new Error(`coordinate_transform_mode '${i}' is not supported`);
    let U = i === "tf_crop_and_resize", M = U, I = Q === "nearest" && g >= 11 ? A.attributes.getString("nearest_mode", "round_prefer_floor") : "";
    if (["round_prefer_floor", "round_prefer_ceil", "floor", "ceil", ""].indexOf(I) === -1) throw new Error(`nearest_mode '${I}' is not supported`);
    let o = A.attributes.getFloat("cubic_coeff_a", -0.75), N = A.attributes.getInt("exclude_outside", 0) !== 0;
    if (N && Q !== "cubic") throw new Error("exclude_outside can be set to 1 only when mode is CUBIC.");
    let y = g < 11 ? !0 : Q === "nearest" && i === "asymmetric" && I === "floor", S = 0, K = 0, L = 0;
    return g > 10 ? A.inputs.length > 2 ? (S = 1, K = 2, L = 3) : (K = 1, L = 2) : g === 9 && (K = 1), W({ opset: g, isResize: E, mode: Q, scales: R, extrapolationValue: C, coordinateTransformMode: i, useExtrapolation: M, needRoiInput: U, nearestMode: I, cubicCoefficientA: o, excludeOutside: N, useNearest2xOptimization: y, roiInputIdx: S, scalesInputIdx: K, sizesInputIdx: L });
  }, zb = (A, g, E) => {
    let Q = G(A.session.backend.glContext.version), [R, C] = A.calculateTextureWidthAndHeight(g[0].dims, 0), i = g[0].dims.map((L, b) => Math.floor(L * E.scales[b])), [U, M] = A.calculateTextureWidthAndHeight(i, 0), I = i.length, o = new Array(I), N = new Array(I), y = `
      int output_pitches[${I}];
      int input_pitches[${I}];
      `;
    for (let L = I - 1; L >= 0; L--) o[L] = L === I - 1 ? 1 : o[L + 1] * i[L + 1], N[L] = L === I - 1 ? 1 : N[L + 1] * g[0].dims[L + 1], y += `
        output_pitches[${L}] = ${o[L]};
        input_pitches[${L}] = ${N[L]};
        `;
    let S = `
      float getInputFloat(int index) {
        vec2 coords = offsetToCoords(index, ${R}, ${C});
        float value = getColorAsFloat(${Q.texture2D}(X, coords));
        return value;
      }
      `, K = E.mode === "nearest" ? `
    ${S}
    float process(int indices[${I}]) {
      int input_index = 0;
      int output_index = coordsToOffset(TexCoords, ${U}, ${M});

      ${y}

      int d, m;
      for (int dim = 0; dim < ${I}; ++dim) {
        d = output_index / output_pitches[dim];
        m = output_index - d * output_pitches[dim];
        output_index = m;

        if (scales[dim] != 1 && d > 0) {
          int d2 = d / scales[dim];
          m = d - d2 * scales[dim];
          d = d2;
        }
        input_index += input_pitches[dim] * d;
      }

      return getInputFloat(input_index);
    }` : I === 4 ? `
    ${S}
    float process(int indices[4]) {
      int input_index = 0;
      int output_index = coordsToOffset(TexCoords, ${U}, ${M});

      ${y}

      int m;
      int index_of_dim0, index_of_dim1, index_of_dim2, index_of_dim3;
      index_of_dim0 = output_index / output_pitches[0];
      m = output_index - index_of_dim0 * output_pitches[0];
      index_of_dim1 = m / output_pitches[1];
      m = m - index_of_dim1 * output_pitches[1];
      index_of_dim2 = m / output_pitches[2];
      m = m - index_of_dim2 * output_pitches[2];
      index_of_dim3 = m;

      int index_of_input_dim2, index_of_input_dim3, x_offset, y_offset;
      index_of_input_dim2 = index_of_dim2 / scales[2];
      y_offset = index_of_dim2 - index_of_input_dim2 * scales[2];
      index_of_input_dim3 = index_of_dim3 / scales[3];
      x_offset = index_of_dim3 - index_of_input_dim3 * scales[3];

      input_index = index_of_dim0 * input_pitches[0] +
            index_of_dim1 * input_pitches[1] +
            index_of_input_dim2 * input_pitches[2] +
            index_of_input_dim3;

      float x00 = getInputFloat(input_index);
      float x10, x01, x11;

      bool end_of_dim2 = false;
      if (index_of_input_dim2 == (${g[0].dims[2]} - 1)) {
        // It's the end in dimension 2
        x01 = x00;
        end_of_dim2 = true;
      } else {
        x01 = getInputFloat(input_index + input_pitches[2]);
      }

      if (index_of_input_dim3 == (input_pitches[2] - 1)) {
        // It's the end in dimension 3
        x10 = x00;
        x11 = x01;
      }
      else {
        x10 = getInputFloat(input_index + 1);
        x11 = end_of_dim2 ? x10 : getInputFloat(input_index + input_pitches[2] + 1);
      }

      float y0 = x00 + float(y_offset) * (x01 - x00) / float(scales[2]);
      float y1 = x10 + float(y_offset) * (x11 - x10) / float(scales[2]);
      return y0 + float(x_offset) * (y1 - y0) / float(scales[3]);
    }` : `
    ${S}
    float process(int indices[2]) {
      int input_index = 0;
      int output_index = coordsToOffset(TexCoords, ${U}, ${M});

      ${y}

      int m;
      int index_of_dim0, index_of_dim1;
      index_of_dim0 = output_index / output_pitches[0];
      m = output_index - index_of_dim0 * output_pitches[0];
      index_of_dim1 = m;

      int index_of_input_dim0, index_of_input_dim1, x_offset, y_offset;
      index_of_input_dim0 = index_of_dim0 / scales[0];
      y_offset = index_of_dim0 - index_of_input_dim0 * scales[0];
      index_of_input_dim1 = index_of_dim1 / scales[1];
      x_offset = index_of_dim1 - index_of_input_dim1 * scales[1];

      input_index = index_of_input_dim0 * input_pitches[0] + index_of_input_dim1;

      float x00 = getInputFloat(input_index);
      float x10, x01, x11;

      bool end_of_dim0 = false;
      if (index_of_input_dim0 == (${g[0].dims[0]} - 1)) {
        // It's the end in dimension 0
        x01 = x00;
        end_of_dim0 = true;
      } else {
        x01 = getInputFloat(input_index + input_pitches[0]);
      }

      if (index_of_input_dim1 == (input_pitches[0] - 1)) {
        // It's the end in dimension 1
        x10 = x00;
        x11 = x01;
      }
      else {
        x10 = getInputFloat(input_index + 1);
        x11 = end_of_dim0 ? x10 : getInputFloat(input_index + input_pitches[0] + 1);
      }

      float y0 = x00 + float(y_offset) * (x01 - x00) / float(scales[0]);
      float y1 = x10 + float(y_offset) * (x11 - x10) / float(scales[0]);
      return y0 + float(x_offset) * (y1 - y0) / float(scales[1]);
    }`;
    return { ...vc, output: { dims: i, type: g[0].type, textureType: 0 }, shaderSource: K, variables: [{ name: "scales", type: "int", arrayLength: E.scales.length, data: E.scales.map((L) => Math.ceil(L)) }] };
  }, Di = (A, g) => {
    if (!A || g.opset < 9 && A.length !== 1 || g.opset >= 9 && g.opset < 11 && A.length !== 2 || g.opset >= 11 && A.length < 2) throw new Error("invalid inputs.");
    if (g.scales.length > 0 && A[0].dims.length !== g.scales.length) throw new Error("Invalid input shape.");
    if (A[0].type === "string") throw new Error("Invalid input tensor types.");
  }, Mn = (A, g, E) => {
    if (E) {
      for (let Q of A) if (Q <= 0) throw new Error("Scale value should be greater than 0.");
    } else for (let Q of A) if (Q < 1) throw new Error("Scale value should be greater than or equal to 1.");
    if ((g === "linear" || g === "cubic") && A.length !== 2 && (A.length !== 4 || A[0] !== 1 || A[1] !== 1)) throw new Error(`'Linear' mode and 'Cubic' mode only support 2-D inputs ('Bilinear', 'Bicubic')         or 4-D inputs with the corresponding outermost 2 scale values being 1         in the ${E ? "Resize" : "Upsample"} opeartor.`);
  };
}), $i, ki, Oc, Sc, Wb, Hb, qb, jb, Ac = O(() => {
  ut(), j(), pe(), He(), Li(), $i = { name: "Resize", inputNames: ["A"], inputTypes: [2] }, ki = (A, g, E) => (Di(g, E), [A.run({ ...$i, cacheHint: E.cacheKey, get: () => Wb(A, g, E) }, g)]), Oc = (A) => Gr(A, 10), Sc = (A) => Gr(A, 11), Wb = (A, g, E) => {
    let Q = G(A.session.backend.glContext.version), [R, C] = Hb(g, E);
    if (R.every((a) => a === 1) && E.coordinateTransformMode !== "tf_crop_and_resize") return { ...$i, output: { dims: C, type: g[0].type, textureType: 2 }, hasMain: !0, shaderSource: `void main() {
                    vec4 v = ${Q.texture2D}(X, TexCoords);
                    ${Q.output} = v;
                }` };
    let i = C.length;
    if (i < 2) throw new Error(`output dimension should be at least 2, but got ${i}`);
    let U = C[i - 2], M = C[i - 1], I = g[0].dims;
    if (i !== I.length) throw new Error(`output dimension should match input ${I.length}, but got ${i}`);
    let o = I[i - 2], N = I[i - 1], y = R[i - 2], S = R[i - 1], K = "";
    if (E.mode !== "linear") throw new Error(`resize (packed) does not support mode: '${E.mode}'`);
    switch (E.coordinateTransformMode) {
      case "asymmetric":
        K = `
                    vec4 getSourceFracIndex(ivec4 coords) {
                        return vec4(coords) / scaleWHWH;
                    }
                `;
        break;
      case "half_pixel":
        K = `
                    vec4 getSourceFracIndex(ivec4 coords) {
                        return (vec4(coords) + 0.5) / scaleWHWH - 0.5;
                    }
                `;
        break;
      case "pytorch_half_pixel":
        K = `
                    vec4 getSourceFracIndex(ivec4 coords) {
                        vec4 fcoords = vec4(coords);
                        return vec4(
                            ${M}.0 > 1.0 ? (fcoords.x + 0.5) / scaleWHWH.x - 0.5 : 0.0,
                            ${U}.0 > 1.0 ? (fcoords.y + 0.5) / scaleWHWH.y - 0.5 : 0.0,
                            ${M}.0 > 1.0 ? (fcoords.z + 0.5) / scaleWHWH.z - 0.5 : 0.0,
                            ${U}.0 > 1.0 ? (fcoords.w + 0.5) / scaleWHWH.w - 0.5 : 0.0
                          );
                    }
                `;
        break;
      case "align_corners":
        K = `
                    vec4 getSourceFracIndex(ivec4 coords) {
                        vec4 resized = vec4(${M}.0 - 1.0, ${U}.0 - 1.0, ${M}.0 - 1.0,
                            ${U}.0 - 1.0);
                        vec4 original = vec4(${N}.0 - 1.0, ${o}.0 - 1.0, ${N}.0 - 1.0,
                            ${o}.0 - 1.0);
                        vec4 new_scale = original / resized;
                        return vec4(coords) * new_scale;
                    }
                `;
        break;
      default:
        throw new Error(`resize (packed) does not support coordinateTransformMode:                                 '${E.coordinateTransformMode}'`);
    }
    let L = Bt(i), b = de(), P = `
            const vec2 inputWH = vec2(${o}.0, ${N}.0);
            const vec4 scaleWHWH = vec4(float(${y}), float(${S}), float(${y}), float(${S}));
            ${b}
            ${K}
            float getAValue(int x10, int r, int c, int d) {
                return getChannel(getA(x10, r, c, d), vec2(c, d));
            }
            void main() {
                ${L} rc = getOutputCoords();

                int batch = rc[0];
                int depth = rc[1];

                // retrieve the 4 coordinates that is used in the 4 packed output values.
                ivec4 coords = ivec4(rc.wz, rc.w + 1, rc.z + 1);

                // calculate the source index in fraction
                vec4 sourceFrac = getSourceFracIndex(coords);

                // get the lower and upper bound of the 4 values that will be packed into one texel.
                ivec4 x00 = ivec4(max(sourceFrac.xy, vec2(0.0)), min(inputWH - 1.0, ceil(sourceFrac.xy)));
                ivec4 x01 = ivec4(max(sourceFrac.xw, vec2(0.0)), min(inputWH - 1.0, ceil(sourceFrac.xw)));
                ivec4 x10 = ivec4(max(sourceFrac.zy, vec2(0.0)), min(inputWH - 1.0, ceil(sourceFrac.zy)));
                ivec4 x11 = ivec4(max(sourceFrac.zw, vec2(0.0)), min(inputWH - 1.0, ceil(sourceFrac.zw)));

                bool hasNextRow = rc.w < ${U - 1};
                bool hasNextCol = rc.z < ${M - 1};

                // pack x00, x01, x10, x11's top-left corner into one vec4 structure
                vec4 topLeft = vec4(
                    getAValue(batch, depth, x00.x, x00.y),
                    hasNextCol ? getAValue(batch, depth, x01.x, x01.y) : 0.0,
                    hasNextRow ? getAValue(batch, depth, x10.x, x10.y) : 0.0,
                    (hasNextRow && hasNextCol) ? getAValue(batch, depth, x11.x, x11.y) : 0.0);

                // pack x00, x01, x10, x11's top-right corner into one vec4 structure
                vec4 topRight = vec4(
                    getAValue(batch, depth, x00.x, x00.w),
                    hasNextCol ? getAValue(batch, depth, x01.x, x01.w) : 0.0,
                    hasNextRow ? getAValue(batch, depth, x10.x, x10.w) : 0.0,
                    (hasNextRow && hasNextCol) ? getAValue(batch, depth, x11.x, x11.w) : 0.0);

                // pack x00, x01, x10, x11's bottom-left corner into one vec4 structure
                vec4 bottomLeft = vec4(
                    getAValue(batch, depth, x00.z, x00.y),
                    hasNextCol ? getAValue(batch, depth, x01.z, x01.y) : 0.0,
                    hasNextRow ? getAValue(batch, depth, x10.z, x10.y) : 0.0,
                    (hasNextRow && hasNextCol) ? getAValue(batch, depth, x11.z, x11.y) : 0.0);

                // pack x00, x01, x10, x11's bottom-right corner into one vec4 structure
                vec4 bottomRight = vec4(
                    getAValue(batch, depth, x00.z, x00.w),
                    hasNextCol ? getAValue(batch, depth, x01.z, x01.w) : 0.0,
                    hasNextRow ? getAValue(batch, depth, x10.z, x10.w) : 0.0,
                    (hasNextRow && hasNextCol) ? getAValue(batch, depth, x11.z, x11.w) : 0.0);

                // calculate the interpolation fraction on u and v direction
                vec4 frac = vec4(sourceFrac) - floor(sourceFrac);
                vec4 clampFrac = clamp(frac, vec4(0.0), vec4(1.0));

                vec4 top = mix(topLeft, topRight, clampFrac.ywyw);
                vec4 bottom = mix(bottomLeft, bottomRight, clampFrac.ywyw);
                vec4 newValue = mix(top, bottom, clampFrac.xxzz);

                ${Q.output} = vec4(newValue);
            }
        `;
    return { ...$i, output: { dims: C, type: g[0].type, textureType: 2 }, hasMain: !0, shaderSource: P };
  }, Hb = (A, g) => {
    let E = A[0].dims, Q = g.scales, R;
    if (Q.length === 0) {
      let i = A[g.scalesInputIdx];
      if (i && i.size !== 0) {
        if (A[g.sizesInputIdx]) throw new Error("Only one of scales or sizes must be provided as input.");
        Q = qb(i, g.mode, g.isResize);
      } else {
        let U = A[g.sizesInputIdx];
        if (!U || U.size === 0) throw new Error("Either scales or sizes MUST be provided as input.");
        R = Array.from(U.integerData), Q = jb(R, E, g.mode, g.isResize);
      }
    } else if (A[g.sizesInputIdx]) throw new Error("Only one of scales or sizes must be provided as input.");
    let C = R || E.map((i, U) => Math.floor(i * Q[U]));
    return [Q, C];
  }, qb = (A, g, E) => {
    let Q = Array.from(A.floatData);
    return Mn(Q, g, E), Q;
  }, jb = (A, g, E, Q) => {
    let R = g.length, C = new Array(R);
    for (let i = 0, U = R; i < U; i++) if (g[i] === 0) {
      if (A[i] !== 0) throw new Error("Input dim is zero but required output dim is non-zero.");
      C[i] = 1;
    } else C[i] = A[i] / g[i];
    return Mn(C, E, Q), C;
  };
}), Pc, Xb, Ec = O(() => {
  We(), Pc = (A, g) => (Xb(g), [new bt([g[0].dims.length], "int32", void 0, void 0, new Int32Array(g[0].dims))]), Xb = (A) => {
    if (!A || A.length !== 1) throw new Error("Shape requires 1 input.");
  };
}), Bi, Dc, Lc, $c, Kb, kc, Jb, Yb, Bc = O(() => {
  It(), Rr(), Y(), j(), Bi = { name: "Slice", inputNames: ["A"], inputTypes: [0] }, Dc = (A, g, E) => (Kb(g), [A.run({ ...Bi, cacheHint: E.cacheKey, get: () => $c(A, g[0], E) }, g)]), Lc = (A) => {
    let g = A.attributes.getInts("starts"), E = A.attributes.getInts("ends"), Q = A.attributes.getInts("axes", []);
    return W({ starts: g, ends: E, axes: Q });
  }, $c = (A, g, E) => {
    let Q = E.axes.length === 0 ? g.dims.slice(0).map((o, N) => N) : E.axes, R = B.normalizeAxes(Q, g.dims.length), C = E.starts.map((o, N) => o > g.dims[R[N]] - 1 ? g.dims[R[N]] : B.normalizeAxis(o, g.dims[R[N]])), i = E.ends.map((o, N) => o > g.dims[R[N]] - 1 ? g.dims[R[N]] : B.normalizeAxis(o, g.dims[R[N]])), U = g.dims.slice(), M = [];
    for (let o = 0; o < R.length; o++) U[R[o]] = i[o] - C[o], C[o] > 0 && M.push(`outputIdx[${R[o]}] += ${C[o]};`);
    let I = `
      float process(int outputIdx[${U.length}]) {
        ${M.join(`
      `)}
        return _A(outputIdx);
      }`;
    return { ...Bi, output: { dims: U, type: g.type, textureType: 0 }, shaderSource: I };
  }, Kb = (A) => {
    if (!A || A.length !== 1) throw new Error("Slice requires 1 input.");
    if (Pe.indexOf(A[0].type) === -1) throw new Error("Invalid input type.");
  }, kc = (A, g) => {
    Yb(g);
    let E = Jb(A, g);
    return [A.run({ ...Bi, cacheHint: E.cacheKey, get: () => $c(A, g[0], E) }, [g[0]])];
  }, Jb = (A, g) => {
    if (!A.session.isInitializer(g[1].dataId) || !A.session.isInitializer(g[2].dataId) || g.length >= 4 && !A.session.isInitializer(g[3].dataId) || g.length >= 5 && !A.session.isInitializer(g[4].dataId)) throw new Error("dynamic slice attributes are not allowed");
    if (g.length >= 5 && g[4].integerData.some((i) => i !== 1)) throw new Error("currently non-1 steps is not supported for Slice");
    let E = Array.from(g[1].integerData), Q = Array.from(g[2].integerData), R = g.length >= 4 ? Array.from(g[3].integerData) : [], C = `${R};${E};${Q}`;
    return { starts: E, ends: Q, axes: R, cacheKey: C };
  }, Yb = (A) => {
    if (!A || A.length < 3 || A.length > 5) throw new Error("Invalid input number.");
    if (A[1].type !== "int32" || A[1].dims.length !== 1) throw new Error("Invalid input type.");
    if (A[2].type !== "int32" || A[2].dims.length !== 1) throw new Error("Invalid input type.");
    if (A.length >= 4 && (A[3].type !== "int32" || A[3].dims.length !== 1)) throw new Error("Invalid input type.");
    if (A.length >= 5 && (A[4].type !== "int32" || A[4].dims.length !== 1)) throw new Error("Invalid input type.");
  };
}), Fc, Cc, Nc, Rc, Gc, Mc, Uc, Vc, Zb, Qb, tg, zc, Wc = O(() => {
  It(), Y(), ut(), j(), Nn(), Fc = { name: "SoftmaxComputeMax", inputNames: ["A"], inputTypes: [0] }, Cc = { name: "SoftmaxComputeScale", inputNames: ["A", "Max"], inputTypes: [0, 0] }, Nc = { name: "SoftMax", inputNames: ["A", "Max", "Norm"], inputTypes: [0, 0, 0] }, Rc = (A, g, E) => {
    zc(g);
    let Q = g[0].dims.slice(), R = B.normalizeAxis(E.axis, Q.length), C = B.sizeToDimension(Q, R), i = B.sizeFromDimension(Q, R);
    return Vc(A, g, E, C, i);
  }, Gc = (A) => W({ axis: A.attributes.getInt("axis", 1) }), Mc = (A) => W({ axis: A.attributes.getInt("axis", -1) }), Uc = (A, g, E) => {
    zc(g);
    let Q = g[0].dims.slice(), R = B.normalizeAxis(E.axis, Q.length), C = Q.length, i = R !== C - 1, U = [], M = [], I = [], o;
    i && (M = Array.from({ length: C }).map((K, L) => L), M[R] = C - 1, M[C - 1] = R, M.map((K) => U.push(Q[K])), o = W({ perm: M }), I = je(A, g, o));
    let N = i ? B.sizeToDimension(U, C - 1) : B.sizeToDimension(Q, C - 1), y = i ? B.sizeFromDimension(U, C - 1) : B.sizeFromDimension(Q, C - 1), S = Vc(A, i ? I : g, E, N, y);
    return i ? je(A, S, o) : S;
  }, Vc = (A, g, E, Q, R) => {
    let C = Zb(A, g[0], Q, R, [Q]), i = A.run({ ...Fc, cacheHint: E.cacheKey, get: () => C }, g), U = Qb(A, g[0], Q, R, C.output.dims, [Q]), M = A.run({ ...Cc, cacheHint: E.cacheKey, get: () => U }, [g[0], i]), I = tg(A, g[0], Q, R, C.output.dims, U.output.dims);
    return [A.run({ ...Nc, cacheHint: E.cacheKey, get: () => I }, [g[0], i, M])];
  }, Zb = (A, g, E, Q, R) => {
    let [C, i] = A.calculateTextureWidthAndHeight(g.dims, 0), U = R.length;
    if (E < 1 || Q < 1) throw new Error("Logical row count N and feature count D must be greater than or equal to 1");
    if (R.length !== 1) throw new Error("Dimensionality of the output should be 1");
    if (R[0] !== E) throw new Error("Shape of the output should be equal to logical row count");
    let M = G(A.session.backend.glContext.version), I = `
      float process(int[${U}] indices) {
        int logical_row_start_offset = indices[0] * ${Q};

        float max = getColorAsFloat(${M.texture2D}(A, offsetToCoords(logical_row_start_offset, ${C},
        ${i} )));
        for(int i=1; i<${Q}; ++i)
        {
          float current = getColorAsFloat(${M.texture2D}(A, offsetToCoords(logical_row_start_offset + i,
            ${C}, ${i})));
          if(current > max)
          max = current;
        }

        return max;
      }`;
    return { ...Fc, output: { dims: R, type: g.type, textureType: 0 }, shaderSource: I };
  }, Qb = (A, g, E, Q, R, C) => {
    let [i, U] = A.calculateTextureWidthAndHeight(g.dims, 0), M = C.length;
    if (E < 1 || Q < 1) throw new Error("Logical row count N and feature count D must be greater than or equal to 1");
    if (C.length !== 1) throw new Error("Dimensionality of the output should be 1");
    if (C[0] !== E) throw new Error("Shape of the output should be equal to logical row count");
    if (R.length !== 1) throw new Error("Dimensionality of the intermediate results should be 1");
    if (R[0] !== E) throw new Error("Shape of the intermediate results should be equal to logical row count");
    let I = G(A.session.backend.glContext.version), o = `
      float process(int[${M}] indices) {
        int logical_row_start_offset = indices[0] * ${Q};

        float norm_factor = 0.0;
        float max = _Max(indices);
        for(int i=0; i<${Q}; ++i)
        {
          norm_factor += exp(getColorAsFloat(${I.texture2D}(A, offsetToCoords(logical_row_start_offset + i,
            ${i}, ${U}))) - max);
        }

        return norm_factor;
      }`;
    return { ...Cc, output: { dims: C, type: g.type, textureType: 0 }, shaderSource: o };
  }, tg = (A, g, E, Q, R, C) => {
    let [i, U] = A.calculateTextureWidthAndHeight(g.dims, 0), M = g.dims.length;
    if (E < 1 || Q < 1) throw new Error("Logical row count N and feature count D must be greater than or equal to 1");
    if (R.length !== 1 || C.length !== 1) throw new Error("Dimensionality of the intermediate results should be 1");
    if (R[0] !== E || C[0] !== E) throw new Error("Shape of the intermediate results should be equal to logical row count");
    let I = `
      float process(int[${M}] indices) {

      // get offset of current logical tensor index from the 2-D texture coordinates (TexCoords)
      int offset = coordsToOffset(TexCoords, ${i}, ${U});

      //determine the logical row for this index
      int logical_row_index[1];
      logical_row_index[0] = offset / ${Q};

      float norm_factor = _Norm(logical_row_index);

      // avoid possible division by 0
      // if norm_facor is 0, all elements are zero
      // if so, return 0
      if(norm_factor == 0.0)
        return 0.0;

      return exp(_A(indices) - _Max(logical_row_index)) / norm_factor;
    }`;
    return { ...Nc, output: { dims: g.dims, type: g.type, textureType: 0 }, shaderSource: I };
  }, zc = (A) => {
    if (!A || A.length !== 1) throw new Error("Softmax requires 1 input.");
    if (A[0].type !== "float32" && A[0].type !== "float64") throw new Error("Invalid input type");
  };
}), Hc, qc, jc, eg, rg, ng, Xc = O(() => {
  It(), Y(), j(), Hc = { name: "Split", inputNames: ["A"], inputTypes: [0] }, qc = (A, g, E) => {
    ng(g);
    let Q = B.normalizeAxis(E.axis, g[0].dims.length), R = eg(A, g, Q, E), C = [];
    for (let i = 0; i < R; ++i) C.push(A.run({ ...Hc, cacheHint: `${E.cacheKey};${i}`, get: () => rg(A, g[0], E, Q, i) }, g));
    return C;
  }, jc = (A) => {
    let g = A.attributes.getInt("axis", 0), E = A.attributes.getInts("split", []), Q = A.outputs.length;
    return W({ axis: g, split: E, numOutputs: Q });
  }, eg = (A, g, E, Q) => {
    let [, R] = $r.splitShape(g[0].dims, E, Q.split, Q.numOutputs);
    return R.length;
  }, rg = (A, g, E, Q, R) => {
    let [C, i] = $r.splitShape(g.dims, Q, E.split, E.numOutputs), U = i[R], M = C[R], I = `
      float process(int indices[${M.length}]) {
        indices[${Q}] += ${U};
        return _A(indices);
      }
    `;
    return { ...Hc, cacheHint: `${E.cacheKey}:${R}`, output: { dims: M, type: g.type, textureType: 0 }, shaderSource: I };
  }, ng = (A) => {
    if (!A || A.length !== 1) throw new Error("Split requires one input.");
    if (A[0].type !== "int8" && A[0].type !== "uint8" && A[0].type !== "int16" && A[0].type !== "uint16" && A[0].type !== "int32" && A[0].type !== "uint32" && A[0].type !== "float32" && A[0].type !== "float64" && A[0].type !== "bool") throw new Error("Invalid input type.");
  };
}), Fi, Kc, Jc, og, ig, Yc = O(() => {
  Y(), Fi = (A, g, E) => {
    og(g);
    let Q = B.squeezeShape(g[0].dims, E);
    return [A.reshapeUnpacked(g[0], Q)];
  }, Kc = (A, g) => (ig(g), Fi(A, [g[0]], Array.from(g[1].integerData))), Jc = (A) => A.attributes.getInts("axes"), og = (A) => {
    if (!A || A.length !== 1) throw new Error("Squeeze requires 1 input.");
    if (A[0].type === "string") throw new Error("invalid input tensor types.");
  }, ig = (A) => {
    if (!A || A.length !== 2) throw new Error("Squeeze requires 2 inputs.");
    if (A[1].type !== "int32") throw new Error("Invalid input type.");
  };
}), Zc, ag, sg, Qc = O(() => {
  ut(), j(), Zc = (A, g) => {
    sg(g);
    let E = { name: "Sum", inputNames: g.map((Q, R) => `X${R}`), inputTypes: new Array(g.length).fill(0) };
    return [A.run({ ...E, get: () => ag(A, g, E) }, g)];
  }, ag = (A, g, E) => {
    let Q = G(A.session.backend.glContext.version), R = g[0].dims.slice(), C = `
      void main() {
        vec4 result = ${g.map((i, U) => `${Q.texture2D}(X${U},TexCoords)`).join(" + ")};
        ${Q.output} = result;
      }
    `;
    return { ...E, output: { dims: R, type: g[0].type, textureType: 0 }, hasMain: !0, shaderSource: C };
  }, sg = (A) => {
    if (!A || A.length === 0) throw new Error("Sum requires inputs.");
    let g = A[0].dims.length;
    for (let E = 1; E < A.length; E++) {
      if (g !== A[E].dims.length) throw new Error("Input shapes are mismatched.");
      for (let Q = 0; Q < g; Q++) if (A[0].dims[Q] !== A[E].dims[Q]) throw new Error("Input shapes are not matched.");
    }
    if (A[0].type !== "float32" && A[0].type !== "float64") throw new Error("Invalid input type.");
    for (let E = 1; E < A.length; E++) if (A[0].type !== A[E].type) throw new Error("Input types are not matched.");
  };
}), tp, ug, lg, ep = O(() => {
  Rr(), j(), tp = (A, g) => {
    lg(g);
    let E = { name: "Tile", inputNames: ["A"], inputTypes: [0] };
    return [A.run({ ...E, get: () => ug(A, g, E) }, g)];
  }, ug = (A, g, E) => {
    let Q = g[0].dims.slice(), R = new Array(Q.length), C = [];
    for (let M = 0; M < Q.length; M++) R[M] = Q[M] * g[1].numberData[M], C.push(`inputIdx[${M}] = int(mod(float(outputIdx[${M}]), ${Q[M]}.));`);
    let i = R.length, U = `
      float process(int outputIdx[${i}]) {
        int inputIdx[${i}];
        ${C.join(`
`)}
        return _A(inputIdx);
      }
    `;
    return { ...E, output: { dims: R, type: g[0].type, textureType: 0 }, shaderSource: U };
  }, lg = (A) => {
    if (!A || A.length !== 2) throw new Error("Tile requires 2 input.");
    if (A[1].dims.length !== 1) throw new Error("The second input shape must 1 dimension.");
    if (A[1].dims[0] !== A[0].dims.length) throw new Error("Invalid input shape.");
    if (Pe.indexOf(A[0].type) === -1) throw new Error("Invalid input type.");
    if (A[1].type !== "int32" && A[1].type !== "int16") throw new Error("Invalid repeat type.");
  };
}), Ci, rp, np, fg, cg, op = O(() => {
  Y(), Ci = (A, g, E) => {
    fg(g);
    let Q = B.unsqueezeShape(g[0].dims, E);
    return [A.reshapeUnpacked(g[0], Q)];
  }, rp = (A, g) => (cg(g), Ci(A, [g[0]], Array.from(g[1].integerData))), np = (A) => A.attributes.getInts("axes"), fg = (A) => {
    if (!A || A.length !== 1) throw new Error("Unsqueeze requires 1 input.");
    if (A[0].type === "string") throw new Error("invalid input tensor types.");
  }, cg = (A) => {
    if (!A || A.length !== 2) throw new Error("Unsqueeze requires 2 inputs.");
    if (A[1].type !== "int32") throw new Error("Invalid input type.");
  };
}), ip, ap = O(() => {
  ml(), Pl(), Ll(), Nl(), Bn(), wf(), Af(), Df(), kf(), Nf(), Mf(), Wf(), Xf(), Fn(), Zf(), cc(), xc(), wc(), Ac(), Ec(), Bc(), Wc(), Xc(), Yc(), Qc(), ep(), Nn(), xi(), op(), Li(), ip = [["Abs", "", "6+", Rl], ["Acos", "", "7+", Gl], ["Add", "", "7+", bl], ["And", "", "7+", gl], ["Asin", "", "7+", Ml], ["Atan", "", "7+", Ul], ["AveragePool", "", "7+", tc, ec], ["BatchNormalization", "", "7+", dl, hl], ["Cast", "", "6+", El, Dl], ["Ceil", "", "6+", Wl], ["Clip", "", "6-10", gi, Vl], ["Clip", "", "11+", zl], ["Concat", "", "4+", Bl, Cl], ["Conv", "", "1+", Oi, Si], ["ConvTranspose", "", "1+", xf, Tf], ["Cos", "", "7+", Hl], ["Div", "", "7+", yl], ["Dropout", "", "7+", yi], ["DepthToSpace", "", "1+", Of, Sf], ["Equal", "", "7+", xl], ["Elu", "", "6+", ql, jl], ["Exp", "", "6+", Xl], ["Flatten", "", "1+", Pf, Ef], ["Floor", "", "6+", Kl], ["FusedConv", "com.microsoft", "1+", Oi, Si], ["Gather", "", "1+", Lf, $f], ["Gemm", "", "7-10", Ai, Ff], ["Gemm", "", "11+", Ai, Cf], ["GlobalAveragePool", "", "1+", nc, oc], ["GlobalMaxPool", "", "1+", lc], ["Greater", "", "7+", Tl], ["Identity", "", "1+", yi], ["ImageScaler", "", "1+", Rf, Gf], ["InstanceNormalization", "", "6+", Vf, zf], ["LeakyRelu", "", "6+", Jl, Yl], ["Less", "", "7+", wl], ["LRN", "", "1+", Hf, qf], ["Log", "", "6+", Zl], ["MatMul", "", "1+", pf, df], ["MaxPool", "", "1+", ic, ac], ["Mul", "", "7+", vl], ["Neg", "", "6+", Ql], ["Not", "", "1+", tf], ["Or", "", "7+", Il], ["Pad", "", "2-10", Pi, Kf], ["Pad", "", "11+", Jf, Yf], ["Pow", "", "7+", _l], ["PRelu", "", "7+", Ol], ["ReduceLogSum", "", "1+", gc, Ee], ["ReduceMax", "", "1+", hc, Ee], ["ReduceMean", "", "1+", dc, Ee], ["ReduceMin", "", "1+", mc, Ee], ["ReduceProd", "", "1+", bc, Ee], ["ReduceSum", "", "1-12", pc, Ee], ["ReduceSumSquare", "", "1+", yc, Ee], ["Relu", "", "6+", ef], ["Reshape", "", "5+", Tc], ["Resize", "", "10", ki, Oc], ["Resize", "", "11+", ki, Sc], ["Shape", "", "1+", Pc], ["Sigmoid", "", "6+", rf], ["Sin", "", "7+", nf], ["Slice", "", "10+", kc], ["Slice", "", "1-9", Dc, Lc], ["Softmax", "", "1-12", Rc, Gc], ["Softmax", "", "13+", Uc, Mc], ["Split", "", "2-12", qc, jc], ["Sqrt", "", "6+", of], ["Squeeze", "", "1-12", Fi, Jc], ["Squeeze", "", "13+", Kc], ["Sub", "", "7+", Sl], ["Sum", "", "6+", Zc], ["Tan", "", "7+", af], ["Tanh", "", "6+", sf], ["Tile", "", "6+", tp], ["Transpose", "", "1+", je, If], ["Upsample", "", "7-8", Ei, Ic], ["Upsample", "", "9", Ei, _c], ["Unsqueeze", "", "1-12", Ci, np], ["Unsqueeze", "", "13+", rp], ["Xor", "", "7+", Al]];
});
function up(A) {
  let g = {}, E;
  for (; (E = sp.exec(A)) !== null; ) {
    let Q = E[3].split(",").map((R) => {
      let C = R.trim().split(" ");
      return C && C.length === 2 ? { type: C[0], name: C[1] } : null;
    }).filter((R) => R !== null);
    g[E[2]] = { params: Q, body: E[4] };
  }
  for (let Q in g) {
    let R = pg.replace("__FUNC__", Q), C = new RegExp(R, "gm");
    for (; (E = C.exec(A)) !== null; ) {
      let i = E[1], U = E[2], M = E[3].split(","), I = i ? `${i} ${U};` : "", o = g[Q].body, N = "";
      g[Q].params.forEach((S, K) => {
        S && (N += `${S.type} ${S.name} = ${M[K]};
`);
      }), o = `${N}
 ${o}`, o = o.replace("return", `${U} = `);
      let y = `
      ${I}
      {
        ${o}
      }
      `;
      A = A.replace(E[0], y);
    }
  }
  return A = A.replace(sp, ""), A;
}
var sp, pg, lp = O(() => {
  sp = /@inline[\s\n\r]+(\w+)[\s\n\r]+([0-9a-zA-Z_]+)\s*\(([^)]*)\)\s*{(([^}]|[\n\r])*)}/gm, pg = "(\\w+)?\\s+([_0-9a-zA-Z]+)\\s+=\\s+__FUNC__\\((.*)\\)\\s*;";
});
function hr(A, g) {
  let E = [], Q = [];
  for (let R = 0; R < A.length; ++R)
    A[R] !== 1 && (E.push(A[R]), Q.push(R));
  return { newShape: E, keptDims: Q };
}
function mg(A) {
  if (A.length === 0) return 1;
  let g = A[0];
  for (let E = 1; E < A.length; E++) g *= A[E];
  return g;
}
function fp(A) {
  let g = Math.ceil(Math.sqrt(A));
  return [g, Math.ceil(A / g)];
}
var Un, Ni = O(() => {
  Ut(), Y(), Un = class {
    constructor(A) {
      this.maxTextureSize = A;
    }
    computeTextureWH(A, g) {
      let E = this.computeTexture(A, g);
      return g && g.isPacked && (E[0] /= 2, E[1] /= 2), g && g.reverseWH ? [E[1], E[0]] : E;
    }
    computeTexture(A, g) {
      let E = g && g.isPacked;
      if (A.length === 0) return E ? [2, 2] : [1, 1];
      let Q = this.maxTextureSize;
      if (g && g.breakAxis !== void 0) {
        let i = g.breakAxis >= A.length ? 1 : A.slice(g.breakAxis).reduce((M, I) => M * I), U = g.breakAxis <= 0 ? 1 : A.slice(0, g.breakAxis).reduce((M, I) => M * I);
        if (i > Q || U > Q) tt.verbose("TextureLayout", `Given width/height preferences were unattainable: shape:${A}, breakAxis:${g.breakAxis}`);
        else return [i, U];
      }
      let R = A.slice(0);
      E && (Q = Q * 2, R = R.map((i, U) => U >= R.length - 2 ? R[U] % 2 === 0 ? R[U] : R[U] + 1 : R[U]), R.length === 1 && (R = [2, R[0]])), R.length !== 2 && (R = hr(R).newShape);
      let C = mg(R);
      return R.length <= 1 && C <= Q ? [1, C] : R.length === 2 && R[0] <= Q && R[1] <= Q ? R : R.length === 3 && R[0] * R[1] <= Q && R[2] <= Q ? [R[0] * R[1], R[2]] : R.length === 3 && R[0] <= Q && R[1] * R[2] <= Q ? [R[0], R[1] * R[2]] : R.length === 4 && R[0] * R[1] * R[2] <= Q && R[3] <= Q ? [R[0] * R[1] * R[2], R[3]] : R.length === 4 && R[0] <= Q && R[1] * R[2] * R[3] <= Q ? [R[0], R[1] * R[2] * R[3]] : E ? fp(C / 4).map((i) => i * 2) : fp(C);
    }
  };
}), Vn, cp = O(() => {
  Y(), Te(), ut(), Ni(), pe(), Vn = class extends Ht {
    constructor(A) {
      super(A);
    }
    getFunctions() {
      return { ...this.offsetToCoords(), ...this.coordsToOffset(), ...this.toVec(), ...this.valueFrom(), ...this.getCommonUtilFuncs(), ...this.getInputsSamplingSnippets(), ...this.getOutputSamplingSnippet() };
    }
    getCustomTypes() {
      return {};
    }
    offsetToCoords() {
      let A = "offsetToCoords";
      return { offsetToCoords: new k(`
      vec2 ${A}(int offset, int width, int height) {
        int t = offset / width;
        int s = offset - t*width;
        vec2 coords = (vec2(s,t) + vec2(0.5,0.5)) / vec2(width, height);
        return coords;
      }
      `) };
    }
    coordsToOffset() {
      let A = "coordsToOffset";
      return { coordsToOffset: new k(`
      int ${A}(vec2 coords, int width, int height) {
        float s = coords.s * float(width);
        float t = coords.t * float(height);
        int offset = int(t) * width + int(s);
        return offset;
      }
      `) };
    }
    getOutputSamplingSnippet() {
      let A = this.context.outputTextureLayout;
      return A.isPacked ? this.getPackedOutputSamplingSnippet(A) : this.getUnpackedOutputSamplingSnippet(A);
    }
    getPackedOutputSamplingSnippet(A) {
      let g = A.unpackedShape, E = [A.width, A.height], Q = {}, R = "getOutputCoords";
      switch (g.length) {
        case 0:
          Q[R] = this.getOutputScalarCoords();
          break;
        case 1:
          Q[R] = this.getOutputPacked1DCoords(g, E);
          break;
        case 2:
          Q[R] = this.getOutputPacked2DCoords(g, E);
          break;
        case 3:
          Q[R] = this.getOutputPacked3DCoords(g, E);
          break;
        default:
          Q[R] = this.getOutputPackedNDCoords(g, E);
      }
      let C = `
      void setOutput(vec4 val) {
        ${G(this.context.glContext.version).output} = val;
      }
    `, i = "floatTextureSetRGBA";
      return Q[i] = new k(C), Q;
    }
    getUnpackedOutputSamplingSnippet(A) {
      let g = A.unpackedShape, E = [A.width, A.height], Q = {}, R = "getOutputCoords";
      switch (g.length) {
        case 0:
          Q[R] = this.getOutputScalarCoords();
          break;
        case 1:
          Q[R] = this.getOutputUnpacked1DCoords(g, E);
          break;
        case 2:
          Q[R] = this.getOutputUnpacked2DCoords(g, E);
          break;
        case 3:
          Q[R] = this.getOutputUnpacked3DCoords(g, E);
          break;
        case 4:
          Q[R] = this.getOutputUnpacked4DCoords(g, E);
          break;
        case 5:
          Q[R] = this.getOutputUnpacked5DCoords(g, E);
          break;
        case 6:
          Q[R] = this.getOutputUnpacked6DCoords(g, E);
          break;
        default:
          throw new Error(`Unsupported output dimensionality: ${g.length}`);
      }
      let C = `
        void setOutput(float val) {
          ${G(this.context.glContext.version).output} = vec4(val, 0, 0, 0);
        }
    `, i = "floatTextureSetR";
      return Q[i] = new k(C), Q;
    }
    getOutputScalarCoords() {
      return new k(`
      int getOutputCoords() {
        return 0;
      }
    `);
    }
    getOutputPacked1DCoords(A, g) {
      let E = g, Q = "";
      return E[0] === 1 ? (Q = `
          int getOutputCoords() {
            return 2 * int(TexCoords.y * ${E[1]}.0);
          }
        `, new k(Q)) : E[1] === 1 ? (Q = `
          int getOutputCoords() {
            return 2 * int(TexCoords.x * ${E[0]}.0);
          }
        `, new k(Q)) : (Q = `
        int getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                 vec2(${E[0]}, ${E[1]}));
          return 2 * (resTexRC.y * ${E[0]} + resTexRC.x);
        }
      `, new k(Q));
    }
    getOutputPacked2DCoords(A, g) {
      let E = "";
      if (Me.arraysEqual(A, g)) return E = `
        ivec2 getOutputCoords() {
          return 2 * ivec2(TexCoords.xy * vec2(${g[0]}, ${g[1]}));
        }
      `, new k(E);
      let Q = g, R = Math.ceil(A[1] / 2);
      return E = `
        ivec2 getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${Q[0]}, ${Q[1]}));

          int index = resTexRC.y * ${Q[0]} + resTexRC.x;

          // reverse r and c order for packed texture
          int r = imod(index, ${R}) * 2;
          int c = 2 * (index / ${R});

          return ivec2(r, c);
        }
      `, new k(E);
    }
    getOutputPacked3DCoords(A, g) {
      let E = [g[0], g[1]], Q = Math.ceil(A[2] / 2), R = Q * Math.ceil(A[1] / 2), C = `
        ivec3 getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${E[0]}, ${E[1]}));
          int index = resTexRC.y * ${E[0]} + resTexRC.x;

          int b = index / ${R};
          index -= b * ${R};

          // reverse r and c order for packed texture
          int r = imod(index, ${Q}) * 2;
          int c = 2 * (index / ${Q});

          return ivec3(b, r, c);
        }
      `;
      return new k(C);
    }
    getOutputPackedNDCoords(A, g) {
      let E = [g[0], g[1]], Q = Math.ceil(A[A.length - 1] / 2), R = Q * Math.ceil(A[A.length - 2] / 2), C = R, i = "", U = "b, r, c";
      for (let I = 2; I < A.length - 1; I++) C *= A[A.length - I - 1], i = `
      int b${I} = index / ${C};
      index -= b${I} * ${C};
    ` + i, U = `b${I}, ` + U;
      let M = `
      ivec${A.length} getOutputCoords() {
        ivec2 resTexRC = ivec2(TexCoords.xy *
                              vec2(${E[0]}, ${E[1]}));
        int index = resTexRC.y * ${E[0]} + resTexRC.x;

        ${i}

        int b = index / ${R};
        index -= b * ${R};

        // reverse r and c order for packed texture
        int r = imod(index, ${Q}) * 2;
        int c = 2 * (index / ${Q});

        return ivec${A.length}(${U});
      }
    `;
      return new k(M);
    }
    getOutputUnpacked1DCoords(A, g) {
      let E = `
        int getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${g[0]}, ${g[1]}));
          return resTexRC.y * ${g[0]} + resTexRC.x;
        }
      `;
      return new k(E);
    }
    getOutputUnpacked2DCoords(A, g) {
      let E = `
        ivec2 getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${g[0]}, ${g[1]}));
          int index = resTexRC.y * ${g[0]} + resTexRC.x;
          int r = index / ${A[1]};
          int c = index - r * ${A[1]};
          return ivec2(r, c);
        }
      `;
      return new k(E);
    }
    getOutputUnpacked3DCoords(A, g) {
      let E = "", Q = A.length, R = null;
      Q < 2 && (R = []), R = new Array(Q - 1), R[Q - 2] = A[Q - 1];
      for (let U = Q - 3; U >= 0; --U) R[U] = R[U + 1] * A[U + 1];
      let C = ["r", "c", "d"], i = R.map((U, M) => {
        let I = `int ${C[M]} = index / ${U}`, o = M === R.length - 1 ? `int ${C[M + 1]} = index - ${C[M]} * ${U}` : `index -= ${C[M]} * ${U}`;
        return `${I}; ${o};`;
      }).join("");
      return E = `
        ivec3 getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${g[0]}, ${g[1]}));
          int index = resTexRC.y * ${g[0]} + resTexRC.x;
          ${i}
          return ivec3(r, c, d);
        }
      `, new k(E);
    }
    getOutputUnpacked4DCoords(A, g) {
      let E = "", Q = A.length, R = null;
      Q < 2 && (R = []), R = new Array(Q - 1), R[Q - 2] = A[Q - 1];
      for (let U = Q - 3; U >= 0; --U) R[U] = R[U + 1] * A[U + 1];
      let C = ["r", "c", "d", "d2"], i = R.map((U, M) => {
        let I = `int ${C[M]} = index / ${U}`, o = M === R.length - 1 ? `int ${C[M + 1]} = index - ${C[M]} * ${U}` : `index -= ${C[M]} * ${U}`;
        return `${I}; ${o};`;
      }).join("");
      return E = `
      ivec4 getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${g[0]}, ${g[1]}));
          int index = resTexRC.y * ${g[0]} + resTexRC.x;
          ${i}
          return ivec4(r, c, d, d2);
        }
      `, new k(E);
    }
    getOutputUnpacked5DCoords(A, g) {
      let E = "", Q = A.length, R = null;
      Q < 2 && (R = []), R = new Array(Q - 1), R[Q - 2] = A[Q - 1];
      for (let U = Q - 3; U >= 0; --U) R[U] = R[U + 1] * A[U + 1];
      let C = ["r", "c", "d", "d2", "d3"], i = R.map((U, M) => {
        let I = `int ${C[M]} = index / ${U}`, o = M === R.length - 1 ? `int ${C[M + 1]} = index - ${C[M]} * ${U}` : `index -= ${C[M]} * ${U}`;
        return `${I}; ${o};`;
      }).join("");
      return E = `
      ivec5 getOutputCoords() {
          ivec2 resTexRC = ivec2(TexCoords.xy *
                                vec2(${g[0]}, ${g[1]}));
          int index = resTexRC.y * ${g[0]} + resTexRC.x;
          ${i}
          return ivec5(r, c, d, d2, d3);
        }
      `, new k(E);
    }
    getOutputUnpacked6DCoords(A, g) {
      let E = "", Q = A.length, R = null;
      Q < 2 && (R = []), R = new Array(Q - 1), R[Q - 2] = A[Q - 1];
      for (let U = Q - 3; U >= 0; --U) R[U] = R[U + 1] * A[U + 1];
      let C = ["r", "c", "d", "d2", "d3", "d4"], i = R.map((U, M) => {
        let I = `int ${C[M]} = index / ${U}`, o = M === R.length - 1 ? `int ${C[M + 1]} = index - ${C[M]} * ${U}` : `index -= ${C[M]} * ${U}`;
        return `${I}; ${o};`;
      }).join("");
      return E = `
     ivec6 getOutputCoords() {
         ivec2 resTexRC = ivec2(TexCoords.xy *
                               vec2(${g[0]}, ${g[1]}));
         int index = resTexRC.y * ${g[0]} + resTexRC.x;
         ${i}
         return ivec6(r, c, d, d2, d3, d4);
       }
     `, new k(E);
    }
    getCommonUtilFuncs() {
      let A = {}, g = "uvFromFlat";
      A[g] = new k(`
    vec2 uvFromFlat(int texNumR, int texNumC, int index) {
      int texC = index / texNumR;
      int texR = index - texC * texNumR;
      // TODO: swap texR, texC order in following function so row is corresponding to u and column is corresponding to
      //       v.
      return (vec2(texR, texC) + halfCR) / vec2(texNumR, texNumC);
    }
    `), g = "packedUVfrom1D", A[g] = new k(`
      vec2 packedUVfrom1D(int texNumR, int texNumC, int index) {
        int texelIndex = index / 2;
        int texR = texelIndex / texNumC;
        int texC = texelIndex - texR * texNumC;
        return (vec2(texC, texR) + halfCR) / vec2(texNumC, texNumR);
      }
      `), g = "packedUVfrom2D", A[g] = new k(`
      vec2 packedUVfrom2D(int texNumR, int texNumC, int texelsInLogicalRow, int row, int col) {
        int texelIndex = (row / 2) * texelsInLogicalRow + (col / 2);
        int texR = texelIndex / texNumC;
        int texC = texelIndex - texR * texNumC;
        return (vec2(texC, texR) + halfCR) / vec2(texNumC, texNumR);
      }
      `), g = "packedUVfrom3D", A[g] = new k(`
      vec2 packedUVfrom3D(int texNumR, int texNumC,
          int texelsInBatch, int texelsInLogicalRow, int b,
          int row, int col) {
        int index = b * texelsInBatch + (row / 2) * texelsInLogicalRow + (col / 2);
        int texR = index / texNumC;
        int texC = index - texR * texNumC;
        return (vec2(texC, texR) + halfCR) / vec2(texNumC, texNumR);
      }
      `), g = "sampleTexture";
      let E = G(this.context.glContext.version);
      return A[g] = new k(`
        float sampleTexture(sampler2D textureSampler, vec2 uv) {
            return ${E.texture2D}(textureSampler, uv).r;
        }`), A;
    }
    getInputsSamplingSnippets() {
      let A = {}, g = this.context.outputTextureLayout;
      return this.context.programInfo.inputNames.forEach((E, Q) => {
        let R = this.context.inputTextureLayouts[Q], C = An(E);
        R.isPacked ? A[C] = this.getPackedSamplerFromInput(C, E, R) : A[C] = this.getUnpackedSamplerFromInput(C, E, R);
        let i = Yu(E);
        R.unpackedShape.length <= g.unpackedShape.length && (R.isPacked ? A[i] = this.getPackedSamplerAtOutputCoords(i, R, g, E) : A[i] = this.getUnpackedSamplerAtOutputCoords(i, R, g, E));
      }), A;
    }
    getPackedSamplerAtOutputCoords(A, g, E, Q) {
      let R = g.unpackedShape, C = E.unpackedShape, i = An(Q), U = R.length, M = C.length, I = kt.getBroadcastDims(R, C), o = Bt(M), N = M - U, y, S = ne();
      U === 0 ? y = "" : M < 2 && I.length >= 1 ? y = "coords = 0;" : y = I.map((p) => `coords.${S[p + N]} = 0;`).join(`
`);
      let K = "";
      M < 2 && U > 0 ? K = "coords" : K = R.map((p, l) => `coords.${S[l + N]}`).join(", ");
      let L = "return outputValue;", b = B.size(R) === 1, P = B.size(C) === 1;
      if (U === 1 && !b && !P) L = `
        return vec4(outputValue.xy, outputValue.xy);
      `;
      else if (b && !P) M === 1 ? L = `
          return vec4(outputValue.x, outputValue.x, 0., 0.);
        ` : L = `
          return vec4(outputValue.x);
        `;
      else if (I.length) {
        let p = U - 2, l = U - 1;
        I.indexOf(p) > -1 && I.indexOf(l) > -1 ? L = "return vec4(outputValue.x);" : I.indexOf(p) > -1 ? L = "return vec4(outputValue.x, outputValue.y, outputValue.x, outputValue.y);" : I.indexOf(l) > -1 && (L = "return vec4(outputValue.xx, outputValue.zz);");
      }
      let a = `
        int lastDim = coords.${S[M - 1]};
        coords.${S[M - 1]} = coords.${S[M - 2]};
        coords.${S[M - 2]} = lastDim;
      `, x = `
      vec4 ${A}() {
        ${o} coords = getOutputCoords();
        ${a}
        ${y}
        vec4 outputValue = ${i}(${K});
        ${L}
      }
    `;
      return new k(x, ["coordinates.getOutputCoords"]);
    }
    getUnpackedSamplerAtOutputCoords(A, g, E, Q) {
      let R = [E.width, E.height], C = [g.width, g.height], i = g.unpackedShape.length, U = E.unpackedShape.length, M = g.unpackedShape, I = E.unpackedShape, o = An(Q);
      if (i === U && Me.arraysEqual(C, R)) {
        let a = `
          float ${A}() {
            return sampleTexture(${Q}, TexCoords);
          }
        `;
        return new k(a, ["coordinates.sampleTexture"]);
      }
      let N = Bt(U), y = kt.getBroadcastDims(M, I), S = U - i, K, L = ne();
      i === 0 ? K = "" : U < 2 && y.length >= 1 ? K = "coords = 0;" : K = y.map((a) => `coords.${L[a + S]} = 0;`).join(`
`);
      let b = "";
      U < 2 && i > 0 ? b = "coords" : b = g.unpackedShape.map((a, x) => `coords.${L[x + S]}`).join(", ");
      let P = `
        float ${A}() {
          ${N} coords = getOutputCoords();
          ${K}
          return ${o}(${b});
        }
      `;
      return new k(P, ["coordinates.getOutputCoords"]);
    }
    getPackedSamplerFromInput(A, g, E) {
      switch (E.unpackedShape.length) {
        case 0:
          return this.getPackedSamplerScalar(A, g);
        case 1:
          return this.getPackedSampler1D(A, g, E);
        case 2:
          return this.getPackedSampler2D(A, g, E);
        case 3:
          return this.getPackedSampler3D(A, g, E);
        default:
          return this.getPackedSamplerND(A, g, E);
      }
    }
    getUnpackedSamplerFromInput(A, g, E) {
      let Q = E.unpackedShape;
      switch (Q.length) {
        case 0:
          return this.getUnpackedSamplerScalar(A, g, E);
        case 1:
          return this.getUnpackedSampler1D(A, g, E);
        case 2:
          return this.getUnpackedSampler2D(A, g, E);
        case 3:
          return this.getUnpackedSampler3D(A, g, E);
        case 4:
          return this.getUnpackedSampler4D(A, g, E);
        case 5:
          return this.getUnpackedSampler5D(A, g, E);
        case 6:
          return this.getUnpackedSampler6D(A, g, E);
        default:
          throw new Error(`Unsupported dimension ${Q.length}-D`);
      }
    }
    getPackedSamplerScalar(A, g) {
      let E = G(this.context.glContext.version), Q = `
          vec4 ${A}() {
            return ${E.texture2D}(${g}, halfCR);
          }
        `;
      return new k(Q);
    }
    getPackedSampler1D(A, g, E) {
      let Q = [E.width, E.height], R = [Q[1], Q[0]], C = G(this.context.glContext.version), i = `vec4 ${A}(int index) {
      vec2 uv = packedUVfrom1D(
      ${R[0]}, ${R[1]}, index);
      return ${C.texture2D}(${g}, uv);
    }`;
      return new k(i, ["coordinates.packedUVfrom1D"]);
    }
    getPackedSampler2D(A, g, E) {
      let Q = E.unpackedShape, R = [E.width, E.height], C = G(this.context.glContext.version), i = R[0], U = R[1];
      if (R != null && Me.arraysEqual(Q, R)) {
        let N = `vec4 ${A}(int row, int col) {
        vec2 uv = (vec2(col, row) + halfCR) / vec2(${U}.0, ${i}.0);
        return ${C.texture2D}(${g}, uv);
      }`;
        return new k(N);
      }
      let M = R, I = Math.ceil(Q[1] / 2), o = `vec4 ${A}(int row, int col) {
      vec2 uv = packedUVfrom2D(${M[1]}, ${M[0]}, ${I}, row, col);
      return ${C.texture2D}(${g}, uv);
    }`;
      return new k(o, ["coordinates.packedUVfrom2D"]);
    }
    getPackedSampler3D(A, g, E) {
      let Q = E.unpackedShape, R = [E.width, E.height], C = [R[0], R[1]], i = G(this.context.glContext.version);
      if (Q[0] === 1) {
        let y = Q.slice(1), S = [1, 2], K = lr(Q, y), L = ["b", "row", "col"], b = JSON.parse(JSON.stringify(E));
        b.unpackedShape = K;
        let P = this.getPackedSamplerFromInput(A, g, b), a = `${P.routineBody}
      vec4 ${A}(int b, int row, int col) {
        return ${A}(${fr(L, S)});
      } `;
        return new k(a, P.dependencies);
      }
      let U = C[0], M = C[1], I = Math.ceil(Q[2] / 2), o = I * Math.ceil(Q[1] / 2), N = `vec4 ${A}(int b, int row, int col) {
      vec2 uv = packedUVfrom3D(
        ${M}, ${U}, ${o}, ${I}, b, row, col);
      return ${i.texture2D}(${g}, uv);}`;
      return new k(N, ["coordinates.packedUVfrom3D"]);
    }
    getPackedSamplerND(A, g, E) {
      let Q = E.unpackedShape, R = Q.length, C = [E.width, E.height], i = G(this.context.glContext.version), U = [C[0], C[1]], M = U[1], I = U[0], o = Math.ceil(Q[R - 1] / 2), N = o * Math.ceil(Q[R - 2] / 2), y = "int b, int row, int col", S = `b * ${N} + (row / 2) * ${o} + (col / 2)`;
      for (let L = 2; L < R - 1; L++) y = `int b${L}, ` + y, N *= Q[R - L - 1], S = `b${L} * ${N} + ` + S;
      let K = `vec4 ${A}(${y}) {
      int index = ${S};
      int texR = index / ${I};
      int texC = index - texR * ${I};
      vec2 uv = (vec2(texC, texR) + halfCR) / vec2(${I}, ${M});
      return ${i.texture2D}(${g}, uv);
    }`;
      return new k(K);
    }
    getUnpackedSamplerScalar(A, g, E) {
      let [Q, R] = [E.width, E.height];
      if (Q === 1 && R === 1) {
        let i = `
          float ${A}() {
            return sampleTexture(${g}, halfCR);
          }
        `;
        return new k(i, ["coordinates.sampleTexture"]);
      }
      let C = `
        float ${A}() {
          int offset_${g} = coordsToOffset(TexCoords, ${Q}, ${R});
          vec2 uv = uvFromFlat(${Q}, ${R}, offset_${g});
          return sampleTexture(${g}, uv);
        }
      `;
      return new k(C, ["coordinates.uvFromFlat", "coordinates.sampleTexture", "coordinates.coordsToOffset"]);
    }
    getUnpackedSampler1D(A, g, E) {
      let Q = E.width, R = E.height;
      if (R === 1 && Q === 1) {
        let i = `
        float ${A}(int index) {
          return sampleTexture(${g}, halfCR);
        }
      `;
        return new k(i, ["coordinates.sampleTexture"]);
      }
      if (R === 1) {
        let i = `
          float ${A}(int index) {
            vec2 uv = vec2((float(index) + 0.5) / ${Q}.0, 0.5);
            return sampleTexture(${g}, uv);
          }
        `;
        return new k(i, ["coordinates.sampleTexture"]);
      }
      if (Q === 1) {
        let i = `
          float ${A}(int index) {
            vec2 uv = vec2(0.5, (float(index) + 0.5) / ${R}.0);
            return sampleTexture(${g}, uv);
          }
        `;
        return new k(i, ["coordinates.sampleTexture"]);
      }
      let C = `
        float ${A}(int index) {
          vec2 uv = uvFromFlat(${Q}, ${R}, index);
          return sampleTexture(${g}, uv);
        }
      `;
      return new k(C, ["coordinates.uvFromFlat", "coordinates.sampleTexture"]);
    }
    getUnpackedSampler2D(A, g, E) {
      let Q = E.unpackedShape, R = [E.height, E.width];
      if (R != null && Me.arraysEqual(Q, R)) {
        let N = R[1], y = R[0], S = `
          float ${A}(int row, int col) {
            vec2 uv = (vec2(row, col) + halfCR) / vec2(${N}.0, ${y}.0);
            return sampleTexture(${g}, uv);
          }
        `;
        return new k(S, ["coordinates.sampleTexture"]);
      }
      let { newShape: C, keptDims: i } = hr(Q), U = C;
      if (U.length < Q.length) {
        let N = lr(Q, U), y = JSON.parse(JSON.stringify(E));
        y.unpackedShape = N;
        let S = ["col", "row"], K = `
          ${this.getUnpackedSamplerFromInput(A, g, y).routineBody}
          float ${A}(int row, int col) {
            return ${A}(${fr(S, i)});
          }
        `;
        return new k(K, ["coordinates.sampleTexture"]);
      }
      let M = R[1], I = R[0];
      if (I === 1) {
        let N = `
          float ${A}(int row, int col) {
            int offset_${g} = coordsToOffset(TexCoords, ${M}, ${I});
            float index = dot(vec3(row, col, offset_${g}), vec3(${Q[1]}, 1, 1));
            vec2 uv = vec2(0.5, (index + 0.5) / ${M}.0);
            return sampleTexture(${g}, uv);
          }
        `;
        return new k(N, ["coordinates.sampleTexture", "coordinates.coordsToOffset"]);
      }
      if (M === 1) {
        let N = `
          float ${A}(int row, int col) {
            int offset_${g} = coordsToOffset(TexCoords, ${M}, ${I});
            float index = dot(vec3(row, col, offset_${g}), vec3(${Q[1]}, 1, 1));
            vec2 uv = vec2((index + 0.5) / ${I}.0, 0.5);
            return sampleTexture(${g}, uv);
          }
        `;
        return new k(N, ["coordinates.sampleTexture", "coordinates.coordsToOffset"]);
      }
      let o = `
        float ${A}(int row, int col) {
          int index = col * ${Q[1]} + row;
          vec2 uv = uvFromFlat(${M}, ${I}, index);
          return sampleTexture(${g}, uv);
        }
      `;
      return new k(o, ["coordinates.uvFromFlat", "coordinates.sampleTexture", "coordinates.coordsToOffset"]);
    }
    getUnpackedSampler3D(A, g, E) {
      let Q = E.unpackedShape, R = Q[1] * Q[2], C = Q[2], { newShape: i, keptDims: U } = hr(Q), M = i;
      if (M.length < Q.length) {
        let y = lr(Q, M), S = ["batch", "col", "row"], K = JSON.parse(JSON.stringify(E));
        K.unpackedShape = y;
        let L = this.getUnpackedSamplerFromInput(A, g, K), b = U.reverse(), P = `
          ${L.routineBody}
          float ${A}(int batch, int row, int col) {
            return ${A}(${fr(S, b)});
          }
        `;
        return new k(P, L.dependencies);
      }
      let I = E.width, o = E.height, N = `
          float ${A}(int depth, int row, int col) {
            // Explicitly use integer operations as dot() only works on floats.
            int index = depth * ${R} + col * ${C} + row;
            vec2 uv = uvFromFlat(${I}, ${o}, index);
            return sampleTexture(${g}, uv);
          }
      `;
      return new k(N, ["coordinates.uvFromFlat", "coordinates.sampleTexture", "coordinates.coordsToOffset"]);
    }
    getUnpackedSampler4D(A, g, E) {
      let Q = E.unpackedShape, R = Q[3], C = Q[2] * R, i = Q[1] * C, U = E.width, M = E.height, I = `
        float ${A}(int row, int col, int depth, int depth2) {
          int index = row * ${i} + col * ${C} +
              depth2 * ${R} + depth;
          vec2 uv = uvFromFlat(${U}, ${M}, index);
          return sampleTexture(${g}, uv);
        }
      `;
      return new k(I, ["coordinates.uvFromFlat", "coordinates.sampleTexture"]);
    }
    getUnpackedSampler5D(A, g, E) {
      let Q = E.unpackedShape, R = Q[4], C = Q[3] * R, i = Q[2] * C, U = Q[1] * i, { newShape: M, keptDims: I } = hr(Q);
      if (M.length < Q.length) {
        let S = lr(Q, M), K = ["row", "col", "depth", "depth2", "depth3"], L = JSON.parse(JSON.stringify(E));
        L.unpackedShape = S;
        let b = `
          ${this.getUnpackedSamplerFromInput(A, g, L).routineBody}
          float ${A}(int row, int col, int depth, int depth2, int depth3) {
            return ${A}(${fr(K, I)});
          }
        `;
        return new k(b, ["coordinates.sampleTexture", "coordinates.uvFromFlat"]);
      }
      let o = E.width, N = E.height, y = `
        float ${A}(int row, int col, int depth, int depth2, int depth3) {
          int index = row * ${U} + col * ${i} + depth * ${C} +
          depth3 * ${R} + depth2;
          vec2 uv = uvFromFlat(${o}, ${N}, index);
          return sampleTexture(${g}, uv);
        }
      `;
      return new k(y, ["coordinates.sampleTexture", "coordinates.uvFromFlat"]);
    }
    getUnpackedSampler6D(A, g, E) {
      let Q = E.unpackedShape, R = Q[5], C = Q[4] * R, i = Q[3] * C, U = Q[2] * i, M = Q[1] * U, { newShape: I, keptDims: o } = hr(Q);
      if (I.length < Q.length) {
        let K = lr(Q, I), L = ["row", "col", "depth", "depth2", "depth3", "depth4"], b = JSON.parse(JSON.stringify(E));
        b.unpackedShape = K;
        let P = `
            ${this.getUnpackedSamplerFromInput(A, g, b).routineBody}
            float ${A}(int row, int col, int depth,
              int depth2, int depth3, int depth4) {
              return ${A}(${fr(L, o)});
            }
          `;
        return new k(P, ["coordinates.sampleTexture", "coordinates.uvFromFlat"]);
      }
      let N = E.width, y = E.height, S = `
          float ${A}(int row, int col, int depth,
            int depth2, int depth3, int depth4) {
            int index = row * ${M} + col * ${U} + depth * ${i} +
            depth2 * ${C} + depth3 * ${R} + depth4;
            vec2 uv = uvFromFlat(${N}, ${y}, index);
            return sampleTexture(${g}, uv);
          }
        `;
      return new k(S, ["coordinates.uvFromFlat", "coordinates.sampleTexture", "coordinates.coordsToOffset"]);
    }
    toVec() {
      let A = this.context.outputTextureLayout, g = A.shape.length, E = A.strides, Q = A.width, R = A.height, C = [];
      for (let U = 0; U < g - 1; ++U) C.push(`
        c[${U}] = offset / ${E[U]};`), C.push(`
        offset -= c[${U}] * ${E[U]};`);
      C.push(`
        c[${g - 1}] = offset;`);
      let i = `
      void toVec(vec2 texCoords, out int c[${g}]) {
        int offset = coordsToOffset(texCoords, ${Q}, ${R});
        ${C.join("")}
      }
      void toVec(int offset, out int c[${g}]) {
        ${C.join("")}
      }
    `;
      return { toVec: new k(i, ["coordinates.coordsToOffset"]) };
    }
    valueFrom() {
      let A = {};
      return this.context.programInfo.inputNames.forEach((g, E) => {
        let Q = this.context.inputTextureLayouts[E], R = (Q.unpackedShape.length > 0 ? Q.unpackedShape : Q.shape).length, C = `_${g}`;
        A[C] = new k(this.getValueFromSingle(g, R, Q.width, Q.height, !1), [`shapeUtils.indicesToOffset${C}`, "coordinates.offsetToCoords", "fragcolor.getColorAsFloat"]), C = C + "_T", A[C] = new k(this.getValueFromSingle(g, R, Q.width, Q.height, !0), [`shapeUtils.indicesToOffset${C}`, "coordinates.offsetToCoords", "fragcolor.getColorAsFloat"]);
      }), A;
    }
    getValueFromSingle(A, g, E, Q, R) {
      let C = `_${A}`;
      R && (C = C + "_T");
      let i = G(this.context.glContext.version);
      return `
        float ${C}(int m[${g}]) {
          int offset = indicesToOffset${C}(m);
          vec2 coords = offsetToCoords(offset, ${E}, ${Q});
          float value = getColorAsFloat(${i.texture2D}(${A}, coords));
          return value;
        }
        `;
    }
    getPackedValueFrom(A, g, E, Q, R) {
      let C = `_${A}_Pack`;
      R && (C = C + "_T");
      let i = G(this.context.glContext.version);
      return `
        vec4 ${C}(int m[${g}]) {
          int offset = indicesToOffset_${A}(m);
          vec2 coords = offsetToCoords(offset, ${E}, ${Q});
          return ${i.texture2D}(${A}, coords);
        }
        `;
    }
  };
}), zn, pp = O(() => {
  Te(), zn = class wI extends Ht {
    constructor(g) {
      super(g);
    }
    getFunctions() {
      return { ...this.encodeFloat32(), ...this.decodeFloat32() };
    }
    getCustomTypes() {
      return {};
    }
    encodeFloat32() {
      return { encode: new k(`highp vec4 encode(highp float f) {
        return vec4(f, 0.0, 0.0, 0.0);
      }
        `) };
    }
    decodeFloat32() {
      return { decode: new k(`highp float decode(highp vec4 rgba) {
        return rgba.r;
      }
        `) };
    }
    encodeUint8() {
      let g = wI.isLittleEndian() ? "rgba.rgba=rgba.abgr;" : "";
      return { encode: new k(`
      highp vec4 encode(highp float f) {
        highp float F = abs(f);
        highp float Sign = step(0.0,-f);
        highp float Exponent = floor(log2(F));
        highp float Mantissa = (exp2(- Exponent) * F);
        Exponent = floor(log2(F) + 127.0) + floor(log2(Mantissa));
        highp vec4 rgba;
        rgba[0] = 128.0 * Sign  + floor(Exponent*exp2(-1.0));
        rgba[1] = 128.0 * mod(Exponent,2.0) + mod(floor(Mantissa*128.0),128.0);
        rgba[2] = floor(mod(floor(Mantissa*exp2(23.0 -8.0)),exp2(8.0)));
        rgba[3] = floor(exp2(23.0)*mod(Mantissa,exp2(-15.0)));
        ${g}
        rgba = rgba / 255.0; // values need to be normalized to [0,1]
        return rgba;
    }
        `) };
    }
    decodeUint8() {
      let g = wI.isLittleEndian() ? "rgba.rgba=rgba.abgr;" : "";
      return { decode: new k(`
        highp float decode(highp vec4 rgba) {
          rgba = rgba * 255.0; // values need to be de-normalized from [0,1] to [0,255]
          ${g}
          highp float Sign = 1.0 - step(128.0,rgba[0])*2.0;
          highp float Exponent = 2.0 * mod(rgba[0],128.0) + step(128.0,rgba[1]) - 127.0;
          highp float Mantissa = mod(rgba[1],128.0)*65536.0 + rgba[2]*256.0 +rgba[3] + float(0x800000);
          highp float Result =  Sign * exp2(Exponent) * (Mantissa * exp2(-23.0 ));
          return Result;
      }
        `) };
    }
    static isLittleEndian() {
      let g = new ArrayBuffer(4), E = new Uint32Array(g), Q = new Uint8Array(g);
      if (E[0] = 3735928559, Q[0] === 239) return !0;
      if (Q[0] === 222) return !1;
      throw new Error("unknown endianness");
    }
  };
}), Wn, dp = O(() => {
  Te(), ut(), Wn = class extends Ht {
    constructor(A) {
      super(A);
    }
    getFunctions() {
      return { ...this.setFragColor(), ...this.getColorAsFloat() };
    }
    getCustomTypes() {
      return {};
    }
    setFragColor() {
      let A = G(this.context.glContext.version);
      return { setFragColor: new k(`
        void setFragColor(float value) {
            ${A.output} = encode(value);
        }
        `, ["encoding.encode"]) };
    }
    getColorAsFloat() {
      return { getColorAsFloat: new k(`
        float getColorAsFloat(vec4 color) {
            return decode(color);
        }
        `, ["encoding.decode"]) };
    }
  };
}), Hn, hp = O(() => {
  Te(), Hn = class fA extends Ht {
    constructor(g) {
      super(g);
    }
    getFunctions() {
      return { ...this.bcastIndex(), ...this.bcastMatmulIndex(), ...this.offsetToIndices(), ...this.indicesToOffset(), ...this.incrementIndices() };
    }
    getCustomTypes() {
      return {};
    }
    bcastIndex() {
      let g = this.context.outputTextureLayout.shape.length, E = {};
      return this.context.programInfo.inputNames.forEach((Q, R) => {
        let C = this.context.inputTextureLayouts[R].unpackedShape;
        if (C.length <= g) {
          let i = C.length, U = g - i, M = `bcastIndices_${Q}`, I = "";
          for (let N = 0; N < i; ++N) I += `
          realIndices[${N}] = int( mod(float(bcastedIndices[${U + N}]), ${C[N]}.0) );
          `;
          let o = `
        void ${M} (int bcastedIndices[${g}], out int realIndices[${i}]) {
          ${I}
        }
        `;
          E[M] = new k(o);
        }
      }), E;
    }
    bcastMatmulIndex() {
      let g = this.context.outputTextureLayout.shape.length, E = {};
      return this.context.programInfo.inputNames.forEach((Q, R) => {
        let C = this.context.inputTextureLayouts[R].shape;
        if (!(C.length < 2 || C.length > g)) {
          let i = C.length, U = g - i, M = `bcastMatmulIndices_${Q}`, I = "";
          for (let N = 0; N < i - 2; ++N) I += `
          realIndices[${N}] = int( mod(float(bcastedIndices[${U + N}]), ${C[N]}.0) );
          `;
          let o = `
        void ${M}(int bcastedIndices[${g}], out int realIndices[${i}]) {
          ${I}
          realIndices[${i - 1}] = bcastedIndices[${g - 1}];
          realIndices[${i - 2}] = bcastedIndices[${g - 2}];
        }
        `;
          E[M] = new k(o);
        }
      }), E;
    }
    indicesToOffset() {
      let g = {};
      return this.context.programInfo.inputNames.forEach((E, Q) => {
        let R = this.context.inputTextureLayouts[Q].shape, C = this.context.inputTextureLayouts[Q].strides, i = R.length, U = `indicesToOffset_${E}`;
        g[U] = new k(fA.indexToOffsetSingle(U, i, C)), U = `indicesToOffset_${E}_T`, g[U] = new k(fA.indexToOffsetSingle(U, i, C.slice().reverse()));
      }), g;
    }
    static indexToOffsetSingle(g, E, Q) {
      let R = "";
      for (let C = E - 1; C >= 0; --C) R += `
        offset += indices[${C}] * ${Q[C]};
        `;
      return `
      int ${g}(int indices[${E}]) {
        int offset = 0;
        ${R}
        return offset;
      }
      `;
    }
    offsetToIndices() {
      let g = {};
      return this.context.programInfo.inputNames.forEach((E, Q) => {
        let R = this.context.inputTextureLayouts[Q].shape, C = this.context.inputTextureLayouts[Q].strides, i = R.length, U = `offsetToIndices_${E}`;
        g[U] = new k(fA.offsetToIndicesSingle(U, i, C)), U = `offsetToIndices_${E}_T`, g[U] = new k(fA.offsetToIndicesSingle(U, i, C.slice().reverse()));
      }), g;
    }
    static offsetToIndicesSingle(g, E, Q) {
      let R = [];
      for (let C = 0; C < E - 1; ++C) R.push(`
      indices[${C}] = offset / ${Q[C]};`), R.push(`
        offset -= indices[${C}] * ${Q[C]};`);
      return R.push(`
      indices[${E - 1}] = offset;`), `
      void ${g}(int offset, out int indices[${E}]) {
        ${R.join("")}
      }
      `;
    }
    incrementIndices() {
      let g = {};
      return this.context.programInfo.inputNames.forEach((E, Q) => {
        let R = this.context.inputTextureLayouts[Q].shape, C = R.length, i = `incrementIndices_${E}`, U = "";
        for (let I = 0; I < C; ++I) U += `
        shape[${I}] = ${R[I]};`;
        let M = `
        void ${i}(int axis, out int indices[${C}]) {
          int shape[${C}];
          ${U};
          for(int i = ${C} -1 ; i >= 0; --i) {
            if(i > axis) continue;
            indices[i] += 1;
            if(indices[i] < shape[i]) {
              break;
            }
            indices[i] = 0;
          }
        }
        `;
        g[i] = new k(M);
      }), g;
    }
  };
}), qn, mp = O(() => {
  Te(), qn = class extends Ht {
    constructor(A) {
      super(A);
    }
    getCustomTypes() {
      return {};
    }
    getFunctions() {
      return { ...this.binaryVecFunctions(), ...this.copyVec(), ...this.setVecItem(), ...this.getVecItem() };
    }
    binaryVecFunctions() {
      let A = this.context.outputTextureLayout.shape.length, g = { add: "+=", sub: "-=", mul: "*=", div: "/=" }, E = {};
      for (let Q in g) {
        let R = `${Q}Vec`, C = "";
        for (let U = 0; U < A; ++U) C += `
          dest[${U}] ${g[Q]} src[${U}];
          `;
        let i = `
        void ${R}(int src[${A}], out int dest[${A}]) {
          ${C}
        }
        `;
        E[R] = new k(i);
      }
      return E;
    }
    copyVec() {
      let A = this.context.outputTextureLayout.shape.length, g = "";
      for (let Q = 0; Q < A; ++Q) g += `
        dest[${Q}] = src[${Q}];
        `;
      let E = `
      void copyVec(int src[${A}], out int dest[${A}]) {
        ${g}
      }
      `;
      return { copyVec: new k(E) };
    }
    setVecItem() {
      let A = this.context.outputTextureLayout.shape.length, g = `
        if(index < 0)
            index =${A} + index;
        if (index == 0)
            m[0] = value;
        `;
      for (let Q = 1; Q < A - 1; ++Q) g += `
        else if (index == ${Q})
            m[${Q}] = value;
            `;
      g += `
        else
            m[${A - 1}] = value;
        `;
      let E = `
      void setVecItem(out int m[${A}], int index, int value) {
        ${g}
      }
        `;
      return { setVecItem: new k(E) };
    }
    getVecItem() {
      let A = this.context.outputTextureLayout.shape.length, g = `
        if(index < 0)
            index = ${A} + index;
        if (index == 0)
            return m[0];
      `;
      for (let Q = 1; Q < A - 1; ++Q) g += `
        else if (index == ${Q})
            return m[${Q}];
      `;
      g += `
        else
            return m[${A - 1}];
        `;
      let E = `
      int getVecItem(int m[${A}], int index) {
        ${g}
      }
    `;
      return { getVecItem: new k(E) };
    }
  };
}), Ri, bp = O(() => {
  cp(), pp(), dp(), hp(), mp(), Ri = { encoding: zn, fragcolor: Wn, vec: qn, shapeUtils: Hn, coordinates: Vn };
}), jn, gp = O(() => {
  Te(), lp(), bp(), ut(), jn = class {
    constructor(A, g, E, Q) {
      this.libs = {}, this.glslLibRoutineDependencyGraph = {}, this.context = new Ln(A, g, E, Q), Object.keys(Ri).forEach((C) => {
        let i = new Ri[C](this.context);
        this.libs[C] = i;
      });
      let R = this.glslLibRoutineDependencyGraph;
      for (let C in this.libs) {
        let i = this.libs[C].getFunctions();
        for (let U in i) {
          let M = C + "." + U, I;
          R[M] ? (I = R[M], I.routineBody = i[U].routineBody) : (I = new Nr(M, i[U].routineBody), R[M] = I);
          let o = i[U].dependencies;
          if (o) for (let N = 0; N < o.length; ++N) if (R[o[N]]) I.addDependency(R[o[N]]);
          else {
            let y = new Nr(o[N]);
            R[o[N]] = y, I.addDependency(y);
          }
        }
      }
    }
    preprocess() {
      let A = this.context.programInfo, g = A.shaderSource;
      return this.context.programInfo.hasMain || (g = `${g}
      ${Ju(this.context.glContext.version, this.context.outputTextureLayout.shape.length)}`), g = up(g), `${Ku(this.context.glContext.version)}
    ${this.getUniforms(A.inputNames, A.variables)}
    ${this.getImports(g)}
    ${g}`;
    }
    getImports(A) {
      let g = this.selectGlslLibRoutinesToBeIncluded(A);
      if (g.length === 0) return "";
      let E = "";
      for (let Q = 0; Q < g.length; ++Q) if (g[Q].routineBody) E += g[Q].routineBody + `
`;
      else throw new Error(`Missing body for the Glsl Library routine: ${g[Q].name}`);
      return E;
    }
    selectGlslLibRoutinesToBeIncluded(A) {
      let g = [];
      return Object.keys(this.glslLibRoutineDependencyGraph).forEach((E) => {
        let Q = E.split(".")[1];
        A.indexOf(Q) !== -1 && g.push(this.glslLibRoutineDependencyGraph[E]);
      }), $n.returnOrderedNodes(g);
    }
    getUniforms(A, g) {
      let E = [];
      if (A) for (let Q of A) E.push(`uniform sampler2D ${Q};`);
      if (g) for (let Q of g) E.push(`uniform ${Q.type} ${Q.name}${Q.arrayLength ? `[${Q.arrayLength}]` : ""};`);
      return E.join(`
`);
    }
  };
}), Xn, yp = O(() => {
  Yt(), Ut(), gp(), ut(), Xn = class {
    constructor(A, g, E) {
      this.profiler = A, this.glContext = g, this.textureLayoutStrategy = E, this.repo = /* @__PURE__ */ new Map(), this.attributesBound = !1;
    }
    getArtifact(A) {
      return this.repo.get(A);
    }
    setArtifact(A, g) {
      this.repo.set(A, g);
    }
    run(A, g, E) {
      this.profiler.event("op", `ProgramManager.run ${A.programInfo.name ?? "unknown kernel"}`, () => {
        let Q = this.glContext.gl, R = A.program;
        Q.useProgram(R);
        try {
          this.bindOutput(E), this.attributesBound || this.bindAttributes(A.attribLocations), this.bindUniforms(A.uniformLocations, A.programInfo.variables ?? [], g);
        } catch (C) {
          throw tt.error("ProgramManager", A.programInfo.shaderSource), C;
        }
        this.profiler.event("backend", "GlContext.draw()", () => {
          this.glContext.draw();
        });
      }, this.glContext);
    }
    dispose() {
      this.vertexShader && this.glContext.deleteShader(this.vertexShader), this.repo.forEach((A) => this.glContext.deleteProgram(A.program));
    }
    build(A, g, E) {
      return this.profiler.event("backend", "ProgramManager.build", () => {
        let Q = new jn(this.glContext, A, g, E), R = Q.preprocess(), C = this.compile(R);
        return { programInfo: A, program: C, uniformLocations: this.getUniformLocations(C, Q.context.programInfo.inputNames, Q.context.programInfo.variables), attribLocations: this.getAttribLocations(C) };
      });
    }
    compile(A) {
      if (!this.vertexShader) {
        tt.verbose("ProrgramManager", "Compiling and caching Vertex shader for the first time");
        let Q = Xu(this.glContext.version);
        this.vertexShader = this.glContext.compileShader(Q, this.glContext.gl.VERTEX_SHADER);
      }
      z.debug && tt.verbose("ProrgramManager", `FragShader:
${A}
`);
      let g = this.glContext.compileShader(A, this.glContext.gl.FRAGMENT_SHADER), E = this.glContext.createProgram(this.vertexShader, g);
      return this.glContext.deleteShader(g), E;
    }
    bindOutput(A) {
      let g = A.width, E = A.height;
      tt.verbose("ProrgramManager", `Binding output texture to Framebuffer: w/h=${g}/${E}, shape=${A.shape}, type=${A.tensor.type}`), this.glContext.attachFramebuffer(A.texture, g, E);
    }
    bindAttributes(A) {
      let g = A.position, E = A.textureCoord;
      this.glContext.setVertexAttributes(g, E), this.attributesBound = !0;
    }
    bindUniforms(A, g, E) {
      let Q = this.glContext.gl, R = 0;
      for (let { name: C, type: i, location: U, arrayLength: M } of A) {
        let I = g.find((o) => o.name === C)?.data;
        if (i !== "sampler2D" && !I) throw new Error(`variable '${C}' does not have data defined in program info`);
        switch (i) {
          case "sampler2D":
            this.bindTexture(E[R], U, R), R++;
            break;
          case "float":
            M ? Q.uniform1fv(U, I) : Q.uniform1f(U, I);
            break;
          case "int":
            M ? Q.uniform1iv(U, I) : Q.uniform1i(U, I);
            break;
          default:
            throw new Error(`Uniform not implemented: ${i}`);
        }
      }
    }
    bindTexture(A, g, E) {
      this.glContext.bindTextureToUniform(A.texture, E, g);
    }
    getAttribLocations(A) {
      return { position: this.getAttribLocation(A, "position"), textureCoord: this.getAttribLocation(A, "textureCoord") };
    }
    getUniformLocations(A, g, E) {
      let Q = [];
      if (g) for (let R of g) Q.push({ name: R, type: "sampler2D", location: this.getUniformLocation(A, R) });
      if (E) for (let R of E) Q.push({ ...R, location: this.getUniformLocation(A, R.name) });
      return Q;
    }
    getUniformLocation(A, g) {
      let E = this.glContext.gl.getUniformLocation(A, g);
      if (E === null) throw new Error(`Uniform ${g} not found.`);
      return E;
    }
    getAttribLocation(A, g) {
      return this.glContext.gl.getAttribLocation(A, g);
    }
  };
}), Kn, xp = O(() => {
  Ut(), Fr(), Kn = class {
    constructor(A, g, E, Q) {
      this.glContext = A, this.layoutStrategy = g, this.profiler = E, this.config = Q, this.pendingRead = /* @__PURE__ */ new Map(), Q.reuseTextures && (this.inUseTextures = /* @__PURE__ */ new Map(), this.idleTextures = /* @__PURE__ */ new Map(), this.textureLookup = /* @__PURE__ */ new Map());
    }
    createTextureFromLayout(A, g, E, Q) {
      let R = this.toEncoderType(A), C = this.glContext.getEncoder(R, g.channels || 1, Q);
      if (g.isPacked && Q === 1) throw new Error("not implemented");
      let i = g.width, U = g.height, M, I;
      if (this.config.reuseTextures) {
        M = `${i}x${U}_${C.format}_${C.internalFormat}_${C.textureType}`, I = this.inUseTextures.get(M), I || (I = [], this.inUseTextures.set(M, I));
        let N = this.idleTextures.get(M);
        if (N && N.length > 0) {
          let y = N.pop();
          return I.push(y), Q === 1 && this.glContext.updateTexture(y, i, U, C, this.toTextureData(A, E)), y;
        }
      }
      tt.verbose("TextureManager", `Creating new texture of size ${g.width}x${g.height}`);
      let o = this.glContext.allocateTexture(i, U, C, this.toTextureData(A, E));
      return this.config.reuseTextures && (I.push(o), this.textureLookup.set(o, M)), o;
    }
    readTexture(A, g, E) {
      return E || (E = 1), this.profiler.event("backend", "TextureManager.readTexture", () => {
        let Q = A.shape.reduce((C, i) => C * i) * E, R = this.glContext.readTexture(A.texture, A.width, A.height, Q, this.toEncoderType(g), E);
        return this.toTensorData(g, R);
      });
    }
    async readTextureAsync(A, g, E) {
      let Q = A.tensor.dataId;
      if (E || (E = 1), this.pendingRead.has(Q)) {
        let R = this.pendingRead.get(Q);
        return new Promise((C) => R?.push(C));
      }
      return this.profiler.event("backend", "TextureManager.readTextureAsync", async () => {
        this.pendingRead.set(Q, []);
        let R = A.shape.reduce((M, I) => M * I) * E;
        await this.glContext.createAndWaitForFence();
        let C = this.glContext.readTexture(A.texture, A.width, A.height, R, this.toEncoderType(g), E), i = this.toTensorData(g, C), U = this.pendingRead.get(Q);
        return this.pendingRead.delete(Q), U?.forEach((M) => M(i)), i;
      });
    }
    readUint8TextureAsFloat(A) {
      return this.profiler.event("backend", "TextureManager.readUint8TextureAsFloat", () => {
        let g = A.shape.reduce((Q, R) => Q * R), E = this.glContext.readTexture(A.texture, A.width, A.height, g * 4, "byte", 4);
        return new Float32Array(E.buffer, E.byteOffset, g);
      });
    }
    releaseTexture(A, g) {
      let E;
      if (this.config.reuseTextures && (E = this.textureLookup.get(A.texture), E)) {
        g && this.textureLookup.delete(E);
        let Q = this.inUseTextures.get(E);
        if (Q) {
          let R = Q.indexOf(A.texture);
          if (R !== -1) {
            Q.splice(R, 1);
            let C = this.idleTextures.get(E);
            C || (C = [], this.idleTextures.set(E, C)), C.push(A.texture);
          }
        }
      }
      (!E || g) && (tt.verbose("TextureManager", `Deleting texture of size ${A.width}x${A.height}`), this.glContext.deleteTexture(A.texture));
    }
    toTensorData(A, g) {
      switch (A) {
        case "int16":
          return g instanceof Int16Array ? g : Int16Array.from(g);
        case "int32":
          return g instanceof Int32Array ? g : Int32Array.from(g);
        case "int8":
          return g instanceof Int8Array ? g : Int8Array.from(g);
        case "uint16":
          return g instanceof Uint16Array ? g : Uint16Array.from(g);
        case "uint32":
          return g instanceof Uint32Array ? g : Uint32Array.from(g);
        case "uint8":
        case "bool":
          return g instanceof Uint8Array ? g : Uint8Array.from(g);
        case "float32":
          return g instanceof Float32Array ? g : Float32Array.from(g);
        case "float64":
          return g instanceof Float64Array ? g : Float64Array.from(g);
        default:
          throw new Error(`TensorData type ${A} is not supported`);
      }
    }
    toTextureData(A, g) {
      if (g) return g instanceof Float32Array ? g : new Float32Array(g);
    }
    toEncoderType(A) {
      return "float";
    }
    clearActiveTextures() {
      this.glContext.clearActiveTextures();
    }
  };
}), Jn, Tp = O(() => {
  Ut(), Bs(), cl(), ap(), yp(), Ni(), xp(), Jn = class {
    constructor(A, g) {
      this.backend = A, this.context = g, this.layoutStrategy = new Un(A.glContext.maxTextureSize), this.programManager = new Xn(this.context.profiler, A.glContext, this.layoutStrategy), this.textureManager = new Kn(A.glContext, this.layoutStrategy, this.context.profiler, { reuseTextures: A.textureCacheMode === "full" }), this.packedTextureDataCache = /* @__PURE__ */ new Map(), this.unpackedTextureDataCache = /* @__PURE__ */ new Map(), this.pack = A.pack, this.pack2unpackMap = /* @__PURE__ */ new Map(), this.unpack2packMap = /* @__PURE__ */ new Map();
    }
    createInferenceHandler() {
      return new Dn(this);
    }
    onGraphInitialized(A) {
      let g = A.getValues().filter((E) => E.from === -1 && E.tensor).map((E) => E.tensor.dataId);
      this.initializers = new Set(g);
    }
    isInitializer(A) {
      return this.initializers ? this.initializers.has(A) : !1;
    }
    addInitializer(A) {
      this.initializers.add(A);
    }
    getTextureData(A, g) {
      return g ? this.packedTextureDataCache.get(A) : this.unpackedTextureDataCache.get(A);
    }
    setTextureData(A, g, E = !1) {
      tt.verbose("WebGLSessionHandler", "Storing Texture data in cache"), E ? this.packedTextureDataCache.set(A, g) : this.unpackedTextureDataCache.set(A, g);
    }
    dispose() {
      this.programManager.dispose(), this.textureManager.clearActiveTextures(), this.packedTextureDataCache.forEach((A) => this.textureManager.releaseTexture(A, !0)), this.packedTextureDataCache = /* @__PURE__ */ new Map(), this.unpackedTextureDataCache.forEach((A) => this.textureManager.releaseTexture(A, !0)), this.unpackedTextureDataCache = /* @__PURE__ */ new Map();
    }
    resolve(A, g, E) {
      let Q = ks(A, g, ip);
      return { impl: Q.opImpl, context: Q.opInit ? Q.opInit(A, E) : A };
    }
  };
});
function bg(A) {
  let g = 0;
  for (; g < A.length && A[g](); ++g) ;
  return g - 1;
}
var Mr, wp = O(() => {
  Yt(), Fr(), Fr(), pe(), Mr = class {
    constructor(A, g) {
      this.frameBufferBound = !1, this.itemsToPoll = [], this.gl = A, this.version = g, this.getExtensions(), this.vertexbuffer = this.createVertexbuffer(), this.framebuffer = this.createFramebuffer(), this.queryVitalParameters();
    }
    allocateTexture(A, g, E, Q) {
      let R = this.gl, C = R.createTexture();
      R.bindTexture(R.TEXTURE_2D, C), R.texParameteri(R.TEXTURE_2D, R.TEXTURE_MIN_FILTER, R.NEAREST), R.texParameteri(R.TEXTURE_2D, R.TEXTURE_MAG_FILTER, R.NEAREST), R.texParameteri(R.TEXTURE_2D, R.TEXTURE_WRAP_S, R.CLAMP_TO_EDGE), R.texParameteri(R.TEXTURE_2D, R.TEXTURE_WRAP_T, R.CLAMP_TO_EDGE);
      let i = Q ? E.encode(Q, A * g) : null;
      return R.texImage2D(R.TEXTURE_2D, 0, E.internalFormat, A, g, 0, E.format, E.textureType, i), this.checkError(), C;
    }
    updateTexture(A, g, E, Q, R) {
      let C = this.gl;
      C.bindTexture(C.TEXTURE_2D, A);
      let i = Q.encode(R, g * E);
      C.texSubImage2D(C.TEXTURE_2D, 0, 0, 0, g, E, Q.format, Q.textureType, i), this.checkError();
    }
    attachFramebuffer(A, g, E) {
      let Q = this.gl;
      Q.bindTexture(Q.TEXTURE_2D, A), Q.bindFramebuffer(Q.FRAMEBUFFER, this.framebuffer), Q.framebufferTexture2D(Q.FRAMEBUFFER, Q.COLOR_ATTACHMENT0, Q.TEXTURE_2D, A, 0), this.checkError(), Q.viewport(0, 0, g, E), Q.scissor(0, 0, g, E);
    }
    readTexture(A, g, E, Q, R, C) {
      let i = this.gl;
      C || (C = 1), this.frameBufferBound || this.attachFramebuffer(A, g, E);
      let U = this.getEncoder(R, C), M = U.allocate(g * E);
      return i.bindTexture(i.TEXTURE_2D, A), i.framebufferTexture2D(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, A, 0), i.readPixels(0, 0, g, E, i.RGBA, U.textureType, M), this.checkError(), U.decode(M, Q);
    }
    isFramebufferReady() {
      return !0;
    }
    getActiveTexture() {
      let A = this.gl;
      return `TEXTURE${A.getParameter(this.gl.ACTIVE_TEXTURE) - A.TEXTURE0}`;
    }
    getTextureBinding() {
      return this.gl.getParameter(this.gl.TEXTURE_BINDING_2D);
    }
    getFramebufferBinding() {
      return this.gl.getParameter(this.gl.FRAMEBUFFER_BINDING);
    }
    setVertexAttributes(A, g) {
      let E = this.gl;
      E.vertexAttribPointer(A, 3, E.FLOAT, !1, 20, 0), E.enableVertexAttribArray(A), g !== -1 && (E.vertexAttribPointer(g, 2, E.FLOAT, !1, 20, 12), E.enableVertexAttribArray(g)), this.checkError();
    }
    createProgram(A, g) {
      let E = this.gl, Q = E.createProgram();
      return E.attachShader(Q, A), E.attachShader(Q, g), E.linkProgram(Q), Q;
    }
    compileShader(A, g) {
      let E = this.gl, Q = E.createShader(g);
      if (!Q) throw new Error(`createShader() returned null with type ${g}`);
      if (E.shaderSource(Q, A), E.compileShader(Q), E.getShaderParameter(Q, E.COMPILE_STATUS) === !1) throw new Error(`Failed to compile shader: ${E.getShaderInfoLog(Q)}
Shader source:
${A}`);
      return Q;
    }
    deleteShader(A) {
      this.gl.deleteShader(A);
    }
    bindTextureToUniform(A, g, E) {
      let Q = this.gl;
      Q.activeTexture(Q.TEXTURE0 + g), this.checkError(), Q.bindTexture(Q.TEXTURE_2D, A), this.checkError(), Q.uniform1i(E, g), this.checkError();
    }
    draw() {
      this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4), this.checkError();
    }
    checkError() {
      if (z.debug) {
        let A = this.gl, g = A.getError(), E = "";
        switch (g) {
          case A.NO_ERROR:
            return;
          case A.INVALID_ENUM:
            E = "INVALID_ENUM";
            break;
          case A.INVALID_VALUE:
            E = "INVALID_VALUE";
            break;
          case A.INVALID_OPERATION:
            E = "INVALID_OPERATION";
            break;
          case A.INVALID_FRAMEBUFFER_OPERATION:
            E = "INVALID_FRAMEBUFFER_OPERATION";
            break;
          case A.OUT_OF_MEMORY:
            E = "OUT_OF_MEMORY";
            break;
          case A.CONTEXT_LOST_WEBGL:
            E = "CONTEXT_LOST_WEBGL";
            break;
          default:
            E = `Unknown WebGL Error: ${g.toString(16)}`;
        }
        throw new Error(E);
      }
    }
    deleteTexture(A) {
      this.gl.deleteTexture(A);
    }
    deleteProgram(A) {
      this.gl.deleteProgram(A);
    }
    getEncoder(A, g, E = 0) {
      if (this.version === 2) return new Pn(this.gl, g);
      switch (A) {
        case "float":
          return E === 1 || this.isRenderFloat32Supported ? new Br(this.gl, g) : new Br(this.gl, g, this.textureHalfFloatExtension.HALF_FLOAT_OES);
        case "int":
          throw new Error("not implemented");
        case "byte":
          return new En(this.gl, g);
        default:
          throw new Error(`Invalid dataType: ${A}`);
      }
    }
    clearActiveTextures() {
      let A = this.gl;
      for (let g = 0; g < this.maxTextureImageUnits; ++g) A.activeTexture(A.TEXTURE0 + g), A.bindTexture(A.TEXTURE_2D, null);
    }
    dispose() {
      if (this.disposed) return;
      let A = this.gl;
      A.bindFramebuffer(A.FRAMEBUFFER, null), A.deleteFramebuffer(this.framebuffer), A.bindBuffer(A.ARRAY_BUFFER, null), A.deleteBuffer(this.vertexbuffer), A.bindBuffer(A.ELEMENT_ARRAY_BUFFER, null), A.finish(), this.disposed = !0;
    }
    createDefaultGeometry() {
      return new Float32Array([-1, 1, 0, 0, 1, -1, -1, 0, 0, 0, 1, 1, 0, 1, 1, 1, -1, 0, 1, 0]);
    }
    createVertexbuffer() {
      let A = this.gl, g = A.createBuffer();
      if (!g) throw new Error("createBuffer() returned null");
      let E = this.createDefaultGeometry();
      return A.bindBuffer(A.ARRAY_BUFFER, g), A.bufferData(A.ARRAY_BUFFER, E, A.STATIC_DRAW), this.checkError(), g;
    }
    createFramebuffer() {
      let A = this.gl.createFramebuffer();
      if (!A) throw new Error("createFramebuffer returned null");
      return A;
    }
    queryVitalParameters() {
      let A = this.gl;
      if (this.isFloatTextureAttachableToFrameBuffer = this.checkFloatTextureAttachableToFrameBuffer(), this.isRenderFloat32Supported = this.checkRenderFloat32(), this.isFloat32DownloadSupported = this.checkFloat32Download(), this.version === 1 && !this.textureHalfFloatExtension && !this.isRenderFloat32Supported) throw new Error("both float32 and float16 TextureType are not supported");
      this.isBlendSupported = !this.isRenderFloat32Supported || this.checkFloat32Blend(), this.maxTextureSize = A.getParameter(A.MAX_TEXTURE_SIZE), this.maxTextureImageUnits = A.getParameter(A.MAX_TEXTURE_IMAGE_UNITS), this.version;
    }
    getExtensions() {
      this.version === 2 ? (this.colorBufferFloatExtension = this.gl.getExtension("EXT_color_buffer_float"), this.disjointTimerQueryWebgl2Extension = this.gl.getExtension("EXT_disjoint_timer_query_webgl2")) : (this.textureFloatExtension = this.gl.getExtension("OES_texture_float"), this.textureHalfFloatExtension = this.gl.getExtension("OES_texture_half_float"));
    }
    checkFloatTextureAttachableToFrameBuffer() {
      let A = this.gl, g = A.createTexture();
      A.bindTexture(A.TEXTURE_2D, g);
      let E = this.version === 2 ? A.RGBA32F : A.RGBA;
      A.texImage2D(A.TEXTURE_2D, 0, E, 1, 1, 0, A.RGBA, A.FLOAT, null);
      let Q = A.createFramebuffer();
      A.bindFramebuffer(A.FRAMEBUFFER, Q), A.framebufferTexture2D(A.FRAMEBUFFER, A.COLOR_ATTACHMENT0, A.TEXTURE_2D, g, 0);
      let R = A.checkFramebufferStatus(A.FRAMEBUFFER) === A.FRAMEBUFFER_COMPLETE;
      return A.bindTexture(A.TEXTURE_2D, null), A.bindFramebuffer(A.FRAMEBUFFER, null), A.deleteTexture(g), A.deleteFramebuffer(Q), R;
    }
    checkRenderFloat32() {
      if (this.version === 2) {
        if (!this.colorBufferFloatExtension) return !1;
      } else if (!this.textureFloatExtension) return !1;
      return this.isFloatTextureAttachableToFrameBuffer;
    }
    checkFloat32Download() {
      if (this.version === 2) {
        if (!this.colorBufferFloatExtension) return !1;
      } else if (!this.textureFloatExtension || !this.gl.getExtension("WEBGL_color_buffer_float")) return !1;
      return this.isFloatTextureAttachableToFrameBuffer;
    }
    checkFloat32Blend() {
      let A = this.gl, g, E, Q, R, C;
      try {
        g = A.createTexture(), E = A.createFramebuffer(), A.bindTexture(A.TEXTURE_2D, g);
        let i = this.version === 2 ? A.RGBA32F : A.RGBA;
        return A.texImage2D(A.TEXTURE_2D, 0, i, 1, 1, 0, A.RGBA, A.FLOAT, null), A.bindFramebuffer(A.FRAMEBUFFER, E), A.framebufferTexture2D(A.FRAMEBUFFER, A.COLOR_ATTACHMENT0, A.TEXTURE_2D, g, 0), A.enable(A.BLEND), Q = A.createShader(A.VERTEX_SHADER), !Q || (A.shaderSource(Q, "void main(){}"), A.compileShader(Q), R = A.createShader(A.FRAGMENT_SHADER), !R) || (A.shaderSource(R, "precision highp float;void main(){gl_FragColor=vec4(0.5);}"), A.compileShader(R), C = A.createProgram(), !C) ? !1 : (A.attachShader(C, Q), A.attachShader(C, R), A.linkProgram(C), A.useProgram(C), A.drawArrays(A.POINTS, 0, 1), A.getError() === A.NO_ERROR);
      } finally {
        A.disable(A.BLEND), C && A.deleteProgram(C), Q && A.deleteShader(Q), R && A.deleteShader(R), E && (A.bindFramebuffer(A.FRAMEBUFFER, null), A.deleteFramebuffer(E)), g && (A.bindTexture(A.TEXTURE_2D, null), A.deleteTexture(g));
      }
    }
    beginTimer() {
      if (this.version === 2 && this.disjointTimerQueryWebgl2Extension) {
        let A = this.gl, g = this.disjointTimerQueryWebgl2Extension, E = A.createQuery();
        return A.beginQuery(g.TIME_ELAPSED_EXT, E), E;
      } else throw new Error("WebGL1 profiling currently not supported.");
    }
    endTimer() {
      if (this.version === 2 && this.disjointTimerQueryWebgl2Extension) {
        let A = this.gl, g = this.disjointTimerQueryWebgl2Extension;
        A.endQuery(g.TIME_ELAPSED_EXT);
        return;
      } else throw new Error("WebGL1 profiling currently not supported");
    }
    isTimerResultAvailable(A) {
      let g = !1, E = !1;
      if (this.version === 2 && this.disjointTimerQueryWebgl2Extension) {
        let Q = this.gl, R = this.disjointTimerQueryWebgl2Extension;
        g = Q.getQueryParameter(A, Q.QUERY_RESULT_AVAILABLE), E = Q.getParameter(R.GPU_DISJOINT_EXT);
      } else throw new Error("WebGL1 profiling currently not supported");
      return g && !E;
    }
    getTimerResult(A) {
      let g = 0;
      if (this.version === 2) {
        let E = this.gl;
        g = E.getQueryParameter(A, E.QUERY_RESULT), E.deleteQuery(A);
      } else throw new Error("WebGL1 profiling currently not supported");
      return g / 1e6;
    }
    async waitForQueryAndGetTime(A) {
      return await li(() => this.isTimerResultAvailable(A)), this.getTimerResult(A);
    }
    async createAndWaitForFence() {
      let A = this.createFence(this.gl);
      return this.pollFence(A);
    }
    createFence(A) {
      let g, E = A, Q = E.fenceSync(E.SYNC_GPU_COMMANDS_COMPLETE, 0);
      return A.flush(), Q === null ? g = () => !0 : g = () => {
        let R = E.clientWaitSync(Q, 0, 0);
        return R === E.ALREADY_SIGNALED || R === E.CONDITION_SATISFIED;
      }, { query: Q, isFencePassed: g };
    }
    async pollFence(A) {
      return new Promise((g) => {
        this.addItemToPoll(() => A.isFencePassed(), () => g());
      });
    }
    pollItems() {
      let A = bg(this.itemsToPoll.map((g) => g.isDoneFn));
      for (let g = 0; g <= A; ++g) {
        let { resolveFn: E } = this.itemsToPoll[g];
        E();
      }
      this.itemsToPoll = this.itemsToPoll.slice(A + 1);
    }
    async addItemToPoll(A, g) {
      this.itemsToPoll.push({ isDoneFn: A, resolveFn: g }), !(this.itemsToPoll.length > 1) && await li(() => (this.pollItems(), this.itemsToPoll.length === 0));
    }
  };
});
function Gi(A) {
  let g;
  if ((!A || A === "webgl2") && "webgl2" in mr ? g = mr.webgl2 : (!A || A === "webgl") && "webgl" in mr && (g = mr.webgl), !g) try {
    let Q = yg();
    g = vp(Q, A);
  } catch {
    let Q = gg();
    g = vp(Q, A);
  }
  A = A || g.version === 1 ? "webgl" : "webgl2";
  let E = g.gl;
  return mr[A] = g, E.isContextLost() ? (delete mr[A], Gi(A)) : (E.disable(E.DEPTH_TEST), E.disable(E.STENCIL_TEST), E.disable(E.BLEND), E.disable(E.DITHER), E.disable(E.POLYGON_OFFSET_FILL), E.disable(E.SAMPLE_COVERAGE), E.enable(E.SCISSOR_TEST), E.enable(E.CULL_FACE), E.cullFace(E.BACK), g);
}
function vp(A, g) {
  let E = { alpha: !1, depth: !1, antialias: !1, stencil: !1, preserveDrawingBuffer: !1, premultipliedAlpha: !1, failIfMajorPerformanceCaveat: !1 }, Q, R = E;
  if ((!g || g === "webgl2") && (Q = A.getContext("webgl2", R), Q)) try {
    return new Mr(Q, 2);
  } catch (C) {
    tt.warning("GlContextFactory", `failed to create WebGLContext using contextId 'webgl2'. Error: ${C}`);
  }
  if ((!g || g === "webgl") && (Q = A.getContext("webgl", R) || A.getContext("experimental-webgl", R), Q)) try {
    return new Mr(Q, 1);
  } catch (C) {
    tt.warning("GlContextFactory", `failed to create WebGLContext using contextId 'webgl' or 'experimental-webgl'. Error: ${C}`);
  }
  throw new Error("WebGL is not supported");
}
function gg() {
  if (typeof document > "u") throw new TypeError("failed to create canvas: document is not supported");
  let A = document.createElement("canvas");
  return A.width = 1, A.height = 1, A;
}
function yg() {
  if (typeof OffscreenCanvas > "u") throw new TypeError("failed to create offscreen canvas: OffscreenCanvas is not supported");
  return new OffscreenCanvas(1, 1);
}
var mr, Ip = O(() => {
  Ut(), wp(), mr = {};
}), Yn, _p = O(() => {
  Yt(), Ut(), Tp(), Ip(), Yn = class {
    get contextId() {
      return z.webgl.contextId;
    }
    set contextId(A) {
      z.webgl.contextId = A;
    }
    get matmulMaxBatchSize() {
      return z.webgl.matmulMaxBatchSize;
    }
    set matmulMaxBatchSize(A) {
      z.webgl.matmulMaxBatchSize = A;
    }
    get textureCacheMode() {
      return z.webgl.textureCacheMode;
    }
    set textureCacheMode(A) {
      z.webgl.textureCacheMode = A;
    }
    get pack() {
      return z.webgl.pack;
    }
    set pack(A) {
      z.webgl.pack = A;
    }
    get async() {
      return z.webgl.async;
    }
    set async(A) {
      z.webgl.async = A;
    }
    initialize() {
      try {
        return this.glContext = Gi(this.contextId), typeof this.matmulMaxBatchSize != "number" && (this.matmulMaxBatchSize = 16), typeof this.textureCacheMode != "string" && (this.textureCacheMode = "full"), typeof this.pack != "boolean" && (this.pack = !1), typeof this.async != "boolean" && (this.async = !1), tt.setWithEnv(z), z.webgl.context || Object.defineProperty(z.webgl, "context", { value: this.glContext.gl }), tt.verbose("WebGLBackend", `Created WebGLContext: ${typeof this.glContext} with matmulMaxBatchSize: ${this.matmulMaxBatchSize}; textureCacheMode: ${this.textureCacheMode}; pack: ${this.pack}; async: ${this.async}.`), !0;
      } catch (A) {
        return tt.warning("WebGLBackend", `Unable to initialize WebGLBackend. ${A}`), !1;
      }
    }
    createSessionHandler(A) {
      return new Jn(this, A);
    }
    dispose() {
      this.glContext.dispose();
    }
  };
});
async function Mi(A) {
  if (A) {
    let g = typeof A == "string" ? [A] : A;
    for (let E of g) {
      let Q = Op.get(E);
      if (Q) return Q;
      let R = await Tg(E);
      if (R) return R;
    }
  } else return Mi(["webgl"]);
  throw new Error("no available backend to use");
}
async function Tg(A) {
  let g = xg;
  if (typeof g[A] < "u" && wg(g[A])) {
    let E = g[A], Q = E.initialize();
    if (typeof Q == "object" && "then" in Q && (Q = await Q), Q) return Op.set(A, E), E;
  }
}
function wg(A) {
  let g = A;
  return "initialize" in g && typeof g.initialize == "function" && "createSessionHandler" in g && typeof g.createSessionHandler == "function" && "dispose" in g && typeof g.dispose == "function";
}
var Op, xg, Sp = O(() => {
  _p(), Op = /* @__PURE__ */ new Map(), xg = { webgl: new Yn() };
}), Ui, Zn, Ap = O(() => {
  Ut(), Ui = class {
    constructor(A, g) {
      this.op = A, this.node = g;
    }
  }, Zn = class {
    constructor(A, g, E) {
      this.graph = A, this.profiler = E, this.initialize(g);
    }
    initialize(A) {
      this.profiler.event("session", "ExecutionPlan.initialize", () => {
        let g = this.graph.getNodes();
        if (g.length !== A.length) throw new Error("The size of nodes and OPs do not match.");
        this._ops = A.map((E, Q) => new Ui(E, g[Q])), this.reset(), this._starter = [], this._ops.forEach((E, Q) => {
          let R = !0;
          for (let C of E.node.inputs) if (!this._values[C] && this.graph.getInputIndices().indexOf(C) === -1) {
            R = !1;
            break;
          }
          R && this._starter.push(Q);
        });
      });
    }
    reset() {
      this._values = this.graph.getValues().map((A) => A.tensor);
    }
    async execute(A, g) {
      return this.profiler.event("session", "ExecutionPlan.execute", async () => {
        this.reset();
        let E = A.createInferenceHandler(), Q = this.graph.getInputIndices();
        if (g.length !== Q.length) throw new Error(`number of input tensors don't match the number of inputs to the model: actual: ${g.length} expected: ${Q.length}`);
        g.forEach((I, o) => {
          let N = Q[o];
          this._values[N] = I;
        });
        let R = this._starter.slice(0), C = this.graph.getValues(), i = this.graph.getNodes(), U = 0;
        for (; U < R.length; ) {
          let I = R[U++], o = this._ops[I], N = o.node.inputs.map((L) => this._values[L]);
          if (N.indexOf(void 0) !== -1) throw new Error(`unresolved input detected: op: ${o.node}`);
          let y = N;
          tt.verbose("ExecPlan", `Running op:${o.node.name} (${y.map((L, b) => `'${o.node.inputs[b]}': ${L.type}[${L.dims.join(",")}]`).join(", ")})`);
          let S = await this.profiler.event("node", o.node.name, async () => o.op.impl(E, y, o.op.context));
          if (S.length !== o.node.outputs.length) throw new Error("the size of output does not match model definition.");
          S.forEach((L, b) => {
            let P = o.node.outputs[b];
            if (this._values[P]) throw new Error(`output [${P}] already has value: op:${o.node.name}`);
            this._values[P] = L;
          });
          let K = /* @__PURE__ */ new Set();
          S.forEach((L, b) => {
            let P = o.node.outputs[b];
            for (let a of C[P].to) {
              let x = i[a], p = !0;
              for (let l of x.inputs) if (!this._values[l]) {
                p = !1;
                break;
              }
              p && K.add(a);
            }
          }), R.push(...K);
        }
        let M = [];
        for (let I = 0; I < this.graph.getOutputIndices().length; I++) {
          let o = this.graph.getOutputIndices()[I], N = this._values[o];
          if (N === void 0) throw new Error(`required output [${o}] does not have value`);
          o === 0 ? await N.getData() : N.data, M.push(N);
        }
        return tt.verbose("ExecPlan", "disposing of inferenceHandler"), E.dispose(), M;
      });
    }
  };
}), q, Xt, Ur, Pp = O(() => {
  Pr(), q = rr(sr()), We(), Y(), Xt = F.experimental.fbs, Ur = class xA {
    constructor(g) {
      if (this._attributes = /* @__PURE__ */ new Map(), g != null) {
        for (let E of g) E instanceof q.onnx.AttributeProto ? this._attributes.set(E.name, [xA.getValue(E), xA.getType(E)]) : E instanceof Xt.Attribute && this._attributes.set(E.name(), [xA.getValue(E), xA.getType(E)]);
        if (this._attributes.size < g.length) throw new Error("duplicated attribute names");
      }
    }
    set(g, E, Q) {
      this._attributes.set(g, [Q, E]);
    }
    delete(g) {
      this._attributes.delete(g);
    }
    getFloat(g, E) {
      return this.get(g, "float", E);
    }
    getInt(g, E) {
      return this.get(g, "int", E);
    }
    getString(g, E) {
      return this.get(g, "string", E);
    }
    getTensor(g, E) {
      return this.get(g, "tensor", E);
    }
    getFloats(g, E) {
      return this.get(g, "floats", E);
    }
    getInts(g, E) {
      return this.get(g, "ints", E);
    }
    getStrings(g, E) {
      return this.get(g, "strings", E);
    }
    getTensors(g, E) {
      return this.get(g, "tensors", E);
    }
    get(g, E, Q) {
      let R = this._attributes.get(g);
      if (R === void 0) {
        if (Q !== void 0) return Q;
        throw new Error(`required attribute not found: ${g}`);
      }
      if (R[1] !== E) throw new Error(`type mismatch: expected ${E} but got ${R[1]}`);
      return R[0];
    }
    static getType(g) {
      let E = g instanceof q.onnx.AttributeProto ? g.type : g.type();
      switch (E) {
        case q.onnx.AttributeProto.AttributeType.FLOAT:
          return "float";
        case q.onnx.AttributeProto.AttributeType.INT:
          return "int";
        case q.onnx.AttributeProto.AttributeType.STRING:
          return "string";
        case q.onnx.AttributeProto.AttributeType.TENSOR:
          return "tensor";
        case q.onnx.AttributeProto.AttributeType.FLOATS:
          return "floats";
        case q.onnx.AttributeProto.AttributeType.INTS:
          return "ints";
        case q.onnx.AttributeProto.AttributeType.STRINGS:
          return "strings";
        case q.onnx.AttributeProto.AttributeType.TENSORS:
          return "tensors";
        default:
          throw new Error(`attribute type is not supported yet: ${q.onnx.AttributeProto.AttributeType[E]}`);
      }
    }
    static getValue(g) {
      let E = g instanceof q.onnx.AttributeProto ? g.type : g.type();
      if (E === q.onnx.AttributeProto.AttributeType.GRAPH || E === q.onnx.AttributeProto.AttributeType.GRAPHS) throw new Error("graph attribute is not supported yet");
      let Q = this.getValueNoCheck(g);
      if (E === q.onnx.AttributeProto.AttributeType.INT && Rt.isLong(Q)) return Rt.longToNumber(Q);
      if (E === q.onnx.AttributeProto.AttributeType.INTS) {
        let R = Q, C = new Array(R.length);
        for (let i = 0; i < R.length; i++) {
          let U = R[i];
          C[i] = Rt.longToNumber(U);
        }
        return C;
      }
      if (E === q.onnx.AttributeProto.AttributeType.TENSOR) return g instanceof q.onnx.AttributeProto ? bt.fromProto(Q) : bt.fromOrtTensor(Q);
      if (E === q.onnx.AttributeProto.AttributeType.TENSORS) {
        if (g instanceof q.onnx.AttributeProto) return Q.map((R) => bt.fromProto(R));
        if (g instanceof Xt.Attribute) return Q.map((R) => bt.fromOrtTensor(R));
      }
      return E === q.onnx.AttributeProto.AttributeType.STRING && g instanceof q.onnx.AttributeProto ? kr(Q) : E === q.onnx.AttributeProto.AttributeType.STRINGS && g instanceof q.onnx.AttributeProto ? Q.map(kr) : Q;
    }
    static getValueNoCheck(g) {
      return g instanceof q.onnx.AttributeProto ? this.getValueNoCheckFromOnnxFormat(g) : this.getValueNoCheckFromOrtFormat(g);
    }
    static getValueNoCheckFromOnnxFormat(g) {
      switch (g.type) {
        case q.onnx.AttributeProto.AttributeType.FLOAT:
          return g.f;
        case q.onnx.AttributeProto.AttributeType.INT:
          return g.i;
        case q.onnx.AttributeProto.AttributeType.STRING:
          return g.s;
        case q.onnx.AttributeProto.AttributeType.TENSOR:
          return g.t;
        case q.onnx.AttributeProto.AttributeType.GRAPH:
          return g.g;
        case q.onnx.AttributeProto.AttributeType.FLOATS:
          return g.floats;
        case q.onnx.AttributeProto.AttributeType.INTS:
          return g.ints;
        case q.onnx.AttributeProto.AttributeType.STRINGS:
          return g.strings;
        case q.onnx.AttributeProto.AttributeType.TENSORS:
          return g.tensors;
        case q.onnx.AttributeProto.AttributeType.GRAPHS:
          return g.graphs;
        default:
          throw new Error(`unsupported attribute type: ${q.onnx.AttributeProto.AttributeType[g.type]}`);
      }
    }
    static getValueNoCheckFromOrtFormat(g) {
      switch (g.type()) {
        case Xt.AttributeType.FLOAT:
          return g.f();
        case Xt.AttributeType.INT:
          return g.i();
        case Xt.AttributeType.STRING:
          return g.s();
        case Xt.AttributeType.TENSOR:
          return g.t();
        case Xt.AttributeType.GRAPH:
          return g.g();
        case Xt.AttributeType.FLOATS:
          return g.floatsArray();
        case Xt.AttributeType.INTS: {
          let E = [];
          for (let Q = 0; Q < g.intsLength(); Q++) E.push(g.ints(Q));
          return E;
        }
        case Xt.AttributeType.STRINGS: {
          let E = [];
          for (let Q = 0; Q < g.stringsLength(); Q++) E.push(g.strings(Q));
          return E;
        }
        case Xt.AttributeType.TENSORS: {
          let E = [];
          for (let Q = 0; Q < g.tensorsLength(); Q++) E.push(g.tensors(Q));
          return E;
        }
        default:
          throw new Error(`unsupported attribute type: ${Xt.AttributeType[g.type()]}`);
      }
    }
  };
}), zi, Qn, Wi, me, to, Vi, Ep = O(() => {
  Pp(), Pr(), zi = rr(sr()), We(), Y(), Qn = F.experimental.fbs, Wi = { from: (A, g) => new Vi(A, g) }, me = class {
    constructor(A) {
      this._from = void 0, this._to = [], this.tensor = void 0, this.type = void 0, A && (this.type = At.tensorValueTypeFromProto(A.type.tensorType));
    }
    get from() {
      return this._from;
    }
    get to() {
      return this._to;
    }
  }, to = class {
    constructor(A, g) {
      A instanceof zi.onnx.NodeProto ? (this.name = A.name, this.opType = A.opType, this.attributes = new Ur(A.attribute)) : A instanceof Qn.Node && (this.name = g ?? A.name(), this.opType = A.opType(), this.attributes = new Ur(At.tensorAttributesFromORTFormat(A))), this.inputs = [], this.outputs = [], this.executeNode = !0;
    }
  }, Vi = class {
    constructor(A, g) {
      if (!A) throw new TypeError("graph is empty");
      this.buildGraph(A), this.transformGraph(g), this.checkIsAcyclic();
    }
    getInputIndices() {
      return this._allInputIndices;
    }
    getInputNames() {
      return this._allInputNames;
    }
    getOutputIndices() {
      return this._allOutputIndices;
    }
    getOutputNames() {
      return this._allOutputNames;
    }
    getValues() {
      return this._allData;
    }
    getNodes() {
      return this._nodes;
    }
    buildGraph(A) {
      if (A instanceof zi.onnx.GraphProto) this.buildGraphFromOnnxFormat(A);
      else if (A instanceof Qn.Graph) this.buildGraphFromOrtFormat(A);
      else throw new TypeError("Graph type is not supported.");
    }
    buildGraphFromOnnxFormat(A) {
      let g = /* @__PURE__ */ new Map();
      this._allData = [], this._allInputIndices = [], this._allInputNames = [], this._allOutputIndices = [], this._allOutputNames = [], this._nodes = [];
      let E = /* @__PURE__ */ new Map();
      if (!A.input) throw new Error("missing information in graph: input");
      let Q = [];
      for (let R of A.input) {
        if (g.has(R.name)) throw new Error(`duplicated input name: ${R.name}`);
        let C = this._allData.push(new me(R)) - 1;
        g.set(R.name, C), Q.push(R.name);
      }
      if (!A.initializer) throw new Error("missing information in graph: initializer");
      for (let R of A.initializer) {
        let C = g.get(R.name);
        if (C === void 0) {
          let i = new me();
          i.type = { shape: { dims: At.tensorDimsFromProto(R.dims) }, tensorType: At.tensorDataTypeFromProto(R.dataType) }, C = this._allData.push(i) - 1, g.set(R.name, C);
        }
        this._allData[C]._from = -1, this._allData[C].tensor = bt.fromProto(R);
      }
      for (let R = 0; R < this._allData.length; R++) this._allData[R].tensor || (this._allInputIndices.push(R), this._allInputNames.push(Q[R]));
      if (!A.output) throw new Error("missing information in graph: output");
      for (let R of A.output) {
        if (g.has(R.name)) throw new Error(`duplicated output name: ${R.name}`);
        let C = this._allData.push(new me(R)) - 1;
        g.set(R.name, C), this._allOutputIndices.push(C), this._allOutputNames.push(R.name);
      }
      if (!A.node) throw new Error("missing information in graph: node");
      for (let R of A.node) {
        if (!R.name) for (let i = 0; ; i++) {
          let U = `unnamed_${R.opType}_${i}`;
          if (!E.has(U)) {
            R.name = U;
            break;
          }
        }
        if (E.has(R.name)) throw new Error(`duplicated node name: ${R.name}`);
        let C = this._nodes.push(new to(R)) - 1;
        E.set(R.name, C);
      }
      for (let R = 0; R < this._nodes.length; R++) {
        let C = this._nodes[R], i = A.node[R];
        if (!i.output) throw new Error(`missing output for node: ${i.name}`);
        for (let U of i.output) {
          let M = g.get(U);
          if (typeof M > "u" && (M = this._allData.push(new me()) - 1, g.set(U, M)), C.outputs.push(M), this._allData[M]._from !== void 0) throw new Error(`multiple nodes output to one data value: ${M}`);
          if (this._allData[M]._from = R, i.opType === "Constant") {
            if (!i.attribute || i.attribute.length !== 1 || !i.attribute[0].t) throw new Error("missing attributes or missing tensor value in attributes for this Constant operator");
            if (!i.output || i.output.length !== 1) throw new Error("missing output or incorrect number of outputs for this Constant operator");
            C.outputs.pop(), C.executeNode = !1, this._allData[M]._from = -1, this._allData[M].tensor = bt.fromProto(i.attribute[0].t);
          }
        }
      }
      for (let R = 0; R < this._nodes.length; R++) {
        let C = this._nodes[R], i = A.node[R];
        if (!i.input) throw new Error(`missing input for node: ${i.name}`);
        for (let U of i.input) {
          let M = g.get(U);
          if (typeof M > "u") {
            if (U === "" && (i.input.length === 3 || i.input.length === 4) && i.opType === "Resize") continue;
            throw new Error(`unrecognized input '${U}' for node: ${i.name}`);
          }
          C.inputs.push(M), this._allData[M]._to.push(R);
        }
      }
      return !0;
    }
    buildGraphFromOrtFormat(A) {
      let g = /* @__PURE__ */ new Map();
      this._allData = [], this._allInputIndices = [], this._allInputNames = [], this._allOutputIndices = [], this._allOutputNames = [], this._nodes = [];
      let E = /* @__PURE__ */ new Map(), Q = [];
      for (let R = 0; R < A.inputsLength(); R++) {
        let C = A.inputs(R);
        if (g.has(C)) throw new Error(`duplicated input name: ${C}`);
        for (let i = 0; i < A.nodeArgsLength(); i++) if (A.nodeArgs(i)?.name() === C) {
          let U = new me();
          if (A.nodeArgs(i)?.type()?.valueType() !== Qn.TypeInfoValue.tensor_type) throw new Error("Unexpected value type for the nodeArg.");
          let M = A.nodeArgs(i).type().value(new Qn.TensorTypeAndShape()), I = At.tensorDataTypeFromProto(M.elemType()), o = M.shape(), N = [];
          for (let S = 0; S < o.dimLength(); S++) N.push(Rt.longToNumber(o.dim(S).value().dimValue()));
          U.type = { shape: { dims: N }, tensorType: I };
          let y = this._allData.push(U) - 1;
          g.set(C, y), Q.push(C);
        }
      }
      for (let R = 0; R < A.initializersLength(); R++) {
        let C = A.initializers(R), i = g.get(C.name());
        if (i === void 0) {
          let U = new me(), M = At.tensorDimsFromORTFormat(C), I = At.tensorDataTypeFromProto(C.dataType());
          U.type = { shape: { dims: M }, tensorType: I }, i = this._allData.push(U) - 1, g.set(C.name(), i);
        }
        this._allData[i]._from = -1, this._allData[i].tensor = bt.fromOrtTensor(C);
      }
      for (let R = 0; R < this._allData.length; R++) this._allData[R].tensor || (this._allInputIndices.push(R), this._allInputNames.push(Q[R]));
      for (let R = 0; R < A.outputsLength(); R++) {
        let C = A.outputs(R);
        if (g.has(C)) throw new Error(`duplicated output name: ${C}`);
        let i = this._allData.push(new me()) - 1;
        g.set(C, i), this._allOutputIndices.push(i), this._allOutputNames.push(C);
      }
      if (!A.nodes) throw new Error("missing information in graph: node");
      for (let R = 0; R < A.nodesLength(); R++) {
        let C = A.nodes(R), i = C.name();
        if (!i) for (let M = 0; i = `unnamed_${C.opType()}_${M}`, !!E.has(i); M++) ;
        if (E.has(i)) throw new Error(`duplicated node name: ${i}`);
        let U = this._nodes.push(new to(C, i)) - 1;
        E.set(i, U);
      }
      for (let R = 0; R < this._nodes.length; R++) {
        let C = this._nodes[R], i = A.nodes(R);
        if (i == null) throw new Error(`No node exists at index ${R}`);
        if (i?.outputsLength() === 0) throw new Error(`missing output for node: ${i.name}`);
        for (let U = 0; U < i?.outputsLength(); U++) {
          let M = i?.outputs(U), I = g.get(M);
          if (typeof I > "u" && (I = this._allData.push(new me()) - 1, g.set(M, I)), C.outputs.push(I), this._allData[I]._from !== void 0) throw new Error(`multiple nodes output to one data value: ${I}`);
          if (this._allData[I]._from = R, i.opType() === "Constant") {
            if (i.attributesLength() !== 1 || !i.attributes(0).t()) throw new Error("missing attributes or missing tensor value in attributes for this Constant operator");
            if (i.outputsLength() !== 1) throw new Error("missing output or incorrect number of outputs for this Constant operator");
            C.outputs.pop(), C.executeNode = !1, this._allData[I]._from = -1, this._allData[I].tensor = bt.fromOrtTensor(i.attributes(0).t());
          }
        }
      }
      for (let R = 0; R < this._nodes.length; R++) {
        let C = this._nodes[R], i = A.nodes(R);
        if (i.inputsLength() === 0) throw new Error(`missing input for node: ${i.name}`);
        for (let U = 0; U < i.inputsLength(); U++) {
          let M = i.inputs(U), I = g.get(M);
          if (typeof I > "u") throw new Error(`unrecognized input '${M}' for node: ${i.name()}`);
          C.inputs.push(I), this._allData[I]._to.push(R);
        }
      }
    }
    checkIsAcyclic() {
      let A = /* @__PURE__ */ new Set();
      this._allInputIndices.forEach((Q) => {
        this._allData[Q]._to.forEach((R) => {
          A.add(R);
        });
      });
      let g = Array.from(A), E = new Array(this._nodes.length).fill("white");
      for (; g.length > 0; ) {
        let Q = g.pop();
        E[Q] === "gray" ? E[Q] = "black" : (g.push(Q), E[Q] = "gray", this._nodes[Q].outputs.forEach((R) => {
          let C = this._allData[R];
          if (typeof C.tensor < "u") throw new Error("node outputs should not be initialized");
          if (C._from !== Q) throw new Error("from property of the Value object doesn't match index of Node being processed");
          C._to.forEach((i) => {
            if (E[i] === "gray") throw new Error("model graph is cyclic");
            E[i] === "white" && g.push(i);
          });
        }));
      }
    }
    transformGraph(A) {
      this.removeAllIdentityNodes(), this.removeAllDropoutNodes(), this.fuseConvActivationNodes(), A && A.transformGraph(this), this.finalizeGraph();
    }
    finalizeGraph() {
      let A = 0, g = new Array(this._nodes.length, 0), E = 0;
      for (let Q = 0; Q < this._nodes.length; Q++) g[Q] = E, this._nodes[Q].executeNode ? (E !== Q && (this._nodes[E] = this._nodes[Q]), E++) : this._nodes[Q].outputs.forEach((R) => {
        this._allData[R]._from = -2;
      });
      this._nodes.splice(E, this._nodes.length - E);
      for (let Q = 0; Q < this._allData.length; Q++) {
        let R = this._allData[Q];
        R._from !== void 0 && R._from !== -1 && R._from !== -2 && (R._from = g[R._from]);
        for (let C = 0; C < R._to.length; C++) if (R._to[C] >= 0) R._to[C] = g[R._to[C]];
        else throw new Error("Trying to update a removed node");
      }
      A = 0;
      for (let Q = 0; Q < this._allData.length; Q++) {
        if (this._allData[Q].from === -2 && this._allOutputIndices.indexOf(Q + A) === -1) {
          A++, this._allData.splice(Q, 1), Q--;
          continue;
        }
        if (A > 0) {
          let R = -1;
          this._allData[Q].from !== void 0 && this._allData[Q].from !== -1 ? (R = this._nodes[this._allData[Q].from].outputs.indexOf(Q + A), R !== -1 && (this._nodes[this._allData[Q].from].outputs[R] = Q)) : (R = this._allInputIndices.indexOf(Q + A), R !== -1 && (this._allInputIndices[R] = Q)), this._allData[Q].to.forEach((C) => {
            R = this._nodes[C].inputs.indexOf(Q + A), R !== -1 && (this._nodes[C].inputs[R] = Q);
          }), this._allData[Q].to.length === 0 && (R = this._allOutputIndices.indexOf(Q + A), R !== -1 && (this._allOutputIndices[R] = Q));
        }
      }
    }
    deleteNode(A) {
      let g = this._nodes[A];
      if (g.outputs.length > 1) {
        for (let i = 1; i < g.outputs.length; i++) if (this._allData[g.outputs[i]].to.length > 0) throw new Error("Node deletion with more than one output connected to other nodes is not supported. ");
      }
      g.executeNode = !1;
      let E = g.inputs[0], Q = g.outputs[0], R = this._allData[Q].to;
      for (let i = 0; i < g.inputs.length; i++) {
        let U = this._allData[g.inputs[i]].to.indexOf(A);
        if (U === -1) throw new Error("The Value object doesn't have the current Node in it's 'to' property ");
        this._allData[g.inputs[i]].to.splice(U, 1);
      }
      this._allData[Q]._to = [];
      let C = this._allOutputIndices.indexOf(Q);
      if (C !== -1 && (this._allOutputIndices[C] = E), R && R.length > 0) for (let i of R) {
        let U = this._nodes[i].inputs.indexOf(Q);
        if (U === -1) throw new Error("The Node object doesn't have the output Value in it's 'inputs' property ");
        this._nodes[i].inputs[U] = E, this._allData[E].to.push(i);
      }
    }
    removeAllDropoutNodes() {
      let A = 0;
      for (let g of this._nodes) {
        if (g.opType === "Dropout") {
          if (g.inputs.length !== 1) throw new Error("Dropout nodes should only contain one input. ");
          if (g.outputs.length !== 1 && g.outputs.length !== 2) throw new Error("Dropout nodes should contain either 1 or 2 output(s)");
          if (g.outputs.length === 2 && this._allData[g.outputs[1]]._to.length !== 0) throw new Error("Dropout nodes's second output should not be referenced by other nodes");
          this.deleteNode(A);
        }
        A++;
      }
    }
    removeAllIdentityNodes() {
      let A = 0;
      for (let g of this._nodes) g.opType === "Identity" && this.deleteNode(A), A++;
    }
    isActivation(A) {
      switch (A.opType) {
        case "Relu":
        case "Sigmoid":
        case "Clip":
          return !0;
        default:
          return !1;
      }
    }
    fuseConvActivationNodes() {
      for (let A of this._nodes) if (A.opType === "Conv") {
        let g = this._allData[A.outputs[0]]._to;
        if (g.length === 1 && this.isActivation(this._nodes[g[0]])) {
          let E = this._nodes[g[0]];
          if (E.opType === "Clip") if (E.inputs.length === 1) try {
            A.attributes.set("activation_params", "floats", [E.attributes.getFloat("min"), E.attributes.getFloat("max")]);
          } catch {
            A.attributes.set("activation_params", "floats", [Ve, ze]);
          }
          else if (E.inputs.length >= 3 && this._allData[E.inputs[1]].tensor !== void 0 && this._allData[E.inputs[2]].tensor !== void 0) A.attributes.set("activation_params", "floats", [this._allData[E.inputs[1]].tensor.floatData[0], this._allData[E.inputs[2]].tensor.floatData[0]]);
          else continue;
          A.attributes.set("activation", "string", E.opType), this.deleteNode(g[0]);
        }
      }
    }
  };
}), Dp, vg, eo, Lp = O(() => {
  wn(), Ep(), Pr(), Dp = rr(sr()), Y(), vg = F.experimental.fbs, eo = class {
    constructor() {
    }
    load(A, g, E) {
      let Q;
      if (!E) try {
        this.loadFromOnnxFormat(A, g);
        return;
      } catch (R) {
        if (E !== void 0) throw R;
        Q = R;
      }
      try {
        this.loadFromOrtFormat(A, g);
      } catch (R) {
        throw E !== void 0 ? R : new Error(`Failed to load model as ONNX format: ${Q}
as ORT format: ${R}`);
      }
    }
    loadFromOnnxFormat(A, g) {
      let E = Dp.onnx.ModelProto.decode(A);
      if (Rt.longToNumber(E.irVersion) < 3) throw new Error("only support ONNX model with IR_VERSION>=3");
      this._opsets = E.opsetImport.map((Q) => ({ domain: Q.domain, version: Rt.longToNumber(Q.version) })), this._graph = Wi.from(E.graph, g);
    }
    loadFromOrtFormat(A, g) {
      let E = new w.ByteBuffer(A), Q = vg.InferenceSession.getRootAsInferenceSession(E).model();
      if (Rt.longToNumber(Q.irVersion()) < 3) throw new Error("only support ONNX model with IR_VERSION>=3");
      this._opsets = [];
      for (let R = 0; R < Q.opsetImportLength(); R++) {
        let C = Q.opsetImport(R);
        this._opsets.push({ domain: C?.domain(), version: Rt.longToNumber(C.version()) });
      }
      this._graph = Wi.from(Q.graph(), g);
    }
    get graph() {
      return this._graph;
    }
    get opsets() {
      return this._opsets;
    }
  };
}), ro, $p = O(() => {
  Sp(), Ap(), Ut(), Lp(), ro = class {
    constructor(A = {}) {
      this._initialized = !1, this.backendHint = A.backendHint, this.profiler = xn.create(A.profiler), this.context = { profiler: this.profiler, graphInputTypes: [], graphInputDims: [] };
    }
    get inputNames() {
      return this._model.graph.getInputNames();
    }
    get outputNames() {
      return this._model.graph.getOutputNames();
    }
    startProfiling() {
      this.profiler.start();
    }
    endProfiling() {
      this.profiler.stop();
    }
    async loadModel(A, g, E) {
      await this.profiler.event("session", "Session.loadModel", async () => {
        let Q = await Mi(this.backendHint);
        if (this.sessionHandler = Q.createSessionHandler(this.context), this._model = new eo(), typeof A == "string") {
          let R = A.endsWith(".ort");
          {
            let C = await (await fetch(A)).arrayBuffer();
            this.initialize(new Uint8Array(C), R);
          }
        } else if (ArrayBuffer.isView(A)) this.initialize(A);
        else {
          let R = new Uint8Array(A, g || 0, E || A.byteLength);
          this.initialize(R);
        }
      });
    }
    initialize(A, g) {
      if (this._initialized) throw new Error("already initialized");
      this.profiler.event("session", "Session.initialize", () => {
        let E = this.sessionHandler.transformGraph ? this.sessionHandler : void 0;
        this._model.load(A, E, g), this.sessionHandler.onGraphInitialized && this.sessionHandler.onGraphInitialized(this._model.graph), this.initializeOps(this._model.graph), this._executionPlan = new Zn(this._model.graph, this._ops, this.profiler);
      }), this._initialized = !0;
    }
    async run(A) {
      if (!this._initialized) throw new Error("session not initialized yet");
      return this.profiler.event("session", "Session.run", async () => {
        let g = this.normalizeAndValidateInputs(A), E = await this._executionPlan.execute(this.sessionHandler, g);
        return this.createOutput(E);
      });
    }
    normalizeAndValidateInputs(A) {
      let g = this._model.graph.getInputNames();
      if (Array.isArray(A)) {
        if (A.length !== g.length) throw new Error(`incorrect input array length: expected ${g.length} but got ${A.length}`);
      } else {
        if (A.size !== g.length) throw new Error(`incorrect input map size: expected ${g.length} but got ${A.size}`);
        let E = new Array(A.size), Q = 0;
        for (let R = 0; R < g.length; ++R) {
          let C = A.get(g[R]);
          if (!C) throw new Error(`missing input tensor for: '${name}'`);
          E[Q++] = C;
        }
        A = E;
      }
      if (!this.context.graphInputTypes || this.context.graphInputTypes.length === 0 || !this.context.graphInputDims || this.context.graphInputDims.length === 0) {
        let E = this._model.graph.getInputIndices(), Q = this._model.graph.getValues(), R = new Array(E.length);
        for (let C = 0; C < E.length; ++C) {
          let i = Q[E[C]];
          R[C] = i.type.shape.dims, this.context.graphInputTypes.push(i.type.tensorType), this.context.graphInputDims.push(A[C].dims);
        }
        this.validateInputTensorDims(R, A, !0);
      } else this.validateInputTensorDims(this.context.graphInputDims, A, !1);
      return this.validateInputTensorTypes(this.context.graphInputTypes, A), A;
    }
    validateInputTensorTypes(A, g) {
      for (let E = 0; E < g.length; E++) {
        let Q = A[E], R = g[E].type;
        if (Q !== R) throw new Error(`input tensor[${E}] check failed: expected type '${Q}' but got ${R}`);
      }
    }
    validateInputTensorDims(A, g, E) {
      for (let Q = 0; Q < g.length; Q++) {
        let R = A[Q], C = g[Q].dims;
        if (!this.compareTensorDims(R, C, E)) throw new Error(`input tensor[${Q}] check failed: expected shape '[${R.join(",")}]' but got [${C.join(",")}]`);
      }
    }
    compareTensorDims(A, g, E) {
      if (A.length !== g.length) return !1;
      for (let Q = 0; Q < A.length; ++Q) if (A[Q] !== g[Q] && (!E || A[Q] !== 0)) return !1;
      return !0;
    }
    createOutput(A) {
      let g = this._model.graph.getOutputNames();
      if (A.length !== g.length) throw new Error("expected number of outputs do not match number of generated outputs");
      let E = /* @__PURE__ */ new Map();
      for (let Q = 0; Q < g.length; ++Q) E.set(g[Q], A[Q]);
      return E;
    }
    initializeOps(A) {
      let g = A.getNodes();
      this._ops = new Array(g.length);
      for (let E = 0; E < g.length; E++) this._ops[E] = this.sessionHandler.resolve(g[E], this._model.opsets, A);
    }
  };
}), no, kp = O(() => {
  Yt(), We(), no = class {
    constructor(A) {
      this.session = A, this.inputNames = this.session.inputNames, this.outputNames = this.session.outputNames;
    }
    async dispose() {
    }
    async run(A, g, E) {
      let Q = /* @__PURE__ */ new Map();
      for (let i in A) if (Object.hasOwnProperty.call(A, i)) {
        let U = A[i];
        Q.set(i, new bt(U.dims, U.type, void 0, void 0, U.data));
      }
      let R = await this.session.run(Q), C = {};
      return R.forEach((i, U) => {
        C[U] = new yt(i.type, i.data, i.dims);
      }), C;
    }
    startProfiling() {
      this.session.startProfiling();
    }
    endProfiling() {
      this.session.endProfiling();
    }
  };
}), Bp = {};
Or(Bp, { onnxjsBackend: () => Ig });
var Hi, Ig, Fp = O(() => {
  $p(), kp(), Hi = class {
    async init() {
    }
    async createInferenceSessionHandler(A, g) {
      let E = new ro(g);
      return typeof A == "string" ? await E.loadModel(A) : await E.loadModel(A), new no(E);
    }
  }, Ig = new Hi();
}), oo = O(() => {
}), Rp = {};
Or(Rp, { default: () => _g });
var Cp, Np, _g, Gp = O(() => {
  qi(), Ke(), Vr(), Cp = "ort-wasm-proxy-worker", Np = globalThis.self?.name === Cp, Np && (self.onmessage = (A) => {
    let { type: g, in: E } = A.data;
    try {
      switch (g) {
        case "init-wasm":
          io(E.wasm).then(() => {
            ao(E).then(() => {
              postMessage({ type: g });
            }, (Q) => {
              postMessage({ type: g, err: Q });
            });
          }, (Q) => {
            postMessage({ type: g, err: Q });
          });
          break;
        case "init-ep": {
          let { epName: Q, env: R } = E;
          so(R, Q).then(() => {
            postMessage({ type: g });
          }, (C) => {
            postMessage({ type: g, err: C });
          });
          break;
        }
        case "copy-from": {
          let { buffer: Q } = E, R = zr(Q);
          postMessage({ type: g, out: R });
          break;
        }
        case "create": {
          let { model: Q, options: R } = E;
          uo(Q, R).then((C) => {
            postMessage({ type: g, out: C });
          }, (C) => {
            postMessage({ type: g, err: C });
          });
          break;
        }
        case "release":
          lo(E), postMessage({ type: g });
          break;
        case "run": {
          let { sessionId: Q, inputIndices: R, inputs: C, outputIndices: i, options: U } = E;
          fo(Q, R, C, i, new Array(i.length).fill(null), U).then((M) => {
            M.some((I) => I[3] !== "cpu") ? postMessage({ type: g, err: "Proxy does not support non-cpu tensor location." }) : postMessage({ type: g, out: M }, po([...C, ...M]));
          }, (M) => {
            postMessage({ type: g, err: M });
          });
          break;
        }
        case "end-profiling":
          co(E), postMessage({ type: g });
          break;
        default:
      }
    } catch (Q) {
      postMessage({ type: g, err: Q });
    }
  }), _g = Np ? null : (A) => new Worker(A ?? br, { type: "module", name: Cp });
}), Up = {};
Or(Up, { default: () => Og });
var ji, Mp, Og, Vp = O(() => {
  Mp = (ji = import.meta.url, async function(A = {}) {
    function g() {
      return EA.buffer != DA.buffer && $(), DA;
    }
    function E() {
      return EA.buffer != DA.buffer && $(), V;
    }
    function Q() {
      return EA.buffer != DA.buffer && $(), UA;
    }
    function R() {
      return EA.buffer != DA.buffer && $(), ZA;
    }
    function C() {
      return EA.buffer != DA.buffer && $(), LA;
    }
    var i, U, M = Object.assign({}, A), I = new Promise((s, h) => {
      i = s, U = h;
    }), o = typeof window == "object", N = typeof importScripts == "function", y = N && self.name == "em-pthread";
    M.mountExternalData = (s, h) => {
      s.startsWith("./") && (s = s.substring(2)), (M.Ua || (M.Ua = /* @__PURE__ */ new Map())).set(s, h);
    }, M.unmountExternalData = () => {
      delete M.Ua;
    };
    var S, K, L = globalThis.SharedArrayBuffer ?? new WebAssembly.Memory({ initial: 0, maximum: 0, shared: !0 }).buffer.constructor, b = Object.assign({}, M), P = "./this.program", a = (s, h) => {
      throw h;
    }, x = "";
    (o || N) && (N ? x = self.location.href : typeof document < "u" && document.currentScript && (x = document.currentScript.src), ji && (x = ji), x = x.startsWith("blob:") ? "" : x.substr(0, x.replace(/[?#].*/, "").lastIndexOf("/") + 1), N && (K = (s) => {
      var h = new XMLHttpRequest();
      return h.open("GET", s, !1), h.responseType = "arraybuffer", h.send(null), new Uint8Array(h.response);
    }), S = (s, h, c) => {
      var d = new XMLHttpRequest();
      d.open("GET", s, !0), d.responseType = "arraybuffer", d.onload = () => {
        d.status == 200 || d.status == 0 && d.response ? h(d.response) : c();
      }, d.onerror = c, d.send(null);
    });
    var p, l = console.log.bind(console), QA = console.error.bind(console), IA = l, m = QA;
    if (Object.assign(M, b), b = null, y) {
      let s = function(h) {
        try {
          var c = h.data, d = c.cmd;
          if (d === "load") {
            let t = [];
            self.onmessage = (n) => t.push(n), self.startWorker = () => {
              postMessage({ cmd: "loaded" });
              for (let n of t) s(n);
              self.onmessage = s;
            };
            for (let n of c.handlers) M[n] && !M[n].proxy || (M[n] = (...Z) => {
              postMessage({ Za: "callHandler", kb: n, args: Z });
            }, n == "print" && (IA = M[n]), n == "printErr" && (m = M[n]));
            EA = c.wasmMemory, $(), BA(c.wasmModule);
          } else if (d === "run") {
            QI(c.pthread_ptr, 0, 0, 1, 0, 0), $A(c.pthread_ptr), Xg(), UI(), nA ||= !0;
            try {
              jg(c.start_routine, c.arg);
            } catch (t) {
              if (t != "unwind") throw t;
            }
          } else d === "cancel" ? HA() && eA(-1) : c.target !== "setimmediate" && (d === "checkMailbox" ? nA && VA() : d && (m(`worker: received unknown command ${d}`), m(c)));
        } catch (t) {
          throw Rg(), t;
        }
      };
      var BA, nA = !1;
      m = function(...h) {
        h = h.join(" "), console.error(h);
      }, self.alert = function(...h) {
        postMessage({ Za: "alert", text: h.join(" "), nb: HA() });
      }, M.instantiateWasm = (h, c) => new Promise((d) => {
        BA = (t) => {
          t = new WebAssembly.Instance(t, NI()), c(t), d();
        };
      }), self.onunhandledrejection = (h) => {
        throw h.reason || h;
      }, self.onmessage = s;
    }
    M.wasmBinary && (p = M.wasmBinary);
    var EA, pA, FA, DA, V, UA, ZA, wA, LA, _ = !1;
    function $() {
      var s = EA.buffer;
      M.HEAP8 = DA = new Int8Array(s), M.HEAP16 = new Int16Array(s), M.HEAPU8 = V = new Uint8Array(s), M.HEAPU16 = new Uint16Array(s), M.HEAP32 = UA = new Int32Array(s), M.HEAPU32 = ZA = new Uint32Array(s), M.HEAPF32 = new Float32Array(s), M.HEAPF64 = LA = new Float64Array(s), M.HEAP64 = wA = new BigInt64Array(s), M.HEAPU64 = new BigUint64Array(s);
    }
    if (!y) {
      if (!((EA = new WebAssembly.Memory({ initial: 256, maximum: 65536, shared: !0 })).buffer instanceof L)) throw m("requested a shared WebAssembly.Memory but the returned buffer is not a SharedArrayBuffer, indicating that while the browser has SharedArrayBuffer it does not have WebAssembly threads support - you may need to set a flag"), Error("bad memory");
      $();
    }
    var hA = [], yA = [], TA = [], KA = 0, NA = null;
    function oA() {
      if (--KA == 0 && NA) {
        var s = NA;
        NA = null, s();
      }
    }
    function RA(s) {
      throw m(s = "Aborted(" + s + ")"), _ = !0, FA = 1, s = new WebAssembly.RuntimeError(s + ". Build with -sASSERTIONS for more info."), U(s), s;
    }
    var u, AA = (s) => s.startsWith("data:application/octet-stream;base64,"), MA = (s) => s.startsWith("file://");
    function cA(s) {
      if (s == u && p) return new Uint8Array(p);
      if (K) return K(s);
      throw "both async and sync fetching of the wasm failed";
    }
    function WA(s, h, c) {
      return function(d) {
        if (!p && (o || N)) {
          if (typeof fetch == "function" && !MA(d)) return fetch(d, { credentials: "same-origin" }).then((t) => {
            if (!t.ok) throw `failed to load wasm binary file at '${d}'`;
            return t.arrayBuffer();
          }).catch(() => cA(d));
          if (S) return new Promise((t, n) => {
            S(d, (Z) => t(new Uint8Array(Z)), n);
          });
        }
        return Promise.resolve().then(() => cA(d));
      }(s).then((d) => WebAssembly.instantiate(d, h)).then(c, (d) => {
        m(`failed to asynchronously prepare wasm: ${d}`), RA(d);
      });
    }
    function NI() {
      return { a: { j: zg, b: IC, E: KI, g: LI, V: JI, A: aI, C: qI, W: dI, T: bI, L: tI, S: PI, o: fI, B: xI, y: nI, U: pI, z: ZI, _: gC, Z: CC, P: QC, w: BC, F: EC, k: DC, O: $A, Y: iC, I: wC, J: NC, K: oC, G: lI, H: rI, v: GC, q: FC, l: RC, p: MC, e: UC, X: yC, x: SC, d: VI, f: sC, i: hC, u: KC, t: YC, s: kC, Q: eI, R: XI, D: _A, h: jI, n: mI, M: vI, m: uI, a: EA, r: uA, N: Qg, c: HC } };
    }
    var oI = { 837620: (s, h, c, d, t) => {
      if (M === void 0 || !M.Ua) return 1;
      if ((s = qA(s >>> 0)).startsWith("./") && (s = s.substring(2)), !(s = M.Ua.get(s))) return 2;
      if (d >>>= 0, (h >>>= 0) + (c >>>= 0) > s.byteLength) return 3;
      try {
        let n = s.subarray(h, h + c);
        switch (t) {
          case 0:
            E().set(n, d >>> 0);
            break;
          case 1:
            M.mb(d, n);
            break;
          default:
            return 4;
        }
        return 0;
      } catch {
        return 4;
      }
    }, 838303: () => typeof wasmOffsetConverter < "u" };
    function zg() {
      return typeof wasmOffsetConverter < "u";
    }
    function mA(s) {
      this.name = "ExitStatus", this.message = `Program terminated with exit(${s})`, this.status = s;
    }
    var vA = (s) => {
      s.terminate(), s.onmessage = () => {
      };
    }, GI = (s) => {
      SA.length == 0 && (SI(), yI(SA[0]));
      var h = SA.pop();
      if (!h) return 6;
      YA.push(h), GA[s.Ra] = h, h.Ra = s.Ra;
      var c = { cmd: "run", start_routine: s.cb, arg: s.ab, pthread_ptr: s.Ra };
      return h.postMessage(c, s.ib), 0;
    }, aA = 0, X = (s, h, ...c) => {
      for (var d = 2 * c.length, t = DI(), n = EI(8 * d), Z = n >>> 3, e = 0; e < c.length; e++) {
        var gA = c[e];
        typeof gA == "bigint" ? (wA[Z + 2 * e] = 1n, wA[Z + 2 * e + 1] = gA) : (wA[Z + 2 * e] = 0n, C()[Z + 2 * e + 1 >>> 0] = gA);
      }
      return s = hg(s, 0, d, n, h), XA(t), s;
    };
    function uA(s) {
      if (y) return X(0, 1, s);
      if (FA = s, !(0 < aA)) {
        for (var h of YA) vA(h);
        for (h of SA) vA(h);
        SA = [], YA = [], GA = [], _ = !0;
      }
      a(s, new mA(s));
    }
    function FI(s) {
      if (y) return X(1, 0, s);
      _A(s);
    }
    var _A = (s) => {
      if (FA = s, y) throw FI(s), "unwind";
      uA(s);
    }, SA = [], YA = [], RI = [], GA = {}, MI = (s) => {
      var h = s.Ra;
      delete GA[h], SA.push(s), YA.splice(YA.indexOf(s), 1), s.Ra = 0, BI(h);
    };
    function UI() {
      RI.forEach((s) => s());
    }
    var yI = (s) => new Promise((h) => {
      s.onmessage = (t) => {
        var n = (t = t.data).cmd;
        if (t.targetThread && t.targetThread != HA()) {
          var Z = GA[t.targetThread];
          Z ? Z.postMessage(t, t.transferList) : m(`Internal error! Worker sent a message "${n}" to target pthread ${t.targetThread}, but that thread no longer exists!`);
        } else n === "checkMailbox" ? VA() : n === "spawnThread" ? GI(t) : n === "cleanupThread" ? MI(GA[t.thread]) : n === "killThread" ? (t = t.thread, n = GA[t], delete GA[t], vA(n), BI(t), YA.splice(YA.indexOf(n), 1), n.Ra = 0) : n === "cancelThread" ? GA[t.thread].postMessage({ cmd: "cancel" }) : n === "loaded" ? (s.loaded = !0, h(s)) : n === "alert" ? alert(`Thread ${t.threadId}: ${t.text}`) : t.target === "setimmediate" ? s.postMessage(t) : n === "callHandler" ? M[t.handler](...t.args) : n && m(`worker sent an unknown command ${n}`);
      }, s.onerror = (t) => {
        throw m(`worker sent an error! ${t.filename}:${t.lineno}: ${t.message}`), t;
      };
      var c, d = [];
      for (c of []) M.hasOwnProperty(c) && d.push(c);
      s.postMessage({ cmd: "load", handlers: d, wasmMemory: EA, wasmModule: pA });
    });
    function SI() {
      var s = new Worker(new URL(import.meta.url), { type: "module", workerData: "em-pthread", name: "em-pthread" });
      SA.push(s);
    }
    var sI, lA = (s) => {
      for (; 0 < s.length; ) s.shift()(M);
    }, Xg = () => {
      var s = HA(), h = R()[s + 52 >>> 2 >>> 0];
      s = R()[s + 56 >>> 2 >>> 0], Yg(h, h - s), XA(h);
    }, rA = [], jg = (s, h) => {
      aA = 0;
      var c = rA[s];
      c || (s >= rA.length && (rA.length = s + 1), rA[s] = c = sI.get(s)), s = c(h), 0 < aA ? FA = s : eA(s);
    };
    class AC {
      constructor(h) {
        this.Xa = h - 24;
      }
    }
    function IC(s, h, c) {
      var d = new AC(s >>>= 0);
      throw h >>>= 0, c >>>= 0, R()[d.Xa + 16 >>> 2 >>> 0] = 0, R()[d.Xa + 4 >>> 2 >>> 0] = h, R()[d.Xa + 8 >>> 2 >>> 0] = c, s;
    }
    function hI(s, h, c, d) {
      return y ? X(2, 1, s, h, c, d) : KI(s, h, c, d);
    }
    function KI(s, h, c, d) {
      if (s >>>= 0, h >>>= 0, c >>>= 0, d >>>= 0, L === void 0) return m("Current environment does not support SharedArrayBuffer, pthreads are not available!"), 6;
      var t = [];
      return y && t.length === 0 ? hI(s, h, c, d) : (s = { cb: c, Ra: s, ab: d, ib: t }, y ? (s.Za = "spawnThread", postMessage(s, t), 0) : GI(s));
    }
    var YI = typeof TextDecoder < "u" ? new TextDecoder("utf8") : void 0, kI = (s, h, c) => {
      var d = (h >>>= 0) + c;
      for (c = h; s[c] && !(c >= d); ) ++c;
      if (16 < c - h && s.buffer && YI) return YI.decode(s.buffer instanceof L ? s.slice(h, c) : s.subarray(h, c));
      for (d = ""; h < c; ) {
        var t = s[h++];
        if (128 & t) {
          var n = 63 & s[h++];
          if ((224 & t) == 192) d += String.fromCharCode((31 & t) << 6 | n);
          else {
            var Z = 63 & s[h++];
            65536 > (t = (240 & t) == 224 ? (15 & t) << 12 | n << 6 | Z : (7 & t) << 18 | n << 12 | Z << 6 | 63 & s[h++]) ? d += String.fromCharCode(t) : (t -= 65536, d += String.fromCharCode(55296 | t >> 10, 56320 | 1023 & t));
          }
        } else d += String.fromCharCode(t);
      }
      return d;
    }, qA = (s, h) => (s >>>= 0) ? kI(E(), s, h) : "";
    function LI(s, h, c) {
      return y ? X(3, 1, s, h, c) : 0;
    }
    function JI(s, h) {
      if (y) return X(4, 1, s, h);
    }
    var HI = (s) => {
      for (var h = 0, c = 0; c < s.length; ++c) {
        var d = s.charCodeAt(c);
        127 >= d ? h++ : 2047 >= d ? h += 2 : 55296 <= d && 57343 >= d ? (h += 4, ++c) : h += 3;
      }
      return h;
    }, cI = (s, h, c, d) => {
      if (!(0 < d)) return 0;
      var t = c >>>= 0;
      d = c + d - 1;
      for (var n = 0; n < s.length; ++n) {
        var Z = s.charCodeAt(n);
        if (55296 <= Z && 57343 >= Z && (Z = 65536 + ((1023 & Z) << 10) | 1023 & s.charCodeAt(++n)), 127 >= Z) {
          if (c >= d) break;
          h[c++ >>> 0] = Z;
        } else {
          if (2047 >= Z) {
            if (c + 1 >= d) break;
            h[c++ >>> 0] = 192 | Z >> 6;
          } else {
            if (65535 >= Z) {
              if (c + 2 >= d) break;
              h[c++ >>> 0] = 224 | Z >> 12;
            } else {
              if (c + 3 >= d) break;
              h[c++ >>> 0] = 240 | Z >> 18, h[c++ >>> 0] = 128 | Z >> 12 & 63;
            }
            h[c++ >>> 0] = 128 | Z >> 6 & 63;
          }
          h[c++ >>> 0] = 128 | 63 & Z;
        }
      }
      return h[c >>> 0] = 0, c - t;
    }, dA = (s, h, c) => cI(s, E(), h, c);
    function aI(s, h) {
      if (y) return X(5, 1, s, h);
    }
    function qI(s, h, c) {
      if (y) return X(6, 1, s, h, c);
    }
    function dI(s, h, c) {
      return y ? X(7, 1, s, h, c) : 0;
    }
    function bI(s, h) {
      if (y) return X(8, 1, s, h);
    }
    function tI(s, h, c) {
      if (y) return X(9, 1, s, h, c);
    }
    function PI(s, h, c, d) {
      if (y) return X(10, 1, s, h, c, d);
    }
    function fI(s, h, c, d) {
      if (y) return X(11, 1, s, h, c, d);
    }
    function xI(s, h, c, d) {
      if (y) return X(12, 1, s, h, c, d);
    }
    function nI(s) {
      if (y) return X(13, 1, s);
    }
    function pI(s, h) {
      if (y) return X(14, 1, s, h);
    }
    function ZI(s, h, c) {
      if (y) return X(15, 1, s, h, c);
    }
    var gC = () => {
      RA("");
    }, CC = () => 1;
    function QC(s) {
      QI(s >>> 0, !N, 1, !o, 131072, !1), UI();
    }
    function $A(s) {
      s >>>= 0, typeof Atomics.jb == "function" && (Atomics.jb(Q(), s >>> 2, s).value.then(VA), s += 128, Atomics.store(Q(), s >>> 2, 1));
    }
    var VA = () => {
      var s = HA();
      if (s && ($A(s), s = Kg, !_)) try {
        if (s(), !(0 < aA)) try {
          y ? eA(FA) : _A(FA);
        } catch (h) {
          h instanceof mA || h == "unwind" || a(1, h);
        }
      } catch (h) {
        h instanceof mA || h == "unwind" || a(1, h);
      }
    };
    function BC(s, h) {
      (s >>>= 0) == h >>> 0 ? setTimeout(VA) : y ? postMessage({ targetThread: s, cmd: "checkMailbox" }) : (s = GA[s]) && s.postMessage({ cmd: "checkMailbox" });
    }
    var AI = [];
    function EC(s, h, c, d, t) {
      for (h >>>= 0, d /= 2, AI.length = d, c = t >>> 0 >>> 3, t = 0; t < d; t++) AI[t] = wA[c + 2 * t] ? wA[c + 2 * t + 1] : C()[c + 2 * t + 1 >>> 0];
      return (h ? oI[h] : cC[s])(...AI);
    }
    function DC(s) {
      s >>>= 0, y ? postMessage({ cmd: "cleanupThread", thread: s }) : MI(GA[s]);
    }
    function iC(s) {
    }
    function wC(s, h) {
      s = -9007199254740992 > s || 9007199254740992 < s ? NaN : Number(s), h >>>= 0, s = new Date(1e3 * s), Q()[h >>> 2 >>> 0] = s.getUTCSeconds(), Q()[h + 4 >>> 2 >>> 0] = s.getUTCMinutes(), Q()[h + 8 >>> 2 >>> 0] = s.getUTCHours(), Q()[h + 12 >>> 2 >>> 0] = s.getUTCDate(), Q()[h + 16 >>> 2 >>> 0] = s.getUTCMonth(), Q()[h + 20 >>> 2 >>> 0] = s.getUTCFullYear() - 1900, Q()[h + 24 >>> 2 >>> 0] = s.getUTCDay(), s = (s.getTime() - Date.UTC(s.getUTCFullYear(), 0, 1, 0, 0, 0, 0)) / 864e5 | 0, Q()[h + 28 >>> 2 >>> 0] = s;
    }
    var JA = (s) => s % 4 == 0 && (s % 100 != 0 || s % 400 == 0), TI = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335], WI = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    function NC(s, h) {
      s = -9007199254740992 > s || 9007199254740992 < s ? NaN : Number(s), h >>>= 0, s = new Date(1e3 * s), Q()[h >>> 2 >>> 0] = s.getSeconds(), Q()[h + 4 >>> 2 >>> 0] = s.getMinutes(), Q()[h + 8 >>> 2 >>> 0] = s.getHours(), Q()[h + 12 >>> 2 >>> 0] = s.getDate(), Q()[h + 16 >>> 2 >>> 0] = s.getMonth(), Q()[h + 20 >>> 2 >>> 0] = s.getFullYear() - 1900, Q()[h + 24 >>> 2 >>> 0] = s.getDay();
      var c = (JA(s.getFullYear()) ? TI : WI)[s.getMonth()] + s.getDate() - 1 | 0;
      Q()[h + 28 >>> 2 >>> 0] = c, Q()[h + 36 >>> 2 >>> 0] = -60 * s.getTimezoneOffset(), c = new Date(s.getFullYear(), 6, 1).getTimezoneOffset();
      var d = new Date(s.getFullYear(), 0, 1).getTimezoneOffset();
      s = 0 | (c != d && s.getTimezoneOffset() == Math.min(d, c)), Q()[h + 32 >>> 2 >>> 0] = s;
    }
    function oC(s) {
      s >>>= 0;
      var h = new Date(Q()[s + 20 >>> 2 >>> 0] + 1900, Q()[s + 16 >>> 2 >>> 0], Q()[s + 12 >>> 2 >>> 0], Q()[s + 8 >>> 2 >>> 0], Q()[s + 4 >>> 2 >>> 0], Q()[s >>> 2 >>> 0], 0), c = Q()[s + 32 >>> 2 >>> 0], d = h.getTimezoneOffset(), t = new Date(h.getFullYear(), 6, 1).getTimezoneOffset(), n = new Date(h.getFullYear(), 0, 1).getTimezoneOffset(), Z = Math.min(n, t);
      return 0 > c ? Q()[s + 32 >>> 2 >>> 0] = +(t != n && Z == d) : 0 < c != (Z == d) && (t = Math.max(n, t), h.setTime(h.getTime() + 6e4 * ((0 < c ? Z : t) - d))), Q()[s + 24 >>> 2 >>> 0] = h.getDay(), c = (JA(h.getFullYear()) ? TI : WI)[h.getMonth()] + h.getDate() - 1 | 0, Q()[s + 28 >>> 2 >>> 0] = c, Q()[s >>> 2 >>> 0] = h.getSeconds(), Q()[s + 4 >>> 2 >>> 0] = h.getMinutes(), Q()[s + 8 >>> 2 >>> 0] = h.getHours(), Q()[s + 12 >>> 2 >>> 0] = h.getDate(), Q()[s + 16 >>> 2 >>> 0] = h.getMonth(), Q()[s + 20 >>> 2 >>> 0] = h.getYear(), s = h.getTime(), BigInt(isNaN(s) ? -1 : s / 1e3);
    }
    function lI(s, h, c, d, t, n, Z) {
      return y ? X(16, 1, s, h, c, d, t, n, Z) : -52;
    }
    function rI(s, h, c, d, t, n) {
      if (y) return X(17, 1, s, h, c, d, t, n);
    }
    function GC(s, h, c, d) {
      s >>>= 0, h >>>= 0, c >>>= 0, d >>>= 0;
      var t = (/* @__PURE__ */ new Date()).getFullYear(), n = new Date(t, 0, 1), Z = new Date(t, 6, 1);
      t = n.getTimezoneOffset();
      var e = Z.getTimezoneOffset(), gA = Math.max(t, e);
      R()[s >>> 2 >>> 0] = 60 * gA, Q()[h >>> 2 >>> 0] = +(t != e), n = (s = (CA) => CA.toLocaleTimeString(void 0, { hour12: !1, timeZoneName: "short" }).split(" ")[1])(n), Z = s(Z), e < t ? (dA(n, c, 17), dA(Z, d, 17)) : (dA(n, d, 17), dA(Z, c, 17));
    }
    var II = [];
    function FC(s, h, c) {
      s >>>= 0, h >>>= 0, c >>>= 0, II.length = 0;
      for (var d; d = E()[h++ >>> 0]; ) {
        var t = d != 105;
        c += (t &= d != 112) && c % 8 ? 4 : 0, II.push(d == 112 ? R()[c >>> 2 >>> 0] : d == 106 ? wA[c >>> 3] : d == 105 ? Q()[c >>> 2 >>> 0] : C()[c >>> 3 >>> 0]), c += t ? 8 : 4;
      }
      return oI[s](...II);
    }
    var RC = () => {
    }, MC = () => Date.now();
    function UC(s, h) {
      return m(qA(s >>> 0, h >>> 0));
    }
    var VI, yC = () => {
      throw aA += 1, "unwind";
    };
    function SC() {
      return 4294901760;
    }
    VI = () => performance.timeOrigin + performance.now();
    var sC = () => navigator.hardwareConcurrency;
    function hC() {
      return RA("Cannot use emscripten_pc_get_function without -sUSE_OFFSET_CONVERTER"), 0;
    }
    function KC(s) {
      s >>>= 0;
      var h = E().length;
      if (s <= h || 4294901760 < s) return !1;
      for (var c = 1; 4 >= c; c *= 2) {
        var d = h * (1 + 0.2 / c);
        d = Math.min(d, s + 100663296);
        var t = Math;
        d = Math.max(s, d);
        A: {
          t = (t.min.call(t, 4294901760, d + (65536 - d % 65536) % 65536) - EA.buffer.byteLength + 65535) / 65536;
          try {
            EA.grow(t), $();
            var n = 1;
            break A;
          } catch {
          }
          n = void 0;
        }
        if (n) return !0;
      }
      return !1;
    }
    var zA = () => (RA("Cannot use convertFrameToPC (needed by __builtin_return_address) without -sUSE_OFFSET_CONVERTER"), 0), bA = {}, zI = (s) => {
      s.forEach((h) => {
        zA();
      });
    };
    function YC() {
      var s = Error().stack.toString().split(`
`);
      return s[0] == "Error" && s.shift(), zI(s), bA.$a = zA(), bA.bb = s, bA.$a;
    }
    function kC(s, h, c) {
      if (s >>>= 0, h >>>= 0, bA.$a == s) var d = bA.bb;
      else (d = Error().stack.toString().split(`
`))[0] == "Error" && d.shift(), zI(d);
      for (var t = 3; d[t] && zA() != s; ) ++t;
      for (s = 0; s < c && d[s + t]; ++s) Q()[h + 4 * s >>> 2 >>> 0] = zA();
      return s;
    }
    var gI, CI = {}, OI = () => {
      if (!gI) {
        var s, h = { USER: "web_user", LOGNAME: "web_user", PATH: "/", PWD: "/", HOME: "/home/web_user", LANG: (typeof navigator == "object" && navigator.languages && navigator.languages[0] || "C").replace("-", "_") + ".UTF-8", _: P };
        for (s in CI) CI[s] === void 0 ? delete h[s] : h[s] = CI[s];
        var c = [];
        for (s in h) c.push(`${s}=${h[s]}`);
        gI = c;
      }
      return gI;
    };
    function eI(s, h) {
      if (y) return X(18, 1, s, h);
      s >>>= 0, h >>>= 0;
      var c = 0;
      return OI().forEach((d, t) => {
        var n = h + c;
        for (t = R()[s + 4 * t >>> 2 >>> 0] = n, n = 0; n < d.length; ++n) g()[t++ >>> 0] = d.charCodeAt(n);
        g()[t >>> 0] = 0, c += d.length + 1;
      }), 0;
    }
    function XI(s, h) {
      if (y) return X(19, 1, s, h);
      s >>>= 0, h >>>= 0;
      var c = OI();
      R()[s >>> 2 >>> 0] = c.length;
      var d = 0;
      return c.forEach((t) => d += t.length + 1), R()[h >>> 2 >>> 0] = d, 0;
    }
    function jI(s) {
      return y ? X(20, 1, s) : 52;
    }
    function mI(s, h, c, d) {
      return y ? X(21, 1, s, h, c, d) : 52;
    }
    function vI(s, h, c, d) {
      return y ? X(22, 1, s, h, c, d) : 70;
    }
    var LC = [null, [], []];
    function uI(s, h, c, d) {
      if (y) return X(23, 1, s, h, c, d);
      h >>>= 0, c >>>= 0, d >>>= 0;
      for (var t = 0, n = 0; n < c; n++) {
        var Z = R()[h >>> 2 >>> 0], e = R()[h + 4 >>> 2 >>> 0];
        h += 8;
        for (var gA = 0; gA < e; gA++) {
          var CA = E()[Z + gA >>> 0], iA = LC[s];
          CA === 0 || CA === 10 ? ((s === 1 ? IA : m)(kI(iA, 0)), iA.length = 0) : iA.push(CA);
        }
        t += e;
      }
      return R()[d >>> 2 >>> 0] = t, 0;
    }
    var _I = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], $I = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], JC = (s, h) => {
      g().set(s, h >>> 0);
    };
    function Qg(s, h, c, d) {
      function t(f, r, v) {
        for (f = typeof f == "number" ? f.toString() : f || ""; f.length < r; ) f = v[0] + f;
        return f;
      }
      function n(f, r) {
        return t(f, r, "0");
      }
      function Z(f, r) {
        function v(dg) {
          return 0 > dg ? -1 : 0 < dg ? 1 : 0;
        }
        var kA;
        return (kA = v(f.getFullYear() - r.getFullYear())) === 0 && (kA = v(f.getMonth() - r.getMonth())) === 0 && (kA = v(f.getDate() - r.getDate())), kA;
      }
      function e(f) {
        switch (f.getDay()) {
          case 0:
            return new Date(f.getFullYear() - 1, 11, 29);
          case 1:
            return f;
          case 2:
            return new Date(f.getFullYear(), 0, 3);
          case 3:
            return new Date(f.getFullYear(), 0, 2);
          case 4:
            return new Date(f.getFullYear(), 0, 1);
          case 5:
            return new Date(f.getFullYear() - 1, 11, 31);
          case 6:
            return new Date(f.getFullYear() - 1, 11, 30);
        }
      }
      function gA(f) {
        var r = f.Sa;
        for (f = new Date(new Date(f.Ta + 1900, 0, 1).getTime()); 0 < r; ) {
          var v = f.getMonth(), kA = (JA(f.getFullYear()) ? _I : $I)[v];
          if (!(r > kA - f.getDate())) {
            f.setDate(f.getDate() + r);
            break;
          }
          r -= kA - f.getDate() + 1, f.setDate(1), 11 > v ? f.setMonth(v + 1) : (f.setMonth(0), f.setFullYear(f.getFullYear() + 1));
        }
        return v = new Date(f.getFullYear() + 1, 0, 4), r = e(new Date(f.getFullYear(), 0, 4)), v = e(v), 0 >= Z(r, f) ? 0 >= Z(v, f) ? f.getFullYear() + 1 : f.getFullYear() : f.getFullYear() - 1;
      }
      s >>>= 0, h >>>= 0, c >>>= 0, d >>>= 0;
      var CA = R()[d + 40 >>> 2 >>> 0];
      for (var iA in d = { gb: Q()[d >>> 2 >>> 0], fb: Q()[d + 4 >>> 2 >>> 0], Va: Q()[d + 8 >>> 2 >>> 0], Ya: Q()[d + 12 >>> 2 >>> 0], Wa: Q()[d + 16 >>> 2 >>> 0], Ta: Q()[d + 20 >>> 2 >>> 0], Qa: Q()[d + 24 >>> 2 >>> 0], Sa: Q()[d + 28 >>> 2 >>> 0], ob: Q()[d + 32 >>> 2 >>> 0], eb: Q()[d + 36 >>> 2 >>> 0], hb: CA ? qA(CA) : "" }, c = qA(c), CA = { "%c": "%a %b %d %H:%M:%S %Y", "%D": "%m/%d/%y", "%F": "%Y-%m-%d", "%h": "%b", "%r": "%I:%M:%S %p", "%R": "%H:%M", "%T": "%H:%M:%S", "%x": "%m/%d/%y", "%X": "%H:%M:%S", "%Ec": "%c", "%EC": "%C", "%Ex": "%m/%d/%y", "%EX": "%H:%M:%S", "%Ey": "%y", "%EY": "%Y", "%Od": "%d", "%Oe": "%e", "%OH": "%H", "%OI": "%I", "%Om": "%m", "%OM": "%M", "%OS": "%S", "%Ou": "%u", "%OU": "%U", "%OV": "%V", "%Ow": "%w", "%OW": "%W", "%Oy": "%y" }) c = c.replace(new RegExp(iA, "g"), CA[iA]);
      var Hg = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" "), qg = "January February March April May June July August September October November December".split(" ");
      for (iA in CA = { "%a": (f) => Hg[f.Qa].substring(0, 3), "%A": (f) => Hg[f.Qa], "%b": (f) => qg[f.Wa].substring(0, 3), "%B": (f) => qg[f.Wa], "%C": (f) => n((f.Ta + 1900) / 100 | 0, 2), "%d": (f) => n(f.Ya, 2), "%e": (f) => t(f.Ya, 2, " "), "%g": (f) => gA(f).toString().substring(2), "%G": gA, "%H": (f) => n(f.Va, 2), "%I": (f) => ((f = f.Va) == 0 ? f = 12 : 12 < f && (f -= 12), n(f, 2)), "%j": (f) => {
        for (var r = 0, v = 0; v <= f.Wa - 1; r += (JA(f.Ta + 1900) ? _I : $I)[v++]) ;
        return n(f.Ya + r, 3);
      }, "%m": (f) => n(f.Wa + 1, 2), "%M": (f) => n(f.fb, 2), "%n": () => `
`, "%p": (f) => 0 <= f.Va && 12 > f.Va ? "AM" : "PM", "%S": (f) => n(f.gb, 2), "%t": () => "	", "%u": (f) => f.Qa || 7, "%U": (f) => n(Math.floor((f.Sa + 7 - f.Qa) / 7), 2), "%V": (f) => {
        var r = Math.floor((f.Sa + 7 - (f.Qa + 6) % 7) / 7);
        if (2 >= (f.Qa + 371 - f.Sa - 2) % 7 && r++, r) r == 53 && ((v = (f.Qa + 371 - f.Sa) % 7) == 4 || v == 3 && JA(f.Ta) || (r = 1));
        else {
          r = 52;
          var v = (f.Qa + 7 - f.Sa - 1) % 7;
          (v == 4 || v == 5 && JA(f.Ta % 400 - 1)) && r++;
        }
        return n(r, 2);
      }, "%w": (f) => f.Qa, "%W": (f) => n(Math.floor((f.Sa + 7 - (f.Qa + 6) % 7) / 7), 2), "%y": (f) => (f.Ta + 1900).toString().substring(2), "%Y": (f) => f.Ta + 1900, "%z": (f) => {
        var r = 0 <= (f = f.eb);
        return f = Math.abs(f) / 60, (r ? "+" : "-") + ("0000" + (f / 60 * 100 + f % 60)).slice(-4);
      }, "%Z": (f) => f.hb, "%%": () => "%" }, c = c.replace(/%%/g, "\0\0"), CA) c.includes(iA) && (c = c.replace(new RegExp(iA, "g"), CA[iA](d)));
      return iA = function(f) {
        var r = Array(HI(f) + 1);
        return cI(f, r, 0, r.length), r;
      }(c = c.replace(/\0\0/g, "%")), iA.length > h ? 0 : (JC(iA, s), iA.length - 1);
    }
    function HC(s, h, c, d) {
      return Qg(s >>> 0, h >>> 0, c >>> 0, d >>> 0);
    }
    y || function() {
      for (var s = M.numThreads - 1; s--; ) SI();
      hA.unshift(() => {
        KA++, function(h) {
          y ? h() : Promise.all(SA.map(yI)).then(h);
        }(() => oA());
      });
    }();
    var cC = [uA, FI, hI, LI, JI, aI, qI, dI, bI, tI, PI, fI, xI, nI, pI, ZI, lI, rI, eI, XI, jI, mI, vI, uI], T = function() {
      function s(c, d) {
        return T = c.exports, T = function() {
          var t = T, n = (e) => () => e() >>> 0, Z = (e) => (gA) => e(gA) >>> 0;
          return (t = Object.assign({}, t)).Ba = n(t.Ba), t.Ca = Z(t.Ca), t.emscripten_main_runtime_thread_id = n(t.emscripten_main_runtime_thread_id), t.Oa = Z(t.Oa), t.Pa = n(t.Pa), t;
        }(), RI.push(T.Ea), sI = T.Fa, yA.unshift(T.$), pA = d, oA(), T;
      }
      var h = NI();
      if (KA++, M.instantiateWasm) try {
        return M.instantiateWasm(h, s);
      } catch (c) {
        m(`Module.instantiateWasm callback failed with error: ${c}`), U(c);
      }
      return u ||= M.locateFile ? AA("ort-wasm-simd-threaded.wasm") ? "ort-wasm-simd-threaded.wasm" : M.locateFile ? M.locateFile("ort-wasm-simd-threaded.wasm", x) : x + "ort-wasm-simd-threaded.wasm" : new URL("../onnx/ort-wasm-simd-threaded.wasm", import.meta.url).href, function(c, d) {
        var t = u;
        return p || typeof WebAssembly.instantiateStreaming != "function" || AA(t) || MA(t) || typeof fetch != "function" ? WA(t, c, d) : fetch(t, { credentials: "same-origin" }).then((n) => WebAssembly.instantiateStreaming(n, c).then(d, function(Z) {
          return m(`wasm streaming compile failed: ${Z}`), m("falling back to ArrayBuffer instantiation"), WA(t, c, d);
        }));
      }(h, function(c) {
        s(c.instance, c.module);
      }).catch(U), {};
    }();
    M._OrtInit = (s, h) => (M._OrtInit = T.aa)(s, h), M._OrtGetLastError = (s, h) => (M._OrtGetLastError = T.ba)(s, h), M._OrtCreateSessionOptions = (s, h, c, d, t, n, Z, e, gA, CA) => (M._OrtCreateSessionOptions = T.ca)(s, h, c, d, t, n, Z, e, gA, CA), M._OrtAppendExecutionProvider = (s, h) => (M._OrtAppendExecutionProvider = T.da)(s, h), M._OrtAddFreeDimensionOverride = (s, h, c) => (M._OrtAddFreeDimensionOverride = T.ea)(s, h, c), M._OrtAddSessionConfigEntry = (s, h, c) => (M._OrtAddSessionConfigEntry = T.fa)(s, h, c), M._OrtReleaseSessionOptions = (s) => (M._OrtReleaseSessionOptions = T.ga)(s), M._OrtCreateSession = (s, h, c) => (M._OrtCreateSession = T.ha)(s, h, c), M._OrtReleaseSession = (s) => (M._OrtReleaseSession = T.ia)(s), M._OrtGetInputOutputCount = (s, h, c) => (M._OrtGetInputOutputCount = T.ja)(s, h, c), M._OrtGetInputName = (s, h) => (M._OrtGetInputName = T.ka)(s, h), M._OrtGetOutputName = (s, h) => (M._OrtGetOutputName = T.la)(s, h), M._OrtFree = (s) => (M._OrtFree = T.ma)(s), M._OrtCreateTensor = (s, h, c, d, t, n) => (M._OrtCreateTensor = T.na)(s, h, c, d, t, n), M._OrtGetTensorData = (s, h, c, d, t) => (M._OrtGetTensorData = T.oa)(s, h, c, d, t), M._OrtReleaseTensor = (s) => (M._OrtReleaseTensor = T.pa)(s), M._OrtCreateRunOptions = (s, h, c, d) => (M._OrtCreateRunOptions = T.qa)(s, h, c, d), M._OrtAddRunConfigEntry = (s, h, c) => (M._OrtAddRunConfigEntry = T.ra)(s, h, c), M._OrtReleaseRunOptions = (s) => (M._OrtReleaseRunOptions = T.sa)(s), M._OrtCreateBinding = (s) => (M._OrtCreateBinding = T.ta)(s), M._OrtBindInput = (s, h, c) => (M._OrtBindInput = T.ua)(s, h, c), M._OrtBindOutput = (s, h, c, d) => (M._OrtBindOutput = T.va)(s, h, c, d), M._OrtClearBoundOutputs = (s) => (M._OrtClearBoundOutputs = T.wa)(s), M._OrtReleaseBinding = (s) => (M._OrtReleaseBinding = T.xa)(s), M._OrtRunWithBinding = (s, h, c, d, t) => (M._OrtRunWithBinding = T.ya)(s, h, c, d, t), M._OrtRun = (s, h, c, d, t, n, Z, e) => (M._OrtRun = T.za)(s, h, c, d, t, n, Z, e), M._OrtEndProfiling = (s) => (M._OrtEndProfiling = T.Aa)(s);
    var HA = () => (HA = T.Ba)();
    M._malloc = (s) => (M._malloc = T.Ca)(s), M._free = (s) => (M._free = T.Da)(s);
    var OA, QI = (s, h, c, d, t, n) => (QI = T.Ga)(s, h, c, d, t, n), Rg = () => (Rg = T.Ha)(), hg = (s, h, c, d, t) => (hg = T.Ia)(s, h, c, d, t), BI = (s) => (BI = T.Ja)(s), eA = (s) => (eA = T.Ka)(s), Kg = () => (Kg = T.La)(), Yg = (s, h) => (Yg = T.Ma)(s, h), XA = (s) => (XA = T.Na)(s), EI = (s) => (EI = T.Oa)(s), DI = () => (DI = T.Pa)();
    function Jg() {
      0 < KA || (y ? (i(M), y || lA(yA), startWorker(M)) : (lA(hA), 0 < KA || OA || (OA = !0, M.calledRun = !0, _ || (y || lA(yA), i(M), y || lA(TA)))));
    }
    return M.___start_em_js = 838360, M.___stop_em_js = 838421, M.stackSave = () => DI(), M.stackRestore = (s) => XA(s), M.stackAlloc = (s) => EI(s), M.UTF8ToString = qA, M.stringToUTF8 = dA, M.lengthBytesUTF8 = HI, NA = function s() {
      OA || Jg(), OA || (NA = s);
    }, Jg(), I;
  }), Og = Mp, globalThis.self?.name === "em-pthread" && Mp();
}), br, Sg, Ag, Pg, zp, Wp, Eg, Hp, Vr = O(() => {
  oo(), br = import.meta.url ?? (typeof document < "u" ? document.currentScript?.src : typeof self < "u" ? self.location?.href : void 0), Sg = typeof location > "u" ? void 0 : location.origin, Ag = (A, g) => {
    try {
      let E = g ?? br;
      return (E ? new URL(A, E) : new URL(A)).origin === Sg;
    } catch {
      return !1;
    }
  }, Pg = async (A) => {
    let g = await (await fetch(A, { credentials: "same-origin" })).blob();
    return URL.createObjectURL(g);
  }, zp = (Gp(), sn(Rp)).default, Wp = async () => {
    if (!br) throw new Error("Failed to load proxy worker: cannot determine the script source URL.");
    if (Ag(br)) return [void 0, zp()];
    let A = await Pg(br);
    return [A, zp(A)];
  }, Eg = (Vp(), sn(Up)).default, Hp = async (A, g, E) => [void 0, Eg];
}), Xi, Ki, ho, qp, Dg, Lg, io, xt, Ke = O(() => {
  Vr(), Ki = !1, ho = !1, qp = !1, Dg = () => {
    if (typeof SharedArrayBuffer > "u") return !1;
    try {
      return typeof MessageChannel < "u" && new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)), WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 5, 4, 1, 3, 1, 1, 10, 11, 1, 9, 0, 65, 0, 254, 16, 2, 0, 26, 11]));
    } catch {
      return !1;
    }
  }, Lg = () => {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 30, 1, 28, 0, 65, 0, 253, 15, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 253, 186, 1, 26, 11]));
    } catch {
      return !1;
    }
  }, io = async (A) => {
    if (Ki) return Promise.resolve();
    if (ho) throw new Error("multiple calls to 'initializeWebAssembly()' detected.");
    if (qp) throw new Error("previous call to 'initializeWebAssembly()' failed.");
    ho = !0;
    let g = A.initTimeout, E = A.numThreads;
    if (!Lg()) throw new Error("WebAssembly SIMD is not supported in the current environment.");
    let Q = Dg();
    E > 1 && !Q && (typeof self < "u" && !self.crossOriginIsolated && console.warn("env.wasm.numThreads is set to " + E + ", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."), console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."), A.numThreads = E = 1);
    let R = A.wasmPaths, C = typeof R == "string" ? R : void 0, i = R?.mjs, U = i?.href ?? i, M = R?.wasm, I = M?.href ?? M, o = A.wasmBinary, [N, y] = await Hp(U, C, E > 1), S = !1, K = [];
    if (g > 0 && K.push(new Promise((L) => {
      setTimeout(() => {
        S = !0, L();
      }, g);
    })), K.push(new Promise((L, b) => {
      let P = { numThreads: E };
      o ? P.wasmBinary = o : (I || C) && (P.locateFile = (a, x) => I ?? (C ?? x) + a), y(P).then((a) => {
        ho = !1, Ki = !0, Xi = a, L(), N && URL.revokeObjectURL(N);
      }, (a) => {
        ho = !1, qp = !0, b(a);
      });
    })), await Promise.race(K), S) throw new Error(`WebAssembly backend initializing failed due to timeout: ${g}ms`);
  }, xt = () => {
    if (Ki && Xi) return Xi;
    throw new Error("WebAssembly is not initialized yet.");
  };
}), Tt, Wr, ht, mo = O(() => {
  Ke(), Tt = (A, g) => {
    let E = xt(), Q = E.lengthBytesUTF8(A) + 1, R = E._malloc(Q);
    return E.stringToUTF8(A, R, Q), g.push(R), R;
  }, Wr = (A, g, E, Q) => {
    if (typeof A == "object" && A !== null) {
      if (E.has(A)) throw new Error("Circular reference in options");
      E.add(A);
    }
    Object.entries(A).forEach(([R, C]) => {
      let i = g ? g + R : R;
      if (typeof C == "object") Wr(C, i + ".", E, Q);
      else if (typeof C == "string" || typeof C == "number") Q(i, C.toString());
      else if (typeof C == "boolean") Q(i, C ? "1" : "0");
      else throw new Error(`Can't handle extra config type: ${typeof C}`);
    });
  }, ht = (A) => {
    let g = xt(), E = g.stackSave();
    try {
      let Q = g.stackAlloc(8);
      g._OrtGetLastError(Q, Q + 4);
      let R = g.HEAP32[Q / 4], C = g.HEAPU32[Q / 4 + 1], i = C ? g.UTF8ToString(C) : "";
      throw new Error(`${A} ERROR_CODE: ${R}, ERROR_MESSAGE: ${i}`);
    } finally {
      g.stackRestore(E);
    }
  };
}), jp, Xp = O(() => {
  Ke(), mo(), jp = (A) => {
    let g = xt(), E = 0, Q = [], R = A || {};
    try {
      if (A?.logSeverityLevel === void 0) R.logSeverityLevel = 2;
      else if (typeof A.logSeverityLevel != "number" || !Number.isInteger(A.logSeverityLevel) || A.logSeverityLevel < 0 || A.logSeverityLevel > 4) throw new Error(`log serverity level is not valid: ${A.logSeverityLevel}`);
      if (A?.logVerbosityLevel === void 0) R.logVerbosityLevel = 0;
      else if (typeof A.logVerbosityLevel != "number" || !Number.isInteger(A.logVerbosityLevel)) throw new Error(`log verbosity level is not valid: ${A.logVerbosityLevel}`);
      A?.terminate === void 0 && (R.terminate = !1);
      let C = 0;
      return A?.tag !== void 0 && (C = Tt(A.tag, Q)), E = g._OrtCreateRunOptions(R.logSeverityLevel, R.logVerbosityLevel, !!R.terminate, C), E === 0 && ht("Can't create run options."), A?.extra !== void 0 && Wr(A.extra, "", /* @__PURE__ */ new WeakSet(), (i, U) => {
        let M = Tt(i, Q), I = Tt(U, Q);
        g._OrtAddRunConfigEntry(E, M, I) !== 0 && ht(`Can't set a run config entry: ${i} - ${U}.`);
      }), [E, Q];
    } catch (C) {
      throw E !== 0 && g._OrtReleaseRunOptions(E), Q.forEach((i) => g._free(i)), C;
    }
  };
}), $g, kg, Bg, Fg, Kp, Jp = O(() => {
  Ke(), mo(), $g = (A) => {
    switch (A) {
      case "disabled":
        return 0;
      case "basic":
        return 1;
      case "extended":
        return 2;
      case "all":
        return 99;
      default:
        throw new Error(`unsupported graph optimization level: ${A}`);
    }
  }, kg = (A) => {
    switch (A) {
      case "sequential":
        return 0;
      case "parallel":
        return 1;
      default:
        throw new Error(`unsupported execution mode: ${A}`);
    }
  }, Bg = (A) => {
    A.extra || (A.extra = {}), A.extra.session || (A.extra.session = {});
    let g = A.extra.session;
    g.use_ort_model_bytes_directly || (g.use_ort_model_bytes_directly = "1"), A.executionProviders && A.executionProviders.some((E) => (typeof E == "string" ? E : E.name) === "webgpu") && (A.enableMemPattern = !1);
  }, Fg = (A, g, E) => {
    for (let Q of g) {
      let R = typeof Q == "string" ? Q : Q.name;
      switch (R) {
        case "webnn":
          if (R = "WEBNN", typeof Q != "string") {
            let i = Q?.deviceType;
            if (i) {
              let U = Tt("deviceType", E), M = Tt(i, E);
              xt()._OrtAddSessionConfigEntry(A, U, M) !== 0 && ht(`Can't set a session config entry: 'deviceType' - ${i}.`);
            }
          }
          break;
        case "webgpu":
          if (R = "JS", typeof Q != "string") {
            let i = Q;
            if (i?.preferredLayout) {
              if (i.preferredLayout !== "NCHW" && i.preferredLayout !== "NHWC") throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${i.preferredLayout}`);
              let U = Tt("preferredLayout", E), M = Tt(i.preferredLayout, E);
              xt()._OrtAddSessionConfigEntry(A, U, M) !== 0 && ht(`Can't set a session config entry: 'preferredLayout' - ${i.preferredLayout}.`);
            }
          }
          break;
        case "wasm":
        case "cpu":
          continue;
        default:
          throw new Error(`not supported execution provider: ${R}`);
      }
      let C = Tt(R, E);
      xt()._OrtAppendExecutionProvider(A, C) !== 0 && ht(`Can't append execution provider: ${R}.`);
    }
  }, Kp = (A) => {
    let g = xt(), E = 0, Q = [], R = A || {};
    Bg(R);
    try {
      let C = $g(R.graphOptimizationLevel ?? "all"), i = kg(R.executionMode ?? "sequential"), U = typeof R.logId == "string" ? Tt(R.logId, Q) : 0, M = R.logSeverityLevel ?? 2;
      if (!Number.isInteger(M) || M < 0 || M > 4) throw new Error(`log serverity level is not valid: ${M}`);
      let I = R.logVerbosityLevel ?? 0;
      if (!Number.isInteger(I) || I < 0 || I > 4) throw new Error(`log verbosity level is not valid: ${I}`);
      let o = typeof R.optimizedModelFilePath == "string" ? Tt(R.optimizedModelFilePath, Q) : 0;
      if (E = g._OrtCreateSessionOptions(C, !!R.enableCpuMemArena, !!R.enableMemPattern, i, !!R.enableProfiling, 0, U, M, I, o), E === 0 && ht("Can't create session options."), R.executionProviders && Fg(E, R.executionProviders, Q), R.enableGraphCapture !== void 0) {
        if (typeof R.enableGraphCapture != "boolean") throw new Error(`enableGraphCapture must be a boolean value: ${R.enableGraphCapture}`);
        let N = Tt("enableGraphCapture", Q), y = Tt(R.enableGraphCapture.toString(), Q);
        g._OrtAddSessionConfigEntry(E, N, y) !== 0 && ht(`Can't set a session config entry: 'enableGraphCapture' - ${R.enableGraphCapture}.`);
      }
      if (R.freeDimensionOverrides) for (let [N, y] of Object.entries(R.freeDimensionOverrides)) {
        if (typeof N != "string") throw new Error(`free dimension override name must be a string: ${N}`);
        if (typeof y != "number" || !Number.isInteger(y) || y < 0) throw new Error(`free dimension override value must be a non-negative integer: ${y}`);
        let S = Tt(N, Q);
        g._OrtAddFreeDimensionOverride(E, S, y) !== 0 && ht(`Can't set a free dimension override: ${N} - ${y}.`);
      }
      return R.extra !== void 0 && Wr(R.extra, "", /* @__PURE__ */ new WeakSet(), (N, y) => {
        let S = Tt(N, Q), K = Tt(y, Q);
        g._OrtAddSessionConfigEntry(E, S, K) !== 0 && ht(`Can't set a session config entry: ${N} - ${y}.`);
      }), [E, Q];
    } catch (C) {
      throw E !== 0 && g._OrtReleaseSessionOptions(E), Q.forEach((i) => g._free(i)), C;
    }
  };
}), Hr, Yp, qr, Zp, Qp, bo, go, td, Ji = O(() => {
  Hr = (A) => {
    switch (A) {
      case "int8":
        return 3;
      case "uint8":
        return 2;
      case "bool":
        return 9;
      case "int16":
        return 5;
      case "uint16":
        return 4;
      case "int32":
        return 6;
      case "uint32":
        return 12;
      case "float16":
        return 10;
      case "float32":
        return 1;
      case "float64":
        return 11;
      case "string":
        return 8;
      case "int64":
        return 7;
      case "uint64":
        return 13;
      case "int4":
        return 22;
      case "uint4":
        return 21;
      default:
        throw new Error(`unsupported data type: ${A}`);
    }
  }, Yp = (A) => {
    switch (A) {
      case 3:
        return "int8";
      case 2:
        return "uint8";
      case 9:
        return "bool";
      case 5:
        return "int16";
      case 4:
        return "uint16";
      case 6:
        return "int32";
      case 12:
        return "uint32";
      case 10:
        return "float16";
      case 1:
        return "float32";
      case 11:
        return "float64";
      case 8:
        return "string";
      case 7:
        return "int64";
      case 13:
        return "uint64";
      case 22:
        return "int4";
      case 21:
        return "uint4";
      default:
        throw new Error(`unsupported data type: ${A}`);
    }
  }, qr = (A, g) => {
    let E = [-1, 4, 1, 1, 2, 2, 4, 8, -1, 1, 2, 8, 4, 8, -1, -1, -1, -1, -1, -1, -1, 0.5, 0.5][A], Q = typeof g == "number" ? g : g.reduce((R, C) => R * C, 1);
    return E > 0 ? Math.ceil(Q * E) : void 0;
  }, Zp = (A) => {
    switch (A) {
      case "float16":
        return typeof Float16Array < "u" && Float16Array.from ? Float16Array : Uint16Array;
      case "float32":
        return Float32Array;
      case "uint8":
        return Uint8Array;
      case "int8":
        return Int8Array;
      case "uint16":
        return Uint16Array;
      case "int16":
        return Int16Array;
      case "int32":
        return Int32Array;
      case "bool":
        return Uint8Array;
      case "float64":
        return Float64Array;
      case "uint32":
        return Uint32Array;
      case "int64":
        return BigInt64Array;
      case "uint64":
        return BigUint64Array;
      default:
        throw new Error(`unsupported type: ${A}`);
    }
  }, Qp = (A) => {
    switch (A) {
      case "verbose":
        return 0;
      case "info":
        return 1;
      case "warning":
        return 2;
      case "error":
        return 3;
      case "fatal":
        return 4;
      default:
        throw new Error(`unsupported logging level: ${A}`);
    }
  }, bo = (A) => A === "float32" || A === "float16" || A === "int32" || A === "int64" || A === "uint32" || A === "uint8" || A === "bool" || A === "uint4" || A === "int4", go = (A) => A === "float32" || A === "float16" || A === "int32" || A === "int64" || A === "uint32" || A === "uint64" || A === "int8" || A === "uint8" || A === "bool", td = (A) => {
    switch (A) {
      case "none":
        return 0;
      case "cpu":
        return 1;
      case "cpu-pinned":
        return 2;
      case "texture":
        return 3;
      case "gpu-buffer":
        return 4;
      case "ml-tensor":
        return 5;
      default:
        throw new Error(`unsupported data location: ${A}`);
    }
  };
}), jr, Yi = O(() => {
  oo(), jr = async (A) => {
    if (typeof A == "string") {
      let g = await fetch(A);
      if (!g.ok) throw new Error(`failed to load external data file: ${A}`);
      let E = g.headers.get("Content-Length"), Q = E ? parseInt(E, 10) : 0;
      if (Q < 1073741824) return new Uint8Array(await g.arrayBuffer());
      {
        if (!g.body) throw new Error(`failed to load external data file: ${A}, no response body.`);
        let R = g.body.getReader(), C;
        try {
          C = new ArrayBuffer(Q);
        } catch (U) {
          if (U instanceof RangeError) {
            let M = Math.ceil(Q / 65536);
            C = new WebAssembly.Memory({ initial: M, maximum: M }).buffer;
          } else throw U;
        }
        let i = 0;
        for (; ; ) {
          let { done: U, value: M } = await R.read();
          if (U) break;
          let I = M.byteLength;
          new Uint8Array(C, i, I).set(M), i += I;
        }
        return new Uint8Array(C, 0, Q);
      }
    } else return A instanceof Blob ? new Uint8Array(await A.arrayBuffer()) : A instanceof Uint8Array ? A : new Uint8Array(A);
  };
}), Cg, ao, so, yr, Ng, zr, uo, lo, ed, fo, co, po, qi = O(() => {
  Xp(), Jp(), Ji(), Ke(), mo(), Yi(), Cg = (A, g) => {
    xt()._OrtInit(A, g) !== 0 && ht("Can't initialize onnxruntime.");
  }, ao = async (A) => {
    Cg(A.wasm.numThreads, Qp(A.logLevel));
  }, so = async (A, g) => {
  }, yr = /* @__PURE__ */ new Map(), Ng = (A) => {
    let g = xt(), E = g.stackSave();
    try {
      let Q = g.stackAlloc(8);
      return g._OrtGetInputOutputCount(A, Q, Q + 4) !== 0 && ht("Can't get session input/output count."), [g.HEAP32[Q / 4], g.HEAP32[Q / 4 + 1]];
    } finally {
      g.stackRestore(E);
    }
  }, zr = (A) => {
    let g = xt(), E = g._malloc(A.byteLength);
    if (E === 0) throw new Error(`Can't create a session. failed to allocate a buffer of size ${A.byteLength}.`);
    return g.HEAPU8.set(A, E), [E, A.byteLength];
  }, uo = async (A, g) => {
    let E, Q, R = xt();
    Array.isArray(A) ? [E, Q] = A : A.buffer === R.HEAPU8.buffer ? [E, Q] = [A.byteOffset, A.byteLength] : [E, Q] = zr(A);
    let C = 0, i = 0, U = [], M = [], I = [];
    try {
      if ([i, U] = Kp(g), g?.externalData && R.mountExternalData) {
        let P = [];
        for (let a of g.externalData) {
          let x = typeof a == "string" ? a : a.path;
          P.push(jr(typeof a == "string" ? a : a.data).then((p) => {
            R.mountExternalData(x, p);
          }));
        }
        await Promise.all(P);
      }
      for (let P of g?.executionProviders ?? []) if ((typeof P == "string" ? P : P.name) === "webnn") {
        if (R.shouldTransferToMLTensor = !1, R.currentContext) throw new Error("WebNN execution provider is already set.");
        if (typeof P != "string") {
          let a = P, x = a?.context, p = a?.gpuDevice, l = a?.deviceType, QA = a?.numThreads, IA = a?.powerPreference;
          x ? R.currentContext = x : p ? R.currentContext = await navigator.ml.createContext(p) : R.currentContext = await navigator.ml.createContext({ deviceType: l, numThreads: QA, powerPreference: IA });
        } else R.currentContext = await navigator.ml.createContext();
        break;
      }
      C = await R._OrtCreateSession(E, Q, i), C === 0 && ht("Can't create a session."), R.currentContext && (R.jsepRegisterMLContext(C, R.currentContext), R.currentContext = void 0, R.shouldTransferToMLTensor = !0);
      let [o, N] = Ng(C), y = !!g?.enableGraphCapture, S = [], K = [], L = [];
      for (let P = 0; P < o; P++) {
        let a = R._OrtGetInputName(C, P);
        a === 0 && ht("Can't get an input name."), M.push(a), S.push(R.UTF8ToString(a));
      }
      for (let P = 0; P < N; P++) {
        let a = R._OrtGetOutputName(C, P);
        a === 0 && ht("Can't get an output name."), I.push(a);
        let x = R.UTF8ToString(a);
        K.push(x);
      }
      return yr.set(C, [C, M, I, null, y, !1]), [C, S, K];
    } catch (o) {
      throw M.forEach((N) => R._OrtFree(N)), I.forEach((N) => R._OrtFree(N)), C !== 0 && R._OrtReleaseSession(C), o;
    } finally {
      R._free(E), i !== 0 && R._OrtReleaseSessionOptions(i), U.forEach((o) => R._free(o)), R.unmountExternalData?.();
    }
  }, lo = (A) => {
    let g = xt(), E = yr.get(A);
    if (!E) throw new Error(`cannot release session. invalid session id: ${A}`);
    let [Q, R, C, i, U] = E;
    i && (U && g._OrtClearBoundOutputs(i.handle), g._OrtReleaseBinding(i.handle)), g.jsepOnReleaseSession?.(A), R.forEach((M) => g._OrtFree(M)), C.forEach((M) => g._OrtFree(M)), g._OrtReleaseSession(Q), yr.delete(A);
  }, ed = (A, g, E, Q, R, C = !1) => {
    if (!A) {
      g.push(0);
      return;
    }
    let i = xt(), U = A[0], M = A[1], I = A[3], o, N;
    if (U === "string" && (I === "gpu-buffer" || I === "ml-tensor")) throw new Error("String tensor is not supported on GPU.");
    if (C && I !== "gpu-buffer") throw new Error(`External buffer must be provided for input/output index ${R} when enableGraphCapture is true.`);
    if (I === "gpu-buffer") {
      let K = A[2].gpuBuffer;
      N = qr(Hr(U), M);
      let L = i.jsepRegisterBuffer;
      if (!L) throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');
      o = L(Q, R, K, N);
    } else if (I === "ml-tensor") {
      let K = A[2].mlTensor;
      N = qr(Hr(U), M);
      let L = i.jsepRegisterMLTensor;
      if (!L) throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');
      o = L(K, Hr(U), M);
    } else {
      let K = A[2];
      if (Array.isArray(K)) {
        N = 4 * K.length, o = i._malloc(N), E.push(o);
        let L = o / 4;
        for (let b = 0; b < K.length; b++) {
          if (typeof K[b] != "string") throw new TypeError(`tensor data at index ${b} is not a string`);
          i.HEAPU32[L++] = Tt(K[b], E);
        }
      } else N = K.byteLength, o = i._malloc(N), E.push(o), i.HEAPU8.set(new Uint8Array(K.buffer, K.byteOffset, N), o);
    }
    let y = i.stackSave(), S = i.stackAlloc(4 * M.length);
    try {
      let K = S / 4;
      M.forEach((b) => i.HEAP32[K++] = b);
      let L = i._OrtCreateTensor(Hr(U), o, N, S, M.length, td(I));
      L === 0 && ht(`Can't create tensor for input/output. session=${Q}, index=${R}.`), g.push(L);
    } finally {
      i.stackRestore(y);
    }
  }, fo = async (A, g, E, Q, R, C) => {
    let i = xt(), U = yr.get(A);
    if (!U) throw new Error(`cannot run inference. invalid session id: ${A}`);
    let M = U[0], I = U[1], o = U[2], N = U[3], y = U[4];
    U[5];
    let S = g.length, K = Q.length, L = 0, b = [], P = [], a = [], x = [], p = i.stackSave(), l = i.stackAlloc(S * 4), QA = i.stackAlloc(S * 4), IA = i.stackAlloc(K * 4), m = i.stackAlloc(K * 4);
    try {
      i.jsepOnRunStart?.(M), [L, b] = jp(C);
      for (let V = 0; V < S; V++) ed(E[V], P, x, A, g[V], y);
      for (let V = 0; V < K; V++) ed(R[V], a, x, A, S + Q[V], y);
      let BA = l / 4, nA = QA / 4, EA = IA / 4, pA = m / 4;
      for (let V = 0; V < S; V++) i.HEAPU32[BA++] = P[V], i.HEAPU32[nA++] = I[g[V]];
      for (let V = 0; V < K; V++) i.HEAPU32[EA++] = a[V], i.HEAPU32[pA++] = o[Q[V]];
      let FA;
      FA = await i._OrtRun(M, QA, l, S, m, K, IA, L), FA !== 0 && ht("failed to call OrtRun().");
      let DA = [];
      for (let V = 0; V < K; V++) {
        let UA = i.HEAPU32[IA / 4 + V];
        if (UA === a[V]) {
          DA.push(R[V]);
          continue;
        }
        let ZA = i.stackSave(), wA = i.stackAlloc(4 * 4), LA = !1, _, $ = 0;
        try {
          i._OrtGetTensorData(UA, wA, wA + 4, wA + 8, wA + 12) !== 0 && ht(`Can't access output tensor data on index ${V}.`);
          let hA = wA / 4, yA = i.HEAPU32[hA++];
          $ = i.HEAPU32[hA++];
          let TA = i.HEAPU32[hA++], KA = i.HEAPU32[hA++], NA = [];
          for (let u = 0; u < KA; u++) NA.push(i.HEAPU32[TA / 4 + u]);
          i._OrtFree(TA);
          let oA = NA.reduce((u, AA) => u * AA, 1);
          _ = Yp(yA);
          let RA = N?.outputPreferredLocations[Q[V]];
          if (_ === "string") {
            if (RA === "gpu-buffer" || RA === "ml-tensor") throw new Error("String tensor is not supported on GPU.");
            let u = [], AA = $ / 4;
            for (let MA = 0; MA < oA; MA++) {
              let cA = i.HEAPU32[AA++], WA = MA === oA - 1 ? void 0 : i.HEAPU32[AA] - cA;
              u.push(i.UTF8ToString(cA, WA));
            }
            DA.push([_, NA, u, "cpu"]);
          } else if (RA === "gpu-buffer" && oA > 0) {
            let u = i.jsepGetBuffer;
            if (!u) throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');
            let AA = u($), MA = qr(yA, oA);
            if (MA === void 0 || !bo(_)) throw new Error(`Unsupported data type: ${_}`);
            LA = !0, DA.push([_, NA, { gpuBuffer: AA, download: i.jsepCreateDownloader(AA, MA, _), dispose: () => {
              i._OrtReleaseTensor(UA);
            } }, "gpu-buffer"]);
          } else if (RA === "ml-tensor" && oA > 0) {
            let u = i.jsepEnsureTensor;
            if (!u) throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');
            if (qr(yA, oA) === void 0 || !go(_)) throw new Error(`Unsupported data type: ${_}`);
            let AA = await u($, yA, NA, !1);
            LA = !0, DA.push([_, NA, { mlTensor: AA, download: i.jsepCreateMLTensorDownloader($, _), dispose: () => {
              i.jsepReleaseTensorId($), i._OrtReleaseTensor(UA);
            } }, "ml-tensor"]);
          } else {
            let u = Zp(_), AA = new u(oA);
            new Uint8Array(AA.buffer, AA.byteOffset, AA.byteLength).set(i.HEAPU8.subarray($, $ + AA.byteLength)), DA.push([_, NA, AA, "cpu"]);
          }
        } finally {
          i.stackRestore(ZA), _ === "string" && $ && i._free($), LA || i._OrtReleaseTensor(UA);
        }
      }
      return N && !y && (i._OrtClearBoundOutputs(N.handle), yr.set(A, [M, I, o, N, y, !1])), DA;
    } finally {
      i.stackRestore(p), P.forEach((BA) => i._OrtReleaseTensor(BA)), a.forEach((BA) => i._OrtReleaseTensor(BA)), x.forEach((BA) => i._free(BA)), L !== 0 && i._OrtReleaseRunOptions(L), b.forEach((BA) => i._free(BA));
    }
  }, co = (A) => {
    let g = xt(), E = yr.get(A);
    if (!E) throw new Error("invalid session id");
    let Q = E[0], R = g._OrtEndProfiling(Q);
    R === 0 && ht("Can't get an profile file name."), g._OrtFree(R);
  }, po = (A) => {
    let g = [];
    for (let E of A) {
      let Q = E[2];
      !Array.isArray(Q) && "buffer" in Q && g.push(Q.buffer);
    }
    return g;
  };
}), Je, Kt, Xr, xo, To, yo, Zi, Qi, xr, Tr, Gg, rd, nd, od, id, ad, sd, ud, ta = O(() => {
  Yt(), qi(), Ke(), Vr(), Je = () => !!z.wasm.proxy && typeof document < "u", Xr = !1, xo = !1, To = !1, Qi = /* @__PURE__ */ new Map(), xr = (A, g) => {
    let E = Qi.get(A);
    E ? E.push(g) : Qi.set(A, [g]);
  }, Tr = () => {
    if (Xr || !xo || To || !Kt) throw new Error("worker not ready");
  }, Gg = (A) => {
    switch (A.data.type) {
      case "init-wasm":
        Xr = !1, A.data.err ? (To = !0, Zi[1](A.data.err)) : (xo = !0, Zi[0]()), yo && (URL.revokeObjectURL(yo), yo = void 0);
        break;
      case "init-ep":
      case "copy-from":
      case "create":
      case "release":
      case "run":
      case "end-profiling": {
        let g = Qi.get(A.data.type);
        A.data.err ? g.shift()[1](A.data.err) : g.shift()[0](A.data.out);
        break;
      }
    }
  }, rd = async () => {
    if (!xo) {
      if (Xr) throw new Error("multiple calls to 'initWasm()' detected.");
      if (To) throw new Error("previous call to 'initWasm()' failed.");
      if (Xr = !0, Je()) return new Promise((A, g) => {
        Kt?.terminate(), Wp().then(([E, Q]) => {
          try {
            Kt = Q, Kt.onerror = (C) => g(C), Kt.onmessage = Gg, Zi = [A, g];
            let R = { type: "init-wasm", in: z };
            Kt.postMessage(R), yo = E;
          } catch (R) {
            g(R);
          }
        }, g);
      });
      try {
        await io(z.wasm), await ao(z), xo = !0;
      } catch (A) {
        throw To = !0, A;
      } finally {
        Xr = !1;
      }
    }
  }, nd = async (A) => {
    if (Je()) return Tr(), new Promise((g, E) => {
      xr("init-ep", [g, E]);
      let Q = { type: "init-ep", in: { epName: A, env: z } };
      Kt.postMessage(Q);
    });
    await so(z, A);
  }, od = async (A) => Je() ? (Tr(), new Promise((g, E) => {
    xr("copy-from", [g, E]);
    let Q = { type: "copy-from", in: { buffer: A } };
    Kt.postMessage(Q, [A.buffer]);
  })) : zr(A), id = async (A, g) => {
    if (Je()) {
      if (g?.preferredOutputLocation) throw new Error('session option "preferredOutputLocation" is not supported for proxy.');
      return Tr(), new Promise((E, Q) => {
        xr("create", [E, Q]);
        let R = { type: "create", in: { model: A, options: { ...g } } }, C = [];
        A instanceof Uint8Array && C.push(A.buffer), Kt.postMessage(R, C);
      });
    } else return uo(A, g);
  }, ad = async (A) => {
    if (Je()) return Tr(), new Promise((g, E) => {
      xr("release", [g, E]);
      let Q = { type: "release", in: A };
      Kt.postMessage(Q);
    });
    lo(A);
  }, sd = async (A, g, E, Q, R, C) => {
    if (Je()) {
      if (E.some((i) => i[3] !== "cpu")) throw new Error("input tensor on GPU is not supported for proxy.");
      if (R.some((i) => i)) throw new Error("pre-allocated output tensor is not supported for proxy.");
      return Tr(), new Promise((i, U) => {
        xr("run", [i, U]);
        let M = E, I = { type: "run", in: { sessionId: A, inputIndices: g, inputs: M, outputIndices: Q, options: C } };
        Kt.postMessage(I, po(M));
      });
    } else return fo(A, g, E, Q, R, C);
  }, ud = async (A) => {
    if (Je()) return Tr(), new Promise((g, E) => {
      xr("end-profiling", [g, E]);
      let Q = { type: "end-profiling", in: A };
      Kt.postMessage(Q);
    });
    co(A);
  };
}), ld, Mg, wo, fd = O(() => {
  Yt(), ta(), Ji(), oo(), Yi(), ld = (A, g) => {
    switch (A.location) {
      case "cpu":
        return [A.type, A.dims, A.data, "cpu"];
      case "gpu-buffer":
        return [A.type, A.dims, { gpuBuffer: A.gpuBuffer }, "gpu-buffer"];
      case "ml-tensor":
        return [A.type, A.dims, { mlTensor: A.mlTensor }, "ml-tensor"];
      default:
        throw new Error(`invalid data location: ${A.location} for ${g()}`);
    }
  }, Mg = (A) => {
    switch (A[3]) {
      case "cpu":
        return new yt(A[0], A[2], A[1]);
      case "gpu-buffer": {
        let g = A[0];
        if (!bo(g)) throw new Error(`not supported data type: ${g} for deserializing GPU tensor`);
        let { gpuBuffer: E, download: Q, dispose: R } = A[2];
        return yt.fromGpuBuffer(E, { dataType: g, dims: A[1], download: Q, dispose: R });
      }
      case "ml-tensor": {
        let g = A[0];
        if (!go(g)) throw new Error(`not supported data type: ${g} for deserializing MLTensor tensor`);
        let { mlTensor: E, download: Q, dispose: R } = A[2];
        return yt.fromMLTensor(E, { dataType: g, dims: A[1], download: Q, dispose: R });
      }
      default:
        throw new Error(`invalid data location: ${A[3]}`);
    }
  }, wo = class {
    async fetchModelAndCopyToWasmMemory(A) {
      return od(await jr(A));
    }
    async loadModel(A, g) {
      Fe();
      let E;
      typeof A == "string" ? E = await this.fetchModelAndCopyToWasmMemory(A) : E = A, [this.sessionId, this.inputNames, this.outputNames] = await id(E, g), Ce();
    }
    async dispose() {
      return ad(this.sessionId);
    }
    async run(A, g, E) {
      Fe();
      let Q = [], R = [];
      Object.entries(A).forEach((N) => {
        let y = N[0], S = N[1], K = this.inputNames.indexOf(y);
        if (K === -1) throw new Error(`invalid input '${y}'`);
        Q.push(S), R.push(K);
      });
      let C = [], i = [];
      Object.entries(g).forEach((N) => {
        let y = N[0], S = N[1], K = this.outputNames.indexOf(y);
        if (K === -1) throw new Error(`invalid output '${y}'`);
        C.push(S), i.push(K);
      });
      let U = Q.map((N, y) => ld(N, () => `input "${this.inputNames[R[y]]}"`)), M = C.map((N, y) => N ? ld(N, () => `output "${this.outputNames[i[y]]}"`) : null), I = await sd(this.sessionId, R, U, i, M, E), o = {};
      for (let N = 0; N < I.length; N++) o[this.outputNames[i[N]]] = C[N] ?? Mg(I[N]);
      return Ce(), o;
    }
    startProfiling() {
    }
    endProfiling() {
      ud(this.sessionId);
    }
  };
}), pd = {};
Or(pd, { OnnxruntimeWebAssemblyBackend: () => vo, initializeFlags: () => cd, wasmBackend: () => Ug });
var cd, vo, Ug, dd = O(() => {
  Yt(), ta(), fd(), Vr(), cd = () => {
    if ((typeof z.wasm.initTimeout != "number" || z.wasm.initTimeout < 0) && (z.wasm.initTimeout = 0), z.wasm.simd === !1 && console.warn('Deprecated property "env.wasm.simd" is set to false. non-SIMD build is no longer provided, and this setting will be ignored.'), typeof z.wasm.proxy != "boolean" && (z.wasm.proxy = !1), typeof z.wasm.trace != "boolean" && (z.wasm.trace = !1), typeof z.wasm.numThreads != "number" || !Number.isInteger(z.wasm.numThreads) || z.wasm.numThreads <= 0) if (typeof self < "u" && !self.crossOriginIsolated) z.wasm.numThreads = 1;
    else {
      let A = typeof navigator > "u" ? Co("node:os").cpus().length : navigator.hardwareConcurrency;
      z.wasm.numThreads = Math.min(4, Math.ceil((A || 1) / 2));
    }
  }, vo = class {
    async init(A) {
      cd(), await rd(), await nd(A);
    }
    async createInferenceSessionHandler(A, g) {
      let E = new wo();
      return await E.loadModel(A, g), Promise.resolve(E);
    }
  }, Ug = new vo();
});
Yt();
Yt();
Yt();
var Ds = "1.20.1", mO = Mo;
{
  let A = (Fp(), sn(Bp)).onnxjsBackend;
  nr("webgl", A, -10);
}
{
  let A = (dd(), sn(pd)).wasmBackend;
  nr("cpu", A, 10), nr("wasm", A, 10);
}
Object.defineProperty(z.versions, "web", { value: Ds, enumerable: !0 });
/*! Bundled license information:

long/index.js:
  (**
   * @license
   * Copyright 2009 The Closure Library Authors
   * Copyright 2020 Daniel Wirtz / The long.js Authors.
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *     http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *
   * SPDX-License-Identifier: Apache-2.0
   *)
*/
var Ort = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  get InferenceSession() {
    return Yd;
  },
  get TRACE() {
    return Ts;
  },
  get TRACE_FUNC_BEGIN() {
    return Fe;
  },
  get TRACE_FUNC_END() {
    return Ce;
  },
  get Tensor() {
    return yt;
  },
  get TrainingSession() {
    return Qd;
  },
  default: mO,
  get env() {
    return z;
  },
  get registerBackend() {
    return nr;
  }
});
class OnnxWebRuntime {
  #A = null;
  #I = [];
  constructor({ ort: g = Ort, basePath: E = "/onnx/", numThreads: Q = navigator.hardwareConcurrency } = {}) {
    this.#A = g, this.#A.env.wasm.wasmPaths = E, this.#A.env.wasm.numThreads = Q;
  }
  destroy() {
    this.#I = [];
  }
  async loadSession(g) {
    return this.#I[g[1]] || (this.#I[g[1]] = await this.#A.InferenceSession.create(g[1])), Promise.resolve(this.#I[g[1]]);
  }
  async generate(g, E, Q = 0) {
    const R = {
      input: new this.#A.Tensor("int64", g.phoneme_ids, [1, g.phoneme_ids.length]),
      input_lengths: new this.#A.Tensor("int64", [g.phoneme_ids.length]),
      scales: new this.#A.Tensor("float32", [
        E[0].inference.noise_scale,
        E[0].inference.length_scale,
        E[0].inference.noise_w
      ])
    };
    if (Object.keys(E[0].speaker_id_map).length) {
      if (Q >= E[0].num_speakers)
        throw new Error(`Speaker ${Q} does not exist`);
      R.sid = new this.#A.Tensor("int64", [Q]);
    }
    const {
      output: { data: C }
    } = await this.loadSession(E).then(async (I) => I.run(R)), i = this.#g(C, E[0].audio.sample_rate), U = new Blob([i.wavBuffer], { type: "audio/x-wav" }), M = Math.floor(i.duration * 1e3);
    return {
      phonemeData: g,
      file: U,
      duration: M
    };
  }
  #g(g, E, Q = 1) {
    const R = g.length, C = 44, i = new DataView(new ArrayBuffer(R * Q * 2 + C));
    i.setUint32(0, 1179011410, !0), i.setUint32(4, i.buffer.byteLength - 8, !0), i.setUint32(8, 1163280727, !0), i.setUint32(12, 544501094, !0), i.setUint32(16, 16, !0), i.setUint16(20, 1, !0), i.setUint16(22, Q, !0), i.setUint32(24, E, !0), i.setUint32(28, Q * 2 * E, !0), i.setUint16(32, Q * 2, !0), i.setUint16(34, 16, !0), i.setUint32(36, 1635017060, !0), i.setUint32(40, 2 * R, !0);
    let U = C;
    for (let o = 0; o < R; o++) {
      const N = g[o];
      N >= 1 ? i.setInt16(U, 32767, !0) : N <= -1 ? i.setInt16(U, -32768, !0) : i.setInt16(U, N * 32768 | 0, !0), U += 2;
    }
    const M = i.buffer, I = R / (E * Q);
    return { wavBuffer: M, duration: I };
  }
}
let onnxRuntime = null;
self.onmessage = ({ data: { type: A, data: g } }) => {
  switch (A) {
    case "constructor":
      onnxRuntime = new OnnxWebRuntime(g || {});
      break;
    case "destroy":
      onnxRuntime.destroy();
      break;
    case "loadSession":
      onnxRuntime.loadSession(...g || []).then(() => self.postMessage(null));
      break;
    case "generate":
      onnxRuntime.generate(...g || []).then(self.postMessage);
      break;
    default:
      throw new Error("Unknown type " + A);
  }
};
