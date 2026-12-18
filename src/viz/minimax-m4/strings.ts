import type { Localized } from "../../lib/i18n";

/** 本课可视化的全部界面文案(zh / en)。数字全部来自 MiniMax-M4 technical report。 */

/* 配色约定(全课一致):
   Main Branch / 选中 / M4 = --series-1,Index Branch = --series-2,MoE = --series-3,
   SSD / I/O = --series-4,视觉 = --series-7,对照组 = --muted */

/* ---------------- ArchViz ---------------- */

export const ARCH = {
  title: { zh: "M4 模型结构", en: "M4 model structure" },
  subtitle: {
    zh: "68 层（前 4 层 dense + 后 64 层 MoE）· 共享 1D RoPE",
    en: "68 layers (4 dense + 64 MoE) · shared 1D RoPE",
  },
  layers: { zh: "× 68 层", en: "× 68 layers" },
  lookaheadBadge: { zh: "n − 2 → n", en: "n − 2 → n" },
  stats: [
    { value: "2.74T", label: { zh: "总参数", en: "total parameters" } },
    { value: "66B", label: { zh: "每 token 激活参数", en: "active per token" } },
    { value: "1M", label: { zh: "上下文 token", en: "context tokens" } },
    { value: "7,168", label: { zh: "hidden size", en: "hidden size" } },
  ],
  nodes: {
    text: {
      name: { zh: "文本 embedding", en: "Text embeddings" },
      detail: {
        zh: "文本和视觉 token 排在同一条序列里，共用一套 1D 位置编码。RoPE 只加在每个 head 的部分通道上。",
        en: "Text and visual tokens sit in one sequence and share one set of 1D positions. RoPE is applied to part of the channels of each head.",
      },
    },
    vit: {
      name: { zh: "MiniMax ViT + projector", en: "MiniMax ViT + projector" },
      detail: {
        zh: "约 631M 参数，32 层。两帧 × 14 × 14 像素拼成一个输入 patch，输出端再按 2 × 2 合并成一个 token。图片 token 数压到 1/4，视频帧对压到 1/8。",
        en: "About 631M parameters, 32 layers. Two frames × 14 × 14 pixels form one input patch, and the outputs are merged 2 × 2 into one token. Images need 4× fewer tokens and video frame pairs 8× fewer.",
      },
    },
    index: {
      name: { zh: "Index Branch", en: "Index Branch" },
      detail: {
        zh: "16 个 index head，key 维度 128，每 4 个 index key 压缩成 1 个。给所有 block 打分并选出前 128 个。从第 2 层起，改读第 n − 2 层的 residual stream。",
        en: "16 index heads, key dimension 128, index keys pooled 4 to 1. It scores every block and selects the top 128. From layer 2 on it reads the residual stream of layer n − 2.",
      },
    },
    main: {
      name: { zh: "Main Branch", en: "Main Branch" },
      detail: {
        zh: "128 个 query head 共享 1 个 256 维的 KV head，只在选中的 2,048 个 token 上做精确 softmax attention。",
        en: "128 query heads share one KV head of dimension 256. Exact softmax attention runs over the 2,048 selected tokens only.",
      },
    },
    moe: {
      name: { zh: "MoE", en: "MoE" },
      detail: {
        zh: "384 个 routed expert（top-4 路由）加 1 个 shared expert，FFN 中间维度 5,120，前 4 层为 dense 层。",
        en: "384 routed experts with top-4 routing, plus one shared expert. FFN intermediate size 5,120. The first four layers are dense.",
      },
    },
    draft: {
      name: { zh: "DSpark draft model", en: "DSpark draft model" },
      detail: {
        zh: "5 层 dense 的 draft model，用于投机解码，其 loss 不回传到主模型。",
        en: "A five-layer dense draft model for speculative decoding. Its loss does not backpropagate into the main model.",
      },
    },
  },
} as const;

/* ---------------- BlockSelectViz ---------------- */

