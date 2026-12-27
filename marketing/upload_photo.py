"""드라이브에서 받은 사진을 홍보 앱의 보관함 크기로 줄여 업로드 주소에 올린다. 쓰는 법은 README에 있다."""
import argparse
import io
import urllib.request

from PIL import Image, ImageCms, ImageOps


def prepare(path, crop=None):
    img = Image.open(path)
    icc = img.info.get("icc_profile")
    img = ImageOps.exif_transpose(img).convert("RGB")
    if icc:
        img = ImageCms.profileToProfile(img, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
    if crop:
        l, t, r, b = crop
        img = img.crop((round(l * img.width), round(t * img.height), round(r * img.width), round(b * img.height)))
    # marketing/index.html의 resize와 같은 크기
    k = min(max(1080 / img.width, 1350 / img.height), 2700 / max(img.size))
    return [jpeg(img, k), jpeg(img, k / 2)]


def jpeg(img, k):
    out = io.BytesIO()
    img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS).save(out, "JPEG", quality=90, icc_profile=None)
    return out.getvalue()


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("photo")
    a.add_argument("full")
    a.add_argument("half")
    a.add_argument("--crop", type=lambda s: [float(v) for v in s.split(",")])
    a = a.parse_args()
    for url, data in zip([a.full, a.half], prepare(a.photo, a.crop)):
        req = urllib.request.Request(url, data, {"Content-Type": "image/jpeg"}, method="PUT")
        with urllib.request.urlopen(req) as r:
            print(r.status, len(data))
