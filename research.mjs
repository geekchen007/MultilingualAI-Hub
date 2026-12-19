// Years follow first arXiv submission. Scores preserve the precision in the cited table.
const work = (id, name, zh, en) => ({ id, name, year: 2000 + Number(id.slice(0, 2)), path: [zh, en] });
const lane = (zh, en, ...works) => ({ label: [zh, en], works });
const board = (name, id, section, table, metric, scope, scores) => ({ name, id, section, table, metric, scope, scores });

export const research = {
  omni: {
    takeaway: ["Moshi 用两条音频流表示重叠对话。加入视频后，系统还要决定哪一帧应该影响正在说的话。另一条路线直接训练模型何时接话、何时让出话轮。","Moshi represents overlapping speech with two audio streams. Video adds a timing decision about which frame should affect speech in progress. A parallel line of work trains the decision to speak or yield."],
    lanes: [
      lane("并行生成", "Parallel streams",
        work("2203.16502", "dGSLM", "双塔建模 → 双人语音单元", "Dual towers → dialogue units"),
        work("2410.00037", "Moshi", "双向语音 → 内部文本 → 语音", "Dual audio → inner text → speech"),
        work("2509.17765", "Qwen3-Omni", "多模态理解 → 流式语音输出", "Thinker → streaming Talker"),
        work("2604.27393", "MiniCPM-o 4.5", "音视频分块 → 同步听说", "Timed audio/video → concurrent speech")),
      lane("话轮控制", "Turn control",
        work("2205.09812", "VAP", "语音活动历史 → 预测话轮", "Voice history → future activity"),
        work("2305.17971", "Turn-taking Cues", "合成韵律 → 交接线索评估", "Prosody → turn cues"),
        work("2411.00774", "Freeze-Omni", "冻结语言模型 → 语音交互", "Frozen LM → speech interaction"),
        work("2502.14145", "Semantic VAD", "语义判别 → 说听调度", "Semantic cues → floor control"),
        work("2606.11167", "Interactivity Alignment", "对话轨迹 → 多行为强化学习", "Dialogues → multi-behavior RL")),
      lane("交互评测", "Interaction tests",
        work("2503.04721", "Full-Duplex-Bench", "停顿与打断 → 行为分测", "Pauses and interruptions → behavior tests"),
        work("2507.23159", "FDB v1.5", "重叠语音 → 区分附和与旁人交谈", "Overlap → feedback vs side talk"),
        work("2604.04847", "FDB v3", "实时对话 → 工具调用评测", "Live dialogue → tool-use tests"),
        work("2609.31948", "Duplex-MPE", "多人交谈 → 回应对象判断", "Group talk → addressee selection"))
    ],
    issues: [
      { ref: "2606.11167", title: ["打断与附和","Interruption or feedback?"], detail: ["一句“嗯”要不要让模型停下？研究把附和、用户打断和顺畅交接分开优化，单一延迟指标无法反映三者的取舍。","Should a brief acknowledgement stop the model? The study optimizes feedback, interruptions and handoffs separately. Latency alone misses the trade-off."] },
      { ref: "2503.04721", title: ["句中停顿","Pauses within a turn"], detail: ["模拟停顿和真实对话中的停顿都可能被误判成话轮结束。需要同时检查抢答和正常接话。","The benchmark tests pauses and smooth handoffs separately to expose premature responses."] },
      { ref: "2507.23159", title: ["重叠语音","Overlapping speech"], detail: ["同样是有人开口，听者附和、旁人聊天和环境人声需要不同的响应。","The benchmark separates listener feedback, side conversations and ambient speech. They call for different responses."] },
      { ref: "2604.27393", title: ["音画同步","Audiovisual timing"], detail: ["模型边说边看时，必须把新画面、语音和已经生成的内容放在同一时间轴上。","Concurrent perception and generation require a common timeline for changing video, incoming speech and ongoing output."] },
      { ref: "2609.31948", title: ["多人话轮","Multiple speakers"], detail: ["没有固定主讲人时，模型要判断谁在对它说话，何时应保持安静。","Without a designated user, an assistant must identify direct requests and stay silent during side conversations."] }
    ],
    board: board("Full-Duplex-Bench v1", "2606.11167", 5, 1, "Latency (s) ↓", ["用户打断后的响应延迟。还要看打断成功率，过早停声也可能是误判。","Response latency on user interruption. Check success rates and false stops alongside speed."], [["PersonaPlex + RL (Fisher)","0.187"],["PersonaPlex + RL (Seamless)","0.223"],["PersonaPlex","0.271"],["Moshi + RL (Seamless)","0.409"],["Moshi + RL (Fisher)","0.461"]])
  },
  llm: {
    takeaway: ["在已有模型上补多语指令，能快速改善任务理解。从头训练则能重做词表和语言配比。比较两条路线时，要单独测试当地知识，避免只测翻译过的英语题。","Instruction tuning improves task following on an existing model. Training from scratch also changes tokenization and exposure. Local questions reveal gaps that translated tests miss."],
    lanes: [
      lane("多语适配", "Adaptation",
        work("2305.15011", "Bactrian-X", "多语指令 → 低秩适配", "Multilingual prompts → LoRA"),
        work("2402.07827", "Aya Model", "共享基座 → 多语指令微调", "Shared base → instruction tuning"),
        work("2407.15390", "ALLaM", "双语训练 → 阿英能力平衡", "Bilingual training → Arabic and English"),
        work("2502.12982", "Sailor2", "持续预训练 → 东南亚语言适配", "Continued training → Southeast Asian adaptation")),
      lane("基座训练", "Pretraining",
        work("2211.05100", "BLOOM", "开放多语语料 → 共享解码器", "Open corpora → shared decoder"),
        work("2505.09388", "Qwen3", "多语预训练 → 推理模式切换", "Multilingual training → thinking modes"),
        work("2509.14233", "Apertus", "开放数据流程 → 多语基座", "Open data pipeline → multilingual base"),
        work("2602.05879", "EuroLLM-22B", "欧洲多语语料 → 从头训练", "European corpora → training from scratch")),
      lane("数据与评测", "Data and tests",
        work("2305.15425", "Tokenization Fairness", "平行文本 → 分词开销", "Parallel texts → token cost"),
        work("2402.06619", "Aya Dataset", "母语者协作 → 指令数据", "Contributor network → instructions"),
        work("2411.19799", "INCLUDE", "本地试题 → 区域知识评测", "Local exams → regional knowledge"),
        work("2510.25947", "Data Mixtures", "控制语料配比 → 跨语种比较", "Controlled mixtures → transfer tests"))
    ],
    issues: [
      { ref: "2510.25947", title: ["训练语料配比","Data mixture"], detail: ["在 25 至 400 种语言的对照实验中，增加语种未必损害原有语言。关键变量之一是每种语言获得的训练量。","Across mixtures of 25 to 400 languages, adding languages need not hurt performance if each receives sufficient training tokens."] },
      { ref: "2305.15425", title: ["分词成本","Token cost"], detail: ["表达同一内容，不同语言需要的词元数可能相差很大，直接改变费用和可用上下文。","Different token counts for parallel texts change inference cost and usable context across languages."] },
      { ref: "2311.09205", title: ["负迁移","Negative transfer"], detail: ["对 250 种语言的研究显示，多语共享带来的收益因语言和训练条件而异。需要逐语种对照单语基线。","A study across 250 languages asks when sharing helps. Compare each language against its own monolingual baseline."] },
      { ref: "2411.19799", title: ["本地知识","Regional knowledge"], detail: ["英语题翻译后仍保留原来的地域背景。INCLUDE 使用当地试题，检验模型能否理解本地制度和常识。","Translated questions retain their original cultural context. INCLUDE uses local exams to probe regional knowledge."] },
      { ref: "2310.06474", title: ["安全一致性","Safety consistency"], detail: ["同一风险请求换成另一种语言后，模型的安全表现可能改变。单语测试会漏掉这种差异。","Parallel prompts can elicit different safety behavior across languages. Single-language tests miss these gaps."] }
    ],
    board: board("INCLUDE-base", "2411.19799", 5, 1, "Accuracy (%) ↑", ["5-shot，指令与题目同语种，无地区前缀。只比较表中明确标注 5-shot 的四个模型。","Four explicitly labeled 5-shot models with in-language instructions and no regional prefix."], [["GPT-4o","77.3"],["Llama-3.1-70B-Instruct","70.6"],["Qwen2.5-14B","61.4"],["Aya Expanse 32B","52.4"]])
  },
  asr: {
    takeaway: ["Whisper 用大规模弱标注直接学习转写，MMS 先从无标注语音学习声学表示。后续系统逐步把语言模型接入解码端，让上下文参与生僻词识别，也带来幻觉风险。","Whisper learns transcription from weak labels. MMS learns acoustics from unlabeled speech first. A language decoder adds context for rare words but can invent plausible transcripts."],
    lanes: [
      lane("声学表征", "Acoustic features",
        work("2303.01037", "Google USM", "自监督预训练 → 多语微调", "Self-supervision → multilingual tuning"),
        work("2305.13516", "MMS", "自监督语音 → 多语 CTC", "Self-supervision → multilingual CTC"),
        work("2402.12654", "OWSM-CTC", "纯编码器 → 多任务 CTC", "Encoder only → multitask CTC"),
        work("2511.09690", "Omnilingual ASR", "共享编码器 → 长尾语种扩展", "Shared encoder → long-tail coverage")),
      lane("生成式转写", "Generative ASR",
        work("2212.04356", "Whisper", "弱标注音频 → 序列解码", "Weak labels → sequence decoding"),
        work("2401.16658", "OWSM v3.1", "E-Branchformer → 开放转写", "E-Branchformer → open ASR"),
        work("2406.19674", "Canary", "精选数据 → 识别与翻译", "Curated data → ASR and translation"),
        work("2501.14350", "FireRedASR-LLM", "声学编码 → 大模型转写", "Acoustic encoder → LLM"),
        work("2601.21337", "Qwen3-ASR", "音频理解 → 多语转写", "Audio understanding → transcription")),
      lane("误差分析", "Error analysis",
        work("2303.05046", "WER Standardization", "文本变体 → 评分规范化", "Text variants → normalized scoring"),
        work("2501.11378", "Whisper Hallucinations", "非语音输入 → 幻觉检测", "Non-speech → hallucination tests"),
        work("2509.24613", "HiKE", "分层混语标注 → 切换评测", "Switch labels → hierarchical tests"),
        work("2606.23048", "HALAS", "人工标注 → 幻觉分析", "Human labels → hallucination analysis"))
    ],
    issues: [
      { ref: "2509.24613", title: ["句内语码切换","Code-switching"], detail: ["HiKE 把韩英混说分成词、短语和句子等层级，并单独标记借词，避免用平均错误率掩盖切换位置的错误。","HiKE distinguishes Korean–English switches at word, phrase and sentence level and annotates loanwords separately."] },
      { ref: "2105.05041", title: ["口音差异","Accent differences"], detail: ["同一种语言内部的口音也会改变识别准确率。英语口音研究提示需要分组报告结果。","An English accent analysis documents within-language differences that a single pooled score can obscure."] },
      { ref: "2501.11378", title: ["无语音幻觉","Non-speech hallucination"], detail: ["研究专门测试非语音音频诱发的 Whisper 错误转写。只测试有人说话的录音会漏掉这类错误。","Whisper can generate transcripts from non-speech audio. Speech-only test sets miss these errors."] },
      { ref: "2006.01416", title: ["字幕反复改写","Partial stability"], detail: ["最终转写正确，途中仍可能多次改写已显示的词。流式评测需要记录中间结果的稳定性。","A correct final transcript can conceal repeated edits to earlier words. Measure stability during decoding."] },
      { ref: "2609.21084", title: ["数字规范化","Number formatting"], detail: ["数字和拼写形式不同会改变 WER。比较系统前需要统一数字规范，并保留原始结果供复查。","Digits and spelled-out numbers can change WER. Match normalization rules and retain the original transcripts."] }
    ],
    board: board("FLEURS", "2601.21337", 4, 5, "WER / CER (%) ↓", ["原表第一组 12 种语言，不含扩展组。不同书写系统使用词或字错误率。","First 12-language row only, excluding extended sets. Scoring uses word or character errors by language."], [["Qwen3-ASR-1.7B","4.90"],["Whisper-large-v3","5.27"],["Qwen3-ASR-0.6B","7.57"],["Fun-ASR-MLT-Nano","10.03"],["GLM-ASR-Nano-2512","16.08"]])
  },
  tts: {
    takeaway: ["语音编码器把声音压成离散单元，便于语言模型逐步预测。流匹配则能并行还原连续声学细节。CosyVoice 将两者串联，说明这两条路线可以互补。","Codecs let a language model predict discrete speech units. Flow matching reconstructs continuous acoustic detail in parallel. CosyVoice combines both in one pipeline."],
    lanes: [
      lane("离散语音", "Discrete tokens",
        work("2209.03143", "AudioLM", "语义单元 → 声学细节", "Semantic tokens → acoustic detail"),
        work("2301.02111", "VALL-E", "提示音频 → 预测神经编码", "Prompt speech → codec prediction"),
        work("2303.03926", "VALL-E X", "跨语提示 → 编码单元预测", "Cross-lingual prompt → codec tokens"),
        work("2502.05512", "IndexTTS", "语音提示 → 可控零样本合成", "Voice prompt → controllable synthesis"),
        work("2601.15621", "Qwen3-TTS", "多码本预测 → 流式解码", "Multi-codebook prediction → streaming")),
      lane("流匹配", "Flow matching",
        work("2306.15687", "Voicebox", "上下文补全 → 多语语音", "Infilling → multilingual speech"),
        work("2407.05407", "CosyVoice", "语音单元 → 条件流匹配", "Speech units → conditional flow"),
        work("2410.06885", "F5-TTS", "填充文本 → 并行生成频谱", "Padded text → parallel mel generation"),
        work("2505.17589", "CosyVoice 3", "多语分词 → 后训练优化", "Speech tokens → post-training")),
      lane("韵律与长文", "Prosody and length",
        work("2206.14643", "Multi-sentence TTS", "多句上下文 → 韵律连贯", "Sentence context → coherent prosody"),
        work("2603.06444", "Boundary-aware TTS", "韵律边界 → 增量生成", "Prosodic boundaries → streaming"),
        work("2609.16989", "LACI", "检测长文错误 → 回退重生成", "Detect errors → retry locally"))
    ],
    issues: [
      { ref: "2609.29123", title: ["跨语音色与口音","Accent transfer"], detail: ["克隆音色也可能带入源语言口音。研究在相同口音水平下比较说话人相似度。","Cross-lingual cloning can transfer an accent. The study compares speaker similarity at matched accent strength."] },
      { ref: "2207.12089", title: ["多音字消歧","Polyphones"], detail: ["普通话多音字的读法取决于上下文。研究用上下文表示选择读音，单看字形无法解决。","Mandarin characters can have several readings. The study uses contextual representations to select a pronunciation."] },
      { ref: "2206.14643", title: ["跨句韵律","Prosody across sentences"], detail: ["一句一句生成时，停顿和语调可能缺少上下文。研究考察了多句输入对表达连贯性的影响。","The authors study whether multi-sentence context helps produce coherent, expressive prosody across sentence boundaries."] },
      { ref: "2609.16989", title: ["长文本稳定性","Long-form stability"], detail: ["短文本表现好的模型在长输入上仍会退化。研究尝试在推理时定位错误、回退并重新生成。","Strong short-form models can degrade on long inputs. The paper detects errors during inference and regenerates from their onset."] },
      { ref: "2603.06444", title: ["首包与断句","Streaming boundaries"], detail: ["文字还没有传完时，过早开始发声可能选错韵律边界。等待更多文字又会增加延迟。","Starting before the text arrives risks poor phrasing. Waiting for a prosodic boundary adds latency."] }
    ],
    board: board("Seed-TTS · test-en", "2601.15621", 4, 5, "WER (%) ↓", ["英语零样本合成，用转写错误衡量内容保真度。音色相似度和自然度需另测。","English zero-shot synthesis. Transcription error measures content fidelity. Voice similarity and naturalness require separate tests."], [["Qwen3-TTS-12Hz-1.7B-Base","1.24"],["Qwen3-TTS-12Hz-0.6B-Base","1.32"],["CosyVoice 3","1.45"],["Qwen3-TTS-25Hz-1.7B-Base","1.49"],["Qwen3-TTS-25Hz-0.6B-Base","1.64"]])
  },
  speech: {
    takeaway: ["同传的关键决策是何时提交译文。StreamSpeech 从对齐信号学习读写时机，Hibiki 同步建模两条语音流。遇到语序倒置时，两者都要为尚未出现的关键词预留时间。","StreamSpeech learns when to commit from alignments. Hibiki models simultaneous speech streams. Both must leave time for missing information when languages reorder verbs and objects."],
    lanes: [
      lane("语音直译", "Direct speech",
        work("2308.11596", "SeamlessM4T", "源语音 → 译文 → 语音单元", "Speech → translation → units"),
        work("2312.05187", "Seamless", "流式翻译与表达保留", "Streaming and expression"),
        work("2502.03382", "Hibiki", "双流解码 → 译文与语音", "Dual streams → text and audio")),
      lane("读写策略", "Read/write policy",
        work("2204.09595", "CIF SimulST", "累积声学证据 → 自适应输出", "Acoustic evidence → adaptive output"),
        work("2309.11379", "Blockwise Search", "分块束搜索 → 调节延迟", "Blockwise search → latency control"),
        work("2406.03049", "StreamSpeech", "多任务对齐 → 增量输出", "Multitask alignment → partial output"),
        work("2504.15509", "SimulS2S-LLM", "推理期调度 → 同传语音", "Inference scheduling → speech"),
        work("2507.07803", "StreamUni", "长音频 → 截断与生成决策", "Long audio → truncate or generate"),
        work("2605.14766", "Streaming SpeechLLM", "对齐监督 → 学习等待或输出", "Alignment → wait or emit")),
      lane("部署与保真", "Deployment and fidelity",
        work("2205.06755", "Person Names in ST", "人名提取 → 实体保真评测", "Extract names → entity accuracy"),
        work("2508.13358", "On-device ST", "流式识别 → 对齐驱动翻译", "Streaming ASR → aligned MT"))
    ],
    issues: [
      { ref: "2204.09595", title: ["何时开始翻译","When to translate"], detail: ["固定等待时长难以适应语速与语序差异。研究通过累积语音信息自适应地决定何时输出。","A fixed wait ignores variation in incoming speech. Adaptive policies accumulate acoustic evidence before emitting text."] },
      { ref: "2508.13358", title: ["端侧延迟","On-device latency"], detail: ["单独的识别器可以实时运行，识别和翻译串联后仍可能等待过久。需要测端到端延迟。","Real-time ASR does not guarantee low translation latency. The study examines delays introduced by the cascade."] },
      { ref: "2205.06755", title: ["人名保真","Personal names"], detail: ["人名可能在听辨或翻译时出错。研究单独检查人名，避免整句分数掩盖关键实体错误。","Names can be misheard or mistranslated. Entity-level evaluation exposes errors that sentence scores can hide."] },
      { ref: "2507.07803", title: ["长音频切分","Continuous audio"], detail: ["连续输入没有现成句界。过早截断会丢失上下文，过晚截断又增加等待。","A live stream lacks sentence boundaries. Early truncation risks losing context while late truncation increases waiting time."] },
      { ref: "2312.05187", title: ["表达迁移","Expression transfer"], detail: ["翻译语义之外，还要保持语速、停顿和说话人风格。Seamless 将表达保留与流式输出分开研究。","Seamless investigates expressive translation and streaming, including preservation of rhythm, pauses and vocal style."] }
    ],
    board: board("CVSS-C · ES → EN", "2504.15509", 5, 1, "ASR-BLEU ↑", ["仅列流式组。论文取曲线末端，延迟未统一，分数只反映该工作点的翻译质量。","Streaming rows only. The paper uses curve endpoints with unmatched delays. Scores describe quality at those operating points."], [["SimulS2S-LLM","26.33"],["StreamSpeech","22.94"]])
  },
  text: {
    takeaway: ["NLLB 在共享翻译模型中分配不同语言的容量。X-ALMA 将适配拆成可插拔模块，Seed-X 进一步优化译文偏好。比较时要分开看英语枢纽语对与非英语直译。","NLLB allocates capacity across languages. X-ALMA adds language modules and Seed-X optimizes translation preferences. Compare English-centric pairs separately from direct non-English translation."],
    lanes: [
      lane("多语训练", "Joint training",
        work("2207.04672", "NLLB-200", "平行语料挖掘 → 稀疏专家", "Bitext mining → sparse experts"),
        work("2402.17733", "Tower", "多语持续训练 → 翻译任务族", "Continued training → translation tasks"),
        work("2507.13618", "Seed-X", "单双语预训练 → 偏好优化", "Mono/bitext → preference tuning"),
        work("2512.24092", "HY-MT1.5", "大模型蒸馏 → 轻量翻译", "Distillation → compact MT")),
      lane("基座适配", "Adaptation",
        work("2309.11674", "ALMA", "单语适配 → 平行语料微调", "Monolingual adaptation → bitext tuning"),
        work("2410.03115", "X-ALMA", "共享基座 → 语言模块", "Shared base → language modules"),
        work("2602.11961", "MiLMMT-46", "持续预训练 → 翻译指令微调", "Continued training → MT tuning")),
      lane("质量评估", "Quality evaluation",
        work("2305.11746", "HalOmi", "人工标注 → 幻觉与漏译", "Manual labels → hallucination and omission"),
        work("2311.09828", "AfriCOMET", "非洲语言人工评分 → 指标适配", "African judgments → adapted metrics"),
        work("2609.08779", "Term Variation", "术语变体 → 篇章评测", "Valid variants → document scores"))
    ],
    issues: [
      { ref: "2207.04672", title: ["低资源直译","Low-resource pairs"], detail: ["许多语对缺少平行数据。NLLB 结合语料挖掘和稀疏专家模型扩展直接翻译覆盖。","NLLB combines bitext mining and sparse experts to extend translation to pairs with little parallel data."] },
      { ref: "2609.08779", title: ["术语变体","Term variation"], detail: ["同一个术语可能有多个合理译法。只接受一种参考形式会把正常变化判成不一致。","Valid variants of a term can be penalized by metrics that accept only one target form."] },
      { ref: "2305.11142", title: ["篇章一致性","Discourse consistency"], detail: ["逐句译对仍可能破坏句间关系。研究通过篇章标注，把依赖上下文的现象单独拿出来评估。","Discourse annotations test relationships between sentences that isolated sentence scoring can miss."] },
      { ref: "2305.11746", title: ["幻觉与漏译","Hallucination and omission"], detail: ["HalOmi 分开标注无源补充和遗漏。流畅度高的句子仍可能同时存在两种错误。","HalOmi labels unsupported additions and omissions separately. Fluent translations can still contain either error."] },
      { ref: "2311.09828", title: ["指标适用范围","Metric coverage"], detail: ["AfriMTE 用人工判断检验自动指标在非洲语言上的表现。高资源语种的相关性不能直接照搬。","AfriMTE tests metrics against human judgments for African languages. Agreement must be checked in the target languages."] }
    ],
    board: board("FLORES-200 · EN ↔ XX", "2512.24092", 3, 1, "XCOMET-XXL ↑", ["报告选取的英语双向语对。模型分值只覆盖该子集，不能外推到全部语言组合。","English-centric pairs selected by the report. These scores do not cover every combination of languages."], [["Gemini 3.0 Pro","0.9413"],["DeepSeek-V3.2","0.9231"],["HY-MT1.5-7B","0.9093"],["HY-MT1.0-7B","0.9065"],["Qwen3-235B-A22B","0.9029"]])
  },
  image: {
    takeaway: ["图像翻译有两种输出目标。读图后输出译文，需要找全区域并恢复阅读顺序。直接交付译后图片，还要擦除原字、补全背景并重新排版。两者应分开测。","Text output requires region coverage and reading order. A translated image also requires erasure, background recovery and typography. Evaluate the two outputs separately."],
    lanes: [
      lane("读图翻译", "Image to text",
        work("2210.03887", "Auxiliary MT", "辅助文本翻译 → 端到端学习", "Auxiliary MT → end-to-end learning"),
        work("2305.05166", "E2TIMT", "模态适配 → 复用预训练模块", "Modal adapters → reuse pretrained modules"),
        work("2305.17415", "Multimodal Codebook", "多模态码本 → 跨模态对齐", "Shared codebook → modality alignment"),
        work("2603.23896", "MMTIT-Bench", "视觉感知 → 推理 → 译文", "Perception → reasoning → translation"),
        work("2610.35416", "ImgMT", "检测 → OCR → 分步评测", "Detection → OCR → stage evaluation")),
      lane("图内重绘", "Image editing",
        work("2412.18139", "HCIIT", "视觉辅助翻译 → 保持画面风格", "Visual guidance → consistent rendering"),
        work("2505.15282", "DebackX", "背景分离 → 翻译后合成", "Separate background → recompose"),
        work("2507.15085", "OCRGenBench", "文字编辑 → 图到图评测", "Text editing → image evaluation"),
        work("2611.04303", "FlowTranslator", "流模型编辑 → 原位替换", "Flow editing → in-place replacement")),
      lane("版面与定位", "Layout and location",
        work("2406.08255", "M3T", "文档图像 → 多模态翻译评测", "Document images → multimodal testing"),
        work("2509.12278", "PATIMT-Bench", "翻译与坐标 → 联合评估", "Translation and boxes → joint scoring"),
        work("2603.09392", "DIMT 2025", "复杂文档 → 版面与翻译评测", "Complex pages → layout and translation"),
        work("2603.10495", "IMTBench", "译文与背景 → 联合评测", "Text and background → joint evaluation"))
    ],
    issues: [
      { ref: "2610.35416", title: ["漏检与误识别","Missing regions"], detail: ["ImgMT 分别评估检测、识别和翻译。若文字区域一开始就被漏掉，后续翻译器无法挽回。","ImgMT separates detection, OCR and translation to identify text lost before translation begins."] },
      { ref: "2603.09392", title: ["复杂版面","Complex layouts"], detail: ["文档图像需要同时读懂文字和页面布局。多栏和表格会让文字之间的对应关系变得重要。","The document translation challenge evaluates text and page structure together, where layout can change associations."] },
      { ref: "2603.23896", title: ["场景理解","Scene understanding"], detail: ["相同文字在不同画面中的含义可能改变。MMTIT-Bench 拆分视觉感知和推理来分析译文错误。","MMTIT-Bench studies visual perception and reasoning across scenes to explain translation failures."] },
      { ref: "2509.12278", title: ["译文定位","Spatial grounding"], detail: ["译对所有文字仍不够，还要知道每段译文对应图中哪一块。PATIMT-Bench 要求同时给出区域边界。","PATIMT-Bench requires translated text and bounding boxes so each output can be linked to its source region."] },
      { ref: "2412.18139", title: ["背景与字体保真","Background preservation"], detail: ["文字替换要保持原图风格和背景。研究分别检查翻译一致性和生成图像的一致性。","The authors distinguish translation consistency from preservation of visual style and background during rendering."] }
    ],
    board: board("MMTIT-Bench · other → ZH", "2603.23896", 3, 2, "COMET ↑", ["其他语言译为中文，按论文原始量表展示。只衡量译文，不衡量重绘效果。","Translation into Chinese on the original reported scale. This measures text quality only, excluding image reconstruction."], [["Qwen2.5-VL 7B + CPR-Trans","81.04"],["Gemini 2.5 Flash","80.06"],["Qwen3-VL-Thinking","78.81"],["Seed1.6-Thinking","78.77"],["dots.vlm1","78.45"]])
  },
  edit: {
    takeaway: ["先看编辑对象。招牌换字需要控制字形和位置，局部修图要避免背景漂移，海报反复改稿则需要独立图层或跨轮记忆。后两类技术有助于保持画面，但是否支持某种文字还要单独验证。","Choose the edit target first. Signs need glyph and position control. Retouching needs local preservation. Repeated poster edits benefit from layers or visual memory. Visual consistency alone does not establish script coverage."],
    lanes: [
      lane("多语言文字编辑", "Multilingual text editing",
        work("2311.03054", "AnyText", "OCR 字形编码 → 多语言文字生成与编辑", "OCR glyph encoding → multilingual text editing"),
        work("2410.10133", "TextCtrl", "风格与结构先验 → 场景文字替换", "Style and structure priors → scene text editing"),
        work("2411.15245", "AnyText2", "属性解耦 → 自定义文字生成", "Attribute control → customizable text"),
        work("2505.04915", "GlyphMastero", "跨层字形注意力 → 高保真文字编辑", "Hierarchical glyph attention → precise editing"),
        work("2511.09977", "STELLAR", "真实场景 → 低资源文字编辑", "Real scenes → low-resource editing"),
        work("2603.11593", "WeEdit", "字形监督 → 多目标强化学习", "Glyph supervision → multi-objective RL")),
      lane("局部与生成式编辑", "Local and generative editing",
        work("2211.09800", "InstructPix2Pix", "合成指令对 → 扩散编辑", "Synthetic instruction pairs → diffusion"),
        work("2404.12382", "LazyDiffusion", "局部掩码变换器 → 高效局部更新", "Masked transformer → efficient local updates"),
        work("2502.17363", "KV-Edit", "复用 KV 缓存 → 锁定未编辑背景", "KV cache reuse → background preservation"),
        work("2512.11715", "EditMGT", "掩码生成变换器 → 精确局部编辑", "Masked generative transformer → localized editing"),
        work("2608.18063", "EditBridge", "高分辨率桥接 → 保真超高清编辑", "Resolution bridge → faithful ultra-high-resolution editing"),
        work("2612.18943", "Qwen-Image-2.1", "对齐 RGB 与 RGBA → 多图编辑", "Aligned RGB/RGBA → multi-image editing")),
      lane("图层与多轮", "Layers and memory",
        work("2311.16974", "COLE", "分层生成 → 可编辑平面设计", "Layer hierarchy → editable design"),
        work("2506.10890", "CreatiPoster", "多层布局 → 可控海报编辑", "Multi-layer layout → controllable posters"),
        work("2512.15603", "Qwen-Image-Layered", "图层分解 → 原生可编辑图像", "Layer decomposition → editable image"),
        work("2610.23751", "MTEdit", "联合生成轨迹 → 多轮训练", "Packed trajectories → multi-turn training"),
        work("2612.14437", "Memory Fusion", "检索历史特征 → 多参考融合", "Visual memory → reference fusion")),
      lane("专项评测", "Evaluation",
        work("2505.11493", "GIE-Bench", "功能正确性 + 内容保持 → 双轴评测", "Functional correctness + preservation → dual-axis test"),
        work("2602.00122", "VDE Bench", "文字与表格 → 文档区域评测", "Text and tables → document evaluation"),
        work("2605.08163", "MultiTextEdit", "同图换语言 → 跨语退化评测", "Matched scenes → cross-language gaps"))
    ],
    issues: [
      {"ref":"2605.08163","title":["换语言后还能写对吗？","Does accuracy transfer?"],"detail":["在相同底图上替换目标语言，12 个受测系统都出现跨语退化。变音符号、从右至左的顺序和混合文字可能出错。","All 12 tested systems degraded across languages on matched images. Check diacritics, right-to-left order and mixed scripts."]},
      {"ref":"2511.09977","title":["低资源文字与风格","Low-resource scripts"],"detail":["合成训练图和真实招牌之间存在差距。文字识别正确也可能丢失原有字重、颜色和背景风格。","Synthetic training and real signs differ. Correct spelling can coexist with lost typography, color or background style."]},
      {"ref":"2602.00122","title":["表格与版面定位","Document structure"],"detail":["替换一个单元格时，文字内容、行列关系和邻近区域都需要保留可验证的对应关系。","A cell edit must preserve row and column associations and leave nearby regions intact."]},
      {"ref":"2505.11493","title":["改对目标与保护背景","Success and preservation"],"detail":["只追求背景相似度会奖励几乎不动原图的系统。应同时核对指令是否完成、蒙版外区域是否变化。","A nearly unchanged image can score well on preservation. Check both task success and changes outside the mask."]},
      {"ref":"2612.14437","title":["多轮身份漂移","Multi-turn drift"],"detail":["多张参考图连续修改时，模型可能混淆人物或忘记既有属性。研究用跨轮视觉记忆检索相关特征。","Sequential edits can mix identities across references. The paper retrieves relevant visual features from earlier turns."]}
    ],
    board: board('MultiTextEdit · Non-EN', '2605.08163', 5, 3, 'SemAvg ↑',
      ['同一底图对照 12 种语言，共 3,600 个样本。下表按 11 种非英语语言的语义均分排序，综合指令遵循、文字准确性、视觉一致性、非目标区域与文字系统保真度。','3,600 matched edits across 12 languages. Ranked by mean semantic score over 11 non-English languages, covering instruction following, text accuracy, visual consistency, locality and script fidelity.'],
      [['Nano Banana 2','3.997'],['GPT-image-1.5','3.532'],['Qwen-Image-Edit-2511','3.157'],['FireRed-Image-Edit-1.1','3.152'],['Step1X-Edit','2.751'],['Bagel','2.373'],['FLUX.1-Kontext-dev','2.337'],['Bagel-thinking','2.137'],['Qwen-Image-Edit','2.017'],['OmniGen2','1.701'],['Step1X-Edit-thinking','1.557'],['InstructPix2Pix','1.186']])
  },
};

