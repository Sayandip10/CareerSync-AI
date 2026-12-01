
import json
from pathlib import Path

import torch

from model import ResumeBiLSTM


MODEL_DIR = Path(__file__).resolve().parent / "models"

with open(MODEL_DIR / "model_config.json", encoding="utf-8") as f:
    config = json.load(f)

with open(MODEL_DIR / "vocab.json", encoding="utf-8") as f:
    vocab = json.load(f)

with open(MODEL_DIR / "technical_skills.json", encoding="utf-8") as f:
    technical_skills = json.load(f)

device = torch.device("cpu")

model = ResumeBiLSTM(
    vocab_size=config["vocab_size"],
    embedding_dim=config["embedding_dim"],
    hidden_dim=config["hidden_dim"],
    num_labels=config["num_labels"]
)

state_dict = torch.load(
    MODEL_DIR / "resume_bilstm.pth",
    map_location=device,
    weights_only=True
)

model.load_state_dict(state_dict)
model.to(device)
model.eval()

print("AI model loaded successfully!")
print("Device:", device)
print("Vocabulary size:", len(vocab))
print("Model parameters:", sum(p.numel() for p in model.parameters()))
