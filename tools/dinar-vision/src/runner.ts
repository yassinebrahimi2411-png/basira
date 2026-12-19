import type { InferenceRunner } from './detector.js';

/** Minimal structural type of onnxruntime-web / onnxruntime-node / onnxruntime-react-native. */
export interface OrtLike {
  InferenceSession: { create(model: any, options?: any): Promise<any> };
  Tensor: new (type: string, data: Float32Array, dims: number[]) => any;
}

export interface OrtRunnerOptions {
  /** Execution providers, best first. Web default: ['webgpu','wasm']. */
  executionProviders?: any[];
}

/**
 * Wrap an ONNX Runtime session as an InferenceRunner.
 * `ort` is injected, so this library has no hard dependency on any runtime:
 *   import * as ort from 'onnxruntime-web';             // browser
 *   import * as ort from 'onnxruntime-node';            // Node / Electron
 *   import * as ort from 'onnxruntime-react-native';    // React Native
 */
export async function createOrtRunner(ort: OrtLike, model: string | Uint8Array | ArrayBuffer, opts: OrtRunnerOptions = {}): Promise<InferenceRunner> {
  const session = await ort.InferenceSession.create(model, {
    executionProviders: opts.executionProviders ?? ['webgpu', 'wasm'],
    graphOptimizationLevel: 'all',
  });
  const inName: string = session.inputNames[0];
  const outName: string = session.outputNames[0];
  return {
    async run(input, size) {
      const feeds = { [inName]: new ort.Tensor('float32', input, [1, 3, size, size]) };
      const out = await session.run(feeds);
      const t = out[outName];
      return { data: t.data as Float32Array, dims: Array.from(t.dims as ArrayLike<number>) };
    },
  };
}
