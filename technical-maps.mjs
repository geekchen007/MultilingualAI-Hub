export const technicalMaps = {
  llm: {
    title: ['多语言 LLM 技术地图', 'Multilingual LLM technology map'],
    summary: [
      '追踪大模型如何分配不同语言的训练资源，以及低资源语种、方言和本地文化知识能否从通用基座中受益。',
      'Track how language models allocate training resources across languages and serve low-resource languages, dialects and regional knowledge.'
    ],
    stages: [
      { label: ['语料', 'DATA'], nodes: [['语种覆盖', 'Language coverage'], ['语料去重', 'Corpus deduplication'], ['语种配比', 'Language mixture'], ['本地语料来源', 'Local data sources']] },
      { label: ['预训练', 'PRETRAIN'], nodes: [['共享词表', 'Shared vocabulary'], ['语言采样', 'Language sampling'], ['跨语迁移', 'Cross-lingual transfer'], ['模型容量', 'Model capacity']] },
      { label: ['后训练', 'POST-TRAIN'], nodes: [['多语指令微调', 'Multilingual instruction tuning'], ['低资源适配', 'Low-resource adaptation'], ['多语偏好优化', 'Multilingual preference tuning'], ['语码切换', 'Code-switching']] },
      { label: ['评测', 'EVALUATE'], nodes: [['分语种结果', 'Per-language results'], ['区域文化知识', 'Regional knowledge'], ['分词效率', 'Tokenization efficiency'], ['跨语安全一致性', 'Cross-language safety']] }
    ],
    checks: [
      ['分别核对语料覆盖、模型宣称支持的语言以及实际参加评测的语言。', 'Check corpus coverage, claimed language support and evaluated languages separately.'],
      ['按语言和任务拆看结果，重点观察低资源语言及非拉丁文字。', 'Break results down by language and task, especially for low-resource languages and non-Latin scripts.'],
      ['比较部署成本时，把词表在目标语言上的分词长度计入推理预算。', 'Account for tokenization length in the target languages when comparing deployment costs.']
    ]
  },
  asr: {
    title: ['多语言 ASR 技术地图', 'Multilingual ASR technology map'],
    summary: [
      '把连续语音转换为可定位、可校正、可检索的文字。核心难点是跨语言共享表征、语码切换与低资源稳定性。',
      'Turn continuous speech into locatable, correctable, searchable text across languages, accents, and code-switching.'
    ],
    stages: [
      {
        label: ['输入', 'INPUT'],
        nodes: [['多语种语音', 'Multilingual speech'], ['方言与口音', 'Dialects and accents'], ['语码切换', 'Code-switching'], ['噪声与远场', 'Noise and far-field']]
      },
      {
        label: ['建模', 'MODEL'],
        nodes: [['音频前端', 'Audio frontend'], ['声学编码器', 'Acoustic encoder'], ['CTC / Attention', 'CTC / attention'], ['多语共享表征', 'Shared representation']]
      },
      {
        label: ['识别', 'DECODE'],
        nodes: [['语言识别', 'Language ID'], ['序列解码', 'Sequence decoding'], ['时间戳对齐', 'Timestamp alignment'], ['标点与 ITN', 'Punctuation and ITN']]
      },
      {
        label: ['验证', 'EVALUATE'],
        nodes: [['WER / CER', 'WER / CER'], ['语码切换误差', 'Code-switch error'], ['延迟 / RTF', 'Latency / RTF'], ['低资源鲁棒性', 'Low-resource robustness']]
      }
    ],
    checks: [
      ['先区分语音识别与说话人分离，两者可串联但评价指标不同。', 'Separate recognition from diarization; they can be combined but are evaluated differently.'],
      ['共享多语表征能减少数据孤岛，低资源语种仍需独立验证。', 'Shared multilingual representations reduce silos, but low-resource languages still need independent validation.'],
      ['生产选型要同时看准确率、时间戳、流式延迟和术语纠错。', 'Production selection depends on accuracy, timestamps, streaming latency, and terminology correction.']
    ]
  },
  tts: {
    title: ['多语言 TTS 技术地图', 'Multilingual TTS technology map'],
    summary: [
      '把文字转为自然、可控、可扩展的多语言语音。真正拉开差距的不只是声码器，而是文本理解、韵律和音色控制。',
      'Turn text into natural, controllable multilingual speech. Differentiation comes from text understanding, prosody, and voice control, not only the vocoder.'
    ],
    stages: [
      {
        label: ['输入', 'INPUT'],
        nodes: [['文本 / 音素', 'Text / phonemes'], ['说话人与风格', 'Speaker and style'], ['语言 / 方言', 'Language / dialect'], ['情感与韵律', 'Emotion and prosody']]
      },
      {
        label: ['建模', 'MODEL'],
        nodes: [['文本前端', 'Text frontend'], ['声学模型', 'Acoustic model'], ['声码器', 'Vocoder'], ['流匹配 / 扩散', 'Flow matching / diffusion']]
      },
      {
        label: ['合成', 'SYNTHESIZE'],
        nodes: [['时长与音高', 'Duration and pitch'], ['音色克隆', 'Voice cloning'], ['跨语种韵律', 'Cross-lingual prosody'], ['流式合成', 'Streaming synthesis']]
      },
      {
        label: ['验证', 'EVALUATE'],
        nodes: [['MOS / CMOS', 'MOS / CMOS'], ['可懂度', 'Intelligibility'], ['音色相似度', 'Speaker similarity'], ['实时率与稳定性', 'RTF and stability']]
      }
    ],
    checks: [
      ['自然度、音色相似度和可懂度应分别评估，避免只看单一 MOS。', 'Assess naturalness, speaker similarity, and intelligibility separately instead of relying on one MOS score.'],
      ['零样本克隆需要同时验证跨语种发音、稳定性与授权边界。', 'Zero-shot cloning needs cross-lingual pronunciation, stability, and consent checks.'],
      ['实时合成关注首包延迟、长文本稳定性和异常文本恢复。', 'Streaming synthesis depends on first-packet latency, long-form stability, and recovery from abnormal text.']
    ]
  },
  omni: {
    title: ['全双工 OMNI 技术地图', 'Full-duplex OMNI technology map'],
    summary: [
      '让模型边听边说，并持续处理语音、文本与视觉事件。难点从单轮生成转向时间同步、状态记忆与打断决策。',
      'Let a model listen and speak at once while tracking speech, text, and visual events. The hard problem is timing, state, and interruption handling.'
    ],
    stages: [
      {
        label: ['输入', 'INPUT'],
        nodes: [['流式音频', 'Streaming audio'], ['视频 / 视觉', 'Video / vision'], ['文本上下文', 'Text context'], ['双向用户事件', 'Bidirectional events']]
      },
      {
        label: ['建模', 'MODEL'],
        nodes: [['共享骨干', 'Shared backbone'], ['音频 Token', 'Audio tokens'], ['视觉编码', 'Vision encoding'], ['状态与记忆', 'State and memory']]
      },
      {
        label: ['交互', 'INTERACT'],
        nodes: [['轮流检测', 'Turn detection'], ['打断处理', 'Interruption handling'], ['工具调用', 'Tool use'], ['流式语音生成', 'Streaming speech output']]
      },
      {
        label: ['验证', 'EVALUATE'],
        nodes: [['首响延迟', 'Response latency'], ['打断恢复', 'Interruption recovery'], ['全双工基准', 'Full-duplex benchmarks'], ['长时稳定性', 'Long-session stability']]
      }
    ],
    checks: [
      ['全双工不是把 ASR、LLM、TTS 简单串联，而是共享时间轴上的联合决策。', 'Full duplex is not a simple ASR–LLM–TTS chain; it is joint decision-making on a shared timeline.'],
      ['轮流检测与打断恢复通常比离线识别准确率更影响真实体验。', 'Turn detection and interruption recovery often shape user experience more than offline accuracy.'],
      ['端到端延迟应拆分为感知、决策和首包输出，避免只报平均耗时。', 'Break end-to-end latency into perception, decision, and first-packet output instead of reporting an average.']
    ]
  },
  speech: {
    title: ['live translate 技术地图', 'live translate technology map'],
    summary: [
      '跨越源语语音到目标语文本或语音。核心选择是级联还是端到端，以及如何在延迟、准确率和自然度之间取舍。',
      'Translate source speech into target text or speech. The central choice is cascaded versus end-to-end, balanced against latency, accuracy, and naturalness.'
    ],
    stages: [
      {
        label: ['输入', 'INPUT'],
        nodes: [['源语语音', 'Source speech'], ['噪声与口音', 'Noise and accents'], ['领域术语', 'Domain terms'], ['流式片段', 'Streaming segments']]
      },
      {
        label: ['建模', 'MODEL'],
        nodes: [['级联 ASR → MT', 'Cascaded ASR → MT'], ['端到端语音翻译', 'End-to-end speech translation'], ['共享语音编码器', 'Shared speech encoder'], ['同传策略', 'Simultaneous strategy']]
      },
      {
        label: ['生成', 'GENERATE'],
        nodes: [['目标语文本', 'Target text'], ['目标语语音', 'Target speech'], ['双语字幕', 'Bilingual subtitles'], ['流式同传', 'Streaming interpretation']]
      },
      {
        label: ['验证', 'EVALUATE'],
        nodes: [['BLEU / COMET', 'BLEU / COMET'], ['ASR-BLEU', 'ASR-BLEU'], ['延迟与改写率', 'Latency and rewrite rate'], ['语音自然度', 'Speech naturalness']]
      }
    ],
    checks: [
      ['级联方案可解释、易替换；端到端减少误差传播但训练和诊断更难。', 'Cascades are modular and explainable; end-to-end models reduce propagation but are harder to train and diagnose.'],
      ['同传不能只追求句子翻译质量，还要控制等待、回退和改写。', 'Simultaneous translation must control waiting, rollback, and rewriting as well as sentence quality.'],
      ['术语、数字和时间表达应采用独立检查，不藏在总体分数里。', 'Inspect terminology, numbers, and time expressions separately instead of hiding them in aggregate scores.']
    ]
  },
  text: {
    title: ['文本翻译技术地图', 'Text translation technology map'],
    summary: [
      '在句子与文档层面保持语义、术语、结构和风格。评价重点从流畅句子转向上下文一致性与可验证质量。',
      'Preserve meaning, terminology, structure, and style across sentences and documents. Evaluation shifts from fluent sentences to context and verifiable quality.'
    ],
    stages: [
      {
        label: ['输入', 'INPUT'],
        nodes: [['文本语种', 'Source language'], ['领域术语', 'Domain terminology'], ['文档结构', 'Document structure'], ['上下文长度', 'Context length']]
      },
      {
        label: ['建模', 'MODEL'],
        nodes: [['分词 / 子词', 'Tokenization'], ['编码器–解码器', 'Encoder–decoder'], ['多语大模型', 'Multilingual LLM'], ['参数高效微调', 'Parameter-efficient tuning']]
      },
      {
        label: ['控制', 'CONTROL'],
        nodes: [['术语约束', 'Terminology constraints'], ['文档级上下文', 'Document context'], ['译后编辑', 'Post-editing'], ['质量估计', 'Quality estimation']]
      },
      {
        label: ['验证', 'EVALUATE'],
        nodes: [['BLEU / ChrF', 'BLEU / ChrF'], ['COMET', 'COMET'], ['术语命中率', 'Terminology recall'], ['人评与领域一致性', 'Human and domain review']]
      }
    ],
    checks: [
      ['句子级指标不应替代文档级检查，指代、术语和文体需要跨段验证。', 'Sentence metrics do not replace document review; references, terminology, and style must be checked across segments.'],
      ['自动指标用于回归和筛选，高风险文本仍需领域母语者复核。', 'Automatic metrics support regression and triage; high-risk text still needs expert review.'],
      ['模型规模、上下文、术语表与译后编辑成本应放在同一张选型表中。', 'Evaluate model size, context, glossaries, and post-editing cost together.']
    ]
  },
  image: {
    title: ['图像翻译技术地图', 'Image translation technology map'],
    summary: [
      '理解图像或文档中的文字、版面和阅读顺序，再完成翻译与视觉重建。它与图像风格迁移和普通生成任务是不同问题。',
      'Understand text, layout, and reading order in images or documents, then translate and reconstruct them. This differs from style transfer and generic generation.'
    ],
    stages: [
      {
        label: ['输入', 'INPUT'],
        nodes: [['图片 / 扫描件', 'Image / scan'], ['文档版面', 'Document layout'], ['手写 / 印刷', 'Handwriting / print'], ['小字与低清', 'Small or low-res text']]
      },
      {
        label: ['理解', 'UNDERSTAND'],
        nodes: [['文本检测', 'Text detection'], ['OCR', 'OCR'], ['区域与语种', 'Region and language'], ['版面结构', 'Layout structure']]
      },
      {
        label: ['翻译与重建', 'TRANSLATE + RENDER'],
        nodes: [['上下文翻译', 'Contextual translation'], ['术语约束', 'Terminology constraints'], ['背景修复', 'Background reconstruction'], ['字体与排版', 'Font and typesetting']]
      },
      {
        label: ['验收', 'VERIFY'],
        nodes: [['漏译 / 错译', 'Omission / mistranslation'], ['溢出与错位', 'Overflow and alignment'], ['可读性', 'Readability'], ['像素级复核', 'Pixel-level review']]
      }
    ],
    checks: [
      ['先确认任务是否需要保留原图结构；普通图像生成或风格迁移不等于图像翻译。', 'First decide whether source layout must be preserved; generic generation or style transfer is not image translation.'],
      ['阅读顺序、遮挡、表格和公式错误往往比 OCR 字面准确率更致命。', 'Reading order, occlusion, tables, and formulas often matter more than raw OCR accuracy.'],
      ['自动指标只能初筛，最终要逐区域检查漏译、错位、字体和背景。', 'Use automated metrics for triage, then inspect omissions, alignment, fonts, and background by region.']
    ]
  },
  edit: {
    title: ['多语言图像编辑技术地图', 'Multilingual image editing technology map'],
    summary: [
      '同一条换字指令有两种语言要核对：用户下指令的语言，以及最终写入图像的文字。先标出要改和要保留的区域，再选择编辑方法。',
      'The instruction language and the script rendered in the image may differ. Mark what should change and what must stay before selecting a method.'
    ],
    stages: [
      {label:['编辑任务','TASK'],nodes:[['招牌换字','Replace sign text'],['局部修图','Retouch a region'],['海报改版','Revise a poster'],['多轮修改','Edit over several turns']]},
      {label:['控制条件','CONDITION'],nodes:[['目标字形与文字框','Target glyphs and boxes'],['区域蒙版与原图','Mask and source image'],['图层顺序与透明度','Layer order and opacity'],['参考图与历史指令','References and edit history']]},
      {label:['编辑机制','METHOD'],nodes:[['字形引导生成','Glyph-conditioned generation'],['复用未编辑区特征','Reuse protected features'],['分层后替换并合成','Decompose, replace, compose'],['检索跨轮视觉记忆','Retrieve visual memory']]},
      {label:['独立验证','VERIFY'],nodes:[['拼写、变音符与方向','Spelling, marks and direction'],['目标完成与背景保真','Task success and preservation'],['遮挡关系与版面','Occlusion and layout'],['身份与历史约束','Identity and prior constraints']]}
    ],
    routes: ['2603.11593','2502.17363','2512.15603','2612.14437'],
    checks: [
      ['同一张底图，固定指令语义，只更换目标文字。按语种复核拼写、字形和书写方向。','Hold the image and intent fixed. Vary the target language and check spelling, glyphs and reading direction.'],
      ['同时记录指令成功率和蒙版外差异，防止几乎没改图的系统仅凭保真度胜出。','Report task success and change outside the mask together so unchanged outputs cannot win on preservation alone.'],
      ['多轮测试保留原图与每次修改，逐轮复查人物身份、未改文字和已完成的要求。','Save the original and each revision. Recheck identity, protected text and earlier requests after every turn.']
    ]
  }
};

export function getTechnicalMap(id) {
  return technicalMaps[id] || null;
}