export const references = {
  "2612.18943": {"author":"Shengming Yin","title":"Qwen-Image-2.1: A General, Fast, and Strong Open Image Generation Foundation Model","date":"2026-12-11"},
  "2311.03054": {"author":"Yuxiang Tuo","title":"AnyText: Multilingual Visual Text Generation And Editing","date":"2023-11-06"},
  "2410.10133": {"author":"Weichao Zeng","title":"TextCtrl: Diffusion-based Scene Text Editing with Prior Guidance Control","date":"2024-10-14"},
  "2411.15245": {"author":"Yuxiang Tuo","title":"AnyText2: Visual Text Generation and Editing With Customizable Attributes","date":"2024-11-22"},
  "2505.04915": {"author":"Tong Wang","title":"GlyphMastero: A Glyph Encoder for High-Fidelity Scene Text Editing","date":"2025-05-08"},
  "2511.09977": {"author":"Yongdeuk Seo","title":"STELLAR: Scene Text Editor for Low-Resource Languages and Real-World Data","date":"2025-11-13"},
  "2603.11593": {"author":"Hui Zhang","title":"WeEdit: A Dataset, Benchmark and Glyph-Guided Framework for Text-centric Image Editing","date":"2026-03-12"},
  "2211.09800": {"author":"Tim Brooks","title":"InstructPix2Pix: Learning to Follow Image Editing Instructions","date":"2022-11-17"},
  "2404.12382": {"author":"Yotam Nitzan","title":"Lazy Diffusion Transformer for Interactive Image Editing","date":"2024-04-18"},
  "2502.17363": {"author":"Tianrui Zhu","title":"KV-Edit: Training-Free Image Editing for Precise Background Preservation","date":"2025-02-24"},
  "2512.11715": {"author":"Wei Chow","title":"EditMGT: Unleashing Potentials of Masked Generative Transformers in Image Editing","date":"2025-12-12"},
  "2608.18063": {"author":"Jiayi Song","title":"EDITBRIDGE: Towards Faithful and Efficient Ultra-High-Resolution Image Editing","date":"2026-08-18"},
  "2311.16974": {"author":"Peidong Jia","title":"COLE: A Hierarchical Generation Framework for Multi-Layered and Editable Graphic Design","date":"2023-11-28"},
  "2506.10890": {"author":"Dexiang Hong","title":"CreatiPoster: Towards Editable and Controllable Multi-Layer Graphic Design Generation","date":"2025-06-12"},
  "2512.15603": {"author":"Shengming Yin","title":"Qwen-Image-Layered: Towards Inherent Editability via Layer Decomposition","date":"2025-12-17"},
  "2610.23751": {"author":"Houyuan Chen","title":"MTEdit: Packed Trajectories Beat Rollouts for Multi-Turn Image Editing","date":"2026-10-16"},
  "2612.14437": {"author":"Xingyuan Li","title":"Consistent Multi-Image Multi-Turn Editing with Memory-Conditioned Fusion","date":"2026-12-09"},
  "2505.11493": {"author":"Yusu Qian","title":"GIE-Bench: Towards Grounded Evaluation for Text-Guided Image Editing","date":"2025-05-16"},
  "2602.00122": {"author":"Hongzhu Yi","title":"VDE Bench: Evaluating The Capability of Image Editing Models to Modify Visual Documents","date":"2026-01-27"},
  "2605.08163": {"author":"Liwei Cheng","title":"MULTITEXTEDIT: Benchmarking Cross-Lingual Degradation in Text-in-Image Editing","date":"2026-05-04"},
  "2006.01416": {"author":"Yuan Shangguan","title":"Analyzing the Quality and Stability of a Streaming End-to-End On-Device Speech Recognizer","date":"2020-06-02"},
  "2105.05041": {"author":"Guillermo Cámbara","title":"English Accent Accuracy Analysis in a State-of-the-Art Automatic Speech Recognition System","date":"2021-05-09"},
  "2203.16502": {"author":"Tu Anh Nguyen","title":"Generative Spoken Dialogue Language Modeling","date":"2022-03-30"},
  "2204.09595": {"author":"Chih-Chiang Chang","title":"Exploring Continuous Integrate-and-Fire for Adaptive Simultaneous Speech Translation","date":"2022-03-22"},
  "2205.06755": {"author":"Marco Gaido","title":"Who Are We Talking About? Handling Person Names in Speech Translation","date":"2022-05-13"},
  "2205.09812": {"author":"Erik Ekstedt","title":"Voice Activity Projection: Self-supervised Learning of Turn-taking Events","date":"2022-05-19"},
  "2206.14643": {"author":"Peter Makarov","title":"Simple and Effective Multi-sentence TTS with Expressive and Coherent Prosody","date":"2022-06-29"},
  "2207.04672": {"author":"NLLB Team","title":"No Language Left Behind: Scaling Human-Centered Machine Translation","date":"2022-07-11"},
  "2207.12089": {"author":"Song Zhang","title":"A Polyphone BERT for Polyphone Disambiguation in Mandarin Chinese","date":"2022-07-01"},
  "2209.03143": {"author":"Zalán Borsos","title":"AudioLM: a Language Modeling Approach to Audio Generation","date":"2022-09-07"},
  "2210.03887": {"author":"Cong Ma","title":"Improving End-to-End Text Image Translation From the Auxiliary Text Translation Task","date":"2022-10-08"},
  "2211.05100": {"author":"BigScience Workshop","title":"BLOOM: A 176B-Parameter Open-Access Multilingual Language Model","date":"2022-11-09"},
  "2212.04356": {"author":"Alec Radford","title":"Robust Speech Recognition via Large-Scale Weak Supervision","date":"2022-12-06"},
  "2301.02111": {"author":"Chengyi Wang","title":"Neural Codec Language Models are Zero-Shot Text to Speech Synthesizers","date":"2023-01-05"},
  "2303.01037": {"author":"Yu Zhang","title":"Google USM: Scaling Automatic Speech Recognition Beyond 100 Languages","date":"2023-03-02"},
  "2303.03926": {"author":"Ziqiang Zhang","title":"Speak Foreign Languages with Your Own Voice: Cross-Lingual Neural Codec Language Modeling","date":"2023-03-07"},
  "2303.05046": {"author":"Satarupa Guha","title":"Unsupervised Language agnostic WER Standardization","date":"2023-03-09"},
  "2305.05166": {"author":"Cong Ma","title":"E2TIMT: Efficient and Effective Modal Adapter for Text Image Machine Translation","date":"2023-05-09"},
  "2305.11142": {"author":"Yuchen Eleanor Jiang","title":"Discourse Centric Evaluation of Machine Translation with a Densely Annotated Parallel Corpus","date":"2023-05-18"},
  "2305.11746": {"author":"David Dale","title":"HalOmi: A Manually Annotated Benchmark for Multilingual Hallucination and Omission Detection in Machine Translation","date":"2023-05-19"},
  "2305.13516": {"author":"Vineel Pratap","title":"Scaling Speech Technology to 1,000+ Languages","date":"2023-05-22"},
  "2305.15011": {"author":"Haonan Li","title":"Bactrian-X: Multilingual Replicable Instruction-Following Models with Low-Rank Adaptation","date":"2023-05-24"},
  "2305.15425": {"author":"Aleksandar Petrov","title":"Language Model Tokenizers Introduce Unfairness Between Languages","date":"2023-05-17"},
  "2305.17415": {"author":"Zhibin Lan","title":"Exploring Better Text Image Translation with Multimodal Codebook","date":"2023-05-27"},
  "2305.17971": {"author":"Erik Ekstedt","title":"Automatic Evaluation of Turn-taking Cues in Conversational Speech Synthesis","date":"2023-05-29"},
  "2306.15687": {"author":"Matthew Le","title":"Voicebox: Text-Guided Multilingual Universal Speech Generation at Scale","date":"2023-06-23"},
  "2308.11596": {"author":"Seamless Communication","title":"SeamlessM4T: Massively Multilingual & Multimodal Machine Translation","date":"2023-08-22"},
  "2309.11379": {"author":"Peter Polák","title":"Incremental Blockwise Beam Search for Simultaneous Speech Translation with Controllable Quality-Latency Tradeoff","date":"2023-09-20"},
  "2309.11674": {"author":"Haoran Xu","title":"A Paradigm Shift in Machine Translation: Boosting Translation Performance of Large Language Models","date":"2023-09-20"},
  "2310.06474": {"author":"Yue Deng","title":"Multilingual Jailbreak Challenges in Large Language Models","date":"2023-10-10"},
  "2311.09205": {"author":"Tyler A. Chang","title":"When Is Multilinguality a Curse? Language Modeling for 250 High- and Low-Resource Languages","date":"2023-11-15"},
  "2311.09828": {"author":"Jiayi Wang","title":"AfriMTE and AfriCOMET: Enhancing COMET to Embrace Under-resourced African Languages","date":"2023-11-16"},
  "2312.05187": {"author":"Seamless Communication","title":"Seamless: Multilingual Expressive and Streaming Speech Translation","date":"2023-12-08"},
  "2401.16658": {"author":"Yifan Peng","title":"OWSM v3.1: Better and Faster Open Whisper-Style Speech Models based on E-Branchformer","date":"2024-01-30"},
  "2402.06619": {"author":"Shivalika Singh","title":"Aya Dataset: An Open-Access Collection for Multilingual Instruction Tuning","date":"2024-02-09"},
  "2402.07827": {"author":"Ahmet Üstün","title":"Aya Model: An Instruction Finetuned Open-Access Multilingual Language Model","date":"2024-02-12"},
  "2402.12654": {"author":"Yifan Peng","title":"OWSM-CTC: An Open Encoder-Only Speech Foundation Model for Speech Recognition, Translation, and Language Identification","date":"2024-02-20"},
  "2402.17733": {"author":"Duarte M. Alves","title":"Tower: An Open Multilingual Large Language Model for Translation-Related Tasks","date":"2024-02-27"},
  "2406.03049": {"author":"Shaolei Zhang","title":"StreamSpeech: Simultaneous Speech-to-Speech Translation with Multi-task Learning","date":"2024-06-05"},
  "2406.08255": {"author":"Benjamin Hsu","title":"M3T: A New Benchmark Dataset for Multi-Modal Document-Level Machine Translation","date":"2024-06-12"},
  "2406.19674": {"author":"Krishna C. Puvvada","title":"Less is More: Accurate Speech Recognition & Translation without Web-Scale Data","date":"2024-06-28"},
  "2407.05407": {"author":"Zhihao Du","title":"CosyVoice: A Scalable Multilingual Zero-shot Text-to-speech Synthesizer based on Supervised Semantic Tokens","date":"2024-07-07"},
  "2407.15390": {"author":"M Saiful Bari","title":"ALLaM: Large Language Models for Arabic and English","date":"2024-07-22"},
  "2410.00037": {"author":"Alexandre Défossez","title":"Moshi: a speech-text foundation model for real-time dialogue","date":"2024-09-17"},
  "2410.03115": {"author":"Haoran Xu","title":"X-ALMA: Plug & Play Modules and Adaptive Rejection for Quality Translation at Scale","date":"2024-10-04"},
  "2410.06885": {"author":"Yushen Chen","title":"F5-TTS: A Fairytaler that Fakes Fluent and Faithful Speech with Flow Matching","date":"2024-10-09"},
  "2411.00774": {"author":"Xiong Wang","title":"Freeze-Omni: A Smart and Low Latency Speech-to-speech Dialogue Model with Frozen LLM","date":"2024-11-01"},
  "2411.19799": {"author":"Angelika Romanou","title":"INCLUDE: Evaluating Multilingual Language Understanding with Regional Knowledge","date":"2024-11-29"},
  "2412.18139": {"author":"Chengpeng Fu","title":"Ensuring Consistency for In-Image Translation","date":"2024-12-24"},
  "2501.11378": {"author":"Mateusz Barański","title":"Investigation of Whisper ASR Hallucinations Induced by Non-Speech Audio","date":"2025-01-20"},
  "2501.14350": {"author":"Kai-Tuo Xu","title":"FireRedASR: Open-Source Industrial-Grade Mandarin Speech Recognition Models from Encoder-Decoder to LLM Integration","date":"2025-01-24"},
  "2502.03382": {"author":"Tom Labiausse","title":"High-Fidelity Simultaneous Speech-To-Speech Translation","date":"2025-02-05"},
  "2502.05512": {"author":"Wei Deng","title":"IndexTTS: An Industrial-Level Controllable and Efficient Zero-Shot Text-To-Speech System","date":"2025-02-08"},
  "2502.12982": {"author":"Longxu Dou","title":"Sailor2: Sailing in South-East Asia with Inclusive Multilingual LLMs","date":"2025-02-18"},
  "2502.14145": {"author":"Hao Zhang","title":"LLM-Enhanced Dialogue Management for Full-Duplex Spoken Dialogue Systems","date":"2025-02-19"},
  "2503.04721": {"author":"Guan-Ting Lin","title":"Full-Duplex-Bench: A Benchmark to Evaluate Full-duplex Spoken Dialogue Models on Turn-taking Capabilities","date":"2025-03-06"},
  "2504.15509": {"author":"Keqi Deng","title":"SimulS2S-LLM: Unlocking Simultaneous Inference of Speech LLMs for Speech-to-Speech Translation","date":"2025-04-22"},
  "2505.09388": {"author":"An Yang","title":"Qwen3 Technical Report","date":"2025-05-14"},
  "2505.15282": {"author":"Yanzhi Tian","title":"Exploring In-Image Machine Translation with Real-World Background","date":"2025-05-21"},
  "2505.17589": {"author":"Zhihao Du","title":"CosyVoice 3: Towards In-the-wild Speech Generation via Scaling-up and Post-training","date":"2025-05-23"},
  "2507.07803": {"author":"Shoutao Guo","title":"StreamUni: Achieving Streaming Speech Translation with a Unified Large Speech-Language Model","date":"2025-07-10"},
  "2507.13618": {"author":"Shanbo Cheng","title":"Seed-X: Building Strong Multilingual Translation LLM with 7B Parameters","date":"2025-07-18"},
  "2507.15085": {"author":"Peirong Zhang","title":"OCRGenBench: A Comprehensive Benchmark for Evaluating OCR Generative Capabilities","date":"2025-07-20"},
  "2507.23159": {"author":"Guan-Ting Lin","title":"Full-Duplex-Bench v1.5: Evaluating Overlap Handling for Full-Duplex Speech Models","date":"2025-07-30"},
  "2508.13358": {"author":"Zeeshan Ahmed","title":"Overcoming Latency Bottlenecks in On-Device Speech Translation: A Cascaded Approach with Alignment-Based Streaming MT","date":"2025-08-18"},
  "2509.12278": {"author":"Wanru Zhuang","title":"PATIMT-Bench: A Multi-Scenario Benchmark for Position-Aware Text Image Machine Translation in Large Vision-Language Models","date":"2025-09-14"},
  "2509.14233": {"author":"Project Apertus","title":"Apertus: Democratizing Open and Compliant LLMs for Global Language Environments","date":"2025-09-17"},
  "2509.17765": {"author":"Jin Xu","title":"Qwen3-Omni Technical Report","date":"2025-09-22"},
  "2509.24613": {"author":"Gio Paik","title":"HiKE: Hierarchical Evaluation Framework for Korean-English Code-Switching Speech Recognition","date":"2025-09-29"},
  "2510.25947": {"author":"Negar Foroutan","title":"Revisiting Multilingual Data Mixtures in Language Model Pretraining","date":"2025-10-29"},
  "2511.09690": {"author":"Omnilingual ASR team","title":"Omnilingual ASR: Open-Source Multilingual Speech Recognition for 1600+ Languages","date":"2025-11-12"},
  "2512.24092": {"author":"Mao Zheng","title":"HY-MT1.5 Technical Report","date":"2025-12-30"},
  "2601.15621": {"author":"Hangrui Hu","title":"Qwen3-TTS Technical Report","date":"2026-01-22"},
  "2601.21337": {"author":"Xian Shi","title":"Qwen3-ASR Technical Report","date":"2026-01-29"},
  "2602.05879": {"author":"Miguel Moura Ramos","title":"EuroLLM-22B: Technical Report","date":"2026-02-05"},
  "2602.11961": {"author":"Yuzhe Shang","title":"Scaling Model and Data for Multilingual Machine Translation with Open Large Language Models","date":"2026-02-12"},
  "2603.06444": {"author":"Changsong Liu","title":"Prosodic Boundary-Aware Streaming Generation for LLM-Based TTS with Streaming Text Input","date":"2026-03-06"},
  "2603.09392": {"author":"Yaping Zhang","title":"ICDAR 2025 Competition on End-to-End Document Image Machine Translation Towards Complex Layouts","date":"2026-03-10"},
  "2603.10495": {"author":"Jiahao Lyu","title":"IMTBench: A Multi-Scenario Cross-Modal Collaborative Evaluation Benchmark for In-Image Machine Translation","date":"2026-03-11"},
  "2603.23896": {"author":"Gengluo Li","title":"MMTIT-Bench: A Multilingual and Multi-Scenario Benchmark with Cognition-Perception-Reasoning Guided Text-Image Machine Translation","date":"2026-03-25"},
  "2604.04847": {"author":"Guan-Ting Lin","title":"Full-Duplex-Bench-v3: Benchmarking Tool Use for Full-Duplex Voice Agents Under Real-World Disfluency","date":"2026-04-06"},
  "2604.27393": {"author":"Junbo Cui","title":"MiniCPM-o 4.5: Towards Real-Time Full-Duplex Omni-Modal Interaction","date":"2026-04-30"},
  "2605.14766": {"author":"Titouan Parcollet","title":"Streaming Speech-to-Text Translation with a SpeechLLM","date":"2026-05-14"},
  "2606.11167": {"author":"Atsumoto Ohashi","title":"Multi-Faceted Interactivity Alignment in Full-Duplex Speech Models","date":"2026-06-09"},
  "2606.23048": {"author":"Mateusz Barański","title":"HALAS: A Human-Annotated Dataset of Hallucinations of Modern ASR Systems","date":"2026-06-22"},
  "2609.08779": {"author":"Nicolas Dahan","title":"Improving Term Evaluation in Machine Translation: Variation Matters","date":"2026-09-08"},
  "2609.16989": {"author":"Rongxiang Wang","title":"Taming Long-form Text-to-Speech","date":"2026-09-15"},
  "2609.21084": {"author":"Stanisław Kacprzak","title":"The Hidden Cost of Digits: Number Normalization and WER in ASR Systems","date":"2026-09-17"},
  "2609.29123": {"author":"Yoomee Cho","title":"Accent Analogy Guidance: More Speaker Similarity at Equal Accent in Cross-Lingual Voice Cloning","date":"2026-09-24"},
  "2609.31948": {"author":"Chengqian Ma","title":"Duplex-MPE: Benchmarking Multi-Party Interaction in Full-Duplex Dialogue","date":"2026-09-25"},
  "2610.35416": {"author":"Šárka Uramová","title":"ImgMT: Wikipedia-based Dataset For Evaluating Text-in-Image Translation","date":"2026-10-26"},
  "2611.04303": {"author":"Zhixian Li","title":"FlowTranslator: Training-Free In-Image Machine Translation with Flow-Based Editing","date":"2026-11-03"}
};

