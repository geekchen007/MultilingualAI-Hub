const layers = [
  [
    ['双向音频与可选视频', 'Bidirectional audio and optional video'],
    ['持续接收麦克风数据，按同一时间轴对齐输入、输出、字幕和可选视频帧。给耳机、外放、远场麦克风分别记录回声与重叠语音的表现。',
      'Keep the microphone stream open and align input, output, captions and optional video frames to one clock. Measure echo and overlapping speech separately for headphones, speakers and far-field microphones.'],
  ],
  [
    ['话权与打断', 'Turn ownership and interruptions'],
    ['区分应和、插话、纠正、暂停和结束。真正插话优先停播；误打断后可从已播位置恢复。保留按键或手动选择发言方作为兜底。',
      'Distinguish backchannels, interruptions, corrections, pauses and endings. Stop playback on a real interruption, resume from the playback position after a false interruption, and offer manual speaker selection as a fallback.'],
  ],
  [
    ['翻译、字幕与播报', 'Translation, captions and playback'],
    ['用流式 ASR → 增量翻译 → 流式 TTS 做可独立排查的基线，再与原生语音模型同条件比较。把可改写的字幕尾部、已确认译文和已播放语音分别记录，避免重播已交付的片段。',
      'Build a debuggable streaming ASR → incremental translation → streaming TTS baseline and compare it against a native audio model under the same conditions. Track the revisable caption tail, committed translation and played audio separately to avoid repeating delivered fragments.'],
  ],
  [
    ['后台任务与结果交付', 'Background work and result delivery'],
    ['音频会话独立于工具执行。区分任务已完成、结果已入播报队列、用户已听到；用户纠正或取消后，撤销尚未播放的旧结果。',
      'Keep the audio session independent of background tools. Distinguish completion, the queued announcement and delivery to the listener. Discard outdated results that have not yet played after a correction or cancellation.'],
  ],
];

const references = [
  ['Moshi', 'https://github.com/kyutai-labs/moshi',
    ['语音原生双工', 'Native speech duplex'],
    ['并行建模用户与系统语音流，适合研究重叠与打断。模型和语言覆盖要按所用权重核对。',
      'Models user and system audio streams in parallel. Useful for overlap and interruption, with language coverage tied to the checkpoint.']],
  ['MiniCPM-o 4.5', 'https://arxiv.org/abs/2604.27393',
    ['音视频同步与主动交互', 'Audio and video sync and initiative'],
    ['Omni-Flow 将听、看、说对齐到共享时间轴。可用官方演示观察对话和主动提醒，再独立验证会话边界。',
      'Omni-Flow aligns listening, vision and speech to a shared time axis. Use the official demo to inspect interaction and verify session boundaries separately.']],
  ['SimulStreaming', 'https://github.com/ufal/SimulStreaming',
    ['流式转写与翻译基线', 'Streaming transcription and translation baseline'],
    ['适合构建可分析的文本输出基线；加入 TTS 与播放调度后，才能验收用户听到的端到端译音。',
      'A useful baseline for inspecting streaming text output. End-to-end audible translation also requires TTS and playback scheduling.']],
  ['Realtime-Venus', 'https://github.com/inclusionAI/Realtime-Venus',
    ['后台任务与实时对话', 'Background tools and live dialogue'],
    ['其公开运行框架可参考任务执行与播报的分离。实际应用可单测已完成但未播出、取消后过时结果等状态。',
      'Its public harness is a reference for separating task execution from announcement. Test results that finish before playback and stale results after cancellation.']],
  ['AmphionLive', 'https://github.com/AmphionTeam/AmphionLive',
    ['可拆解的全双工开源栈', 'Open full-duplex stack'],
    ['项目公开模型、数据与交互框架，适合用同一批脚本检查边说边纠正和工具调用。演示只作为选型参考。',
      'The project publishes models, data and its harness. Replay the same scripts to study corrections and tool use during speech. Treat demos as selection evidence.']],
];

