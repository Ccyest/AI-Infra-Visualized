import type { Localized } from "../../lib/i18n";

/** 本课可视化的全部界面文案(zh / en)。数字全部来自 MiniMax-M4 technical report。 */

/* 配色约定(全课一致):
   Main Branch / 选中 / M4 = --series-1,Index Branch = --series-2,MoE = --series-3,
   SSD / I/O = --series-4,视觉 = --series-7,对照组 = --muted */

/* ---------------- ArchViz ---------------- */

export const ARCH = {
  title: { zh: "M4 模型结构", en: "M4 model structure" },
  subtitle: { zh: "点击模块查看参数", en: "Click a part to see its numbers" },
  layers: { zh: "× 68 层", en: "× 68 layers" },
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
        zh: "文本 token 和视觉 token 排在同一条序列里，共用一套 1D 位置。RoPE 只作用在每个 head 的一部分通道上。",
        en: "Text and visual tokens sit in one sequence and share one set of 1D positions. RoPE is applied to part of the channels of each head.",
      },
    },
    vit: {
      name: { zh: "MiniMax ViT + projector", en: "MiniMax ViT + projector" },
      detail: {
        zh: "约 631M 参数，32 层。两帧 × 14 × 14 像素是一个输入 patch，输出再按 2 × 2 合并成一个 token。图片的 token 数降到 1/4，视频帧对降到 1/8。",
        en: "About 631M parameters, 32 layers. Two frames × 14 × 14 pixels form one input patch, and the outputs are merged 2 × 2 into one token. Images need 4× fewer tokens and video frame pairs 8× fewer.",
      },
    },
    index: {
      name: { zh: "Index Branch", en: "Index Branch" },
      detail: {
        zh: "16 个 index head，key 维度 128，index key 每 4 个压成 1 个。给每个 block 打分，选出前 128 个。从第 2 层起读的是第 n − 2 层的 residual stream。",
        en: "16 index heads, key dimension 128, index keys pooled 4 to 1. It scores every block and selects the top 128. From layer 2 on it reads the residual stream of layer n − 2.",
      },
    },
    main: {
      name: { zh: "Main Branch", en: "Main Branch" },
      detail: {
        zh: "128 个 query head 共用 1 个 KV head，head 维度 256。只在选中的 2,048 个 token 上做精确的 softmax attention。",
        en: "128 query heads share one KV head of dimension 256. Exact softmax attention runs over the 2,048 selected tokens only.",
      },
    },
    moe: {
      name: { zh: "MoE", en: "MoE" },
      detail: {
        zh: "384 个 routed expert，每个 token 选 4 个，另有 1 个 shared expert。FFN 中间维度 5,120。前 4 层是 dense 层。",
        en: "384 routed experts with top-4 routing, plus one shared expert. FFN intermediate size 5,120. The first four layers are dense.",
      },
    },
    draft: {
      name: { zh: "DSpark draft model", en: "DSpark draft model" },
      detail: {
        zh: "5 层 dense 的 draft model，用于 speculative decoding。它的 loss 不回传到主模型。",
        en: "A five-layer dense draft model for speculative decoding. Its loss does not backpropagate into the main model.",
      },
    },
  },
} as const;

/* ---------------- BlockSelectViz ---------------- */

export const BLOCK = {
  title: { zh: "Block 粒度对比", en: "Block granularity" },
  subtitle: {
    zh: "示意：每个轴缩小到 1/8。真实配置：MSA 128 × 16，MSA2 16 × 128，都是 2,048 token",
    en: "Schematic, scaled down. Real settings: MSA 128 × 16, MSA2 16 × 128, both 2,048 tokens",
  },
  modeLabel: { zh: "block 粒度", en: "Block granularity" },
  coarse: { zh: "MSA：大 block", en: "MSA: large blocks" },
  fine: { zh: "MSA2：小 block", en: "MSA2: small blocks" },
  sceneLabel: { zh: "相关 token 的分布", en: "Where the relevant tokens are" },
  scattered: { zh: "分散", en: "Scattered" },
  clustered: { zh: "集中", en: "Clustered" },
  read: { zh: "读取的 token", en: "Tokens read" },
  covered: { zh: "读到的相关 token", en: "Relevant tokens read" },
  blocks: { zh: "选中的 block", en: "Blocks selected" },
  legendSelected: { zh: "选中的 block", en: "Selected block" },
  legendHit: { zh: "相关 token，已读到", en: "Relevant token, read" },
  legendMiss: { zh: "相关 token，没读到", en: "Relevant token, missed" },
} satisfies Record<string, Localized>;