const aa = 'https://artificialanalysis.ai';
const hf = 'https://huggingface.co';
const languageBench = hf + '/spaces/fair-forward/languagebench';
const entry = (name, url, zh, en) => ({ name, url, scope: [zh, en] });
const multi = entry('Artificial Analysis · Multilingual', aa + '/models/multilingual',
  '逐语言比较通用推理能力，不直接衡量翻译质量。', 'General reasoning by language, separate from translation quality.');
export const modelIndex = aa + '/leaderboards/models';
export const benchmarks = {
  edit: [
    entry('Image Editing', aa + '/image/leaderboard/editing', 'Artificial Analysis · 综合图像编辑偏好，不单测多语拼写。','Artificial Analysis · Overall editing preferences, independent of spelling.'),
    entry('WeEdit', 'https://huizhang0812.github.io/WeEdit/', '官方项目 · 查看文字替换、重排、翻译等编辑示例和评测。','Project · Compare replacement, rearrangement and translation examples.'),
    entry('MultiTextEdit', 'https://arxiv.org/html/2605.08163v1#S5.T4', '分语言评测 · 查看相对英语的差距和语言覆盖。','Language breakdown · Coverage and degradation relative to English.')
  ],
  omni: [
    entry('Speech Agent Arena', aa + '/speech-to-speech/arena', 'Artificial Analysis · 语音对话偏好，不能替代打断测试。', 'Artificial Analysis · Voice preferences, separate from interruption tests.'),
    entry('Speech to Speech Index', aa + '/speech-to-speech/', 'Artificial Analysis · 比较语音到语音模型与服务。', 'Artificial Analysis · Compare speech-to-speech models and providers.'),
    entry('Full-Duplex-Bench', 'https://github.com/DanielLin94144/Full-Duplex-Bench', '官方评测项目 · 话轮、重叠语音、实时交互与工具使用。', 'Official suite · Turn-taking, overlap, real-time interaction and tools.')
  ],
  llm: [
    multi,
    entry('AURORA · LILT', 'https://aurora.lilt.com/', '以本地撰写的题目评估跨语推理和文化理解。', 'Locally authored reasoning and cultural knowledge tasks.'),
    entry('LanguageBench', languageBench, 'Hugging Face · 分语种查看知识、数学和翻译表现。', 'Hugging Face · Knowledge, math and translation by language.'),
    entry('Tokenizer Leaderboard', hf + '/spaces/eduagarcia/multilingual-tokenizer-leaderboard', 'Hugging Face · 比较分词效率和跨文字开销。', 'Hugging Face · Compare token efficiency across writing systems.')
  ],
  asr: [
    entry('Open ASR · Multilingual', hf + '/spaces/hf-audio/open_asr_leaderboard?tab=multilingual', 'Hugging Face · 查看各语种错误率及模型覆盖范围。', 'Hugging Face · Per-language error rates and coverage.'),
    entry('Streaming ASR', aa + '/speech-to-text/streaming', 'Artificial Analysis · 流式转写的错误率与延迟。', 'Artificial Analysis · Streaming accuracy and latency.'),
    entry('Batch ASR', aa + '/speech-to-text/non-streaming', 'Artificial Analysis · 批量转写的质量与成本。', 'Artificial Analysis · Batch accuracy and cost.')
  ],
  tts: [
    entry('Text to Speech · Voices', aa + '/text-to-speech/leaderboard/provider-voice', 'Artificial Analysis · 按服务商和音色看听众偏好。', 'Artificial Analysis · Listener preferences by provider and voice.'),
    entry('Open TTS', hf + '/spaces/hf-audio/open_tts_leaderboard', 'Hugging Face · 按语言、数据集和是否克隆音色筛选。', 'Hugging Face · Filter by language, dataset and voice cloning.')
  ],
  speech: [
    entry('Live Caption Translation', hf + '/datasets/verliapp/live-caption-translation-benchmark', 'Verli · 实时字幕的分语对质量、延迟与费用。', 'Verli · Live caption quality by pair, timing and cost.'),
    entry('IWSLT 2026 · Simultaneous ST', 'https://iwslt.org/2026/simultaneous', '官方赛道 · 同传质量和延迟的评测规则。', 'Official task · Quality and latency protocols for simultaneous translation.'),
    entry('Streaming ASR', aa + '/speech-to-text/streaming', 'Artificial Analysis · 仅衡量级联系统的语音识别环节。', 'Artificial Analysis · Recognition stage of a cascade only.')
  ],
  text: [
    entry('LanguageBench · Translation', languageBench, 'Hugging Face · 按翻译方向和语种比较 chrF 与 BLEU。', 'Hugging Face · chrF and BLEU by language and translation direction.'),
    entry('WMT26 · General MT', 'https://www2.statmt.org/wmt26/translation-task.html', '官方赛道 · 年度通用翻译任务、语对与评测流程。', 'Official shared task · Annual language pairs and evaluation.'),
    multi
  ],
  image: [
    entry('OCRBench', hf + '/spaces/echo840/ocrbench-leaderboard', 'Hugging Face · 文字识别及文档理解分项。', 'Hugging Face · OCR and document understanding components.'),
    entry('Image Editing', aa + '/image/leaderboard/editing', 'Artificial Analysis · 图像编辑能力，不评判译文语义。', 'Artificial Analysis · Editing ability, independent of translation fidelity.'),
    entry('Text Rendering', aa + '/image/leaderboard/text-to-image?category=text-rendering', 'Artificial Analysis · 生成图中文字的能力。', 'Artificial Analysis · Text rendering in generated images.')
  ]
};

