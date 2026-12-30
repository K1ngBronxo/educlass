import { buildIndex } from "./resource-index";
self.onmessage = ({ data }: MessageEvent<string[][]>) => {
  const result = buildIndex(data);
  self.postMessage(result, { transfer: [result.ids.buffer, result.offsets.buffer] });
};