export const BLOCK = {
  title: { zh: "Block 粒度对比", en: "Block granularity" },
  subtitle: {
    zh: "示意图（按比例缩小）。真实配置：MSA 为 128 × 16，MSA2 为 16 × 128，均为 2,048 token",
    en: "Schematic, scaled down. Real settings: MSA 128 × 16, MSA2 16 × 128, both 2,048 tokens",
  },
  modeLabel: { zh: "block 粒度", en: "Block granularity" },
  coarse: { zh: "MSA：大 block", en: "MSA: large blocks" },
  fine: { zh: "MSA2：小 block", en: "MSA2: small blocks" },
  sceneLabel: { zh: "相关 token 的分布", en: "Relevant token distribution" },
  scattered: { zh: "分散", en: "Scattered" },
  clustered: { zh: "集中", en: "Clustered" },
  read: { zh: "读取的 token", en: "Tokens read" },
  covered: { zh: "读到的相关 token", en: "Relevant tokens read" },
  coverage: { zh: "覆盖率", en: "Coverage" },
  blocks: { zh: "选中的 block", en: "Blocks selected" },
  legendSelected: { zh: "选中的 block", en: "Selected block" },
  legendHit: { zh: "相关 token，已读到", en: "Relevant token, read" },
  legendMiss: { zh: "相关 token，没读到", en: "Relevant token, missed" },
} satisfies Record<string, Localized>;

/* ---------------- SharedKvViz ---------------- */

export const SHARED = {
  title: { zh: "Shared KV 向量解剖", en: "Shared KV vector" },
  subtitle: {
    zh: "每 token 每层只缓存 1 个 256 维向量 · 128 个 query head 共用",
    en: "One 256-d vector cached per token per layer · shared by 128 query heads",
  },
  modeLabel: { zh: "value 的取法", en: "How the value is formed" },
  msa2: { zh: "MSA2：value 不带旋转", en: "MSA2: rotary-free value" },
  vo: { zh: "对照：value 带旋转", en: "Alternative: rotated value" },
  cached: { zh: "缓存的向量 c", en: "Cached vector c" },
  key: { zh: "Key", en: "Key" },
  value: { zh: "Value", en: "Value" },
  output: { zh: "输出", en: "Output" },
  rotary: { zh: "带 RoPE 的 64 维", en: "64 dims with RoPE" },
  plain: { zh: "不带 RoPE 的 192 维", en: "192 dims without RoPE" },
  rotated: { zh: "旋转后", en: "rotated" },
  unused: { zh: "不用", en: "not used" },
  cleanOut: { zh: "直接输出（无旋转）", en: "direct output (unrotated)" },
  inverse: { zh: "反向旋转", en: "inverse rotation" },
  rounding: {
    zh: "两次旋转之间以 BF16 / FP8 存储，舍入误差无法完全抵消",
    en: "Stored in BF16 / FP8 between the two rotations, so rounding errors do not cancel",
  },
  noInverse: { zh: "无需反向旋转，无额外舍入误差", en: "No inverse rotation needed, no extra rounding error" },
} satisfies Record<string, Localized>;

/* ---------------- IndexerViz ---------------- */

export const INDEXER = {
  title: { zh: "Index Branch 打分走查", en: "Index Branch scoring" },
  subtitle: {
    zh: "示意图：展示 8 个 block，k = 4。真实配置：k = 128",
    en: "Schematic: 8 blocks shown, k = 4. Real setting: k = 128",
  },
  rowKeys: { zh: "index key，每 token 一个", en: "Index keys, one per token" },
  rowPooled: { zh: "压缩后，每 block 4 个", en: "Compressed keys, 4 per block" },
  rowScore: { zh: "每个窗口的打分", en: "Score per window" },
  rowSelect: { zh: "选中的 block", en: "Selected blocks" },
  first: { zh: "首 block", en: "first" },
  local: { zh: "邻近", en: "local" },
  legendTop: { zh: "按打分选中", en: "Selected by score" },
  legendAlways: { zh: "固定包含", en: "Always included" },
  legendMax: { zh: "block 得分（最大值）", en: "Block score (maximum)" },
} satisfies Record<string, Localized>;

export const INDEXER_STEPS: Localized[] = [
  {
    zh: "每个 token 维护一个独立的 128 维 index key，与 Main Branch 的 key 分开存储。",
    en: "Each token has an independent 128-d index key, stored separately from the Main Branch key.",
  },
  {
    zh: "每 4 个相邻 index key 按学到的权重压缩成 1 个，一个 16-token block 只保留 4 个压缩 key。",
    en: "Every four consecutive index keys are pooled into one with learned weights, leaving four compressed keys per 16-token block.",
  },
  {
    zh: "16 个 index head 用点积给每个压缩 key 打分，block 得分取所有 head 和窗口的最大值，无需算 exp。",
    en: "16 index heads score every compressed key by dot product; a block's score is the maximum over all heads and windows, with no exponential.",
  },
  {
    zh: "选出得分最高的 k 个 block，Main Branch 的 128 个 query head 共用同一组 block ID；首 block 和紧邻 query 的 block 固定保留。",
    en: "The top-k blocks are selected and shared by all 128 Main Branch query heads; the first block and local blocks next to the query are always included.",
  },
];