/* ---------------- SharedKvViz ---------------- */

export const SHARED = {
  title: { zh: "Shared KV 向量解剖", en: "Shared KV vector" },
  subtitle: {
    zh: "每个 token 每层缓存一个 256 维向量 · 128 个 query head 共用",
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
  inverse: { zh: "反向旋转", en: "inverse rotation" },
  rounding: {
    zh: "两次旋转之间按 BF16 / FP8 存储，舍入误差抵消不掉",
    en: "Stored in BF16 / FP8 between the two rotations, so rounding errors do not cancel",
  },
  noInverse: { zh: "不需要反向旋转", en: "No inverse rotation needed" },
} satisfies Record<string, Localized>;

/* ---------------- IndexerViz ---------------- */

export const INDEXER = {
  title: { zh: "Index Branch 打分走查", en: "Index Branch scoring" },
  subtitle: {
    zh: "示意：画出 8 个 block，k = 4。真实配置：k = 128",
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
  legendMax: { zh: "block 的打分（最大值）", en: "Block score (the maximum)" },
} satisfies Record<string, Localized>;

export const INDEXER_STEPS: Localized[] = [
  {
    zh: "每个 token 有一个 128 维的 index key。它和 Main Branch 的 key 是分开的。",
    en: "Each token has one index key of dimension 128. It is separate from the key of the Main Branch.",
  },
  {
    zh: "每 4 个相邻的 index key 按学到的权重合成 1 个。一个 16-token block 留下 4 个压缩 key。",
    en: "Every four consecutive index keys are pooled into one with learned weights. A 16-token block keeps four compressed keys.",
  },
  {
    zh: "16 个 index head 用点积给每个压缩 key 打分。block 的打分取所有 head 和窗口里的最大值，不需要算 exp。",
    en: "16 index heads score every compressed key by dot product. A block's score is the maximum over its heads and windows. No exponential is computed.",
  },
  {
    zh: "选出打分最高的 k 个 block。Main Branch 的 128 个 query head 共用这一份选择。序列的首 block 和 query 邻近的 block 固定包含。",
    en: "The top-k blocks are selected. All 128 query heads of the Main Branch share this selection. The first block of the sequence and the blocks next to the query are always included.",
  },
];

/* ---------------- LookaheadViz ---------------- */

export const LOOK = {
  title: { zh: "Indexer lookahead 时间线", en: "Indexer lookahead timeline" },
  subtitle: { zh: "示意：方块宽度不代表真实耗时", en: "Schematic: box widths are not real durations" },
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
  window: {
    zh: "可用窗口：2 个 MoE block + 1 个 attention block",
    en: "Window: two MoE blocks and one attention block",
  },
} satisfies Record<string, Localized>;

/* ---------------- KernelBenchViz ---------------- */

export const KERNEL = {
  title: { zh: "Sparse attention kernel 吞吐", en: "Sparse attention kernel throughput" },
  subtitle: {
    zh: "TFLOP/s，以 MSA 为 1× · 只计 attention kernel，不含 indexer 和 TopK",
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
    zh: "训练 forward、RL rollout、线上推理共用同一套量化方案",
    en: "Training forward, RL rollout and serving share one quantization scheme",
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
    mainQkv: { zh: "sparse attention 的 q / k / v（E4M3）", en: "q / k / v of sparse attention (E4M3)" },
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
    zh: "示意：方块宽度不代表真实耗时 · 橙色是 Index Branch，黄色是 I/O",
    en: "Schematic: box widths are not real durations · orange is the Index Branch, yellow is I/O",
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
  legendHit: { zh: "已在缓存里", en: "Already cached" },
  legendReserved: { zh: "已预留", en: "Reserved" },
  legendFilled: { zh: "数据就绪", en: "Data ready" },
} satisfies Record<string, Localized>;

export const FLASH_STEPS: Localized[] = [
  {
    zh: "第 n − 2 层的 attention 算完。它的输出就是 lookahead indexer 的输入。",
    en: "Attention of layer n − 2 finishes. Its output is the input of the lookahead indexer.",
  },
  {
    zh: "Index Branch 选出第 n 层要读的 block。planner 去重，查哪些 block 已经在 HBM 缓存里，给缺的 block 预留槽位。",
    en: "The Index Branch selects the blocks that layer n will read. The planner removes duplicates, finds the blocks already cached in HBM, and reserves slots for the missing ones.",
  },
  {
    zh: "一个 submission kernel 把这些 SSD 读请求发出去，然后立刻返回。",
    en: "A submission kernel issues the planned SSD reads and returns at once.",
  },
  {
    zh: "读取进行的同时，模型继续算后面两层。GPU 上没有常驻的 polling kernel。",
    en: "The reads run while the model computes the following layers. No polling kernel stays resident on the GPU.",
  },
  {
    zh: "一个 completion kernel 确认读取完成，让数据在预留的槽位里可见。",
    en: "A completion kernel validates the reads and makes the data visible in the reserved slots.",
  },
  {
    zh: "选中的 block 全部就绪后，第 n 层的 attention 才开始。读得慢只会让 attention 等，不会改变选了哪些 block。",
    en: "Attention of layer n starts once all selected blocks are ready. A late read makes attention wait. It never changes which blocks were selected.",
  },
];

/* ---------------- AfdViz ---------------- */

export const AFD = {
  title: { zh: "Attention–FFN disaggregation", en: "Attention–FFN disaggregation" },
  subtitle: {
    zh: "b 是每个 attention rank 一个 micro-batch 里的请求数 · 公式来自 report Eq. 20",
    en: "b is the number of requests in one micro-batch of an attention rank · formula from Eq. 20 of the report",
  },
  ratioLabel: { zh: "每个 FFN group 对应的 attention rank 数", en: "Attention ranks per FFN group" },
  attnPool: { zh: "Attention pool", en: "Attention pool" },
  ffnGroup: { zh: "FFN group（EP16）", en: "FFN group (EP16)" },
  dispatch: { zh: "dispatch", en: "dispatch" },
  combine: { zh: "combine（INT8）", en: "combine (INT8)" },
  load: { zh: "每个 expert 每个 micro-batch 的平均 token 数", en: "Mean tokens per expert per micro-batch" },
  same: { zh: "和 colocated EP16 相同", en: "same as colocated EP16" },
} satisfies Record<string, Localized>;

/* ---------------- PowerWallViz ---------------- */

export const POWER = {
  title: { zh: "Power wall 下的 kernel 耦合", en: "Kernel coupling under the power wall" },
  subtitle: {
    zh: "示意：两层 prefill · QKV 和 O 是 projection · 红线是时钟频率，方块宽度是耗时",
    en: "Schematic: two prefill layers · QKV and O are the projections · the red line is clock frequency, box width is duration",
  },
  modeLabel: { zh: "projection 的做法", en: "How the projections run" },
  base: { zh: "按速度调优", en: "Tuned for speed" },
  energy: { zh: "按能耗调优", en: "Tuned for energy" },
  restrict: { zh: "限制计算资源", en: "Compute restricted" },
  freq: { zh: "时钟频率", en: "Clock frequency" },
  boost: { zh: "boost", en: "boost" },
  low: { zh: "降频", en: "throttled" },
  qkv: { zh: "QKV", en: "QKV" },
  attn: { zh: "MSA2", en: "MSA2" },
  out: { zh: "O", en: "O" },
  moe: { zh: "MoE", en: "MoE" },
  layer: { zh: "第", en: "Layer" },
  layerTail: { zh: "层", en: "" },
  noteEnergy: { zh: "report：多层 prefill 延迟 −6% 左右", en: "Report: multi-layer prefill latency down by nearly 6%" },
  noteRestrict: { zh: "report：被限制的 kernel 慢 60–150%", en: "Report: the restricted kernels get 60–150% slower" },
} satisfies Record<string, Localized>;

/* ---------------- MegaEngineViz ---------------- */

export const MEGA = {
  title: { zh: "Fast MegaEngine 解码时间线", en: "Fast MegaEngine decoding timeline" },
  subtitle: {
    zh: "TP8 · 每层每张 GPU 两个 persistent kernel · 橙色是 Index Branch",
    en: "TP8 · two persistent kernels per layer per GPU · orange is the Index Branch",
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
} satisfies Record<string, Localized>;

export const MEGA_STEPS: Localized[] = [
  {
    zh: "第 n 层，attention 侧 kernel。Rank 1–7 跑第 n 层的 Main Branch attention，Rank 0 同时为第 n + 1 层建好 index key。",
    en: "Layer n, attention-side kernels. Ranks 1–7 run Main Branch attention for layer n. Rank 0 builds the index keys for layer n + 1.",
  },
  {
    zh: "第 n 层，MoE 侧 kernel。所有 rank 都跑 expert。Rank 0 上没有 routed expert 任务的 workgroup 为第 n + 1 层选出前 128 个 block，把 block ID 推给其他 rank。",
    en: "Layer n, MoE-side kernels. All ranks run experts. On rank 0, the workgroups without routed-expert work select the top 128 blocks for layer n + 1 and push the block IDs to the other ranks.",
  },
  {
    zh: "第 n + 1 层开始。block ID 已经到位，Rank 1–7 一边做 normalize 和 projection，一边预取选中的 2,048 个 token。",
    en: "Layer n + 1 starts. The block IDs are already there. Ranks 1–7 prefetch the 2,048 selected tokens while they normalize and project.",
  },
];

/* ---------------- TrainStagesViz ---------------- */

export const TRAIN = {
  title: { zh: "训练阶段总览", en: "Training stages" },
  subtitle: {
    zh: "列宽不代表算力：mid-training 是 pre-training 算力的 20%，RL 是 21%",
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
  muonNote: { zh: "MOPD 里 momentum β 从 0.95 降到 0.80", en: "momentum β lowered from 0.95 to 0.80 in MOPD" },
} as const;

/* ---------------- ScaleOutInViz ---------------- */

export const SCALE = {
  title: { zh: "Scale out，再 scale in", en: "Scale out, then scale in" },
  subtitle: { zh: "一个圆点是一条 expert 训练线，共 28 条", en: "One dot is one expert track, 28 in total" },
  sft: { zh: "SFT checkpoint", en: "SFT checkpoint" },
  experts: { zh: "28 个领域 expert", en: "28 domain experts" },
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
    zh: "Scale out。28 条 expert 训练线都从这个 checkpoint 出发，各练一个领域，并行跑在多个集群上。RL 算法是 CISPO。",
    en: "Scale out. 28 expert tracks start from that checkpoint. Each trains on one domain, in parallel across clusters, with CISPO as the RL algorithm.",
  },
  {
    zh: "Scale in。student 自己生成轨迹，对应领域的 expert 给同样的 token 打分。两者 log 概率的差经过裁剪后就是训练信号。",
    en: "Scale in. The student generates trajectories, and the expert of that domain scores the same tokens. The clipped gap between their log-probabilities is the training signal.",
  },
  {
    zh: "得到一个模型。它追平各个 expert，在几个领域还略高。report 也说明，它并不总能达到最好的 expert 的分数和 token 效率。",
    en: "One model. It matches the experts and passes them in several domains. The report also notes that it does not always reach the best expert's score and token efficiency.",
  },
];

/* ---------------- ResultsViz ---------------- */

export const RESULTS = {
  title: { zh: "Benchmark 对比", en: "Benchmark comparison" },
  subtitle: {
    zh: "数字来自 report 的 Figure 1，由 MiniMax 自己报告 · 横轴不从 0 开始",
    en: "Numbers from Figure 1 of the report, as reported by MiniMax · the axis does not start at zero",
  },
  benchLabel: { zh: "选择 benchmark", en: "Choose a benchmark" },
  legendM4: { zh: "M4", en: "M4" },
  legendOpen: { zh: "其他 open-weight 模型", en: "Other open-weight models" },
  legendClosed: { zh: "闭源模型", en: "Proprietary models" },
  missing: { zh: "未报告", en: "not reported" },
} satisfies Record<string, Localized>;
