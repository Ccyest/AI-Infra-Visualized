import type { Localized } from "../../lib/i18n";
import type { WorkloadKey } from "./inferencexData";

/* ============================================================
   1. ArchPipelineViz — 进程与调度流水线对比
   ============================================================ */

export const ARCH = {
  title: {
    zh: "进程与调度流水线对比",
    en: "Process & scheduling pipeline",
  },
  subtitle: {
    zh: "点击任意模块查看对应上游源码路径与状态边界；拖动时间轴观察 CPU 与 GPU 流水",
    en: "Click any stage to inspect its upstream source path and state ownership; scrub the timeline to trace CPU/GPU overlap",
  },
  sglangHead: { zh: "SGLang Runtime (SRT)", en: "SGLang Runtime (SRT)" },
  sglangMeta: {
    zh: "2,940 .py 文件 · mini-sglang 镜像 8,095 行",
    en: "2,940 .py files · 8,095-line mini-sglang mirror",
  },
  vllmHead: { zh: "vLLM V1 Engine", en: "vLLM V1 Engine" },
  vllmMeta: {
    zh: "4,216 .py 文件 · V1 核心 533 个文件",
    en: "4,216 .py files · 533 files under vllm/v1/",
  },
  cpuRow: { zh: "CPU 线程", en: "CPU loop" },
  gpuRow: { zh: "GPU 流", en: "GPU stream" },
  inspectLabel: { zh: "当前查看模块", en: "Inspected module" },
  legendSgCpu: { zh: "SGLang CPU 调度 / 后处理", en: "SGLang CPU schedule / post-process" },
  legendSgGpu: { zh: "SGLang GPU forward_stream", en: "SGLang GPU forward_stream" },
  legendVlCpu: { zh: "vLLM EngineCore / OutputProcessor", en: "vLLM EngineCore / OutputProcessor" },
  legendVlGpu: { zh: "vLLM GPUModelRunner", en: "vLLM GPUModelRunner" },
} satisfies Record<string, Localized>;

export interface ArchNodeSpec {
  id: string;
  engine: "sglang" | "vllm";
  role: Localized;
  name: Localized;
  tag: string;
  path: string;
  detail: Localized;
}

export const ARCH_NODES: ArchNodeSpec[] = [
  {
    id: "sg-tok",
    engine: "sglang",
    role: { zh: "前端进程", en: "Frontend" },
    name: { zh: "TokenizerManager", en: "TokenizerManager" },
    tag: "ZMQ IPC",
    path: "python/sglang/srt/managers/tokenizer_manager.py",
    detail: {
      zh: "异步 HTTP / OpenAI 入口，负责分词（或 TITO 直接透传 token ID），通过 ZMQ 把请求发给 Scheduler 子进程。",
      en: "Async HTTP / OpenAI entrypoint that tokenizes prompts (or passes raw token IDs in TITO mode) and pushes requests over ZMQ to the Scheduler process.",
    },
  },
  {
    id: "sg-sched",
    engine: "sglang",
    role: { zh: "重叠调度器", en: "Overlap Scheduler" },
    name: { zh: "Scheduler + RadixCache", en: "Scheduler + RadixCache" },
    tag: "event_loop_overlap",
    path: "python/sglang/srt/managers/scheduler.py",
    detail: {
      zh: "显式区分 prefill/extend 与 decode 队列，基于 RadixTree 做 LPM 最长前缀匹配排序；GPU 跑 Batch N 时，CPU 并发准备 Batch N+1 的元数据。",
      en: "Explicitly models prefill/extend vs. decode queues with RadixTree LPM ordering; while the GPU runs Batch N, the CPU prepares Batch N+1 metadata in parallel.",
    },
  },
  {
    id: "sg-batch",
    engine: "sglang",
    role: { zh: "步级数据包", en: "Per-Step Packet" },
    name: { zh: "ForwardBatch", en: "ForwardBatch" },
    tag: "stateless arg",
    path: "python/sglang/srt/model_executor/forward_batch_info.py",
    detail: {
      zh: "每一步构造独立的显式元数据对象（seq_lens、out_cache_loc、attn_backend 状态），作为参数直接传进 model.forward，不靠跨步隐式 diff 同步。",
      en: "Self-contained per-step metadata packet (seq_lens, out_cache_loc, attention metadata) passed explicitly into model.forward without cross-step state diffs.",
    },
  },
  {
    id: "sg-runner",
    engine: "sglang",
    role: { zh: "执行器", en: "Worker" },
    name: { zh: "TpModelWorker / BCG", en: "TpModelWorker / BCG" },
    tag: "@eager_on_graph",
    path: "python/sglang/srt/model_executor/model_runner.py",
    detail: {
      zh: "在独立 forward_stream 上运行模型，默认通过 Breakable CUDA Graph（521 行）直接捕获分段图，无需经过 torch.compile FX 追踪。",
      en: "Executes the model on a dedicated forward_stream, capturing segmented CUDA Graphs directly via Breakable CUDA Graph (521 LOC) without Dynamo FX tracing.",
    },
  },
  {
    id: "vl-async",
    engine: "vllm",
    role: { zh: "多前端扩展", en: "Scale-out API" },
    name: { zh: "AsyncLLM + Processor", en: "AsyncLLM + Processor" },
    tag: "ZMQ + detok",
    path: "vllm/v1/engine/async_llm.py",
    detail: {
      zh: "将输入分词、多模态预处理与流式 detokenize（OutputProcessor）移出核心调度进程，高并发下可水平起多个 API Server。",
      en: "Moves input tokenization, multimodal preprocessing, and streaming OutputProcessor detokenization out of EngineCore so API servers scale horizontally.",
    },
  },
  {
    id: "vl-core",
    engine: "vllm",
    role: { zh: "统一预算核", en: "Unified Core" },
    name: { zh: "EngineCore + Scheduler", en: "EngineCore + Scheduler" },
    tag: "token_budget",
    path: "vllm/v1/core/sched/scheduler.py",
    detail: {
      zh: "取消独立的 prefill/decode 阶段划分：每个请求只维护 num_computed_tokens，由单一 token_budget 字典统一调度 chunked prefill 与投机解码。",
      en: "Eliminates separate prefill/decode phases: every request tracks num_computed_tokens and a single token_budget schedules chunked prefill and speculative tokens.",
    },
  },
  {
    id: "vl-diff",
    engine: "vllm",
    role: { zh: "增量状态", en: "State Diff" },
    name: { zh: "SchedulerOutput → InputBatch", en: "SchedulerOutput → InputBatch" },
    tag: "persistent state",
    path: "vllm/v1/worker/gpu/input_batch.py",
    detail: {
      zh: "Scheduler 只发送新增/完成请求与 token 数增量（diff），Worker 侧常驻 InputBatch 原地更新张量，最大限度减少每步 IPC 拷贝字节数。",
      en: "Scheduler transmits only incremental state diffs; GPUModelRunner mutates a persistent GPU-side InputBatch in place to minimize per-step IPC overhead.",
    },
  },
  {
    id: "vl-runner",
    engine: "vllm",
    role: { zh: "编译执行器", en: "Compiled Worker" },
    name: { zh: "GPUModelRunner", en: "GPUModelRunner" },
    tag: "torch.compile",
    path: "vllm/v1/worker/gpu/model_runner.py",
    detail: {
      zh: "默认使用 @support_torch_compile 将模型追踪为 FX 图并在注册算子处切分为 piecewise CUDA Graph，同时通过插件接口对接多硬件后端。",
      en: "Uses @support_torch_compile by default to trace FX graphs and split piecewise CUDA Graphs at registered ops, backed by pluggable hardware executors.",
    },
  },
];