const checks = [
  [['话权', 'Turn ownership'], ['应和 vs. 真插话，安静 vs. 持续背景声', 'Backchannel vs. real interruption, quiet vs. sustained background audio'],
    ['误打断率、插话到停止可听输出的时延、误打断后的恢复率。', 'False interruption rate, time from barge-in to audible stop and recovery rate after false interruption.']],
  [['时延', 'Latency'], ['短句、快速连续说话、网络抖动', 'Short utterances, rapid continuous speech and network jitter'],
    ['分别记录说话到字幕确认、模型首音频、终端实际开始播放，按语向报告 P50/P95。', 'Log speech-to-committed-caption, first model audio and first client playback separately. Report P50/P95 by language direction.']],
  [['多语言', 'Multilingual behavior'], ['中英、英西等语向；句内混语、专名、数字与多人重叠', 'Language directions such as Chinese–English and English–Spanish, with code-switching, names, numbers and overlap'],
    ['按语向报告忠实度、漏译、重复、关键实体错误和说话人混淆。覆盖单独声明，双通道不等同多说话人标注。', 'Report fidelity, omissions, repetitions, entity errors and speaker confusion by direction. Document coverage explicitly; two audio streams do not establish multi-speaker labels.']],
  [['暂停与交付', 'Pause and delivery'], ['暂停后恢复、用户中途纠正、工具执行期间取消', 'Resume after pause, mid-turn correction and cancellation during tool execution'],
    ['检查已播片段不重复、暂停期间的语段按策略处理、旧任务结果不会在恢复后误播。', 'Check for duplicate playback, correct handling of speech during pauses and no stale results announced after resuming.']],
];

export function renderOmniSystem(lang) {
  const text = (zh, en) => lang ? en : zh;
  const sourceLink = (name, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
  return `<article class="omni-system">
    <h3>${text('多语言全双工 OMNI：从同传原型到实时助手', 'Multilingual full-duplex OMNI: from simultaneous interpretation to a live assistant')}</h3>
    <p class="review-copy">${text('先在少量语向上跑通听译、暂停与纠正，再用同一套会话重放验证原生双工的收益。下文将公开项目的能力与建议的系统设计、验收口径分开。', 'Validate translation, pausing and correction on a few language pairs first. Then replay the same conversations to measure gains from native duplex. The system design and acceptance criteria below are proposals.')}</p>
    <h4>${text('系统怎么拆', 'System components')}</h4>
    <div class="omni-system-layers">${layers.map(([title, detail]) => `<section><h5>${title[lang]}</h5><p>${detail[lang]}</p></section>`).join('')}</div>
    <h4>${text('公开实现与适用范围', 'Public implementations and scope')}</h4>
    <div class="omni-system-table" tabindex="0" role="region" aria-label="${text('公开实现对照表', 'Public implementation comparison')}">
      <table>
        <thead><tr><th scope="col">${text('项目', 'Project')}</th><th scope="col">${text('关注点', 'Focus')}</th><th scope="col">${text('怎么用来比较', 'How to use it')}</th></tr></thead>
        <tbody>${references.map(([name, url, focus, detail]) => `<tr><th scope="row">${sourceLink(name, url)}</th><td>${focus[lang]}</td><td>${detail[lang]}</td></tr>`).join('')}</tbody>
      </table>
    </div>
    <h4>${text('建议如何验收', 'Suggested acceptance checks')}</h4>
    <dl class="omni-system-checks">${checks.map(([name, cases, metrics]) => `<dt>${name[lang]}</dt><dd><strong>${cases[lang]}</strong><p>${metrics[lang]}</p></dd>`).join('')}</dl>
    <p class="review-copy">${text('这些是建议的验收项，尚无本站实测结果。公开评测可从重叠语音对话、多人多语数据以及分阶段会话追踪三类资料起步。', 'These are proposed checks. This site has not measured the results. Start with overlap benchmarks, multilingual multi-party recordings and staged session traces.')}</p>
    <div class="omni-system-links">
      ${sourceLink('Full-Duplex-Bench v1.5', 'https://arxiv.org/abs/2507.23159')}
      ${sourceLink('Basis Conversations 1500', 'https://huggingface.co/datasets/basis-ai/basis-conversations-1500')}
      ${sourceLink(text('LiveKit 会话追踪', 'LiveKit session traces'), 'https://docs.livekit.io/reference/agents/session-traces/')}
      ${sourceLink(text('LiveKit 话轮文档', 'LiveKit turn handling'), 'https://docs.livekit.io/agents/logic/turns/')}
    </div>
  </article>`;
}
