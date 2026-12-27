"""특별수업 영상을 카드와 같은 4:5 비율로 자르고 자막을 넣는다. 쓰는 법은 README에 있다."""
import argparse
import json
import os
import re
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1350
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "Pretendard-SemiBold.otf")
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"  # 109 크기만 들어 있는 글꼴
EMOJI = re.compile("([\U0001F000-\U0001FAFF\u2600-\u27BF\u2B50]\uFE0F?)")
# 줄마다 모서리가 각진 흰 상자를 글자에 바짝 깔고, 옆은 넓게, 줄 사이는 띄운다
SIZE, BOX_H, PAD_X, GAP = 42, 52, 22, 16
FADE = 0.2


def draw_line(text):
    font = ImageFont.truetype(FONT, SIZE)
    parts = []
    for part in filter(None, EMOJI.split(text)):
        if EMOJI.fullmatch(part):
            icon = Image.new("RGBA", (136, 128))
            ImageDraw.Draw(icon).text((0, 0), part[0], font=ImageFont.truetype(EMOJI_FONT, 109), embedded_color=True)
            parts.append((icon.resize((round(SIZE * 1.06), SIZE), Image.LANCZOS), round(SIZE * 1.06) + 6))
        else:
            parts.append((part, font.getlength(part)))
    img = Image.new("RGBA", (round(sum(w for _, w in parts)) + PAD_X * 2, BOX_H), "white")
    draw, x = ImageDraw.Draw(img), PAD_X
    for part, w in parts:
        if isinstance(part, str):
            draw.text((x, BOX_H / 2), part, "#1a1a1a", font, anchor="lm")
        else:
            img.alpha_composite(part, (round(x) + 6, (BOX_H - SIZE) // 2))
        x += w
    return img


def draw_caption(text):
    lines = [draw_line(line) for line in text.split("\n")]
    img = Image.new("RGBA", (max(line.width for line in lines), len(lines) * (BOX_H + GAP) - GAP))
    if img.width > W - 60:
        raise SystemExit(f"자막 한 줄이 너무 길어요. 줄을 나눠 주세요: {text}")
    for i, line in enumerate(lines):
        img.paste(line, ((img.width - line.width) // 2, i * (BOX_H + GAP)))
    return img


def frame_rate(src):
    """원본 속도를 그대로 쓰되 인스타가 받는 23~60프레임을 벗어나면 30으로 바꾼다."""
    rate = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", src],
                          check=True, capture_output=True, text=True).stdout.strip().strip(",")
    a, b = map(int, rate.split("/"))
    return rate if b and 23 <= a / b <= 60 else "30"


def make(src, rows, dst, fx=0.5, fy=0.5, start=0.0, length=60.0, mute=False, y=0.165, music=None):
    """rows는 [[시작 초, 끝 초, "자막"], …]. 줄은 \\n으로 나눈다. y는 자막 중심의 높이(0이 맨 위, 1이 맨 아래). music을 주면 원본 소리 대신 쓴다."""
    with tempfile.TemporaryDirectory() as d:
        rate = frame_rate(src)
        inputs = []
        chain = [f"[0:v:0]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}:(iw-ow)*{fx}:(ih-oh)*{fy},fps={rate}[v0]"]
        for i, (a, b, text) in enumerate(rows, 1):
            path = os.path.join(d, f"{i}.png")
            draw_caption(text).save(path)
            inputs += ["-loop", "1", "-framerate", rate, "-t", str(b - a), "-i", path]
            chain.append(f"[{i}:v]format=rgba,fade=in:d={FADE}:alpha=1,fade=out:st={b - a - FADE}:d={FADE}:alpha=1,setpts=PTS+{a}/TB[c{i}]")
            chain.append(f"[v{i - 1}][c{i}]overlay=(W-w)/2:H*{y}-h/2:eof_action=pass[v{i}]")
        chain.append(f"[v{len(rows)}]format=yuv420p[out]")
        sound = "0:a:0?"
        if music:
            total = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                                         check=True, capture_output=True, text=True).stdout)
            seconds, sound = min(total - start, length), "[music]"
            inputs += ["-i", music]
            chain.append(f"[{len(rows) + 1}:a]loudnorm=I=-14:TP=-1.5,atrim=0:{seconds},afade=out:st={seconds - 1}:d=1[music]")
        audio = ["-an"] if mute else ["-map", sound, "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "128k"]
        # 인스타 조건: H.264, 앞쪽 moov, 편집 목록 없음. 저장소 한도 50MB에 맞춰 전송률을 제한한다.
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-t", str(length), "-i", src, *inputs,
                        "-filter_complex", ";".join(chain), "-map", "[out]", *audio,
                        "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-maxrate", "5M", "-bufsize", "10M",
                        "-map_metadata", "-1", "-movflags", "+faststart", "-use_editlist", "0", dst], check=True)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("video")
    a.add_argument("captions", help='[[0, 3, "자막"], …] 모양의 JSON 파일')
    a.add_argument("out")
    a.add_argument("--fx", type=float, default=0.5, help="자를 때 가로 중심 0~1")
    a.add_argument("--fy", type=float, default=0.5, help="자를 때 세로 중심 0~1")
    a.add_argument("--y", type=float, default=0.165, help="자막 중심의 높이 0~1")
    a.add_argument("--start", type=float, default=0)
    a.add_argument("--length", type=float, default=60)
    sound = a.add_mutually_exclusive_group()
    sound.add_argument("--mute", action="store_true")
    sound.add_argument("--music", help="원본 소리 대신 넣을 음악 파일")
    a = a.parse_args()
    with open(a.captions, encoding="utf-8") as f:
        make(a.video, json.load(f), a.out, a.fx, a.fy, a.start, a.length, a.mute, a.y, a.music)