export const ARCH_STEPS: {
  sgActive: number[];
  vlActive: number[];
  sgCpu: string;
  sgGpu: string;
  vlCpu: string;
  vlGpu: string;
  note: Localized;
}[] = [
  {
    sgActive: [0],
    vlActive: [0],
    sgCpu: "ZMQ recv",
    sgGpu: "Idle",
    vlCpu: "Processor",
    vlGpu: "Idle",
    note: {
      zh: "t = 1 · 请求进入前端：SGLang TokenizerManager 与 vLLM AsyncLLM 完成分词，通过 ZMQ 把请求推入调度进程。",
      en: "t = 1 · Ingress: SGLang TokenizerManager and vLLM AsyncLLM tokenize incoming prompts and push requests over ZMQ.",
    },
  },
  {
    sgActive: [1, 2],
    vlActive: [1, 2],
    sgCpu: "Sched B1",
    sgGpu: "Wait B1",
    vlCpu: "Budget B1",
    vlGpu: "Apply diff",
    note: {
      zh: "t = 2 · 首轮调度：SGLang 查 RadixTree 并打包显式 ForwardBatch(B1)；vLLM V1 按统一 token_budget 分配 block 并向常驻 InputBatch 发送增量 diff。",
      en: "t = 2 · First schedule: SGLang queries RadixTree and builds an explicit ForwardBatch(B1); vLLM V1 allocates hashed blocks under token_budget and sends a state diff.",
    },
  },
  {
    sgActive: [1, 3],
    vlActive: [1, 3],
    sgCpu: "Sched B2",
    sgGpu: "Run B1",
    vlCpu: "Sched B2",
    vlGpu: "Run B1",
    note: {
      zh: "t = 3 · 零开销重叠启动：GPU 执行 B1 forward 的同时，CPU 已经在提前计算 B2 的调度方案与页表索引，把 Python 调度耗时藏在 GPU kernel 背后。",
      en: "t = 3 · Overlap steady state: while the GPU executes B1, the CPU already schedules B2 and prepares attention metadata, hiding Python overhead behind GPU kernels.",
    },
  },
  {
    sgActive: [1, 2, 3],
    vlActive: [0, 2, 3],
    sgCpu: "Ret B1+B3",
    sgGpu: "Run B2",
    vlCpu: "Detok B1+B3",
    vlGpu: "Run B2",
    note: {
      zh: "t = 4 · 流水线满载：GPU 紧接着跑 B2（无气泡）；SGLang 在 Scheduler 循环内收割 B1 采样结果并准备 B3，vLLM 将 B1 token 流式推回前端 OutputProcessor 解码。",
      en: "t = 4 · Full pipeline: GPU runs B2 back-to-back without bubbles; SGLang processes B1 results while building B3, and vLLM streams B1 outputs to OutputProcessor.",
    },
  },
  {
    sgActive: [3],
    vlActive: [0, 3],
    sgCpu: "Ret B2",
    sgGpu: "Run B3",
    vlCpu: "Stream out",
    vlGpu: "Run B3",
    note: {
      zh: "t = 5 · 执行路径差异显现：改自定义算子或特殊元数据传递时，SGLang 只需改 ForwardBatch + @eager_on_graph；vLLM 则受益于多 API 进程分担高并发 detokenize。",
      en: "t = 5 · Architectural trade-off: custom per-step metadata or ops touch only ForwardBatch + @eager_on_graph in SGLang, whereas vLLM scales detokenization across API workers.",
    },
  },
];