/* ---------------- LookaheadViz ---------------- */

export const LOOK = {
  title: { zh: "Indexer lookahead 时间线", en: "Indexer lookahead timeline" },
  subtitle: { zh: "示意图：方块宽度不代表真实耗时", en: "Schematic: box widths are not real durations" },
  modeLabel: { zh: "lookahead 距离", en: "Lookahead distance" },
  none: { zh: "不提前", en: "No lookahead" },
  two: { zh: "提前 2 层", en: "Lookahead of 2" },
  critical: { zh: "关键路径", en: "Critical path" },
  side: { zh: "并行执行", en: "In parallel" },
  attn: { zh: "Attention", en: "Attention" },
  moe: { zh: "MoE", en: "MoE" },
  select: { zh: "选 block", en: "Select" },
  fetch: { zh: "取 KV", en: "Fetch KV" },
  forLayer: { zh: "第 n 层用", en: "for layer n" },
  saved: { zh: "省下关键路径延迟", en: "critical-path latency saved" },
  window: {
    zh: "可用并行窗口：2 个 MoE block + 1 个 attention block",
    en: "Parallel window: two MoE blocks and one attention block",
  },
} satisfies Record<string, Localized>;

/* ---------------- KernelBenchViz ---------------- */

export const KERNEL = {
  title: { zh: "Sparse attention kernel 吞吐", en: "Sparse attention kernel throughput" },
  subtitle: {
    zh: "相对 MSA 的 TFLOP/s 倍数 · 仅测 attention kernel，不含 indexer 和 TopK",
    en: "TFLOP/s relative to MSA · attention kernel only, without indexer and TopK",
  },
  training: { zh: "训练 (BF16)", en: "Training (BF16)" },
  inference: { zh: "推理 (FP8)", en: "Inference (FP8)" },
  forward: { zh: "Forward", en: "Forward" },
  backward: { zh: "Backward", en: "Backward" },
  prefill: { zh: "Prefill", en: "Prefill" },
  decode: { zh: "Decode", en: "Decode" },
} satisfies Record<string, Localized>;

/* ---------------- PrecisionMapViz ---------------- */

export const PREC = {
  title: { zh: "各模块的数值精度", en: "Precision by module" },
  subtitle: {
    zh: "训练 forward、RL rollout 与线上推理共用同一套量化方案",
    en: "Training forward, RL rollout, and serving share one quantization scheme",
  },
  filterLabel: { zh: "按精度筛选", en: "Filter by precision" },
  all: { zh: "全部", en: "All" },
  groups: {
    index: { zh: "Index Branch", en: "Index Branch" },
    main: { zh: "Main Branch", en: "Main Branch" },
    moe: { zh: "MoE", en: "MoE" },
    train: { zh: "训练 backward", en: "Training backward" },
  },
  items: {
    indexQk: { zh: "index query 和 key（block-scaled）", en: "Index queries and keys (block-scaled)" },
    indexScore: { zh: "打分计算", en: "Score computation" },
    indexTopk: { zh: "TopK 用的打分", en: "Scores used by TopK" },
    mainQkv: { zh: "稀疏注意力的 q / k / v（E4M3）", en: "q / k / v of sparse attention (E4M3)" },
    mainProj: { zh: "attention projection", en: "Attention projections" },
    moeRouted: { zh: "routed expert 的 linear（block-scaled）", en: "Routed expert linears (block-scaled)" },
    moeShared: { zh: "shared expert 的 linear", en: "Shared expert linears" },
    trainGemm: { zh: "linear 层的 backward GEMM", en: "Backward GEMMs of linear layers" },
  },
} as const;

/* ---------------- FlashKvViz ---------------- */

