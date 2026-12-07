import type { Localized } from "../../lib/i18n";

export type GroupId = "gemm" | "layernorm" | "attention" | "activation" | "elementwise" | "sampling";

export const GROUP_COLOR: Record<GroupId, string> = {
  gemm: "var(--series-1)",
  layernorm: "var(--series-3)",
  attention: "var(--series-2)",
  activation: "var(--series-4)",
  elementwise: "var(--muted)",
  sampling: "var(--series-7)",
};

export interface LayerOp {
  id: string;
  group: GroupId;
  label: Localized;
  formula: Localized;
  shape: Localized;
}

export const LAYER = {
  title: { zh: "一层 decoder 里的算子", en: "Operators in one decoder layer" },
  note: {
    zh: "颜色 = sglang.kernels.ops 里的算子分组 · T 是 token 数，H 是 hidden size，F 是 MLP 中间宽度，V 是词表大小",
    en: "Color = operator group in sglang.kernels.ops · T tokens, H hidden size, F MLP width, V vocabulary size",
  },
  rows: [
    { zh: "Attention 块", en: "Attention block" },
    { zh: "MLP 块", en: "MLP block" },
    { zh: "最后一层之后", en: "After the last layer" },
  ],
  formula: { zh: "计算", en: "Computes" },
  shape: { zh: "形状", en: "Shapes" },
  group: { zh: "SGLang 分组", en: "SGLang group" },
  frame: { zh: "一层 decoder · 重复 N 次", en: "One decoder layer · repeated N times" },
  input: { zh: "输入 [T, H]", en: "input [T, H]" },
  kvCache: { zh: "KV cache", en: "KV cache" },
  nextToken: { zh: "下一个 token", en: "next token" },
} as const;

export const LAYER_OPS: LayerOp[][] = [
  [
    {
      id: "norm1", group: "layernorm", label: { zh: "RMSNorm", en: "RMSNorm" },
      formula: { zh: "y = x / √(mean(x²) + ε) · w", en: "y = x / √(mean(x²) + ε) · w" },
      shape: { zh: "[T, H] → [T, H]", en: "[T, H] → [T, H]" },
    },
    {
      id: "qkv", group: "gemm", label: { zh: "Q/K/V 投影", en: "Q/K/V projection" },
      formula: { zh: "Y = X · W", en: "Y = X · W" },
      shape: { zh: "[T, H] × [H, D] → [T, D]", en: "[T, H] × [H, D] → [T, D]" },
    },
    {
      id: "rope", group: "attention", label: { zh: "RoPE", en: "RoPE" },
      formula: { zh: "把 Q、K 里每一对数旋转 位置 × θᵢ 的角度", en: "Rotate each pair in Q and K by position × θᵢ" },
      shape: { zh: "形状不变", en: "Shapes unchanged" },
    },
    {
      id: "attn", group: "attention", label: { zh: "Attention", en: "Attention" },
      formula: { zh: "softmax(Q · Kᵀ / √d) · V", en: "softmax(Q · Kᵀ / √d) · V" },
      shape: { zh: "读 KV cache 里之前所有 token 的 K、V", en: "Reads K and V of all earlier tokens from the KV cache" },
    },
    {
      id: "oproj", group: "gemm", label: { zh: "输出投影", en: "Output projection" },
      formula: { zh: "Y = X · W", en: "Y = X · W" },
      shape: { zh: "[T, H] × [H, H] → [T, H]", en: "[T, H] × [H, H] → [T, H]" },
    },
    {
      id: "add1", group: "elementwise", label: { zh: "残差相加", en: "Residual add" },
      formula: { zh: "y = x + residual", en: "y = x + residual" },
      shape: { zh: "[T, H] + [T, H] → [T, H]", en: "[T, H] + [T, H] → [T, H]" },
    },
  ],
  [
    {
      id: "norm2", group: "layernorm", label: { zh: "RMSNorm", en: "RMSNorm" },
      formula: { zh: "y = x / √(mean(x²) + ε) · w", en: "y = x / √(mean(x²) + ε) · w" },
      shape: { zh: "[T, H] → [T, H]", en: "[T, H] → [T, H]" },
    },
    {
      id: "gateup", group: "gemm", label: { zh: "gate / up 投影", en: "Gate / up projection" },
      formula: { zh: "Y = X · W", en: "Y = X · W" },
      shape: { zh: "[T, H] × [H, 2F] → [T, 2F]", en: "[T, H] × [H, 2F] → [T, 2F]" },
    },
    {
      id: "act", group: "activation", label: { zh: "SiLU 再相乘", en: "SiLU and multiply" },
      formula: { zh: "silu(gate) · up，silu(x) = x · sigmoid(x)", en: "silu(gate) · up, silu(x) = x · sigmoid(x)" },
      shape: { zh: "[T, 2F] → [T, F]", en: "[T, 2F] → [T, F]" },
    },
    {
      id: "down", group: "gemm", label: { zh: "down 投影", en: "Down projection" },
      formula: { zh: "Y = X · W", en: "Y = X · W" },
      shape: { zh: "[T, F] × [F, H] → [T, H]", en: "[T, F] × [F, H] → [T, H]" },
    },
    {
      id: "add2", group: "elementwise", label: { zh: "残差相加", en: "Residual add" },
      formula: { zh: "y = x + residual", en: "y = x + residual" },
      shape: { zh: "[T, H] + [T, H] → [T, H]", en: "[T, H] + [T, H] → [T, H]" },
    },
  ],
  [
    {
      id: "head", group: "gemm", label: { zh: "LM head", en: "LM head" },
      formula: { zh: "logits = X · W", en: "logits = X · W" },
      shape: { zh: "[T, H] × [H, V] → [T, V]", en: "[T, H] × [H, V] → [T, V]" },
    },
    {
      id: "softmax", group: "sampling", label: { zh: "Softmax", en: "Softmax" },
      formula: { zh: "pᵢ = exp(zᵢ) / Σ exp(zⱼ)", en: "pᵢ = exp(zᵢ) / Σ exp(zⱼ)" },
      shape: { zh: "[T, V] → [T, V]", en: "[T, V] → [T, V]" },
    },
    {
      id: "sample", group: "sampling", label: { zh: "Top-k / top-p 采样", en: "Top-k / top-p sampling" },
      formula: { zh: "留下概率最高的一批 token，从中抽一个", en: "Keep the most likely tokens, then draw one" },
      shape: { zh: "[T, V] → [T]", en: "[T, V] → [T]" },
    },
  ],
];

