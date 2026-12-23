# 落地音效来源

以下三个文件均保存在本目录，由真实录音裁剪、单声道化、轻度低通滤波、淡出和音量调整得到。游戏运行时不请求外部音频。

| 游戏文件 | 原始录音与作者 | 来源 | 许可 | 处理 |
| --- | --- | --- | --- | --- |
| `cup.wav` | “Tea cup set down 2.mp3”，TheHiraHira，瓷杯碰到瓷碟 | [Freesound 原始页面](https://freesound.org/people/TheHiraHira/sounds/460241/)，经 [CC0 录音库](https://apps.junho85.pe.kr/sounds/README.md)取得 `foley/cup-clink-2.mp3` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 取前 0.28 秒，低通 6.5 kHz |
| `book.wav` | “Softcover Books dropped on Floor”，stilgar，软封面书掉在木地板 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Softcover_books_dropped.ogg)，使用其 MP3 转码 | [作者释出至公有领域](https://commons.wikimedia.org/wiki/File:Softcover_books_dropped.ogg#Licensing) | 取 1.78–2.34 秒的一次落地声，低通 4.2 kHz |
| `vase.wav` | “Mug Breaking.wav”，m_delaparra，陶瓷杯破碎 | [Freesound 原始页面](https://freesound.org/people/m_delaparra/sounds/338018/)，经 [CC0 录音库](https://apps.junho85.pe.kr/sounds/README.md)取得 `foley/cup-break-1.mp3` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 取前 0.72 秒，低通 8 kHz |

三个文件均为 44.1 kHz、16 位、单声道 WAV。调整后整体 RMS 约为 0.07–0.075，游戏现有播放音量为 0.45。