export const FLASH = {
  title: { zh: "MFlashKV 执行时间线", en: "MFlashKV execution timeline" },
  subtitle: {
    zh: "示意图：方块宽度不代表真实耗时 · 橙色为 Index Branch，黄色为 SSD I/O",
    en: "Schematic: box widths are not real durations · orange is Index Branch, yellow is SSD I/O",
  },
  laneModel: { zh: "模型计算", en: "Model" },
  laneIndex: { zh: "Index Branch", en: "Index Branch" },
  laneIo: { zh: "SSD I/O", en: "SSD I/O" },
  laneSlots: { zh: "HBM 缓存槽", en: "HBM cache slots" },
  attn: { zh: "Attention", en: "Attention" },
  moe: { zh: "MoE", en: "MoE" },
  select: { zh: "选 block", en: "Select blocks" },
  selectSub: { zh: "第 n 层用", en: "for layer n" },
  submit: { zh: "提交", en: "Submit" },
  reads: { zh: "SSD 读取进行中", en: "SSD reads in flight" },
  complete: { zh: "确认", en: "Complete" },
  hitTag: { zh: "HBM 命中 ×2", en: "HBM hit ×2" },
  missTag: { zh: "SSD → HBM ×4", en: "SSD → HBM ×4" },
  legendHit: { zh: "已在缓存里", en: "Already cached" },
  legendReserved: { zh: "已预留槽位", en: "Reserved slot" },
  legendFilled: { zh: "SSD 数据就绪", en: "SSD data ready" },
} satisfies Record<string, Localized>;

export const FLASH_STEPS: Localized[] = [
  {
    zh: "第 n − 2 层的 attention 算完，其输出直接送给 lookahead indexer。",
    en: "Attention of layer n − 2 finishes, feeding its output directly to the lookahead indexer.",
  },
  {
    zh: "Index Branch 选出第 n 层要读的 block。planner 去重、识别已命中 HBM 的 2 个块，并为缺失的 4 个块预留槽位。",
    en: "The Index Branch selects layer n's blocks. The planner deduplicates them, marks 2 HBM hits, and reserves 4 slots for misses.",
  },
  {
    zh: "submission kernel 由 GPU 直接发出规划好的 SSD 读请求后立刻返回，全程无需 CPU 介入。",
    en: "A GPU submission kernel issues the planned SSD reads and returns immediately with zero CPU involvement.",
  },
  {
    zh: "模型继续计算中间两层的同时，4 个 KV block 在后台从 SSD 搬运，GPU 上不需要常驻轮询 kernel。",
    en: "While the model computes the two intervening layers, 4 KV blocks stream from SSD with no resident GPU polling kernel.",
  },
  {
    zh: "completion kernel 确认读取完成，4 个块落入预留的 HBM 槽位并正式生效。",
    en: "A completion kernel validates the reads, and all 4 blocks become visible in their reserved HBM slots.",
  },
  {
    zh: "选中的全部 block 就绪后，第 n 层 attention 启动。若某次读取偏慢，attention 仅等待完成，不改变既定选块结果。",
    en: "Layer n attention starts once all selected blocks are ready. A late read only delays attention; it never alters block selection.",
  },
];

/* ---------------- AfdViz ---------------- */

export const AFD = {
  title: { zh: "Attention–FFN disaggregation", en: "Attention–FFN disaggregation" },
  subtitle: {
    zh: "b 为每个 attention rank 单个 micro-batch 的请求数 · 公式见报告 Eq. 20",
    en: "b is the number of requests per micro-batch on one attention rank · formula from Eq. 20",
  },
  ratioLabel: { zh: "每个 FFN group 对应的 attention rank 数", en: "Attention ranks per FFN group" },
  attnPool: { zh: "Attention pool", en: "Attention pool" },
  ffnGroup: { zh: "FFN group（EP16）", en: "FFN group (EP16)" },
  dispatch: { zh: "dispatch（微批汇总）", en: "dispatch (micro-batch gather)" },
  combine: { zh: "combine（INT8 流量减半）", en: "combine (INT8, half traffic)" },
  load: { zh: "每个 expert 每个 micro-batch 的平均 token 数", en: "Mean tokens per expert per micro-batch" },
  same: { zh: "与 colocated EP16 相同", en: "same as colocated EP16" },
} satisfies Record<string, Localized>;

/* ---------------- PowerWallViz ---------------- */