export const GEMM = {
  title: { zh: "GEMM 走查", en: "GEMM walk-through" },
  note: {
    zh: "A：3 个 token × 4 个特征 · B：4 × 2 的权重",
    en: "A: 3 tokens × 4 features · B: a 4 × 2 weight",
  },
  rowsA: { zh: "token", en: "token" },
  done: { zh: "已做的乘加", en: "Multiply-adds done" },
  cell: { zh: "当前格", en: "Current cell" },
  start: { zh: "C 还是空的", en: "C is empty" },
} as const;

export const RMS = {
  title: { zh: "RMSNorm 走查", en: "RMSNorm walk-through" },
  note: { zh: "1 个 token · 8 个特征 · 省略 ε", en: "One token · 8 features · ε omitted" },
  steps: [
    { zh: "输入 x", en: "Input x" },
    { zh: "逐个平方", en: "Square each value" },
    { zh: "求平均", en: "Take the mean" },
    { zh: "r = 1 / √mean", en: "r = 1 / √mean" },
    { zh: "x 乘 r", en: "Multiply x by r" },
    { zh: "再乘权重 w", en: "Multiply by the weight w" },
  ],
  mean: { zh: "mean(x²)", en: "mean(x²)" },
} as const;

export const RUN = {
  title: { zh: "GPU 上的 RMSNorm kernel", en: "An RMSNorm kernel on the GPU" },
  note: {
    zh: "示意：每个 block 画 8 个线程，每个线程拿 1 个数。真实的 warp 有 32 个线程，每个线程一次读 16 或 32 字节",
    en: "Schematic: 8 threads per block, one value per thread. A real warp has 32 threads, and each thread loads 16 or 32 bytes at a time",
  },
  grid: { zh: "grid", en: "Grid" },
  block: { zh: "block", en: "Block" },
  token: { zh: "token", en: "token" },
  global: { zh: "global memory（HBM）", en: "Global memory (HBM)" },
  registers: { zh: "寄存器", en: "Registers" },
  shared: { zh: "汇总", en: "combine" },
  thread: { zh: "线程", en: "Thread" },
  input: { zh: "输入 x", en: "Input x" },
  weight: { zh: "权重 w", en: "Weight w" },
  output: { zh: "输出 y", en: "Output y" },
  steps: [
    { zh: "CPU 发起 kernel：4 个 block，每个 token 一个", en: "The CPU launches the kernel: 4 blocks, one per token" },
    { zh: "每个线程把自己那一段 x 读进寄存器", en: "Each thread loads its part of x into registers" },
    { zh: "每个线程算自己那一段的平方", en: "Each thread squares its own part" },
    { zh: "线程之间把平方加起来，算出 r", en: "Threads add up their squares and compute r" },
    { zh: "每个线程用 r 和 w 缩放自己那一段", en: "Each thread scales its part by r and w" },
    { zh: "每个线程把结果写回 global memory", en: "Each thread stores its result to global memory" },
  ],
} as const;

