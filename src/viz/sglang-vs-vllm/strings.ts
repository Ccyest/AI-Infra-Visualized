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

export const MODULES = {
  title: { zh: "模块调用关系", en: "Module calls" },
  forward: { zh: "模型前向", en: "Forward pass" },
  transfer: { zh: "跨机 KV", en: "Remote KV" },
  local: { zh: "进程内调用", en: "In process" },
  remote: { zh: "跨进程消息", en: "Across processes" },
  kv: { zh: "KV 数据", en: "KV data" },
  rank: { zh: "TP rank 进程", en: "TP rank process" },
  core: { zh: "EngineCore 进程", en: "EngineCore process" },
  worker: { zh: "GPU Worker 进程", en: "GPU worker process" },
  prefill: { zh: "Prefill 卡", en: "Prefill GPU" },
  allocate: { zh: "预分配队列", en: "Prealloc queue" },
  pending: { zh: "传输队列", en: "Transfer queue" },
  receiver: { zh: "KV 接收端", en: "KV receiver" },
  done: { zh: "已就绪", en: "Ready" },
  plan: { zh: "传输计划", en: "Transfer plan" },
  source: { zh: "源码", en: "Source code" },
  detail: { zh: "模块分工与源码对照", en: "Module comparison and sources" },
  oneRank: { zh: "以一个 TP rank 为例", en: "One TP rank shown" },
  sglForward: {
    zh: "Scheduler 调用 SchedulePlanner 给请求排序，把 ScheduleBatch 传给同进程的 TpModelWorker。它构造 ForwardBatch，再调用 ModelRunner。",
    en: "The scheduler asks SchedulePlanner for the queue order and passes a ScheduleBatch to TpModelWorker. The worker builds a ForwardBatch and calls ModelRunner in the same process.",
  },
  vlForward: {
    zh: "EngineCore 调用 Scheduler，再把计划交给 MultiprocExecutor。它通过 RPC 下发到 Worker 进程，由 Worker 调用 GPUModelRunner。",
    en: "EngineCore calls the scheduler and passes its plan to MultiprocExecutor. It sends the plan over RPC to a worker, which calls GPUModelRunner.",
  },
  sglTransfer: {
    zh: "decode 调度器先预分配 KV 空间，再通过传输队列查询本地接收端。各 rank 一起确认是否就绪。",
    en: "The decode scheduler preallocates KV space, then polls local receivers through the transfer queue. The ranks agree on readiness.",
  },
  vlTransfer: {
    zh: "Scheduler 分配 KV 块，调度端的 Connector 安排传输。Worker 端的 Connector 接收 KV 并向 EngineCore 回报完成状态。",
    en: "The scheduler allocates blocks and uses the scheduler connector to plan a transfer. The worker connector receives KV and reports completion to EngineCore.",
  },
} satisfies Record<string, Localized>;

export const MODULE_ACTIONS = {
  intro: { zh: "准备调度", en: "Ready to schedule" },
  priority: { zh: "给请求排序", en: "Rank requests" },
  budget: { zh: "分配 token 预算", en: "Assign tokens" },
  ordered: { zh: "返回队列顺序", en: "Queue order" },
  planned: { zh: "返回调度计划", en: "Return plan" },
  batch: { zh: "传递 batch", en: "Pass batch" },
  dispatch: { zh: "调用执行器", en: "Call executor" },
  pack: { zh: "准备前向输入", en: "Build inputs" },
  send: { zh: "跨进程下发计划", en: "Send plan via RPC" },
  forward: { zh: "调用模型执行器", en: "Call model runner" },
  run: { zh: "执行前向计算", en: "Run forward pass" },
  allocate: { zh: "预留 KV 空间", en: "Reserve KV space" },
  reserved: { zh: "分配完成", en: "Space reserved" },
  enqueue: { zh: "进入传输队列", en: "Queue transfer" },
  plan: { zh: "生成传输计划", en: "Build transfer plan" },
  poll: { zh: "查询本地接收端", en: "Poll receiver" },
  issue: { zh: "下发传输计划", en: "Send transfer plan" },
  receive: { zh: "接收 KV 块", en: "Receive KV blocks" },
  sync: { zh: "汇总各 rank 状态", en: "Check all TP ranks" },
  report: { zh: "跨进程回报完成", en: "Report completion" },
  admit: { zh: "回到等待队列", en: "Return to queue" },
  scope: { zh: "单个 TP rank · 步长不代表耗时", en: "One TP rank \u00b7 Call order only" },
} satisfies Record<string, Localized>;

export const QUEUE = {
  title: { zh: "Prefill 排队顺序", en: "Prefill queue" },
  arrival: { zh: "到达顺序", en: "Arrival order" },
  warm: { zh: "命中 5 万 token", en: "50k cached tokens" },
  policy: { zh: "调度策略", en: "Scheduling policy" },
  order: { zh: "排队顺序", en: "Queue order" },
  combined: { zh: "优先级 + LPM", en: "Priority + LPM" },
  priority: { zh: "优先级", en: "Priority" },
  window: { zh: "FCFS + 缓存重排", en: "FCFS + cache reordering" },
  key: { zh: "A 为离线任务，B、C 为在线请求。数字表示命中的 token 数。", en: "A is offline. B and C are online. Counts show cached tokens." },
} satisfies Record<string, Localized>;