export const POWER = {
  title: { zh: "Power wall 下的 kernel 耦合", en: "Kernel coupling under the power wall" },
  subtitle: {
    zh: "示意图：两层 prefill · QKV 和 O 为 projection · 红线为时钟频率，方块宽度为耗时",
    en: "Schematic: two prefill layers · QKV and O are projections · red line is clock frequency, box width is duration",
  },
  modeLabel: { zh: "projection 的做法", en: "How projections run" },
  base: { zh: "按速度调优", en: "Tuned for speed" },
  energy: { zh: "按能耗调优", en: "Tuned for energy" },
  restrict: { zh: "限制计算资源", en: "Compute restricted" },
  freq: { zh: "时钟频率", en: "Clock frequency" },
  boost: { zh: "boost", en: "boost" },
  low: { zh: "降频", en: "throttled" },
  baseline: { zh: "基线耗时", en: "baseline" },
  qkv: { zh: "QKV", en: "QKV" },
  attn: { zh: "MSA2", en: "MSA2" },
  out: { zh: "O", en: "O" },
  moe: { zh: "MoE", en: "MoE" },
  layer: { zh: "第", en: "Layer" },
  layerTail: { zh: "层", en: "" },
  noteEnergy: { zh: "报告数据：多层 prefill 延迟降低近 6%（一半以上来自后续 kernel 回频）", en: "Report: multi-layer prefill latency down nearly 6% (over half from downstream clocks)" },
  noteRestrict: { zh: "报告数据：被限流的 kernel 变慢 60–150%，整体延迟大幅上升", en: "Report: restricted kernels slow by 60–150%, raising total latency" },
} satisfies Record<string, Localized>;

/* ---------------- MegaEngineViz ---------------- */

export const MEGA = {
  title: { zh: "Fast MegaEngine 解码时间线", en: "Fast MegaEngine decoding timeline" },
  subtitle: {
    zh: "TP8 · 每层每卡 2 个 persistent kernel · 橙色为 Index Branch",
    en: "TP8 · two persistent kernels per layer per GPU · orange is Index Branch",
  },
  rank0: { zh: "Rank 0（Index Branch）", en: "Rank 0 (Index Branch)" },
  ranks: { zh: "Rank 1–7（Main Branch）", en: "Ranks 1–7 (Main Branch)" },
  layerN: { zh: "第 n 层", en: "Layer n" },
  layerN1: { zh: "第 n + 1 层", en: "Layer n + 1" },
  attnSide: { zh: "attention 侧 kernel", en: "attention-side kernel" },
  moeSide: { zh: "MoE 侧 kernel", en: "MoE-side kernel" },
  idxKeys: { zh: "建 index key", en: "Build index keys" },
  topk: { zh: "Experts + TopK", en: "Experts + TopK" },
  attn: { zh: "Attention", en: "Attention" },
  experts: { zh: "Experts", en: "Experts" },
  ids: { zh: "block ID", en: "block IDs" },
  prefetch: { zh: "预取 KV", en: "prefetch KV" },
  chain: { zh: "连续 persistent kernel 链 · 全程无 CPU 同步", en: "unbroken persistent-kernel chain · zero CPU sync" },
} satisfies Record<string, Localized>;

export const MEGA_STEPS: Localized[] = [
  {
    zh: "第 n 层 attention 侧：Rank 1–7 算第 n 层的 Main Branch attention，Rank 0 同步为第 n + 1 层构建 index key。",
    en: "Layer n attention-side: Ranks 1–7 run layer n Main Branch attention while Rank 0 builds index keys for layer n + 1.",
  },
  {
    zh: "第 n 层 MoE 侧：全员跑 expert；Rank 0 上空闲的 workgroup 顺手为第 n + 1 层选出前 128 个 block，并把 block ID 推给 Rank 1–7。",
    en: "Layer n MoE-side: all ranks run experts; idle workgroups on Rank 0 select the top 128 blocks for layer n + 1 and push block IDs to Ranks 1–7.",
  },
  {
    zh: "第 n + 1 层启动时，block ID 已送达。Rank 1–7 一边做 normalize 和 projection，一边把选中的 2,048 个 token 预取进来。",
    en: "Layer n + 1 starts with block IDs already on Ranks 1–7, which prefetch the 2,048 selected tokens alongside normalization and projection.",
  },
];

/* ---------------- TrainStagesViz ---------------- */

