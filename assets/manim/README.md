# 相似の作図動画

`trig_similarity.py` が作図の原本。Manim Community 0.22.1 と FFmpeg を使って書き出す。TeX や外部画像は使っていない。

```sh
manim render --media_dir /tmp/study-manim -r 960,480 --fps 24 assets/manim/trig_similarity.py Similarity
video=$(find /tmp/study-manim -name Similarity.mp4 -print -quit)
ffmpeg -i "$video" -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -movflags +faststart public/media/math/school/trig-similarity.mp4
ffmpeg -ss 4 -i public/media/math/school/trig-similarity.mp4 -frames:v 1 -c:v libwebp -quality 86 public/media/math/school/trig-similarity.webp
```

MP4 とポスターだけを Astro で配信する。静止図は MDR 内の CeTZ、操作図の作図コマンドはページの TypeScript に置く。