const languages = 'ZH · AM · BN · DE · ES · JA · SW · RU · YO · HA';
export const feeds = {
  llm: ['LanguageBench · MGSM', 'Accuracy (%) ↑', languageBench,
    '本站按十语种的数学题准确率等权平均。只取人工来源、十项齐全的记录，样本量随语言而异。',
    'Site calculation across ten languages with equal weights. Human-origin MGSM sets with full coverage only. Sample counts vary.', languages],
  text: ['LanguageBench · translation_to', 'chrF × 100 ↑', languageBench,
    '本站取十种目标语言的 chrF 宏平均并乘 100，仅统计人工来源且覆盖完整的模型。',
    'Site calculation using mean chrF × 100 across ten target languages. Human-origin sets with full coverage only.', languages],
  asr: ['Open ASR · Multilingual', 'Avg. rank ↓', benchmarks.asr[0].url,
    '沿用原榜默认语言与平均名次。模型名后显示已评测语种数与总数，分数不是错误率。',
    'Original default languages and average rank. The fraction is language coverage. The score is a rank, not an error rate.'],
  speech: ['Verli · Live Caption', 'MQM · GPT ↑', benchmarks.speech[0].url,
    'Verli 数据集（CC BY 4.0）主轮 220 段，按 GPT 评审得分排序。仅反映字幕质量，不含延迟。',
    'Verli (CC BY 4.0), main round of 220 passages, sorted by GPT judge score. Caption quality only, excluding latency.'],
  image: ['OCRBench · v1', 'Score ↑', benchmarks.image[0].url,
    '读取原版 OCRBench 公开表的总分，涵盖文字识别和文档理解。图像翻译成绩见下方论文。',
    'Original OCRBench overall score for text and document understanding. See the paper below for translation results.']
};