/* ============================================================
   2. CodeTouchpointViz — 二次开发改动面浏览器
   ============================================================ */

export const TOUCH = {
  title: {
    zh: "二次开发改动面浏览器",
    en: "Secondary-development touchpoint explorer",
  },
  subtitle: {
    zh: "切换四类常见工程任务，对比两个引擎需要触碰的模块层级",
    en: "Switch across four common engineering tasks to compare which layers each engine requires you to touch",
  },
  badgeEdit: { zh: "需改动", en: "Edit" },
  badgeLight: { zh: "单点 / 零改动", en: "1-line / 0-edit" },
  badgeUntouched: { zh: "无需改动", en: "Untouched" },
} satisfies Record<string, Localized>;

export interface TouchTaskSpec {
  id: string;
  tab: Localized;
  summary: Localized;
  sglangKpi: Localized;
  vllmKpi: Localized;
  sglangLayers: {
    file: string;
    state: "edit" | "light-edit" | "untouched";
    desc: Localized;
  }[];
  vllmLayers: {
    file: string;
    state: "edit" | "light-edit" | "untouched";
    desc: Localized;
  }[];
}

export const TOUCH_TASKS: TouchTaskSpec[] = [
  {
    id: "custom-op",
    tab: { zh: "1. 加非图兼容自定义 Kernel", en: "1. Custom non-graph kernel" },
    summary: {
      zh: "场景：在模型层中间插入依赖动态 host 元数据的自定义 Triton / JIT CUDA 算子，同时保持前后层 CUDA Graph 加速。",
      en: "Scenario: insert a custom Triton / JIT CUDA kernel with dynamic host metadata mid-layer while keeping surrounding layers inside CUDA Graphs.",
    },
    sglangKpi: {
      zh: "触碰 2 处 · BCG 核心仅 521 行 · prefill 构图快 3.8–5.2×",
      en: "2 touchpoints · 521-line BCG core · 3.8–5.2× faster prefill graph build",
    },
    vllmKpi: {
      zh: "触碰 4 处 · 需注册 custom_op + fake tensor · 编译切图约 1,771 行",
      en: "4 touchpoints · requires custom_op + fake tensor · ~1,771-line compiler split",
    },
    sglangLayers: [
      {
        file: "srt/layers/custom_op.py",
        state: "light-edit",
        desc: {
          zh: "给不兼容函数直接加 @eager_on_graph 装饰器",
          en: "Decorate the incompatible function with @eager_on_graph",
        },
      },
      {
        file: "srt/models/<model>.py",
        state: "light-edit",
        desc: {
          zh: "在 forward 中按普通 Python 直接调用，支持任意返回类型",
          en: "Call directly in Python forward; arbitrary runtime state allowed",
        },
      },
      {
        file: "torch.library / fake_impl",
        state: "untouched",
        desc: {
          zh: "无需编写 Dynamo meta 实现或 custom_op schema",
          en: "No torch.library registration or meta fake_impl required",
        },
      },
      {
        file: "srt/compilation/breakable_cuda_graph.py",
        state: "untouched",
        desc: {
          zh: "capture 时自动闭合并重开新图段，固定 boundary buffer 地址",
          en: "Automatically closes/reopens graph segments against fixed boundary buffers",
        },
      },
    ],
    vllmLayers: [
      {
        file: "vllm/utils/torch_utils.py (direct_register_custom_op)",
        state: "edit",
        desc: {
          zh: "将算子封装进 torch.library 以避免 Dynamo trace 报错",
          en: "Register C++/Triton kernel via torch.library custom_op schema",
        },
      },
      {
        file: "fake_impl (meta tensor shape/dtype)",
        state: "edit",
        desc: {
          zh: "手写符号形状推导函数供 FX 构图阶段运行",
          en: "Write symbolic meta-tensor fake implementation for FX tracing",
        },
      },
      {
        file: "CompilationConfig.splitting_ops",
        state: "edit",
        desc: {
          zh: "注册切分算子，跨边界入参/返回值必须能被 FX 表示",
          en: "Register split point; boundary I/O must be FX-representable tensors",
        },
      },
      {
        file: "vllm/model_executor/models/<model>.py",
        state: "edit",
        desc: {
          zh: "通过 torch.ops.vllm.<op> 调用并配合 @support_torch_compile",
          en: "Invoke via torch.ops.vllm.<op> inside @support_torch_compile module",
        },
      },
    ],
  },
  {
    id: "sched-cache",
    tab: { zh: "2. 改前缀调度与淘汰策略", en: "2. Custom prefix / eviction policy" },
    summary: {
      zh: "场景：为多轮 Agent 实验新的租户优先级前缀路由或子树保活淘汰规则。",
      en: "Scenario: prototype a tenant-aware prefix scheduling order or custom subtree eviction rule for multi-turn agents.",
    },
    sglangKpi: {
      zh: "可在 8,095 行 mini-sglang 先验证，再平移至 SRT 2 个核心文件",
      en: "Prototype in 8,095-line mini-sglang, then port to 2 SRT files",
    },
    vllmKpi: {
      zh: "需同步修改统一预算 Scheduler、BlockHash 管理器与 Worker diff",
      en: "Coordinates unified Scheduler, BlockHash manager, and Worker InputBatch diffs",
    },
    sglangLayers: [
      {
        file: "srt/mem_cache/unified_radix_cache.py",
        state: "edit",
        desc: {
          zh: "显式树节点含 lock_ref、时间戳与父子指针，直接改堆比较器即可",
          en: "Explicit tree nodes expose lock_ref, timestamps, and parent/child pointers",
        },
      },
      {
        file: "srt/managers/scheduler.py",
        state: "edit",
        desc: {
          zh: "get_new_batch_prefill 内直接基于树匹配长度做 LPM / 自定义重排",
          en: "Reorder waiting queue directly using matched radix prefix lengths",
        },
      },
      {
        file: "srt/model_executor/forward_batch_info.py",
        state: "untouched",
        desc: {
          zh: "每步重新打包显式页表索引，Worker 无跨步缓存状态耦合",
          en: "Per-step explicit page indices; Worker holds no cross-step cache state",
        },
      },
    ],
    vllmLayers: [
      {
        file: "vllm/v1/core/kv_cache_utils.py",
        state: "edit",
        desc: {
          zh: "扁平哈希表无显式树拓扑，跨请求公共祖先需额外维护辅助索引",
          en: "Flat hash table lacks parent/subtree links; tree priority needs side indices",
        },
      },
      {
        file: "vllm/v1/core/single_type_kv_cache_manager.py",
        state: "edit",
        desc: {
          zh: "调整自由块双端队列（free_block_queue）的回收与分配顺序",
          en: "Modify block ref-counting and free_block_queue eviction order",
        },
      },
      {
        file: "vllm/v1/core/sched/scheduler.py",
        state: "edit",
        desc: {
          zh: "需保证新排序与 chunked prefill 增量状态及 InputBatch diff 一致",
          en: "Keep queue reordering consistent with chunked-prefill state and InputBatch diffs",
        },
      },
    ],
  },
  {
    id: "hf-model",
    tab: { zh: "3. 接入常规 HuggingFace 新模型", en: "3. Standard HF model bring-up" },
    summary: {
      zh: "场景：社区刚发布一个采用标准 GQA / SwiGLU 变体的新开源模型，希望当天跑起在线服务（vLLM 在此场景更省代码）。",
      en: "Scenario: run a newly released Hugging Face model with standard attention/MLP variants on Day 0 (vLLM requires far less boilerplate here).",
    },
    sglangKpi: {
      zh: "需新增独立模型文件（如 qwen3.py 1,004 行），控制力强但手写代码多",
      en: "Requires an explicit model file (e.g., qwen3.py is 1,004 lines); full control, more boilerplate",
    },
    vllmKpi: {
      zh: "支持零新文件直接跑（transformers 通用后端）；手写版 qwen3.py 仅 508 行",
      en: "0 new files via generic transformers backend; custom qwen3.py is 508 lines",
    },
    sglangLayers: [
      {
        file: "srt/models/<new_model>.py",
        state: "edit",
        desc: {
          zh: "显式编写模型结构、权重切片加载与 QK-norm/FP8/FP4 内联融合分支",
          en: "Write explicit layer wiring, shard weight loader, and inline kernel fast paths",
        },
      },
      {
        file: "srt/models/registry.py",
        state: "light-edit",
        desc: {
          zh: "注册新模型架构类名供加载器发现",
          en: "Register architecture class in the model registry",
        },
      },
      {
        file: "通用 HF fallback 封装层",
        state: "edit",
        desc: {
          zh: "无全自动 PagedAttention 注入兜底，非列表中架构需补模型代码",
          en: "No generic HF-to-PagedAttention auto-rewriter for unlisted model classes",
        },
      },
    ],
    vllmLayers: [
      {
        file: "vllm/model_executor/models/transformers/",
        state: "light-edit",
        desc: {
          zh: "直接用 --model-impl transformers 自动注入 PagedAttention 与 RMSNorm/MoE 融合",
          en: "Run immediately with --model-impl transformers; auto-injects PagedAttention & fusers",
        },
      },
      {
        file: "AutoWeightsLoader + SupportsLoRA mixins",
        state: "untouched",
        desc: {
          zh: "若写原生高性能版，声明式 mixin 自动接管权重映射、PP 与 LoRA",
          en: "Declarative mixins handle weight loading, PP slicing, and LoRA automatically",
        },
      },
      {
        file: "vllm/model_executor/models/registry.py",
        state: "untouched",
        desc: {
          zh: "内置覆盖 200+ 模型及 embedding / reranker / Whisper 音频任务",
          en: "Covers 200+ native architectures plus embeddings, rerankers, and Whisper",
        },
      },
    ],
  },
  {
    id: "hw-plugin",
    tab: { zh: "4. 维护仓外新硬件后端", en: "4. Out-of-tree hardware backend" },
    summary: {
      zh: "场景：芯片团队为自研 NPU / ASIC 或 Apple Silicon 维护适配层，不希望每次都改上游主仓库（vLLM 插件架构明显占优）。",
      en: "Scenario: a silicon team maintains an NPU/ASIC or Apple Silicon backend in an independent repo without patching upstream core files (vLLM excels here).",
    },
    sglangKpi: {
      zh: "以仓内集成为主（hardware_backend/），跨仓解耦插件钩子较少",
      en: "Primarily in-tree integration under hardware_backend/; fewer external plugin hooks",
    },
    vllmKpi: {
      zh: "主仓零改动 · Python entry_points 动态发现（如 vllm-ascend / vllm-metal）",
      en: "Zero upstream edits · Python entry_points discovery (vllm-ascend, vllm-metal, etc.)",
    },
    sglangLayers: [
      {
        file: "srt/hardware_backend/<vendor>/",
        state: "edit",
        desc: {
          zh: "新增设备通信、显存池与平台检测分支",
          en: "Add device communicator, memory pool, and platform checks in-tree",
        },
      },
      {
        file: "srt/layers/attention/<vendor>_backend.py",
        state: "edit",
        desc: {
          zh: "在主仓注册注意力后端与算子分派条件",
          en: "Register attention backend and kernel dispatch branches in upstream repo",
        },
      },
      {
        file: "srt/model_executor/model_runner.py",
        state: "edit",
        desc: {
          zh: "对接设备专属图捕获（如 Ascend ACLGraph / TPU 编译路径）",
          en: "Wire device-specific graph capture inside ModelRunner",
        },
      },
    ],
    vllmLayers: [
      {
        file: "pyproject.toml (vllm.platform_plugins)",
        state: "light-edit",
        desc: {
          zh: "独立安装包注册 entry_point，进程启动时自动接管 Platform 类",
          en: "External wheel registers vllm.platform_plugins entry point at startup",
        },
      },
      {
        file: "External Worker / AttentionBackend",
        state: "light-edit",
        desc: {
          zh: "在仓外实现自定义 Worker、算子替换与编译后端（如 vllm-ascend）",
          en: "Implement custom Worker, AttentionBackend, and ops entirely out-of-tree",
        },
      },
      {
        file: "vllm-project/vllm 上游主仓库",
        state: "untouched",
        desc: {
          zh: "无需 fork 主仓即可独立发版并跟进 V1 EngineCore 协议",
          en: "Zero core vLLM files modified; ships on an independent release cadence",
        },
      },
    ],
  },
];