export const FUSION = {
  title: { zh: "分开的 kernel 与融合的 kernel", en: "Separate and fused kernels" },
  note: {
    zh: "蓝色 = 从 HBM 读，橙色 = 写回 HBM · 权重向量未计入",
    en: "Blue = read from HBM, orange = write to HBM · weight vector not counted",
  },
  separate: { zh: "分开", en: "Separate" },
  fused: { zh: "融合", en: "Fused" },
  mode: { zh: "实现方式", en: "Implementation" },
  hbm: { zh: "GPU 显存（HBM）", en: "GPU memory (HBM)" },
  launches: { zh: "kernel 启动次数", en: "Kernel launches" },
  reads: { zh: "整张 tensor 的读取", en: "Full-tensor reads" },
  writes: { zh: "整张 tensor 的写入", en: "Full-tensor writes" },
  sum: { zh: "x + residual", en: "x + residual" },
  out: { zh: "norm 结果", en: "norm output" },
  inRegisters: { zh: "和留在寄存器里", en: "sum stays in registers" },
} as const;

export const GALLERY = {
  router: { zh: "router", en: "router" },
  kept: { zh: "留下", en: "kept" },
  dropped: { zh: "丢弃", en: "dropped" },
  cards: [
    { id: "gemm", name: "GEMM", formula: { zh: "C = A · B", en: "C = A · B" } },
    { id: "gemv", name: "GEMV", formula: { zh: "y = x · W", en: "y = x · W" } },
    { id: "rmsnorm", name: "RMSNorm", formula: { zh: "y = x / √mean(x²) · w", en: "y = x / √mean(x²) · w" } },
    { id: "rope", name: "RoPE", formula: { zh: "(x₁, x₂) 旋转 m · θ，m 是位置", en: "rotate (x₁, x₂) by m · θ, m = position" } },
    { id: "attention", name: "Attention", formula: { zh: "w = softmax(q · Kᵀ / √d)", en: "w = softmax(q · Kᵀ / √d)" } },
    { id: "silu", name: "SiLU", formula: { zh: "silu(x) = x · sigmoid(x)", en: "silu(x) = x · sigmoid(x)" } },
    { id: "moe", name: "MoE", formula: { zh: "y = Σ gᵢ · Eᵢ(x)，i ∈ top-k", en: "y = Σ gᵢ · Eᵢ(x), i ∈ top-k" } },
    { id: "softmax", name: "Softmax", formula: { zh: "pᵢ = exp(zᵢ) / Σ exp(zⱼ)", en: "pᵢ = exp(zᵢ) / Σ exp(zⱼ)" } },
    { id: "topk", name: "Top-k / top-p", formula: { zh: "k = 3，或 p = 0.8：0.40 + 0.25 + 0.15", en: "k = 3, or p = 0.8: 0.40 + 0.25 + 0.15" } },
  ],
} as const;

export const DRIFT = {
  title: { zh: "数值大小随层数的变化", en: "Value size across layers" },
  note: {
    zh: "教学示例，非实测：假设每层把向量放大同一个倍数 · 纵轴是每个块收到的输入的 RMS，对数刻度，起点为 1",
    en: "Toy example, not a measurement: every layer scales the vector by the same factor · y-axis: RMS of the input each block receives, log scale, starting at 1",
  },
  factor: { zh: "每层放大倍数", en: "Factor per layer" },
  layer: { zh: "第几层", en: "Layer" },
  without: { zh: "没有归一化", en: "No normalization" },
  withNorm: { zh: "每个块前有 RMSNorm", en: "RMSNorm before each block" },
  max: { zh: "FP16 最大值 65,504", en: "FP16 maximum 65,504" },
  min: { zh: "FP16 最小正规数 ≈ 0.00006", en: "FP16 smallest normal number ≈ 0.00006" },
  overflow: { zh: "溢出，变成 inf", en: "overflows to inf" },
  tiny: { zh: "太小，存不准了", en: "too small to store accurately" },
  atEnd: { zh: "没有归一化，第 32 层", en: "No normalization, layer 32" },
  cross: { zh: "越过 FP16 界限的层", en: "Layer that crosses an FP16 limit" },
} as const;

