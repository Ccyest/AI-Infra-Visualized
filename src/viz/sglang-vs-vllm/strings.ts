import type { Localized } from "../../lib/i18n";

export const CACHE = {
  shared: { zh: "公共前缀", en: "Shared prefix" },
  page: { zh: "SGLang 页大小", en: "SGLang page size" },
  hit: { zh: "复用", en: "Reused" },
  partial: { zh: "相同但需重算", en: "Shared, recomputed" },
  block: { zh: "每块 16 个 token", en: "16 tokens per block" },
} satisfies Record<string, Localized>;

export const RL = {
  title: { zh: "MoE 路由回放", en: "MoE routing replay" },
  off: { zh: "重新选", en: "Recompute" },
  on: { zh: "回放", en: "Replay" },
  rollout: { zh: "采样", en: "Rollout" },
  train: { zh: "训练", en: "Training" },
  match: { zh: "两个专家都相同", en: "Both experts match" },
  change: { zh: "第二个专家变了", en: "Second expert changed" },
} satisfies Record<string, Localized>;

export const BENCH = {
  title: { zh: "SGLang 相对 vLLM 的变化", en: "SGLang relative to vLLM" },
  better: { zh: "更优", en: "ahead" },
  conc: { zh: "并发", en: "Conc." },
  throughput: { zh: "单卡吞吐", en: "Throughput per GPU" },
  shortThroughput: { zh: "单卡吞吐", en: "Per GPU" },
  speed: { zh: "单用户速度", en: "Speed per user" },
  shortSpeed: { zh: "单用户", en: "Per user" },
  ttft: { zh: "P95 首 token 延迟", en: "P95 TTFT" },
  noData: { zh: "未报告", en: "Not reported" },
  matching: {
    zh: "同模型、负载、硬件、卡数、并行配置、并发、精度、投机解码和 KV 卸载设置。测试日期和软件版本可能不同。",
    en: "Pairs match on model, workload, hardware, GPU count, parallelism, concurrency, precision, speculative decoding and KV offload. Dates and software versions may differ.",
  },
} satisfies Record<string, Localized>;

export const FLOW = {
  title: { zh: "请求路径 · TP = 2", en: "Request path · TP = 2" },
  request: { zh: "请求", en: "Request" },
  plan: { zh: "调度结果", en: "Schedule" },
  sgl: {
    zh: "SGLang 的 TokenizerManager 把请求发给第一个 Scheduler。它向另一个 Scheduler 广播请求，各自调用进程内的 TpModelWorker 驱动 GPU。",
    en: "SGLang’s TokenizerManager sends the request to the first scheduler, which broadcasts it to its peer. Each scheduler calls its own TpModelWorker to run the forward pass.",
  },
  vllm: {
    zh: "vLLM V1 的 AsyncLLM 把请求发给 EngineCore，由它统一调度，再把调度结果发给两个 GPU Worker。",
    en: "vLLM V1’s AsyncLLM sends the request to EngineCore, which schedules it once and sends the result to both GPU workers.",
  },
} satisfies Record<string, Localized>;