/* ============================================================
   3. PrefixCacheViz — 前缀缓存数据结构对比
   ============================================================ */

export const CACHE = {
  title: {
    zh: "前缀缓存数据结构对比（RadixTree vs. 16-Token Block Hash）",
    en: "Prefix-cache data structures: RadixTree vs. 16-token block hash",
  },
  subtitle: {
    zh: "同一组 36-token 多分支 Agent 请求，对比任意位置切分复用与固定块边界哈希",
    en: "Run the same 36-token branching agent trace through variable-span radix edges vs. 16-token chained block hashes",
  },
  sglangHead: { zh: "SGLang · Unified Radix Cache", en: "SGLang · Unified Radix Cache" },
  sglangMeta: {
    zh: "任意 token 粒度切分 · 树节点 lock_ref + LPM 调度",
    en: "Token-aligned edge splits · per-node lock_ref + LPM scheduling",
  },
  vllmHead: { zh: "vLLM V1 · Automatic Prefix Caching (APC)", en: "vLLM V1 · Automatic Prefix Caching (APC)" },
  vllmMeta: {
    zh: "固定 16-token 块链式哈希 · O(1) 查找 + 全局确定性哈希",
    en: "Fixed 16-token chained SHA-256/xxhash · O(1) lookup + stateless cluster hash",
  },
  hitLabel: { zh: "缓存命中", en: "Cache hit" },
  missLabel: { zh: "需重算 Prefill", en: "Recomputed prefill" },
  blockBoundary: { zh: "竖线 = 16-token 块边界", en: "Ticks = 16-token block boundaries" },
} satisfies Record<string, Localized>;

