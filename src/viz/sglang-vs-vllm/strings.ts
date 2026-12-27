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
  large: { zh: "≥16 卡配对", en: "Matched · 16+ GPUs" },
  all: { zh: "全部", en: "All" },
  matching: {
    zh: "同模型、负载、硬件、卡数、并行配置、并发、精度、投机解码和 KV 卸载设置。两次测试的日期和软件版本可能不同。",
    en: "Pairs match on model, workload, hardware, chip count, parallelism, concurrency, precision, speculative decoding and KV offload. Dates and software versions can differ.",
  },
  model: { zh: "模型与负载", en: "Model and workload" },
  hw: { zh: "硬件", en: "Hardware" },
  config: { zh: "配置", en: "Configuration" },
  chips: { zh: "卡", en: " chips" },
  conc: { zh: "并发", en: "conc." },
  peaks: { zh: "各自峰值", en: "Separate peaks" },
  mismatch: { zh: "峰值来自不同配置", en: "Different peak configurations" },
  draft: { zh: "草稿模型不同", en: "Different draft models" },
  one: { zh: "仅一方有记录", en: "Only one engine reported" },
  throughput: { zh: "单卡输出", en: "Output per chip" },
  speed: { zh: "单用户速度", en: "Mean per user" },
  ttft: { zh: "首 token 延迟", en: "First token" },
  details: { zh: "测试配置与来源", en: "Run details and sources" },
  source: { zh: "原始记录", en: "Source data" },
} satisfies Record<string, Localized>;
