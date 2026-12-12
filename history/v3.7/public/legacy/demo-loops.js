/* Fixed authored presets. 96 ticks per quarter. BPM counts beatTicks,
 * including dotted quarters for 12/8. No runtime rhythm generation. */
DM.grooves = (() => {
const data = {
  "PPQ": 96,
  "STYLES": [
    {
      "id": "pop",
      "name": "流行"
    },
    {
      "id": "rock",
      "name": "摇滚"
    },
    {
      "id": "blues",
      "name": "布鲁斯"
    },
    {
      "id": "rnb",
      "name": "R&B"
    },
    {
      "id": "reggae",
      "name": "雷鬼"
    },
    {
      "id": "hiphop",
      "name": "嘻哈"
    },
    {
      "id": "classical",
      "name": "古典"
    },
    {
      "id": "funk",
      "name": "放克"
    },
    {
      "id": "jazz",
      "name": "爵士"
    },
    {
      "id": "bossa",
      "name": "波萨诺瓦"
    }
  ],
  "REFERENCES": {
    "textbook": {
      "title": "Learn & Master Drums Lesson Book",
      "url": "https://www.learnandmaster.com/drums/resources/lmd_lessonbook_lowres.pdf",
      "verified": "2026-11-17，已读取教材目录及正文；节奏通用结构参考，不复制完整谱例或音频"
    },
    "reggae": {
      "title": "MusicRadar: How to program a typical one drop reggae beat and add fills",
      "url": "https://www.musicradar.com/how-to/how-to-program-a-typical-one-drop-reggae-beat-and-add-fills",
      "verified": "2026-11-17，已读取 One Drop / Rockers / Steppers 定义"
    },
    "swing": {
      "title": "Larnell Lewis Drumeo Lesson",
      "url": "https://www.drumlessons.com/drum-lessons/live-lessons-archive/larnell-lewis-drumeo-lesson/",
      "verified": "2026-11-17，已读取 R&B、funk、hip-hop 摇摆及力度教学说明"
    },
    "hiphop": {
      "title": "Carson Gant: Exploring Hip-Hop Grooves",
      "url": "https://www.drumeo.com/beat/hip-hop-drum-beats/",
      "verified": "2026-11-17，已读取节奏及时值控制教学说明；未转写歌曲谱例"
    }
  },
  "PATTERNS": [
    {
      "id": "pop-soft",
      "styleId": "pop",
      "name": "轻轻入拍",
      "description": "疏朗底鼓与边击，适合轻声跟唱。",
      "bpm": 82,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 92
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 96,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 92
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 288,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 92
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 480,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 92
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 672,
          "slot": "rim",
          "velocity": 72
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 2 / 7",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "pop-standard",
      "styleId": "pop",
      "name": "明亮直拍",
      "description": "均匀踩镲托住二、四拍，清楚又好跟。",
      "bpm": 104,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 105
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 105
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 240,
          "slot": "kick",
          "velocity": 105
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 105
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 105
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 43
        },
        {
          "tick": 624,
          "slot": "kick",
          "velocity": 105
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 43
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 2 / 7",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "pop-drive",
      "styleId": "pop",
      "name": "向前一步",
      "description": "四拍底鼓和开镲，让副歌更有推进感。",
      "bpm": 118,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 96,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 288,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 336,
          "slot": "hihat_open",
          "velocity": 64
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 480,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 672,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 720,
          "slot": "hihat_open",
          "velocity": 64
        },
        {
          "tick": 768,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 768,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 816,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 864,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 864,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 864,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 912,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 960,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 960,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 1008,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1056,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1056,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 1056,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 1104,
          "slot": "hihat_open",
          "velocity": 64
        },
        {
          "tick": 1152,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1152,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 1200,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1248,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1248,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 1248,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 1296,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1344,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1344,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 1392,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1440,
          "slot": "hihat_closed",
          "velocity": 58
        },
        {
          "tick": 1440,
          "slot": "kick",
          "velocity": 100
        },
        {
          "tick": 1440,
          "slot": "snare",
          "velocity": 96
        },
        {
          "tick": 1464,
          "slot": "snare",
          "velocity": 42
        },
        {
          "tick": 1488,
          "slot": "hihat_open",
          "velocity": 64
        },
        {
          "tick": 1512,
          "slot": "snare",
          "velocity": 58
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 2 / 7",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "rock-straight",
      "styleId": "rock",
      "name": "基础直拍",
      "description": "底鼓落在一、三拍，军鼓稳稳回应。",
      "bpm": 112,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 114
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 112
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 114
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 112
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 114
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 112
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 114
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 56
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 83
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 112
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 56
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 2 / 7",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "rock-heavy",
      "styleId": "rock",
      "name": "半拍重型",
      "description": "第三拍的重军鼓，拉出宽阔的重量感。",
      "bpm": 86,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 0,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 48,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 96,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 168,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 192,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 192,
          "slot": "snare",
          "velocity": 120
        },
        {
          "tick": 240,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 288,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 384,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 432,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 480,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 552,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 576,
          "slot": "ride",
          "velocity": 82
        },
        {
          "tick": 576,
          "slot": "snare",
          "velocity": 120
        },
        {
          "tick": 624,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 672,
          "slot": "ride",
          "velocity": 82
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 7 / 18",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "rock-drive",
      "styleId": "rock",
      "name": "密集推进",
      "description": "十六分踩镲与句尾通鼓，推动四小节前进。",
      "bpm": 130,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 24,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 72,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 72,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 120,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 168,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 216,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 264,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 264,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 312,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 360,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 408,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 456,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 456,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 504,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 552,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 600,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 648,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 648,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 696,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 744,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 768,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 768,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 792,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 816,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 840,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 840,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 864,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 864,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 888,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 912,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 936,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 960,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 960,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 984,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1008,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1032,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1032,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 1056,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 1056,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 1080,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1104,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1128,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1152,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 1152,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 1176,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1200,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1224,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1224,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 1248,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 1248,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 1272,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1296,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1320,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1344,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 1344,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 1368,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1392,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1392,
          "slot": "tom_high",
          "velocity": 83
        },
        {
          "tick": 1416,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1416,
          "slot": "kick",
          "velocity": 112
        },
        {
          "tick": 1440,
          "slot": "hihat_closed",
          "velocity": 68
        },
        {
          "tick": 1440,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 1440,
          "slot": "tom_mid",
          "velocity": 90
        },
        {
          "tick": 1464,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1488,
          "slot": "hihat_closed",
          "velocity": 40
        },
        {
          "tick": 1488,
          "slot": "tom_low",
          "velocity": 99
        },
        {
          "tick": 1512,
          "slot": "hihat_closed",
          "velocity": 40
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 2 / 7",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "blues-slow",
      "styleId": "blues",
      "name": "慢摇 Shuffle",
      "description": "长短交替的踩镲，留出舒缓的摇晃空间。",
      "bpm": 66,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "八分 Shuffle · 固定 2:1",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 95
        },
        {
          "tick": 64,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 88
        },
        {
          "tick": 160,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 95
        },
        {
          "tick": 256,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 88
        },
        {
          "tick": 352,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 95
        },
        {
          "tick": 448,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 88
        },
        {
          "tick": 544,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 95
        },
        {
          "tick": 640,
          "slot": "hihat_closed",
          "velocity": 44
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 65
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 88
        },
        {
          "tick": 736,
          "slot": "hihat_closed",
          "velocity": 44
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 6",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "blues-medium",
      "styleId": "blues",
      "name": "中速 Shuffle",
      "description": "四拍底鼓、摇摆叮叮镲，律动更饱满。",
      "bpm": 102,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "八分 Shuffle · 固定 2:1",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 0,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 64,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 96,
          "slot": "hihat_pedal",
          "velocity": 57
        },
        {
          "tick": 96,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 96,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 103
        },
        {
          "tick": 160,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 192,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 256,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 288,
          "slot": "hihat_pedal",
          "velocity": 57
        },
        {
          "tick": 288,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 288,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 103
        },
        {
          "tick": 352,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 384,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 448,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 480,
          "slot": "hihat_pedal",
          "velocity": 57
        },
        {
          "tick": 480,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 480,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 103
        },
        {
          "tick": 544,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 576,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 640,
          "slot": "ride",
          "velocity": 49
        },
        {
          "tick": 672,
          "slot": "hihat_pedal",
          "velocity": 57
        },
        {
          "tick": 672,
          "slot": "kick",
          "velocity": 85
        },
        {
          "tick": 672,
          "slot": "ride",
          "velocity": 76
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 103
        },
        {
          "tick": 736,
          "slot": "ride",
          "velocity": 49
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 6",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "blues-twelve",
      "styleId": "blues",
      "name": "十二拍慢蓝调",
      "description": "每拍分成三个小步，带出滚动的三连音感。",
      "bpm": 56,
      "meter": [
        12,
        8
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 144,
      "barTicks": 576,
      "lengthTicks": 1152,
      "subdivision": "每主拍三个八分音符",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 99
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 144,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 288,
          "slot": "kick",
          "velocity": 99
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 432,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 99
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 720,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 768,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 816,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 864,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 864,
          "slot": "kick",
          "velocity": 99
        },
        {
          "tick": 912,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 960,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 1008,
          "slot": "hihat_closed",
          "velocity": 67
        },
        {
          "tick": 1008,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 1056,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 1104,
          "slot": "hihat_closed",
          "velocity": 39
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 6: 12/8 Blues Beats",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "rnb-space",
      "styleId": "rnb",
      "name": "留白慢律",
      "description": "稀疏底鼓和轻边击，给人声留出空间。",
      "bpm": 72,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 96,
          "slot": "rim",
          "velocity": 80
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 264,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 288,
          "slot": "rim",
          "velocity": 80
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 480,
          "slot": "rim",
          "velocity": 80
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 648,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 672,
          "slot": "rim",
          "velocity": 80
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 48
        }
      ],
      "source": {
        "references": [
          "textbook",
          "swing"
        ],
        "section": "Session 18",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "rnb-sync",
      "styleId": "rnb",
      "name": "柔韧切分",
      "description": "错开的底鼓与轻军鼓，轻巧地推拉节奏。",
      "bpm": 90,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 24,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 72,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 72,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 95
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 168,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 240,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 264,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 264,
          "slot": "snare",
          "velocity": 35
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 95
        },
        {
          "tick": 312,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 312,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 408,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 456,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 456,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 95
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 552,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 624,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 648,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 648,
          "slot": "snare",
          "velocity": 35
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 60
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 95
        },
        {
          "tick": 696,
          "slot": "hihat_closed",
          "velocity": 37
        },
        {
          "tick": 696,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 37
        }
      ],
      "source": {
        "references": [
          "textbook",
          "swing"
        ],
        "section": "Session 18",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "rnb-swing",
      "styleId": "rnb",
      "name": "摇摆夜色",
      "description": "固定的十六分长短拍，柔和而有弹性。",
      "bpm": 84,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "十六分 Swing · 固定 2:1",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 32,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 80,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 128,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 144,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 176,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 224,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 264,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 272,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 320,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 336,
          "slot": "snare",
          "velocity": 34
        },
        {
          "tick": 368,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 416,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 464,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 512,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 528,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 560,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 608,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 648,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 656,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 97
        },
        {
          "tick": 704,
          "slot": "hihat_closed",
          "velocity": 36
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 720,
          "slot": "snare",
          "velocity": 34
        },
        {
          "tick": 752,
          "slot": "hihat_closed",
          "velocity": 36
        }
      ],
      "source": {
        "references": [
          "textbook",
          "swing"
        ],
        "section": "Session 18",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "reggae-one-drop",
      "styleId": "reggae",
      "name": "One Drop · 空出第一拍",
      "description": "一拍留白，第三拍底鼓和边击一起落下。",
      "bpm": 74,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 192,
          "slot": "rim",
          "velocity": 100
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 576,
          "slot": "rim",
          "velocity": 100
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 73
        }
      ],
      "source": {
        "references": [
          "textbook",
          "reggae"
        ],
        "section": "Session 19 / MusicRadar 三型定义",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "reggae-rockers",
      "styleId": "reggae",
      "name": "Rockers · 稳稳落地",
      "description": "一、三拍底鼓，让重心更容易跟随。",
      "bpm": 80,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 192,
          "slot": "rim",
          "velocity": 100
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 576,
          "slot": "rim",
          "velocity": 100
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 73
        }
      ],
      "source": {
        "references": [
          "textbook",
          "reggae"
        ],
        "section": "Session 19 / MusicRadar 三型定义",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "reggae-steppers",
      "styleId": "reggae",
      "name": "Steppers · 连续前行",
      "description": "每拍底鼓持续前进，边击仍落在第三拍。",
      "bpm": 88,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 96,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 192,
          "slot": "rim",
          "velocity": 100
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 288,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 480,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 576,
          "slot": "rim",
          "velocity": 100
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 73
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 672,
          "slot": "kick",
          "velocity": 102
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 73
        }
      ],
      "source": {
        "references": [
          "textbook",
          "reggae"
        ],
        "section": "Session 19 / MusicRadar 三型定义",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "hiphop-boom",
      "styleId": "hiphop",
      "name": "Boom Bap · 稳定重拍",
      "description": "厚实底鼓和二、四拍军鼓，干净地循环。",
      "bpm": 90,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 113
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 113
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 240,
          "slot": "kick",
          "velocity": 113
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 113
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 113
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 624,
          "slot": "kick",
          "velocity": 113
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 53
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 53
        }
      ],
      "source": {
        "references": [
          "textbook",
          "hiphop"
        ],
        "section": "Session 18",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "hiphop-sync",
      "styleId": "hiphop",
      "name": "错落切分",
      "description": "底鼓跳过预期位置，踩镲偶尔留白。",
      "bpm": 94,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 72,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 144,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 168,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 264,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 336,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 360,
          "slot": "snare",
          "velocity": 36
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 456,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 528,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 552,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 648,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 720,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 744,
          "slot": "snare",
          "velocity": 36
        },
        {
          "tick": 768,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 768,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 816,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 840,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 864,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 864,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 912,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 936,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 960,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1008,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1032,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1056,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1056,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 1104,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1104,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1128,
          "slot": "snare",
          "velocity": 36
        },
        {
          "tick": 1152,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1152,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1200,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1224,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1248,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1248,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 1296,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1320,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1344,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1392,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1416,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1440,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1440,
          "slot": "snare",
          "velocity": 110
        },
        {
          "tick": 1488,
          "slot": "hihat_closed",
          "velocity": 57
        },
        {
          "tick": 1488,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 1512,
          "slot": "snare",
          "velocity": 36
        }
      ],
      "source": {
        "references": [
          "textbook",
          "hiphop"
        ],
        "section": "Session 18",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "hiphop-half",
      "styleId": "hiphop",
      "name": "半拍低行",
      "description": "稀疏重军鼓配细密踩镲，速度感放慢一半。",
      "bpm": 76,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 24,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 72,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 120,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 168,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 168,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 192,
          "slot": "snare",
          "velocity": 115
        },
        {
          "tick": 216,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 264,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 312,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 312,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 360,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 408,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 456,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 504,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 552,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 552,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 576,
          "slot": "snare",
          "velocity": 115
        },
        {
          "tick": 600,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 648,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 62
        },
        {
          "tick": 696,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 696,
          "slot": "kick",
          "velocity": 116
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 34
        },
        {
          "tick": 744,
          "slot": "hihat_closed",
          "velocity": 34
        }
      ],
      "source": {
        "references": [
          "textbook",
          "hiphop"
        ],
        "section": "Session 18: Half Time Grooves",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "classical-march",
      "styleId": "classical",
      "name": "进行曲 · 齐步",
      "description": "大鼓与军鼓交替，句尾短滚奏带出步伐。",
      "bpm": 112,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 336,
          "slot": "snare",
          "velocity": 50
        },
        {
          "tick": 360,
          "slot": "snare",
          "velocity": 58
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 720,
          "slot": "snare",
          "velocity": 50
        },
        {
          "tick": 744,
          "slot": "snare",
          "velocity": 58
        },
        {
          "tick": 768,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 864,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 960,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 1056,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 1104,
          "slot": "snare",
          "velocity": 50
        },
        {
          "tick": 1128,
          "slot": "snare",
          "velocity": 58
        },
        {
          "tick": 1152,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 1248,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 1344,
          "slot": "kick",
          "velocity": 103
        },
        {
          "tick": 1440,
          "slot": "snare",
          "velocity": 94
        },
        {
          "tick": 1464,
          "slot": "snare",
          "velocity": 48
        },
        {
          "tick": 1488,
          "slot": "snare",
          "velocity": 50
        },
        {
          "tick": 1512,
          "slot": "snare",
          "velocity": 58
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "本项目自行编写；通用进行曲重拍，未核实专项管弦谱例",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "classical-waltz",
      "styleId": "classical",
      "name": "圆舞曲 · 三步",
      "description": "低音强拍后接两次轻击，感受三拍回旋。",
      "bpm": 132,
      "meter": [
        3,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 288,
      "lengthTicks": 1152,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 98
        },
        {
          "tick": 96,
          "slot": "rim",
          "velocity": 63
        },
        {
          "tick": 192,
          "slot": "rim",
          "velocity": 58
        },
        {
          "tick": 288,
          "slot": "kick",
          "velocity": 98
        },
        {
          "tick": 384,
          "slot": "rim",
          "velocity": 63
        },
        {
          "tick": 480,
          "slot": "rim",
          "velocity": 58
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 98
        },
        {
          "tick": 672,
          "slot": "rim",
          "velocity": 63
        },
        {
          "tick": 768,
          "slot": "rim",
          "velocity": 58
        },
        {
          "tick": 864,
          "slot": "kick",
          "velocity": 98
        },
        {
          "tick": 960,
          "slot": "rim",
          "velocity": 63
        },
        {
          "tick": 1056,
          "slot": "rim",
          "velocity": 58
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 3 拍号；本项目自行编写三拍伴奏型",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "classical-orchestra",
      "styleId": "classical",
      "name": "管弦打击 · 起伏",
      "description": "低通鼓与军鼓交织，四小节末以镲轻收束。",
      "bpm": 92,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "tom_low",
          "velocity": 80
        },
        {
          "tick": 144,
          "slot": "snare",
          "velocity": 48
        },
        {
          "tick": 240,
          "slot": "tom_low",
          "velocity": 61
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 71
        },
        {
          "tick": 336,
          "slot": "tom_mid",
          "velocity": 52
        },
        {
          "tick": 384,
          "slot": "tom_low",
          "velocity": 80
        },
        {
          "tick": 528,
          "slot": "snare",
          "velocity": 48
        },
        {
          "tick": 624,
          "slot": "tom_low",
          "velocity": 61
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 71
        },
        {
          "tick": 720,
          "slot": "tom_mid",
          "velocity": 52
        },
        {
          "tick": 768,
          "slot": "tom_low",
          "velocity": 80
        },
        {
          "tick": 912,
          "slot": "snare",
          "velocity": 48
        },
        {
          "tick": 1008,
          "slot": "tom_low",
          "velocity": 61
        },
        {
          "tick": 1056,
          "slot": "snare",
          "velocity": 71
        },
        {
          "tick": 1104,
          "slot": "tom_mid",
          "velocity": 52
        },
        {
          "tick": 1152,
          "slot": "tom_low",
          "velocity": 80
        },
        {
          "tick": 1296,
          "slot": "snare",
          "velocity": 48
        },
        {
          "tick": 1392,
          "slot": "tom_low",
          "velocity": 61
        },
        {
          "tick": 1440,
          "slot": "snare",
          "velocity": 71
        },
        {
          "tick": 1488,
          "slot": "crash",
          "velocity": 62
        },
        {
          "tick": 1488,
          "slot": "tom_mid",
          "velocity": 52
        },
        {
          "tick": 1512,
          "slot": "snare",
          "velocity": 40
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "本项目自行编写；鼓组声部近似管弦打击，不含定音鼓，待专项审核",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "funk-basic",
      "styleId": "funk",
      "name": "弹性切分",
      "description": "切分底鼓贴着稳定军鼓，简洁又有弹性。",
      "bpm": 100,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 110
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 72,
          "slot": "kick",
          "velocity": 110
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 240,
          "slot": "kick",
          "velocity": 110
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 110
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 456,
          "slot": "kick",
          "velocity": 110
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 48
        },
        {
          "tick": 624,
          "slot": "kick",
          "velocity": 110
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 48
        }
      ],
      "source": {
        "references": [
          "textbook",
          "swing"
        ],
        "section": "Session 18: Funk Beats",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "funk-sixteen",
      "styleId": "funk",
      "name": "十六分律动",
      "description": "连续轻重踩镲，底鼓在缝隙中跳动。",
      "bpm": 106,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 24,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 72,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 72,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 120,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 144,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 168,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 216,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 264,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 264,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 312,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 360,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 408,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 456,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 456,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 504,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 528,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 552,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 600,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 648,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 648,
          "slot": "kick",
          "velocity": 111
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 76
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 108
        },
        {
          "tick": 696,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 38
        },
        {
          "tick": 744,
          "slot": "hihat_closed",
          "velocity": 38
        }
      ],
      "source": {
        "references": [
          "textbook",
          "swing"
        ],
        "section": "Session 18: Funk Beats",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "funk-ghost",
      "styleId": "funk",
      "name": "鬼音对话",
      "description": "重军鼓之间藏着轻击，细节更多而不抢拍。",
      "bpm": 98,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 24,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 72,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 72,
          "slot": "snare",
          "velocity": 32
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 96,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 120,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 144,
          "slot": "snare",
          "velocity": 37
        },
        {
          "tick": 168,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 168,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 216,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 240,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 264,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 264,
          "slot": "snare",
          "velocity": 30
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 288,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 312,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 336,
          "slot": "hihat_open",
          "velocity": 65
        },
        {
          "tick": 336,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 360,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 360,
          "slot": "snare",
          "velocity": 36
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 408,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 456,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 456,
          "slot": "snare",
          "velocity": 32
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 480,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 504,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 528,
          "slot": "snare",
          "velocity": 37
        },
        {
          "tick": 552,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 552,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 600,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 624,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 648,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 648,
          "slot": "snare",
          "velocity": 30
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 70
        },
        {
          "tick": 672,
          "slot": "snare",
          "velocity": 111
        },
        {
          "tick": 696,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 720,
          "slot": "hihat_open",
          "velocity": 65
        },
        {
          "tick": 720,
          "slot": "kick",
          "velocity": 108
        },
        {
          "tick": 744,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 744,
          "slot": "snare",
          "velocity": 36
        }
      ],
      "source": {
        "references": [
          "textbook",
          "swing"
        ],
        "section": "Session 18: Funk Beats",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "jazz-swing",
      "styleId": "jazz",
      "name": "叮叮摇摆",
      "description": "叮叮镲的长短句，配二、四拍脚踩镲。",
      "bpm": 142,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "八分 Swing · 固定 2:1",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 33
        },
        {
          "tick": 0,
          "slot": "ride",
          "velocity": 84
        },
        {
          "tick": 96,
          "slot": "hihat_pedal",
          "velocity": 65
        },
        {
          "tick": 96,
          "slot": "ride",
          "velocity": 65
        },
        {
          "tick": 160,
          "slot": "ride",
          "velocity": 52
        },
        {
          "tick": 192,
          "slot": "ride",
          "velocity": 81
        },
        {
          "tick": 256,
          "slot": "snare",
          "velocity": 43
        },
        {
          "tick": 288,
          "slot": "hihat_pedal",
          "velocity": 65
        },
        {
          "tick": 288,
          "slot": "ride",
          "velocity": 67
        },
        {
          "tick": 352,
          "slot": "ride",
          "velocity": 51
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 33
        },
        {
          "tick": 384,
          "slot": "ride",
          "velocity": 84
        },
        {
          "tick": 480,
          "slot": "hihat_pedal",
          "velocity": 65
        },
        {
          "tick": 480,
          "slot": "ride",
          "velocity": 65
        },
        {
          "tick": 544,
          "slot": "ride",
          "velocity": 52
        },
        {
          "tick": 576,
          "slot": "ride",
          "velocity": 81
        },
        {
          "tick": 640,
          "slot": "snare",
          "velocity": 43
        },
        {
          "tick": 672,
          "slot": "hihat_pedal",
          "velocity": 65
        },
        {
          "tick": 672,
          "slot": "ride",
          "velocity": 67
        },
        {
          "tick": 736,
          "slot": "ride",
          "velocity": 51
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 8 / 9",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "jazz-soft",
      "styleId": "jazz",
      "name": "轻柔对话",
      "description": "稀疏边击与轻叮叮镲，留出安静空间。",
      "bpm": 108,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "八分 Swing · 固定 2:1",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 28
        },
        {
          "tick": 0,
          "slot": "ride",
          "velocity": 62
        },
        {
          "tick": 96,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 96,
          "slot": "ride",
          "velocity": 47
        },
        {
          "tick": 160,
          "slot": "rim",
          "velocity": 40
        },
        {
          "tick": 192,
          "slot": "ride",
          "velocity": 59
        },
        {
          "tick": 288,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 288,
          "slot": "ride",
          "velocity": 48
        },
        {
          "tick": 352,
          "slot": "ride",
          "velocity": 34
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 28
        },
        {
          "tick": 384,
          "slot": "ride",
          "velocity": 62
        },
        {
          "tick": 480,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 480,
          "slot": "ride",
          "velocity": 47
        },
        {
          "tick": 544,
          "slot": "rim",
          "velocity": 40
        },
        {
          "tick": 576,
          "slot": "ride",
          "velocity": 59
        },
        {
          "tick": 672,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 672,
          "slot": "ride",
          "velocity": 48
        },
        {
          "tick": 736,
          "slot": "ride",
          "velocity": 34
        },
        {
          "tick": 768,
          "slot": "kick",
          "velocity": 28
        },
        {
          "tick": 768,
          "slot": "ride",
          "velocity": 62
        },
        {
          "tick": 864,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 864,
          "slot": "ride",
          "velocity": 47
        },
        {
          "tick": 928,
          "slot": "rim",
          "velocity": 40
        },
        {
          "tick": 960,
          "slot": "ride",
          "velocity": 59
        },
        {
          "tick": 1024,
          "slot": "snare",
          "velocity": 35
        },
        {
          "tick": 1056,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 1056,
          "slot": "ride",
          "velocity": 48
        },
        {
          "tick": 1120,
          "slot": "ride",
          "velocity": 34
        },
        {
          "tick": 1152,
          "slot": "kick",
          "velocity": 28
        },
        {
          "tick": 1152,
          "slot": "ride",
          "velocity": 62
        },
        {
          "tick": 1248,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 1248,
          "slot": "ride",
          "velocity": 47
        },
        {
          "tick": 1312,
          "slot": "rim",
          "velocity": 40
        },
        {
          "tick": 1344,
          "slot": "ride",
          "velocity": 59
        },
        {
          "tick": 1440,
          "slot": "hihat_pedal",
          "velocity": 45
        },
        {
          "tick": 1440,
          "slot": "ride",
          "velocity": 48
        },
        {
          "tick": 1440,
          "slot": "snare",
          "velocity": 40
        },
        {
          "tick": 1504,
          "slot": "ride",
          "velocity": 34
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 8 / 9",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "jazz-waltz",
      "styleId": "jazz",
      "name": "爵士圆舞曲",
      "description": "三拍叮叮镲持续回旋，轻军鼓穿插回应。",
      "bpm": 156,
      "meter": [
        3,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 288,
      "lengthTicks": 576,
      "subdivision": "三拍八分 Swing · 固定 2:1",
      "events": [
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 32
        },
        {
          "tick": 0,
          "slot": "ride",
          "velocity": 77
        },
        {
          "tick": 96,
          "slot": "hihat_pedal",
          "velocity": 60
        },
        {
          "tick": 96,
          "slot": "ride",
          "velocity": 61
        },
        {
          "tick": 160,
          "slot": "ride",
          "velocity": 47
        },
        {
          "tick": 192,
          "slot": "ride",
          "velocity": 66
        },
        {
          "tick": 256,
          "slot": "snare",
          "velocity": 40
        },
        {
          "tick": 288,
          "slot": "kick",
          "velocity": 32
        },
        {
          "tick": 288,
          "slot": "ride",
          "velocity": 77
        },
        {
          "tick": 384,
          "slot": "hihat_pedal",
          "velocity": 60
        },
        {
          "tick": 384,
          "slot": "ride",
          "velocity": 61
        },
        {
          "tick": 448,
          "slot": "ride",
          "velocity": 47
        },
        {
          "tick": 480,
          "slot": "ride",
          "velocity": 66
        },
        {
          "tick": 544,
          "slot": "snare",
          "velocity": 40
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 3 / 8；三拍自行扩写",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "bossa-basic",
      "styleId": "bossa",
      "name": "海风基础",
      "description": "柔和底鼓配跨小节边击，均匀又轻盈。",
      "bpm": 126,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 0,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 144,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 144,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 288,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 336,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 432,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 528,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 77
        },
        {
          "tick": 576,
          "slot": "rim",
          "velocity": 72
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 45
        },
        {
          "tick": 720,
          "slot": "kick",
          "velocity": 77
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 19: Bossa Nova",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "bossa-space",
      "styleId": "bossa",
      "name": "稀疏午后",
      "description": "减少镲片和底鼓，保留轻巧的边击句。",
      "bpm": 108,
      "meter": [
        4,
        4
      ],
      "bars": 2,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 768,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 72
        },
        {
          "tick": 48,
          "slot": "rim",
          "velocity": 64
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 72
        },
        {
          "tick": 192,
          "slot": "rim",
          "velocity": 64
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 336,
          "slot": "rim",
          "velocity": 64
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 72
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 480,
          "slot": "rim",
          "velocity": 64
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 39
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 72
        },
        {
          "tick": 624,
          "slot": "rim",
          "velocity": 64
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 39
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 19: Bossa Nova",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    },
    {
      "id": "bossa-layers",
      "styleId": "bossa",
      "name": "层层海浪",
      "description": "边击与牛铃交错，增加轻巧的打击层次。",
      "bpm": 132,
      "meter": [
        4,
        4
      ],
      "bars": 4,
      "ppq": 96,
      "beatTicks": 96,
      "barTicks": 384,
      "lengthTicks": 1536,
      "subdivision": "均匀八分",
      "events": [
        {
          "tick": 0,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 0,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 0,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 48,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 48,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 96,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 144,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 144,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 144,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 192,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 192,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 240,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 240,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 288,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 288,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 336,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 336,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 384,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 384,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 432,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 432,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 432,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 480,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 528,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 528,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 576,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 576,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 576,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 624,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 624,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 672,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 720,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 720,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 768,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 768,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 768,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 816,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 816,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 864,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 912,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 912,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 912,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 960,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 960,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 1008,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 1008,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1056,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1056,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 1104,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1104,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 1152,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1152,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 1200,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 1200,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1200,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 1248,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1296,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1296,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 1344,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1344,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 1344,
          "slot": "rim",
          "velocity": 71
        },
        {
          "tick": 1392,
          "slot": "cowbell",
          "velocity": 42
        },
        {
          "tick": 1392,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1440,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1488,
          "slot": "hihat_closed",
          "velocity": 42
        },
        {
          "tick": 1488,
          "slot": "kick",
          "velocity": 78
        },
        {
          "tick": 1488,
          "slot": "tom_high",
          "velocity": 50
        }
      ],
      "source": {
        "references": [
          "textbook"
        ],
        "section": "Session 19: Bossa Nova；牛铃层自行扩写",
        "authorship": "本项目自行编写通用伴奏型，非歌曲逐音转写",
        "verification": "结构与调度自动化检查；待真人音乐听感审核"
      }
    }
  ]
};
function freeze(x){if(x && typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
return freeze(data);
})();
