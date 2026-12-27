"""특별수업 영상을 카드와 같은 4:5 비율로 자르고 자막을 넣는다. 쓰는 법은 README에 있다."""
import argparse
import json
import os
import subprocess
import tempfile

W, H = 1080, 1350
BOTTOM, LINE = 1200, 68  # 자막 맨 아랫줄의 위치와 줄 간격
# 글자마다가 아니라 줄마다 각진 흰 상자를 깐다(BorderStyle 3). 상자 여백은 자막마다 xbord(옆)와 ybord(위아래)로 준다.
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
STYLE = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1350\nWrapStyle: 0\n\n[V4+ Styles]\n"
         "Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n"
         "Style: s,Pretendard SemiBold,50,&H001A1A1A,&H00FFFFFF,&H00FFFFFF,0,3,11,0,2,80,80,150,1\n\n[Events]\nFormat: Start,End,Style,Text\n")


def clock(t):
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def subtitles(rows):
    """[[시작 초, 끝 초, "자막"], …]. 줄은 \\n으로 나눈다."""
    out = STYLE
    for start, end, text in rows:
        text = text.replace("\\", "").replace("{", "(").replace("}", ")")
        # 줄마다 따로 놓아 흰 상자 사이를 띄운다
        for i, line in enumerate(reversed(text.split("\n"))):
            out += f"Dialogue: {clock(start)},{clock(end)},s,{{\\an2\\pos({W // 2},{BOTTOM - i * LINE})\\fad(200,200)\\xbord22\\ybord1}}{line}\n"
    return out


def frame_rate(src):
    """원본 속도를 그대로 쓰되 인스타가 받는 23~60프레임을 벗어나면 30으로 바꾼다."""
    rate = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", src],
                          check=True, capture_output=True, text=True).stdout.strip().strip(",")
    a, b = map(int, rate.split("/"))
    return rate if b and 23 <= a / b <= 60 else "30"


def make(src, rows, dst, fx=0.5, fy=0.5, start=0.0, length=60.0, mute=False):
    with tempfile.TemporaryDirectory() as d:
        with open(os.path.join(d, "s.ass"), "w", encoding="utf-8") as f:
            f.write(subtitles(rows))
        fit = (f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}:(iw-ow)*{fx}:(ih-oh)*{fy},"
               f"fps={frame_rate(src)},ass={d}/s.ass:fontsdir={FONTS},format=yuv420p")
        audio = ["-an"] if mute else ["-map", "0:a:0?", "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "128k"]
        # 인스타 조건: H.264, 앞쪽 moov, 편집 목록 없음. 저장소 한도 50MB에 맞춰 전송률을 제한한다.
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-i", src, "-t", str(length), "-map", "0:v:0", "-vf", fit,
                        *audio, "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-maxrate", "5M", "-bufsize", "10M",
                        "-map_metadata", "-1", "-movflags", "+faststart", "-use_editlist", "0", dst], check=True)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("video")
    a.add_argument("captions", help='[[0, 3, "자막"], …] 모양의 JSON 파일')
    a.add_argument("out")
    a.add_argument("--fx", type=float, default=0.5, help="자를 때 가로 중심 0~1")
    a.add_argument("--fy", type=float, default=0.5, help="자를 때 세로 중심 0~1")
    a.add_argument("--start", type=float, default=0)
    a.add_argument("--length", type=float, default=60)
    a.add_argument("--mute", action="store_true")
    a = a.parse_args()
    with open(a.captions, encoding="utf-8") as f:
        make(a.video, json.load(f), a.out, a.fx, a.fy, a.start, a.length, a.mute)
