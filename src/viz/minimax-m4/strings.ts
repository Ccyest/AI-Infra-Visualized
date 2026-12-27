import type { Localized } from "../../lib/i18n";

/** 本课可视化的全部界面文案(zh / en)。数字全部来自 MiniMax-M4 technical report。 */

/* 配色约定(全课一致):
   Main Branch / 选中 / M4 = --series-1,Index Branch = --series-2,MoE = --series-3,
   SSD / I/O = --series-4,视觉 = --series-7,对照组 = muted */

/* ---------------- ArchViz ---------------- */

export const ARCH = {
  title: { zh: "M4 模型结构", en: "M4 model structure" },
  subtitle: {
    zh: "68 层（前 4 层 dense + 后 64 层 MoE）· 共享 1D RoPE",
    en: "68 layers (4 dense + 64 MoE) · shared 1D RoPE",
  },
  stats: [
    { value: "2.74T", label: { zh: "总参数", en: "total parameters" } },
    { value: "66B", label: { zh: "每 token 激活参数", en: "active per token" } },
    { value: "1M", label: { zh: "上下文 token", en: "context tokens" } },
    { value: "7,168", label: { zh: "hidden size", en: "hidden size" } },
  ],
  figAlt: {
    zh: "MiniMax-M4 技术报告 Figure 3 模型架构总览图：左侧为多模态输入与多层 MSA v2 + MoE 残差主干（含跨两层 lookahead 虚线），右上为混合路由 MoE，右下为 MSA2 双分支稀疏注意力。",
    en: "Figure 3 from the MiniMax-M4 Technical Report showing multimodal inputs, stacked MSA v2 and MoE layers with two-layer lookahead, hybrid MoE routing (top right), and two-branch MSA2 sparse attention (bottom right).",
  },
  sourcePrefix: { zh: "架构原图：", en: "Source: " },
  sourceLink: {
    zh: "Figure 3 from MiniMax-M4 Technical Report",
    en: "Figure 3 from MiniMax-M4 Technical Report",
  },
  sourceUrl: "https://github.com/MiniMax-AI/MiniMax-M4/blob/main/docs/MiniMax_M4_Technical_Report.pdf",
  zoomHint: { zh: "点击放大原图", en: "Click figure to zoom" },
  zoomClose: { zh: "关闭 (Esc)", en: "Close (Esc)" },
  guideHeading: {
    zh: "点击下方模块展开拆解（再次点击收起）",
    en: "Click a module to expand details (click again to collapse)",
  },
  expandAll: { zh: "展开全部", en: "Expand all" },
  collapseAll: { zh: "收起全部", en: "Collapse all" },
  fieldLabels: {
    what: { zh: "是什么", en: "What it is" },
    why: { zh: "为什么这么设计", en: "Why this design" },
    flow: { zh: "怎么上下衔接", en: "How it connects" },
  },
  modules: {
    input: {
      name: {
        zh: "多模态输入与共享 1D RoPE",
        en: "Multimodal input & shared 1D RoPE",
      },
      spec: {
        zh: "文本 embedding + 631M ViT (32L) · 1/4~1/8 压缩",
        en: "Text embedding + 631M ViT (32L) · 4–8× compression",
      },
      loc: { zh: "图左下角", en: "Bottom-left" },
      what: {
        zh: "文本走常规 Embedding；图片和视频走约 631M 参数、32 层的 MiniMax ViT（编码器内部用 3D RoPE）。输入端先把连续两帧的 14 × 14 像素打成一个时空 patch，输出端再经两级 MLP projector 把相邻 2 × 2 个位置合并成 1 个视觉 token。",
        en: "Text goes through standard token embeddings; images and video go through the ~631M-parameter, 32-layer MiniMax ViT (which uses 3D RoPE internally). Two consecutive frames × 14 × 14 pixels form one input patch, and a two-stage MLP projector merges neighboring 2 × 2 outputs into one visual token.",
      },
      why: {
        zh: "时空两步压缩把单张图片的 token 数压到原来的 1/4，成对视频帧压到 1/8，避免多模态长输入进主干后把算力和 KV cache 撑爆。",
        en: "Two-step spatiotemporal compression cuts image token counts to 1/4 and video frame pairs to 1/8, preventing high-resolution visual inputs from overwhelming backbone compute and KV cache.",
      },
      flow: {
        zh: "压缩后的视觉 token 按顺序填入文本序列的视觉占位符，与文本 token 排在同一条序列里送入 68 层主干，共用同一套 1D RoPE（只作用在每个 head 的 64 个通道上，并用 YaRN 扩展到 1M 上下文）。",
        en: "Fused visual tokens fill placeholder slots inline with text tokens in a single sequence entering the 68-layer backbone, sharing one set of 1D RoPE positions (applied to 64 channels per head and rescaled with YaRN to 1M tokens).",
      },
    },
    backbone: {
      name: {
        zh: "68 层主干与混合路由 MoE",
        en: "68-layer backbone & hybrid-routed MoE",
      },
      spec: {
        zh: "前 4 层 dense + 后 64 层 MoE · 384+1 专家 top-4",
        en: "4 dense + 64 MoE · 384+1 experts top-4",
      },
      loc: { zh: "图左列 + 右上框", en: "Left stack + top-right" },
      what: {
        zh: "主干堆叠 68 层（hidden size 7,168），每层依次做 MSA v2 稀疏注意力和前馈网络并带残差相加。前 4 层用普通 dense FFN，后 64 层全部是 MoE：每层含 1 个固定激活的紫色 Shared Expert 和 384 个橙色 Routed Expert（每 token 选 top-4，FFN 中间维度 5,120）。",
        en: "The 68-layer backbone (hidden size 7,168) alternates MSA v2 sparse attention and FFN blocks with residual connections. The first 4 layers use dense FFNs; the remaining 64 use MoE with 1 always-active purple Shared Expert plus 384 coral Routed Experts (top-4 per token, FFN intermediate size 5,120).",
      },
      why: {
        zh: "总参数拉到 2.74T 撑起模型容量，但每个 token 只激活 66B 参数控制计算成本。同时看图右上角：文本 token 用常规 Token Choice（每个 token 选 4 个专家），而连续视觉 token 彼此高度相似，改用 Expert Choice（让每个专家反过来挑高分视觉 token），给单专家的视觉负载封顶，防热点过载。",
        en: "Scaling total capacity to 2.74T while activating only 66B per token keeps FLOPs bounded. As shown at top right, text uses standard Token Choice (each token picks 4 experts), whereas highly similar visual tokens switch to block-wise Expert Choice (each expert picks its top visual tokens), capping visual load per expert.",
      },
      flow: {
        zh: "每层 MoE 接收本层 MSA v2 残差相加后的隐状态，Router 分流后的专家输出与残差汇合传给下一层；第 68 层输出经顶部 LM Head 产生词表预测。",
        en: "Each MoE block takes the post-MSA v2 residual stream, sums shared and routed expert outputs back into the residual path for the next layer, and feeds the final LM Head after layer 68.",
      },
    },
    msa2: {
      name: {
        zh: "MSA2 双分支稀疏注意力（Index + Main）",
        en: "MSA2 two-branch sparse attention (Index + Main)",
      },
      spec: {
        zh: "Index: 16H · 4→1 选 Top-128 | Main: 128Q:1KV · 256d",
        en: "Index: 16H · 4→1 Top-128 | Main: 128Q:1KV · 256d",
      },
      loc: { zh: "图右下虚线框", en: "Bottom-right box" },
      what: {
        zh: "图右下角把 MSA v2 拆成两条配合的支路：右侧紫色 Indexer 用 16 个 128 维 index head，把每 4 个相邻 K_idx 压缩成 1 个（compress），用点积算分并取窗口最大值，挑出 Top-128 个 block ID（每块 16 个 token，共 2,048 个 token）；左侧 Main Branch 让 128 个 query head 共享 1 个 256 维 KV 向量，只在被紫色箭头点亮的 2,048 个 token 上做精确 softmax attention。",
        en: "At bottom right, MSA v2 splits into two branches: the purple Indexer uses 16 128-d heads, pools every 4 consecutive K_idx into 1 (compress), scores blocks by max dot product, and picks Top-128 block IDs (16 tokens each, 2,048 tokens total); the Main Branch shares a single 256-d KV vector across 128 query heads and runs exact softmax attention on those 2,048 selected tokens only.",
      },
      why: {
        zh: "1M 上下文全量算 attention 既慢又费显存。双分支把每步读取量钉死在 2,048 个 token；128Q:1KV 共享单向量让单 token KV cache 缩小 4 倍并喂饱矩阵算力（FP8 decode kernel 吞吐达 MSA 的 8.00×）。看图中红白分段：KV 前 64 维带 RoPE（红），后 192 维为 NoPE（白）；K 用满 256 维，V 只取白色 192 维，避免把绝对位置带进输出，省掉容易引入低精度舍入误差的反向旋转。",
        en: "Full attention over 1M tokens blows up both latency and memory. Two branches cap reads at 2,048 tokens; sharing one KV vector across 128 query heads shrinks KV cache by 4× while raising arithmetic intensity (8.00× FP8 decode kernel throughput vs. MSA). Notice the red/white split: 64 dims carry RoPE (red) and 192 are NoPE (white); K uses all 256 dims while V slices only the 192 NoPE dims, avoiding position leakage and lossy inverse rotations.",
      },
      flow: {
        zh: "Indexer（训练时断梯度，靠 KL loss 对齐主分支）只把选中的 128 个 block ID 传给左侧 Main Branch；Main Branch 取出对应 KV 完成 Sparse Attention，经 Linear 投回主干残差流。",
        en: "The Indexer (gradient-detached during training and aligned via KL loss) passes only the 128 selected block IDs to the Main Branch, which gathers those KV blocks, runs Sparse Attention, and projects back into the residual stream.",
      },
    },
    lookahead: {
      name: {
        zh: "Lookahead 跨层提前选块（n − 2 → n）",
        en: "Indexer Lookahead (n − 2 → n)",
      },
      spec: {
        zh: "读第 n − 2 层残差 · 提前 2 层掩盖选块与取 KV 延迟",
        en: "Reads layer n − 2 residual · hides indexing & KV fetch",
      },
      loc: { zh: "图左紫色虚线 + X′ₙ₋₂", en: "Purple wire + X′ₙ₋₂" },
      what: {
        zh: "看图左侧主干里的紫色虚线 lookahead 与右下角两个输入符号：从第 2 层起（n ≥ 2），第 n 层 Main Branch 读的仍是当前层输入 Xₙ，但它的 Indexer 改读两层之前（第 n − 2 层）刚算完 MSA v2、还没进 MoE 时的残差状态 X′ₙ₋₂。前两层（n = 0, 1）没有更早层可读，仍用自身输入。",
        en: "Follow the purple dashed lookahead arrow on the left stack and the two inputs at bottom right: for layer n ≥ 2, the Main Branch still reads Xₙ, whereas layer n's Indexer reads X′ₙ₋₂ from two layers earlier (right after layer n − 2's MSA v2 and before its MoE). Layers 0 and 1 have no earlier state and use their own input.",
      },
      why: {
        zh: "如果不提前，第 n 层必须先串行等 Indexer 打分选块、再等主机内存或 SSD（MFlashKV）把选中的 KV 搬进 HBM，计算单元只能空转。提前两层触发后，中间隔着「第 n − 2 层 MoE + 第 n − 1 层 MSA v2 + 第 n − 1 层 MoE」三个大计算块的时间窗，选块和异步取 KV 完全藏在后台并行完成。",
        en: "Without lookahead, layer n would stall waiting for block scoring and offloaded KV fetches from host RAM or SSD (MFlashKV) on the critical path. Triggering two layers early opens a parallel window spanning two MoE blocks and one attention block, hiding both index scoring and asynchronous KV prefetching behind main compute.",
      },
      flow: {
        zh: "信号从第 n − 2 层的 attention 后残差节点分叉引出，提前喂给第 n 层专属的 Indexer 算出 block ID 并启动 KV 预取；等主干一路算到第 n 层时，所需 KV 已在 HBM 就绪。",
        en: "Tapped from layer n − 2's post-attention residual node, X′ₙ₋₂ drives layer n's own Indexer weights and kicks off KV prefetching early so the 2,048 target tokens sit ready in HBM before layer n's Main Branch starts.",
      },
    },
    draft: {
      name: {
        zh: "DSpark Draft Model 投机解码旁路",
        en: "DSpark draft model (speculative decoding)",
      },
      spec: {
        zh: "5 层 dense · stop-grad 无回传 · 原图省略（见 §2.4.3）",
        en: "5L dense · stop-grad · omitted in Fig. 3 (see §2.4.3)",
      },
      loc: { zh: "主干输出旁挂（§2.4.3）", en: "Backbone sidecar (§2.4.3)" },
      what: {
        zh: "Figure 3 原图只画了 2.74T 主模型本体；报告 §2.4.3 说明，主干输出端还旁挂了一个 5 层 dense 的轻量级 DSpark draft model（早期预训练先挂单层 MTP 加速主模型收敛，从 1M 长上下文阶段起替换为 DSpark，并随主模型一路训练完 SFT 和 RL）。",
        en: "Figure 3 depicts the 2.74T main model only; Section 2.4.3 adds a lightweight 5-layer dense DSpark draft model attached alongside the backbone output (replacing an early single-layer MTP module from the 1M-context stage onward through SFT and RL).",
      },
      why: {
        zh: "主模型哪怕每步只激活 66B 参数，逐 token 自回归解码每次也要串行跑完 68 层。用 5 层小模型做投机解码（speculative decoding），先快速草拟一串候选 token，再让 68 层主模型一次并行验证通过多个 token，大幅降低生成延迟；同时加了 stop-grad，DSpark 的 loss 不回传主模型，避免小草稿头干扰主干表征。",
        en: "Even at 66B active parameters, autoregressive decoding still steps serially through all 68 layers per token. The 5-layer DSpark model drafts multiple candidate tokens cheaply so the 68-layer backbone can verify several tokens in one parallel pass; stop-grad blocks draft loss from backpropagating into the backbone so main representations stay unperturbed.",
      },
      flow: {
        zh: "前向时读取主干顶层隐状态与输入序列预测草稿 token；反向传播时梯度在连接处截断（stop-grad）；线上推理时与主干 LM Head 配合完成草拟与并行验证。",
        en: "In the forward pass it reads backbone hidden states and token inputs to propose draft tokens; in the backward pass gradients stop at the attachment boundary (stop-grad); in serving it pairs with the main LM Head for draft-and-verify decoding.",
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
  noise: { zh: "读入噪声 token", en: "Noise tokens read" },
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
  opRope: { zh: "+ RoPE 旋转", en: "+ RoPE rotate" },
  opDirect: { zh: "直接复用 192 维", en: "direct 192-d" },
  opSkip: { zh: "跳过旋转段", en: "skip rotary slice" },
  opQuant: { zh: "BF16 / FP8 舍入!", en: "BF16 / FP8 rounding!" },
  opSlice: { zh: "切片取 192 维", en: "slice 192-d" },
  opInv: { zh: "再做 RoPE⁻¹ 误差残留", en: "RoPE⁻¹ residual error" },
  opAttn: { zh: "softmax attention", en: "softmax attention" },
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
    zh: "示意图：展示 8 个 block，k = 4。真实配置：k = 128 · 悬停或点击 B0–B7 可检查窗口得分",
    en: "Schematic: 8 blocks shown, k = 4. Real setting: k = 128 · hover or click B0–B7 to inspect",
  },
  rowKeys: { zh: "1. 原始 index key", en: "1. Raw index keys" },
  rowPooled: { zh: "2. 4→1 压缩 key", en: "2. 4→1 pooled keys" },
  rowScore: { zh: "3. 窗口打分 (max)", en: "3. Window scores" },
  rowSelect: { zh: "4. Top-k 选块结果", en: "4. Selected blocks" },
  first: { zh: "首 block", en: "first" },
  local: { zh: "邻近", en: "local" },
  inspectWin: { zh: "4 个窗口得分", en: "4 window scores" },
  skipped: { zh: "跳过（不读 KV）", en: "Skipped (KV not read)" },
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
  trigger: { zh: "读第 n − 2 层输出", en: "reads layer n − 2 output" },
  kvReady: { zh: "KV 已就绪", en: "KV ready" },
  window: {
    zh: "可用并行窗口：2 个 MoE block + 1 个 attention block",
    en: "Parallel window: two MoE blocks and one attention block",
  },
  descNone: {
    zh: "不提前：第 n − 1 层算完后，关键路径必须先串行执行「选 block」和「取 KV」，第 n 层 Attention 才能启动。",
    en: "No lookahead: after layer n − 1 finishes, the critical path must serially run block selection and KV fetch before layer n Attention can start.",
  },
  descTwo: {
    zh: "提前 2 层：第 n − 2 层 Attention 一结束就触发并行轨道选块并预取 KV，被后面 3 个计算块完全掩盖，第 n 层 Attention 零等待启动。",
    en: "Lookahead of 2: as soon as layer n − 2 Attention finishes, selection and KV fetch run on a parallel lane hidden behind 3 compute blocks, so layer n Attention starts with zero stall.",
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
  vsMsa: { zh: "相对 MSA 吞吐", en: "vs MSA throughput" },
} satisfies Record<string, Localized>;

/* ---------------- PrecisionMapViz ---------------- */

export const PREC = {
  title: { zh: "各模块的数值精度", en: "Precision by module" },
  subtitle: {
    zh: "训练 forward、RL rollout 与线上推理共用同一套量化方案 · 点击精度标签可筛选",
    en: "Training forward, RL rollout, and serving share one quantization scheme · click any chip to filter",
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
  rationale: {
    all: {
      zh: "同一套混合精度横跨训练 forward、RL rollout 与线上推理，消除训练-推理量化分布漂移；越敏感的排序与反传保留更高精度。",
      en: "One unified mixed-precision scheme spans training forward, RL rollout, and serving to avoid train-serve drift, keeping higher precision where sorting or gradients need it.",
    },
    FP4: {
      zh: "FP4（block-scaled）：用在体量最大、最吃带宽和算力的 routed MoE linear 与 index Q/K，显著压低显存占用与访存带宽。",
      en: "FP4 (block-scaled): applied to the heaviest bandwidth/compute layers — routed MoE linears and index Q/K — to cut memory footprint and traffic.",
    },
    FP8: {
      zh: "FP8（E4M3）：用在 Main Branch 稀疏注意力的 q/k/v、projection 与 shared expert，兼顾高吞吐与注意力数值保真。",
      en: "FP8 (E4M3): used for Main Branch sparse attention q/k/v, projections, and shared expert linears — balancing throughput and attention fidelity.",
    },
    BF16: {
      zh: "BF16：保留在 index 打分累加和所有 linear 层的训练 backward GEMM，防止梯度与大动态范围累加下溢。",
      en: "BF16: kept for index score accumulation and all training backward GEMMs to preserve dynamic range and gradient stability.",
    },
    FP16: {
      zh: "FP16：专门用于 TopK 排序的最终打分，提供更高尾数精度避免细微得分并列选错 block。",
      en: "FP16: reserved for final TopK sorting scores, offering extra mantissa precision so close block scores rank accurately.",
    },
  },
} as const;

/* ---------------- FlashKvViz ---------------- */

export const FLASH = {
  title: { zh: "MFlashKV 执行时间线", en: "MFlashKV execution timeline" },
  subtitle: {
    zh: "示意图：方块宽度不代表真实耗时 · 橙色为 Index Branch，黄色为 SSD I/O",
    en: "Schematic: box widths are not real durations · orange is Index Branch, yellow is SSD I/O",
  },
  modeLabel: { zh: "读取方式", en: "Fetch mode" },
  modeOndemand: { zh: "按需读 SSD（无预取）", en: "On-demand (no prefetch)" },
  modePrefetch: { zh: "MFlashKV（提前 2 层预取）", en: "MFlashKV (2-layer prefetch)" },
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
  zeroStall: { zh: "零等待启动", en: "Zero-stall start" },
  ondemandStall: { zh: "空转等待：选块 + SSD 读取", en: "Stalled: select + SSD read" },
  ondemandNote: { zh: "无预取：模型必须停下来等整段 SSD I/O 完成，第 n 层被严重推迟", en: "No prefetch: model sits idle for the entire SSD read before layer n can start" },
  ondemandDesc: {
    zh: "按需读 SSD（对照）：如果不提前 2 层发请求，第 n − 1 层算完后 GPU 只能空转等待选块与 SSD 搬运完成，SSD 延迟直接暴露在关键路径上。",
    en: "On-demand baseline: without 2-layer lookahead, the GPU stalls after layer n − 1 waiting for block selection and SSD reads, exposing full SSD latency on the critical path.",
  },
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
  ratioLabel: { zh: "Attention : FFN rank 比例", en: "Attention : FFN rank ratio" },
  attnPool: { zh: "Attention pool", en: "Attention pool" },
  ffnGroup: { zh: "FFN group（EP16）", en: "FFN group (EP16)" },
  dispatch: { zh: "dispatch（微批汇总）", en: "dispatch (micro-batch gather)" },
  combine: { zh: "combine（INT8 流量减半）", en: "combine (INT8, half traffic)" },
  load: { zh: "每个 expert 每个 micro-batch 的平均 token 数", en: "Mean tokens per expert per micro-batch" },
  same: { zh: "与 colocated EP16 相同", en: "same as colocated EP16" },
  regimeLow: { zh: "与 colocated EP16 相同 · 小批量访存受限", en: "Same as colocated EP16 · memory-bound" },
  regimeMid: { zh: "专家批量翻倍 · 算力利用率上升", en: "2× expert batch · rising utilization" },
  regimeHigh: { zh: "高并发聚合 · MoE GEMM 趋近算力打满", en: "High batch aggregation · compute-bound MoE" },
  desc16: {
    zh: "16 : 16（1×）：等同于传统的 colocated EP16。每个 expert 每拍分到的 token 很少，MoE 权重反复从 HBM 搬运，受限于访存带宽。",
    en: "16 : 16 (1×): identical to colocated EP16. Each expert sees too few tokens per micro-batch, leaving MoE GEMMs memory-bandwidth bound.",
  },
  descHigh: {
    zh: "提高 Attention : FFN 比例后，更多 attention rank 的 micro-batch 汇入同一个 EP16 FFN group，单专家有效 batch 成倍放大，同时 combine 采用 INT8 把回传通信流量减半。",
    en: "Scaling the Attention : FFN ratio gathers more micro-batches into one EP16 FFN group, multiplying per-expert batch size while INT8 combine halves return traffic.",
  },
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
  noteBase: {
    zh: "按速度调优（基线）：高功耗的 QKV / O projection 撞上 TDP 功耗墙被迫降频，且降频状态会顺延传染给后面的 MSA2 和 MoE。",
    en: "Tuned for speed (baseline): power-hungry QKV / O projections hit the TDP power wall, throttling clocks and dragging down downstream MSA2 and MoE.",
  },
  noteEnergy: {
    zh: "报告数据：按能耗调优 projection 后，后续 kernel 得以回频，多层 prefill 总延迟降低近 6%（一半以上收益来自后续 kernel 回频）。",
    en: "Report: energy-tuned projections preserve clock headroom so downstream kernels run faster, cutting multi-layer prefill latency by nearly 6% (over half from downstream clocks).",
  },
  noteRestrict: {
    zh: "报告数据：粗暴限制计算资源虽能保住 boost 频率，但被限流的 projection 自身变慢 60–150%，整体延迟反而大幅上升。",
    en: "Report: crudely restricting compute keeps boost clocks, but slows the restricted projections by 60–150%, sharply increasing total latency.",
  },
} satisfies Record<string, Localized>;

/* ---------------- MegaEngineViz ---------------- */

export const MEGA = {
  title: { zh: "Fast MegaEngine 解码时间线", en: "Fast MegaEngine decoding timeline" },
  subtitle: {
    zh: "TP8 · 每层每卡 2 个 persistent kernel · 对比「串行等待气泡」与「Lookahead 双分支重叠」",
    en: "TP8 · two persistent kernels per layer per GPU · compare Serial stall vs Lookahead overlap",
  },
  modeLabel: { zh: "调度模式", en: "Schedule mode" },
  modeSerial: { zh: "串行（无 Lookahead）", en: "Serial (no Lookahead)" },
  modeLookahead: { zh: "Lookahead（双分支重叠）", en: "Lookahead (overlapped)" },
  rank0Short: { zh: "Rank 0", en: "Rank 0" },
  ranksShort: { zh: "Rank 1–7", en: "Ranks 1–7" },
  handoffLane: { zh: "跨分支数据通道", en: "Handoff channel" },
  layerN: { zh: "第 n 层", en: "Layer n" },
  layerN1: { zh: "第 n + 1 层", en: "Layer n + 1" },
  stallHead: { zh: "等待气泡", en: "Stall bubble" },
  attnSide: { zh: "attention 侧 kernel", en: "attention-side" },
  moeSide: { zh: "MoE 侧 kernel", en: "MoE-side" },
  idxKeys: { zh: "建 index key", en: "Build index keys" },
  topk: { zh: "Experts + TopK", en: "Experts + TopK" },
  attn: { zh: "Attention", en: "Attention" },
  experts: { zh: "Experts", en: "Experts" },
  ids: { zh: "block ID", en: "block IDs" },
  prefetch: { zh: "预取 KV", en: "prefetch KV" },
  zeroStall: { zh: "零等待解锁 KV 预取", en: "Zero-stall KV prefetch" },
  idle: { zh: "空闲", en: "Idle" },
  serialIndex: { zh: "Index + TopK", en: "Index + TopK" },
  stallLabel: { zh: "STALL 空转", en: "STALL idle" },
  stallSub: { zh: "等待 TopK block IDs", en: "waiting for TopK IDs" },
  late: { zh: "延迟送达", en: "late" },
  chain: { zh: "连续 persistent kernel 链 · 零气泡 · 全程无 CPU 同步", en: "unbroken persistent-kernel chain · zero bubble · zero CPU sync" },
  serialFooter: { zh: "无 Lookahead：每层切换前都必须停下来等 Index + TopK，Main Branch 出现明显空转气泡", en: "Without Lookahead: Main Branch stalls before every layer waiting for Index + TopK" },
} satisfies Record<string, Localized>;

export const MEGA_STEPS: Localized[] = [
  {
    zh: "阶段 1/4（第 n 层 attention 侧）：Rank 1–7 计算第 n 层 Attention；Rank 0 并行构建第 n + 1 层的 index key，产出 index key (n+1) 送入通道。",
    en: "Phase 1/4 (Layer n attention-side): Ranks 1–7 compute layer n Attention while Rank 0 builds layer n + 1 index keys and emits index key (n+1).",
  },
  {
    zh: "阶段 2/4（第 n 层 MoE 侧）：全员执行第 n 层 Experts；Rank 0 利用空闲 workgroup 顺带完成第 n + 1 层 TopK，通过跨分支通道把 TopK IDs (n+1) 推向 Rank 1–7。",
    en: "Phase 2/4 (Layer n MoE-side): all ranks run layer n Experts; idle workgroups on Rank 0 run layer n + 1 TopK and push TopK IDs (n+1) across the handoff channel.",
  },
  {
    zh: "阶段 3/4（第 n + 1 层 attention 侧）：TopK IDs (n+1) 刚好抵达，Rank 1–7 零等待解锁 KV 预取并启动第 n + 1 层 Attention；Rank 0 已开始准备第 n + 2 层的 index key。",
    en: "Phase 3/4 (Layer n + 1 attention-side): TopK IDs (n+1) arrive on time, unlocking zero-stall KV prefetch for layer n + 1 Attention while Rank 0 already builds index keys for n + 2.",
  },
  {
    zh: "阶段 4/4（第 n + 1 层 MoE 侧）：全员进入第 n + 1 层 Experts，同时 Rank 0 推送第 n + 2 层的 TopK IDs——整条 persistent kernel 链稳态运转，全程零气泡、零 CPU 同步。",
    en: "Phase 4/4 (Layer n + 1 MoE-side): all ranks execute layer n + 1 Experts while Rank 0 pushes TopK IDs (n+2) — steady-state persistent kernels with zero bubble and zero CPU sync.",
  },
];

export const MEGA_SERIAL_STEPS: Localized[] = [
  {
    zh: "串行 1/4：Rank 1–7 计算第 n 层 Attention；没有 Lookahead 时，Rank 0 无法提前算下一层，只能空转。",
    en: "Serial 1/4: Ranks 1–7 compute layer n Attention; without Lookahead, Rank 0 sits idle instead of preparing layer n + 1.",
  },
  {
    zh: "串行 2/4：全员计算第 n 层 Experts，此时第 n + 1 层的 block 还没开始选。",
    en: "Serial 2/4: all ranks execute layer n Experts; layer n + 1 block selection has not started yet.",
  },
  {
    zh: "串行 3/4（关键气泡）：第 n 层结束后，Rank 0 才开始临时跑第 n + 1 层的 Index + TopK，Rank 1–7 被迫整段 STALL 空转等待 block IDs。",
    en: "Serial 3/4 (Stall bubble): only after layer n ends does Rank 0 run Index + TopK for layer n + 1, forcing Ranks 1–7 into a full idle stall.",
  },
  {
    zh: "串行 4/4：直到 TopK IDs 延迟送达后，第 n + 1 层 Attention 才能启动——切换到「Lookahead（双分支重叠）」看这个气泡如何彻底消失。",
    en: "Serial 4/4: layer n + 1 Attention can only begin once TopK IDs arrive late — toggle to Lookahead to watch this stall bubble collapse to zero.",
  },
];

/* ---------------- TrainStagesViz ---------------- */

export const TRAIN = {
  title: { zh: "训练阶段总览", en: "Training stages" },
  subtitle: {
    zh: "列宽不代表算力占比：mid-training 占预训练算力的 20%，RL 占 21% · 悬停或点击列查看阶段详情",
    en: "Column widths are not compute: mid-training is 20% of pre-training compute and RL is 21% · hover or click a column",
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
  defaultNote: {
    zh: "MSA2 与 Muon 贯穿全部 6 个阶段；Mid 2 是关键转折点：上下文扩至 1M，MTP 切换为 DSpark draft model，同时开启 FP4/FP8 QAT。",
    en: "MSA2 and Muon run across all 6 stages; Mid 2 is the key pivot: context expands to 1M, MTP hands off to DSpark, and FP4/FP8 QAT turns on.",
  },
  stageNotes: [
    {
      zh: "Pre-training（24K 上下文）：全程使用 MSA2 sparse attention、Muon 优化器与 MTP 多 token 预测模块打好底座。",
      en: "Pre-training (24K context): builds the base model with MSA2 sparse attention, Muon optimizer, and MTP module.",
    },
    {
      zh: "Mid 1（192K 上下文）：引入 YaRN 扩展上下文，并开始混入 agent 轨迹数据，MTP 仍在运行。",
      en: "Mid 1 (192K context): introduces YaRN context extension and agent trajectory data while MTP remains active.",
    },
    {
      zh: "Mid 2（1M 上下文）：上下文扩至 1M；MTP 退场并由 DSpark draft model 接棒，同时开启 FP4/FP8 QAT 量化感知训练。",
      en: "Mid 2 (1M context): scales context to 1M; MTP hands off to the DSpark draft model and FP4/FP8 QAT begins.",
    },
    {
      zh: "Mid 3 · SFT（1M 上下文）：保持 1M 上下文、DSpark 与 QAT，通过监督微调产出冷启动 SFT checkpoint。",
      en: "Mid 3 · SFT (1M context): keeps 1M context, DSpark, and QAT to produce the cold-start SFT checkpoint.",
    },
    {
      zh: "RL（28 个领域 expert）：占预训练算力的 21%，从 SFT checkpoint 分出 28 条领域线跨集群并行跑 CISPO RL。",
      en: "RL (28 domain experts): takes 21% of pre-training compute, branching 28 parallel CISPO RL tracks from the SFT checkpoint.",
    },
    {
      zh: "MOPD 蒸馏融合：把 28 个领域 expert 合成单一 M4 模型，Muon 的 momentum β 从 0.95 下调至 0.80 以稳定蒸馏收敛。",
      en: "MOPD distillation: merges all 28 domain experts into one M4 model, lowering Muon momentum β from 0.95 to 0.80 for stable convergence.",
    },
  ] as Localized[],
} as const;

/* ---------------- ScaleOutInViz ---------------- */

export const SCALE = {
  title: { zh: "Scale out，再 scale in", en: "Scale out, then scale in" },
  subtitle: { zh: "每个圆点代表一条领域 expert 训练线，按 7 类领域分组，共 28 条", en: "Each dot is one domain expert track, grouped into 7 domains, 28 total" },
  sft: { zh: "SFT checkpoint", en: "SFT checkpoint" },
  experts: { zh: "28 个领域 expert", en: "28 domain experts" },
  rl: { zh: "并行 RL（CISPO）", en: "Parallel RL (CISPO)" },
  mopd: { zh: "MOPD 蒸馏", en: "MOPD distillation" },
  mopdFormula: { zh: "Student 采样 → Expert 打分 → 裁剪 Δlog p", en: "Student rollout → Expert score → Clipped Δlog p" },
  final: { zh: "MiniMax-M4", en: "MiniMax-M4" },
  unified: { zh: "单一统一模型", en: "unified model" },
  domainRows: [
    { zh: "Coding", en: "Coding" },
    { zh: "Terminal & Agent", en: "Terminal & Agent" },
    { zh: "Computer Use", en: "Computer Use" },
    { zh: "Design & Artifacts", en: "Design & Artifacts" },
    { zh: "Cybersecurity", en: "Cybersecurity" },
    { zh: "Science", en: "Science" },
    { zh: "Finance & 其他", en: "Finance & others" },
  ] as Localized[],
} as const;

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
  orderLabel: { zh: "排序", en: "Order" },
  orderGroup: { zh: "按类别", en: "By type" },
  orderRank: { zh: "按分数", en: "By score" },
  openLead: { zh: "领先第二名开源模型", en: "Lead over #2 open-weight" },
  legendM4: { zh: "M4", en: "M4" },
  legendOpen: { zh: "其他 open-weight 模型", en: "Other open-weight models" },
  legendClosed: { zh: "闭源模型", en: "Proprietary models" },
  missing: { zh: "未报告", en: "not reported" },
} satisfies Record<string, Localized>;