export const CACHE_STEPS: {
  reqLabel: Localized;
  sgHit: number;
  sgTotal: number;
  vlHit: number;
  vlTotal: number;
  note: Localized;
}[] = [
  {
    reqLabel: {
      zh: "t = 0 · Req A 写入：22 个系统/工具定义 token + 10 个用户提问 token（共 32 token）",
      en: "t = 0 · Req A arrives: 22 system/tool-schema tokens + 10 user tokens (32 tokens total)",
    },
    sgHit: 0,
    sgTotal: 32,
    vlHit: 0,
    vlTotal: 32,
    note: {
      zh: "冷启动写入：SGLang 插入单条边 [0..31]；vLLM 计算满 16 token 的两块哈希 h0=H(∅,0..15)、h1=H(h0,16..31) 存入扁平字典。",
      en: "Cold insert: SGLang inserts one radix edge [0..31]; vLLM hashes two full 16-token blocks h0=H(∅,0..15) and h1=H(h0,16..31) into its flat table.",
    },
  },
  {
    reqLabel: {
      zh: "t = 1 · Req B 分叉：共享前 22 个系统 token，第 23 个 token 起走另一工具分支（共 36 token）",
      en: "t = 1 · Req B branches: shares the 22-token system prompt, diverges at token 22 (+14 new tokens = 36)",
    },
    sgHit: 22,
    sgTotal: 36,
    vlHit: 16,
    vlTotal: 36,
    note: {
      zh: "非对齐边界差异：SGLang 在第 22 个 token 处原位切分父边，完整复用 22 个 token；vLLM 的第 2 块 [16..31] 混入了 10 个新分支 token，块哈希不匹配，16..21 这 6 个共享 token 需重新计算。",
      en: "Sub-block divergence: SGLang splits the edge at token 22 and reuses all 22 shared tokens; in vLLM, block [16..31] mixes 6 shared + 10 new tokens so its hash misses and tokens 16..21 are recomputed.",
    },
  },
  {
    reqLabel: {
      zh: "t = 2 · Req C 二级分叉：复用 Req B 前 30 个 token（22 系统 + 8 工具参数），末尾 6 token 不同",
      en: "t = 2 · Req C sub-branches: shares 30 tokens with Req B (22 system + 8 tool args) + 6 new tokens",
    },
    sgHit: 30,
    sgTotal: 36,
    vlHit: 16,
    vlTotal: 36,
    note: {
      zh: "多轮 Agent 细粒度复用 + LPM 排序：SGLang 再次在 token 30 处分裂子树（命中 30/36），且 Scheduler 可据此优先把同子树请求排进同一批；vLLM 命中首块 16/36（若凑满 32 共享 token 则可命中两块）。",
      en: "Multi-turn agent sub-branch + LPM: SGLang splits again at token 30 (30/36 hit) and groups sibling requests via LPM; vLLM hits block 0 (16/36, since divergence occurs at token 30 < 32).",
    },
  },
  {
    reqLabel: {
      zh: "t = 3 · 显存紧张淘汰 + 跨节点路由视角（Req C 仍在运行，需回收旧分支）",
      en: "t = 3 · Memory-pressure eviction + cluster KV routing (Req C active, old branches idle)",
    },
    sgHit: 30,
    sgTotal: 36,
    vlHit: 16,
    vlTotal: 36,
    note: {
      zh: "各有胜负：SGLang 按 lock_ref=0 只删叶子 [22..31]（保护高复用祖先 [0..21]）；而 vLLM 的确定性 SHA-256 ExternalBlockHash 让外部网关（如 llm-d）无需维护有状态树副本就能直接算出任意节点的缓存块命中。",
      en: "Trade-off in full view: SGLang evicts unlocked leaf [22..31] while protecting shared ancestor [0..21]; meanwhile vLLM's deterministic SHA-256 ExternalBlockHash lets stateless routers (llm-d) compute exact block hits across replicas.",
    },
  },
];