export const TRAIN = {
  title: { zh: "训练阶段总览", en: "Training stages" },
  subtitle: {
    zh: "列宽不代表算力占比：mid-training 占预训练算力的 20%，RL 占 21%",
    en: "Column widths are not compute: mid-training is 20% of pre-training compute and RL is 21%",
  },
  stages: [
    { name: { zh: "Pre-training", en: "Pre-training" }, ctx: "24K" },
    { name: { zh: "Mid 1", en: "Mid 1" }, ctx: "192K" },
    { name: { zh: "Mid 2", en: "Mid 2" }, ctx: "1M" },
    { name: { zh: "Mid 3 · SFT", en: "Mid 3 · SFT" }, ctx: "1M" },
    { name: { zh: "RL · 28 个 expert", en: "RL · 28 experts" }, ctx: "" },
    { name: { zh: "MOPD", en: "MOPD" }, ctx: "" },
  ],
  rows: {
    msa2: { zh: "MSA2 sparse attention", en: "MSA2 sparse attention" },
    muon: { zh: "Muon optimizer", en: "Muon optimizer" },
    mtp: { zh: "MTP 模块", en: "MTP module" },
    dspark: { zh: "DSpark draft model", en: "DSpark draft model" },
    qat: { zh: "QAT（FP4 / FP8）", en: "QAT (FP4 / FP8)" },
    yarn: { zh: "YaRN 扩展上下文", en: "YaRN context extension" },
    traj: { zh: "agent 轨迹数据", en: "Agent trajectory data" },
  },
  ctx: { zh: "上下文", en: "context" },
  muonNote: { zh: "MOPD 阶段 momentum β 从 0.95 降至 0.80", en: "momentum β lowered from 0.95 to 0.80 in MOPD" },
} as const;

/* ---------------- ScaleOutInViz ---------------- */

export const SCALE = {
  title: { zh: "Scale out，再 scale in", en: "Scale out, then scale in" },
  subtitle: { zh: "每个圆点代表一条 expert 训练线，共 28 条", en: "Each dot represents one expert track, 28 in total" },
  sft: { zh: "SFT checkpoint", en: "SFT checkpoint" },
  experts: { zh: "28 个领域 expert", en: "28 domain experts" },
  rl: { zh: "并行 RL（CISPO）", en: "Parallel RL (CISPO)" },
  mopd: { zh: "MOPD 蒸馏", en: "MOPD distillation" },
  final: { zh: "M4", en: "M4" },
  domains: {
    zh: "Coding · Terminal Use and Agent · Computer Use · Design and Artifacts · Cybersecurity · Science · Finance · 其他",
    en: "Coding · Terminal Use and Agent · Computer Use · Design and Artifacts · Cybersecurity · Science · Finance · others",
  },
} satisfies Record<string, Localized>;

export const SCALE_STEPS: Localized[] = [
  {
    zh: "SFT 产出一个 cold-start checkpoint。",
    en: "SFT produces one cold-start checkpoint.",
  },
  {
    zh: "Scale out：28 条 expert 训练线从该 checkpoint 分头出发，各攻一个领域，跨集群并行跑 CISPO RL。",
    en: "Scale out: 28 expert tracks branch from that checkpoint, each training on one domain in parallel across clusters with CISPO RL.",
  },
  {
    zh: "Scale in：student 生成轨迹，对应领域 expert 给同一批 token 打分，两者裁剪后的 log 概率差作为蒸馏信号。",
    en: "Scale in: the student generates trajectories, the domain expert scores the same tokens, and their clipped log-probability gap drives distillation.",
  },
  {
    zh: "融合为单一模型：整体追平各领域 expert 并在部分领域反超，但并非在所有场景下都能达到最强 expert 的分数和 token 效率。",
    en: "One unified model: it matches the experts and surpasses them in several domains, though not always matching the best single expert's score or token efficiency.",
  },
];

/* ---------------- ResultsViz ---------------- */

export const RESULTS = {
  title: { zh: "Benchmark 对比", en: "Benchmark comparison" },
  subtitle: {
    zh: "数据来自报告 Figure 1（MiniMax 自报）· 横轴不从 0 开始",
    en: "Numbers from Figure 1 of the report, self-reported by MiniMax · axis does not start at zero",
  },
  benchLabel: { zh: "选择 benchmark", en: "Choose a benchmark" },
  legendM4: { zh: "M4", en: "M4" },
  legendOpen: { zh: "其他 open-weight 模型", en: "Other open-weight models" },
  legendClosed: { zh: "闭源模型", en: "Proprietary models" },
  missing: { zh: "未报告", en: "not reported" },
} satisfies Record<string, Localized>;
