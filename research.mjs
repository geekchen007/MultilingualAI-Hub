// Years follow first arXiv submission. Scores preserve the precision in the cited table.
const work = (id, name, zh, en) => ({ id, name, year: 2000 + Number(id.slice(0, 2)), path: [zh, en] });
const lane = (zh, en, ...works) => ({ label: [zh, en], works });
const board = (name, id, section, table, metric, scope, scores) => ({ name, id, section, table, metric, scope, scores });

export const research = {
  omni: {
    takeaway: ['Moshi 用两条音频流表示重叠对话。加入视频后，系统还要决定哪一帧应该影响正在说的话。另一条路线直接训练模型何时接话、何时让出话轮。', 'Moshi represents overlapping speech with two audio streams. Video adds a timing decision about which frame should affect speech in progress. A parallel line of work trains the decision to speak or yield.'],
    lanes: [
      lane('并行生成', 'Parallel streams',
        work('2410.00037','Moshi','双向语音 → 内部文本 → 语音','Dual audio → inner text → speech'),
        work('2509.17765','Qwen3-Omni','多模态理解 → 流式语音输出','Thinker → streaming Talker'),
        work('2604.27393','MiniCPM-o 4.5','音视频分块 → 同步听说','Timed audio/video → concurrent speech')),
      lane('话轮控制', 'Turn control',
        work('2411.00774','Freeze-Omni','冻结语言模型 → 语音交互','Frozen LM → speech interaction'),
        work('2606.11167','Interactivity Alignment','对话轨迹 → 多行为强化学习','Dialogues → multi-behavior RL'))
    ],
    issues: [
      ['插话还是附和？','区分“嗯”和“等一下”，同时记录误停率和真正打断后的停声时间。','Interruption or feedback?','Measure false stops on acknowledgements and stop latency on genuine interruptions.'],
      ['短暂停顿','说话人换气时抢答会截断语义，等待过长又让对话迟钝。','Short pauses','Answering during a breath cuts off intent. Waiting too long slows each turn.'],
      ['回声与重叠','扬声器回声可能被当成用户指令，需要在双人同时说话时验证。','Echo and overlap','Test whether playback is mistaken for a command while both people speak.'],
      ['跨模态时序','用户指向的物体可能已经变化，要核对回答依据的是哪一帧。','Visual timing','Check which frame grounds the answer when a pointing gesture changes.'],
      ['多人对话','旁人聊天时应保持安静，明确点名后又要及时回应。','Multiple speakers','Measure silence during side conversations and response after direct address.']
    ],
    board: board('Full-Duplex-Bench v1','2606.11167',5,1,'Latency (s) ↓',
      ['用户打断后的响应延迟。还要看打断成功率，过早停声也可能是误判。','Response latency on user interruption. Check success rates and false stops alongside speed.'],
      [['PersonaPlex + RL (Fisher)','0.187'],['PersonaPlex + RL (Seamless)','0.223'],['PersonaPlex','0.271'],['Moshi + RL (Seamless)','0.409'],['Moshi + RL (Fisher)','0.461']])
  },
  llm: {
    takeaway: ['在已有模型上补多语指令，能快速改善任务理解。从头训练则能重做词表和语言配比。比较两条路线时，要单独测试当地知识，避免只测翻译过的英语题。','Instruction tuning improves task following on an existing model. Training from scratch also changes tokenization and exposure. Local questions reveal gaps that translated tests miss.'],
    lanes: [
      lane('多语适配','Adaptation',work('2402.07827','Aya Model','共享基座 → 多语指令微调','Shared base → instruction tuning'),work('2502.12982','Sailor2','持续预训练 → 东南亚语言适配','Continued training → Southeast Asian adaptation')),
      lane('基座训练','Pretraining',work('2505.09388','Qwen3','多语预训练 → 推理模式切换','Multilingual training → thinking modes'),work('2602.05879','EuroLLM-22B','欧洲多语语料 → 从头训练','European corpora → training from scratch'))
    ],
    issues: [
      ['语料失衡','提高稀缺语种采样率也会重复样本，需同时观察记忆和泛化。','Data imbalance','Oversampling rare languages repeats examples. Test memorization and transfer separately.'],
      ['分词成本','同一段意思在不同文字中消耗的上下文和推理预算不同。','Token cost','Compare context use and inference cost for the same meaning across scripts.'],
      ['跨语干扰','引入新语言后，旧语言的推理和遵循指令能力可能回退。','Interference','Retest reasoning and instruction following in existing languages after adaptation.'],
      ['本地知识','翻译试题会保留原地区的文化假设，需要本地编写的问题。','Regional knowledge','Translated questions retain cultural assumptions. Include locally authored tasks.'],
      ['安全一致性','换成方言或混合语言后，同一请求可能得到不同的安全判断。','Safety consistency','Compare decisions on equivalent requests in dialects and mixed-language prompts.']
    ],
    board: board('INCLUDE-base','2411.19799',5,1,'Accuracy (%) ↑',
      ['5-shot，指令与题目同语种，无地区前缀。只比较表中明确标注 5-shot 的四个模型。','Four explicitly labeled 5-shot models with in-language instructions and no regional prefix.'],
      [['GPT-4o','77.3'],['Llama-3.1-70B-Instruct','70.6'],['Qwen2.5-14B','61.4'],['Aya Expanse 32B','52.4']])
  },
  asr: {
    takeaway: ['Whisper 用大规模弱标注直接学习转写，MMS 先从无标注语音学习声学表示。后续系统逐步把语言模型接入解码端，让上下文参与生僻词识别，也带来幻觉风险。','Whisper learns transcription from weak labels. MMS learns acoustics from unlabeled speech first. A language decoder adds context for rare words but can invent plausible transcripts.'],
    lanes: [
      lane('声学表征','Acoustic features',work('2305.13516','MMS','自监督语音 → 多语 CTC','Self-supervision → multilingual CTC'),work('2511.09690','Omnilingual ASR','共享编码器 → 长尾语种扩展','Shared encoder → long-tail coverage')),
      lane('生成式转写','Generative ASR',work('2212.04356','Whisper','弱标注音频 → 序列解码','Weak labels → sequence decoding'),work('2501.14350','FireRedASR-LLM','声学编码 → 大模型转写','Acoustic encoder → LLM'),work('2601.21337','Qwen3-ASR','音频理解 → 多语转写','Audio understanding → transcription'))
    ],
    issues: [
      ['混语边界','语言在句中切换时，外文专名容易被音译成另一套文字。','Code-switching','Track names transliterated into the wrong script at language switches.'],
      ['低资源口音','平均错误率会掩盖特定地区和年龄段的失效。','Rare accents','Break errors down by region and age instead of relying on a pooled score.'],
      ['静音幻觉','背景音乐或长静音容易触发凭空生成的字幕。','Hallucination','Measure invented captions on music and long stretches of silence.'],
      ['增量稳定性','后文有助于消歧，但连续改写已显示的字幕会影响阅读。','Partial stability','Measure subtitle revisions as later context resolves ambiguity.'],
      ['文本规范','时间、币种和数字写法会影响评分，也可能改变实际含义。','Normalization','Audit dates, currency and numbers for both formatting and meaning.']
    ],
    board: board('FLEURS','2601.21337',4,5,'WER / CER (%) ↓',
      ['原表第一组 12 种语言，不含扩展组。不同书写系统使用词或字错误率。','First 12-language row only, excluding extended sets. Scoring uses word or character errors by language.'],
      [['Qwen3-ASR-1.7B','4.90'],['Whisper-large-v3','5.27'],['Qwen3-ASR-0.6B','7.57'],['Fun-ASR-MLT-Nano','10.03'],['GLM-ASR-Nano-2512','16.08']])
  },
  tts: {
    takeaway: ['语音编码器把声音压成离散单元，便于语言模型逐步预测。流匹配则能并行还原连续声学细节。CosyVoice 将两者串联，说明这两条路线可以互补。','Codecs let a language model predict discrete speech units. Flow matching reconstructs continuous acoustic detail in parallel. CosyVoice combines both in one pipeline.'],
    lanes: [
      lane('离散语音','Discrete tokens',work('2303.03926','VALL-E X','跨语提示 → 编码单元预测','Cross-lingual prompt → codec tokens'),work('2601.15621','Qwen3-TTS','多码本预测 → 流式解码','Multi-codebook prediction → streaming')),
      lane('流匹配','Flow matching',work('2407.05407','CosyVoice','语音单元 → 条件流匹配','Speech units → conditional flow'),work('2410.06885','F5-TTS','填充文本 → 并行生成频谱','Padded text → parallel mel generation'),work('2505.17589','CosyVoice 3','多语分词 → 后训练优化','Speech tokens → post-training'))
    ],
    issues: [
      ['跨语音色','复刻说话人时，原语言的口音也可能被带入目标语言。','Voice transfer','Separate speaker identity from accent transfer across languages.'],
      ['多音字与缩写','同一缩写在地址和专业术语中可能有不同读法。','Pronunciation','Test ambiguous abbreviations in addresses and specialist terms.'],
      ['韵律迁移','直搬源语言重音会改变目标语的焦点或声调。','Prosody','Imported stress can shift focus or lexical tone.'],
      ['长文稳定性','连续朗读会出现漏句、重复或音色逐步漂移。','Long passages','Track omissions, repetitions and gradual voice drift.'],
      ['流式首包','先发声时还看不到完整句子，问句语调可能来不及调整。','First audio','Early synthesis can commit to the wrong intonation before a question ends.']
    ],
    board: board('Seed-TTS · test-en','2601.15621',4,5,'WER (%) ↓',
      ['英语零样本合成，用转写错误衡量内容保真度。音色相似度和自然度需另测。','English zero-shot synthesis. Transcription error measures content fidelity. Voice similarity and naturalness require separate tests.'],
      [['Qwen3-TTS-12Hz-1.7B-Base','1.24'],['Qwen3-TTS-12Hz-0.6B-Base','1.32'],['CosyVoice 3','1.45'],['Qwen3-TTS-25Hz-1.7B-Base','1.49'],['Qwen3-TTS-25Hz-0.6B-Base','1.64']])
  },
  speech: {
    takeaway: ['同传的关键决策是何时提交译文。StreamSpeech 从对齐信号学习读写时机，Hibiki 同步建模两条语音流。遇到语序倒置时，两者都要为尚未出现的关键词预留时间。','StreamSpeech learns when to commit from alignments. Hibiki models simultaneous speech streams. Both must leave time for missing information when languages reorder verbs and objects.'],
    lanes: [
      lane('语音直译','Direct speech',work('2308.11596','SeamlessM4T','源语音 → 译文 → 语音单元','Speech → translation → units'),work('2502.03382','Hibiki','双流解码 → 译文与语音','Dual streams → text and audio')),
      lane('读写策略','Read/write policy',work('2406.03049','StreamSpeech','多任务对齐 → 增量输出','Multitask alignment → partial output'),work('2504.15509','SimulS2S-LLM','推理期调度 → 同传语音','Inference scheduling → speech'),work('2507.07803','StreamUni','长音频 → 截断与生成决策','Long audio → truncate or generate'))
    ],
    issues: [
      ['语序倒置','句尾动词可能改变前半句含义，提前开口后很难撤回。','Reordering','A final verb can invalidate words already spoken.'],
      ['延迟累积','目标语更长时，播放队列可能随会话持续增长。','Latency drift','Longer translations build a playback queue over time.'],
      ['否定与数字','金额和否定词的错误影响大，却容易被平均分掩盖。','Critical words','Audit amounts and negations separately from average quality.'],
      ['跨句指代','切块会切断代词、性别和术语所需的上下文。','Context','Segmentation can remove clues for pronouns and terminology.'],
      ['保留表达','迁移情绪和说话人风格时，仍需保持目标语易懂。','Expressiveness','Preserve emotion and speaker style without losing intelligibility.']
    ],
    board: board('CVSS-C · ES → EN','2504.15509',5,1,'ASR-BLEU ↑',
      ['仅列流式组。论文取曲线末端，延迟未统一，分数只反映该工作点的翻译质量。','Streaming rows only. The paper uses curve endpoints with unmatched delays. Scores describe quality at those operating points.'],
      [['SimulS2S-LLM','26.33'],['StreamSpeech','22.94']])
  },
  text: {
    takeaway: ['NLLB 在共享翻译模型中分配不同语言的容量。X-ALMA 将适配拆成可插拔模块，Seed-X 进一步优化译文偏好。比较时要分开看英语枢纽语对与非英语直译。','NLLB allocates capacity across languages. X-ALMA adds language modules and Seed-X optimizes translation preferences. Compare English-centric pairs separately from direct non-English translation.'],
    lanes: [
      lane('多语训练','Joint training',work('2207.04672','NLLB-200','平行语料挖掘 → 稀疏专家','Bitext mining → sparse experts'),work('2507.13618','Seed-X','单双语预训练 → 偏好优化','Mono/bitext → preference tuning')),
      lane('基座适配','Adaptation',work('2410.03115','X-ALMA','共享基座 → 语言模块','Shared base → language modules'),work('2602.11961','MiLMMT-46','持续预训练 → 翻译指令微调','Continued training → MT tuning'))
    ],
    issues: [
      ['非英语直译','缺少平行句对，借助中间语言又会叠加歧义。','Direct translation','Scarce bitext makes pivoting attractive but compounds ambiguity.'],
      ['术语约束','指定译法在不同语法位置还需正确变形。','Terminology','Required terms still need grammatical inflection.'],
      ['段落一致性','逐句正确的译文可能让同一人物前后称谓不同。','Document context','Sentence-level correctness can hide inconsistent names and titles.'],
      ['流畅的误译','无依据的补充读起来很自然，需回查原文实体和数字。','Fluent errors','Check entities and numbers for plausible inventions.'],
      ['评测偏差','自动指标对稀缺语种的可靠性需要母语者复核。','Metric bias','Validate automatic scores against native judgments in rare languages.']
    ],
    board: board('FLORES-200 · EN ↔ XX','2512.24092',3,1,'XCOMET-XXL ↑',
      ['报告选取的英语双向语对。模型分值只覆盖该子集，不能外推到全部语言组合。','English-centric pairs selected by the report. These scores do not cover every combination of languages.'],
      [['Gemini 3.0 Pro','0.9413'],['DeepSeek-V3.2','0.9231'],['HY-MT1.5-7B','0.9093'],['HY-MT1.0-7B','0.9065'],['Qwen3-235B-A22B','0.9029']])
  },
  image: {
    takeaway: ['图像翻译有两种输出目标。读图后输出译文，需要找全区域并恢复阅读顺序。直接交付译后图片，还要擦除原字、补全背景并重新排版。两者应分开测。','Text output requires region coverage and reading order. A translated image also requires erasure, background recovery and typography. Evaluate the two outputs separately.'],
    lanes: [
      lane('读图翻译','Image to text',work('2603.23896','MMTIT-Bench','视觉感知 → 推理 → 译文','Perception → reasoning → translation'),work('2610.35416','ImgMT','检测 → OCR → 分步评测','Detection → OCR → stage evaluation')),
      lane('图内重绘','Image editing',work('2507.15085','OCRGenBench','文字编辑 → 图到图评测','Text editing → image evaluation'),work('2603.10495','IMTBench','译文与背景 → 联合评测','Text and background → joint evaluation'),work('2611.04303','FlowTranslator','流模型编辑 → 原位替换','Flow editing → in-place replacement'))
    ],
    issues: [
      ['小字漏检','倾斜招牌、反光和细小脚注可能在识别前就丢失。','Missed text','Glare, tilted signs and footnotes can defeat detection.'],
      ['阅读顺序','多栏和表格一旦串行，局部译对也会发生错配。','Reading order','Columns and table cells can be paired incorrectly.'],
      ['图文消歧','相同词语在菜单与交通标识上可能指不同事物。','Visual grounding','Menus and road signs can assign different meanings to a word.'],
      ['译文膨胀','目标文字变长或方向反转时，原区域可能放不下。','Text expansion','Longer or right-to-left translations may no longer fit.'],
      ['背景保真','去除原字可能损伤纹理、图标和不该修改的数字。','Preservation','Erasure can damage texture, icons and protected numbers.']
    ],
    board: board('MMTIT-Bench · other → ZH','2603.23896',3,2,'COMET ↑',
      ['其他语言译为中文，按论文原始量表展示。只衡量译文，不衡量重绘效果。','Translation into Chinese on the original reported scale. This measures text quality only, excluding image reconstruction.'],
      [['Qwen2.5-VL 7B + CPR-Trans','81.04'],['Gemini 2.5 Flash','80.06'],['Qwen3-VL-Thinking','78.81'],['Seed1.6-Thinking','78.77'],['dots.vlm1','78.45']])
  }
};