/* ============================================================
   4. RlLoopViz — Post-Training / RL 协同链路对比
   ============================================================ */

export const RL = {
  title: {
    zh: "Post-Training / RL 闭环链路对比",
    en: "Post-training / RL rollout & weight-sync loop",
  },
  subtitle: {
    zh: "切换共卡/分离拓扑与 MoE R3 开关，观察一次 RL 迭代的权重更新与路由一致性",
    en: "Toggle colocated vs. disaggregated topology and MoE R3 replay to trace weight sync and router consistency across one RL step",
  },
  modeDisagg: { zh: "训推分离 (P2P RDMA)", en: "Disaggregated (P2P RDMA)" },
  modeColoc: { zh: "训推共卡 (Sleep / Wake)", en: "Colocated (Sleep / Wake)" },
  r3On: { zh: "MoE R3 路由回放: 开", en: "MoE R3 Replay: ON" },
  r3Off: { zh: "MoE R3 路由回放: 关", en: "MoE R3 Replay: OFF" },
  sglangHead: { zh: "SGLang + Miles / slime 协同链路", en: "SGLang + Miles / slime co-design" },
  vllmHead: { zh: "通用文本接口 + 广播同步（及 vLLM V1 / verl）", en: "Standard text rollout + broadcast sync (& vLLM V1 / verl)" },
  rolloutSide: { zh: "推理引擎 (Rollout)", en: "Inference (Rollout)" },
  trainerSide: { zh: "训练引擎 (Megatron / FSDP)", en: "Trainer (Megatron / FSDP)" },
  routerTitle: { zh: "第 17 层 MoE Top-2 专家选择：", en: "Layer-17 MoE top-2 routed experts:" },
} satisfies Record<string, Localized>;