export const TRACE = {
  title: { zh: "同一段计算的两种写法", en: "Two ways to write the same computation" },
  note: {
    zh: "输入为 16 bit · 每个 PyTorch 运算记一次 kernel 启动 · 只数整张 [T, H] tensor 的读写，权重向量和 [T, 1] 的小 tensor 不计",
    en: "16-bit input · one kernel launch counted per PyTorch operation · only full [T, H] tensors are counted; the weight vector and small [T, 1] tensors are not",
  },
  before: { zh: "优化前 · PyTorch", en: "Before · PyTorch" },
  after: { zh: "优化后 · fused kernel", en: "After · fused kernel" },
  start: { zh: "还没开始执行", en: "Nothing has run yet" },
} as const;

export const FLOW = {
  title: { zh: "一次调用从 Python 到 GPU", en: "One call, from Python to the GPU" },
  note: {
    zh: "以 RMSNorm 层为例 · 虚线框是 CUDA graph 管的范围",
    en: "The RMSNorm layer as the example · the dashed box is what a CUDA graph covers",
  },
  cpu: { zh: "CPU · Python 进程", en: "CPU · Python process" },
  gpu: { zh: "GPU", en: "GPU" },
  graph: { zh: "CUDA graph：录下启动，整张重放", en: "CUDA graph: record launches, replay" },
  yes: { zh: "支持", en: "supported" },
  no: { zh: "不支持", en: "not supported" },
  nodes: {
    model: { name: { zh: "模型代码", en: "Model code" }, detail: { zh: "norm(x, residual)", en: "norm(x, residual)" } },
    pick: { name: { zh: "层里选路", en: "Layer picks a path" }, detail: { zh: "if / else", en: "if / else" } },
    rules: { name: { zh: "提前测好的规则", en: "Rules measured ahead" }, detail: { zh: "GPU · hidden size · token 数", en: "GPU · hidden size · tokens" } },
    compile: { name: { zh: "编译（只在第一次）", en: "Compile (first call)" }, detail: { zh: "C++ 源码 → GPU 机器码", en: "C++ → GPU machine code" } },
    launch: { name: { zh: "启动", en: "Launch" }, detail: { zh: "函数 + 数据地址", en: "function + data addresses" } },
    torch: { name: { zh: "PyTorch 版本", en: "PyTorch version" }, detail: { zh: "11 个通用 kernel", en: "11 generic kernels" } },
    threads: { name: { zh: "GPU 线程执行", en: "GPU threads run it" }, detail: { zh: "grid → block → 线程", en: "grid → block → thread" } },
    memory: { name: { zh: "显存（HBM）", en: "GPU memory (HBM)" }, detail: { zh: "x、residual、权重", en: "x, residual, weight" } },
  },
  steps: [
    { zh: "Python 里的模型代码调用 norm(x, residual)", en: "Model code in Python calls norm(x, residual)" },
    { zh: "这个层按提前测好的规则选路：条件都满足，就走 fused kernel", en: "The layer picks a path by rules measured ahead of time: the fused kernel, if the conditions are met" },
    { zh: "第一次调用时，把 C++ 源码编译成 GPU 机器码并存起来", en: "On the first call, the C++ source is compiled into GPU machine code and cached" },
    { zh: "CPU 向 GPU 发一次启动：跑哪个函数，数据在哪", en: "The CPU sends the GPU one launch: which function to run, and where the data is" },
    { zh: "GPU 上的线程同时执行这个函数，读写显存里的 tensor", en: "GPU threads run the function at the same time, reading and writing tensors in GPU memory" },
    { zh: "结果留在显存里，Python 接着跑下一行", en: "The result stays in GPU memory, and Python moves on to the next line" },
  ],
} as const;