export const complementary = {
  edit: board("GIE-Bench · preservation", "2505.11493", 4, 3, "Masked CLIP ↑", ["只在蒙版外未编辑区域计算 CLIP 保真度，越高越好。它衡量背景保持，不代表指令执行正确。","CLIP preservation is measured only outside the edit mask. Higher is better, but this score measures preservation rather than instruction success."], [["OneDiffusion","0.9805"],["MagicBrush","0.9489"],["GPT-Image-1","0.9485"],["InsPix2Pix-CLIP","0.9375"],["InsPix2Pix","0.9364"]]),
  omni: board('Duplex-MPE · Explicit','2609.31948',4,3,'Silence preservation ↑',
    ['多人对话中明确指定回应对象的设置。分数越高，面对无关语音时越能保持安静。','Explicit addressing in group conversations. Higher scores indicate better silence on unrelated speech.'],
    [['MiniCPM-o 4.5','0.9242'],['Voila','0.8351'],['FLM-Audio','0.3957'],['Moshi','0.2734'],['Freeze-Omni','0.0002']]),
  tts: board('Multilingual TTS · ZH','2601.15621',4,6,'SIM ↑',
    ['中文子集，比较说话人余弦相似度。高相似度不保证发音准确。','Chinese subset, cosine similarity to the speaker. Pronunciation accuracy is measured separately.'],
    [['Qwen3-TTS-12Hz-0.6B-Base','0.811'],['Qwen3-TTS-12Hz-1.7B-Base','0.799'],['Qwen3-TTS-25Hz-0.6B-Base','0.797'],['Qwen3-TTS-25Hz-1.7B-Base','0.796'],['MiniMax','0.780'],['ElevenLabs','0.677']])
};