export const RL_STEPS: {
  phase: Localized;
  noteDisagg: Localized;
  noteColoc: Localized;
}[] = [
  {
    phase: { zh: "t = 1 · 多轮 Agent Rollout 采样", en: "t = 1 · Multi-turn agent rollout" },
    noteDisagg: {
      zh: "SGLang 通过 TITO 会话直接收发 token ID，并开启 enable_return_routed_experts 把每步 MoE top-k 专家 ID 以 zstd 压缩随响应返回；若走普通文本 OpenAI 接口，多轮拼接重分词易引入边界 token 漂移。",
      en: "SGLang's TITO session exchanges raw token IDs and returns zstd-compressed (T-1, L, K) MoE expert IDs via enable_return_routed_experts; text-level OpenAI loops risk detokenize/retokenize drift.",
    },
    noteColoc: {
      zh: "共卡模式下推理引擎独占显存做高吞吐采样：SGLang 记录 TITO token ID 与 MoE 专家轨迹；vLLM V1 在 verl / TRL 中同样承担高并发 GRPO 采样。",
      en: "In colocated mode the inference engine owns HBM during generation: SGLang logs TITO token IDs and MoE router traces, while vLLM V1 serves as the primary GRPO sampler in TRL/OpenRLHF/verl.",
    },
  },
  {
    phase: { zh: "t = 2 · 暂停生成与显存切换 / 反向计算", en: "t = 2 · Pause rollout & memory handoff / backward pass" },
    noteDisagg: {
      zh: "异步训推分离：SGLang pause_generation 冻结或排空在途请求（vLLM V1 亦提供 pause_generation(mode='keep'|'wait')），训练集群并发计算优势函数与策略梯度。",
      en: "Disaggregated async step: SGLang's pause_generation freezes or drains in-flight rollouts (vLLM V1 likewise offers pause_generation(mode='keep'|'wait')) while Trainer computes policy gradients.",
    },
    noteColoc: {
      zh: "两个引擎均支持成熟的原位休眠：SGLang 按 torch_memory_saver tag 分段卸载 kv_cache / weights；vLLM V1 提供 sleep(level=1|2) 与 CuMemAllocator 释放物理页并保留虚拟地址。",
      en: "Both engines support in-place HBM handoff: SGLang offloads kv_cache/weights selectively via torch_memory_saver tags; vLLM V1 provides sleep(level=1|2) via CuMemAllocator.",
    },
  },
  {
    phase: { zh: "t = 3 · 权重热更新（TP/EP 切分重排）", en: "t = 3 · Hot weight update across TP/EP layouts" },
    noteDisagg: {
      zh: "Miles 在训练进程内构建零显存 meta ModelReplica，直接复用 SGLang 的 weight_loader 完成 FP8/FP4 量化布局后处理（含 MTP draft 权重），经 Mooncake/NIXL P2P RDMA 点对点写入 GPU，1T 模型秒级同步。",
      en: "Miles builds a zero-storage meta SGLang ModelReplica inside Trainer, runs SGLang's exact weight_loader + FP8/FP4 MoE layout postprocess (including MTP draft weights), and RDMA-writes shards peer-to-peer.",
    },
    noteColoc: {
      zh: "共卡热更新：SGLang 支持 CUDA IPC 句柄零拷贝直读（update_weights_from_ipc）与 FlattenedTensorBucket；verl 3D-HybridEngine 也为 vLLM 与 SGLang 提供了高效的共卡张量重分片。",
      en: "Colocated hot update: SGLang supports zero-copy CUDA IPC handles (update_weights_from_ipc) and FlattenedTensorBucket; verl's 3D-HybridEngine likewise reshards weights in-memory for both vLLM and SGLang.",
    },
  },
  {
    phase: { zh: "t = 4 · On-Policy 重要性采样校验", en: "t = 4 · On-policy importance-ratio verification" },
    noteDisagg: {
      zh: "FP8/FP4 推训数值微小差异会让临界门控分数翻转（如 {E2,E7} 变成 {E2,E8}），导致 log-prob 突变；开启 R3 回放 + batch_invariant_ops 后，训练前向严格复用采样时的专家组合，梯度方差显著下降。",
      en: "Tiny FP8/FP4 numerical deltas between rollout and training can flip top-k MoE gates ({E2,E7} → {E2,E8}) and spike importance ratios; R3 replay + batch_invariant_ops lock exact expert routing.",
    },
    noteColoc: {
      zh: "唤醒下一轮推理（continue_generation / wake_up）：若开启 R3 与 TITO，推训 KL 散度逼近 0（true on-policy）；关闭 R3 时点击右上角开关可观察专家翻转带来的重要性采样尖峰。",
      en: "Wake up for step k+1: with R3 + TITO enabled, rollout-trainer KL divergence stays near zero (true on-policy); toggle R3 off above to see how router gate flips perturb log-prob ratios.",
    },
  },
];

/* ============================================================
   5. InferenceXBenchViz — SemiAnalysis InferenceX 实测对比
   ============================================================ */

export const BENCH = {
  title: {
    zh: "SemiAnalysis InferenceX 跨模型硬件实测浏览器",
    en: "SemiAnalysis InferenceX live benchmark explorer",
  },
  subtitle: {
    zh: "数据取自 InferenceX 官方 v1 API（截至 2026-12-25 实测记录）；点击左侧硬件切换右侧吞吐–交互速度 Pareto 曲线，悬停数据点查看精确配置",
    en: "Live data from the official InferenceX v1 API (runs through 2026-12-25); click any hardware row on the left to inspect its throughput–interactivity Pareto frontier",
  },
  leftHead: { zh: "单卡峰值输出吞吐 (tok/s/GPU)", en: "Peak output throughput (tok/s/GPU)" },
  xAxis: { zh: "单用户交互速度 Interactivity (tok/s/user)", en: "User interactivity (tok/s/user)" },
  yAxis: { zh: "单卡输出吞吐 (tok/s/GPU)", en: "Output throughput (tok/s/GPU)" },
  hoverHint: {
    zh: "悬停或点击曲线上的圆点可对比任意并发档位（默认显示双方峰值点）",
    en: "Hover or click any point on either curve to inspect that concurrency tier (defaults to peak points)",
  },
  noData: { zh: "暂无提交", en: "No run" },
  sgLead: { zh: "SGLang 领先", en: "SGLang +" },
  vlLead: { zh: "vLLM 领先", en: "vLLM +" },
  nearTie: { zh: "基本持平", en: "Near tie" },
  onlySg: { zh: "仅 SGLang 覆盖", en: "SGLang only" },
  onlyVl: { zh: "仅 vLLM 覆盖", en: "vLLM only" },
} satisfies Record<string, Localized>;

