"""Usage: python generate.py music|sound "description" OUT.wav [--seconds 5] [--seed 1] [--model NAME]"""
import argparse, os
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
import torch
from audiocraft.data.audio import audio_write
from audiocraft.models import AudioGen, MusicGen

a = argparse.ArgumentParser(); a.add_argument("kind", choices=["music", "sound"]); a.add_argument("prompt"); a.add_argument("out")
a.add_argument("--seconds", type=float, default=5); a.add_argument("--seed", type=int, default=1); a.add_argument("--model")
a = a.parse_args()
cls, name = (MusicGen, "facebook/musicgen-small") if a.kind == "music" else (AudioGen, "facebook/audiogen-medium")
torch.manual_seed(a.seed)
m = cls.get_pretrained(a.model or name, device="cuda" if torch.cuda.is_available() else "cpu")
m.set_generation_params(duration=a.seconds)
audio_write(a.out.removesuffix(".wav"), m.generate([a.prompt])[0].cpu(), m.sample_rate, strategy="loudness", loudness_compressor=True)
print("wrote", a.out)