export const WORKLOAD_META: Record<
  WorkloadKey,
  {
    tab: Localized;
    desc: Localized;
  }
> = {
  dsv41_agentx: {
    tab: { zh: "DeepSeek-V4.1-Flash · AgentX", en: "DeepSeek-V4.1-Flash · AgentX" },
    desc: {
      zh: "多轮 Agent 真实轨迹（FP4 + 原生 DSpark/MTP）：SGLang 领跑 GB300/GB200/B300 机柜级 PD 分离与 TPUv7；B200 双方持平；vLLM 领跑单机 H200/H100 与 8×MI355X。",
      en: "Multi-turn AgentX traces (FP4 + native DSpark/MTP): SGLang leads rack-scale PD-disagg on GB300/GB200/B300 and TPUv7; B200 is a tie; vLLM leads single-node H200/H100 and 8×MI355X.",
    },
  },
  dsv4_8k1k: {
    tab: { zh: "DeepSeek-V4-Pro · 8K/1K", en: "DeepSeek-V4-Pro · 8K/1K" },
    desc: {
      zh: "单轮长输入（ISL 8192 / OSL 1024）：SGLang 在 Blackwell 全系（GB300/GB200/B300/B200）及 MI355X PD 分离上显著领先；vLLM 在 64×H200 FP8 MTP 上吞吐更高。",
      en: "Single-turn 8K/1K: SGLang leads across all four Blackwell platforms (1.29×–2.84×) and MI355X mori-sglang disagg; vLLM leads 64×H200 FP8 with MTP enabled.",
    },
  },
  dsv4_agentx: {
    tab: { zh: "DeepSeek-V4-Pro · AgentX", en: "DeepSeek-V4-Pro · AgentX" },
    desc: {
      zh: "DeepSeek-V4-Pro 多轮 AgentX（同为原生 DSpark）：互有胜负——SGLang 领跑 GB300（+18.6%）、B300、B200 与 MI355X；vLLM 在 GB200 上反超 1.45×（1,597 vs 1,098 tok/s/GPU）。",
      en: "DeepSeek-V4-Pro AgentX (both native DSpark): SGLang leads GB300 (+18.6%), B300, B200, and MI355X, while dynamo-vllm leads GB200 by 1.45× (1,597 vs. 1,098 tok/s/GPU).",
    },
  },
  kimi_k31_agentx: {
    tab: { zh: "Kimi-K3.1-Pro · AgentX*", en: "Kimi-K3.1-Pro · AgentX*" },
    desc: {
      zh: "注意非同 drafter 边界：SGLang 使用 DFlash 投机模型，vLLM 使用 DSpark。SGLang 领跑 GB300（+22.1%）与 GB200；VR200 基本持平；vLLM 在 72×B300、B200（开 offload）与 40×MI355X 分离部署上更高。",
      en: "Non-identical drafter caveat: SGLang runs DFlash while vLLM runs DSpark. SGLang leads GB300 (+22.1%) and GB200; VR200 is near-tied; vLLM leads 72×B300, B200 (offload on), and 40×MI355X disagg.",
    },
  },
  minimax_m31_agentx: {
    tab: { zh: "MiniMax-M3.1-Flash · AgentX", en: "MiniMax-M3.1-Flash · AgentX" },
    desc: {
      zh: "同为 FP4 + 原生 DSpark：SGLang 在 GB300/GB200/B300 同芯片数 PD 分离下领先 4%–21%；vLLM 在同配置 4×MI355X 聚合部署上领先 1.61×（B200 差异来自 16 卡分离 vs 4 卡聚合）。",
      en: "Matched FP4 + native DSpark: SGLang leads matched-chip PD-disagg on GB300/GB200/B300 (+4% to +21%); vLLM leads matched 4×MI355X agg by 1.61× (and submits 16-chip disagg vs. 4-chip agg on B200).",
    },
  },
  qwen35_agentx: {
    tab: { zh: "Qwen-3.5-397B · 硬件覆盖", en: "Qwen-3.5-397B · Coverage" },
    desc: {
      zh: "硬件生态互补案例：Qwen-3.5-397B-A17B 的 AgentX 提交中，SGLang 覆盖了全部 GPU 平台（GB300 达 4,286 tok/s/GPU），而 TPUv7 上的 28 芯片 PD 分离提交来自 llmd-vllm（1,932 tok/s/GPU）。",
      en: "Hardware coverage complementarity on Qwen-3.5-397B-A17B AgentX: SGLang covers the GPU matrix (up to 4,286 tok/s/GPU on GB300), while TPUv7 28-chip disagg runs on llmd-vllm (1,932 tok/s/GPU).",
    },
  },
};
