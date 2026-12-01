
import torch
from load_model import model, vocab, device
from predict import clean_resume_token

LABELS = ["O", "B-SKILL", "I-SKILL"]

text = """
Python developer experienced in JavaScript,
React.js, Node.js, Express.js, MongoDB,
SQL, Pandas, NumPy, Machine Learning,
Deep Learning, PyTorch, Data Structures,
Algorithms, Git, Docker and AWS.
"""

tokens = text.split()
cleaned = [clean_resume_token(token) for token in tokens]

ids = [
    vocab.get(token, vocab["<UNK>"])
    for token in cleaned
]

input_tensor = torch.tensor(
    [ids],
    dtype=torch.long,
    device=device
)

lengths = torch.tensor([len(ids)])

with torch.no_grad():
    logits = model(input_tensor, lengths)
    probabilities = torch.softmax(logits, dim=-1)[0]

print("\n=== TOKEN CONFIDENCE ===")

for token, probs in zip(tokens, probabilities):
    predicted = torch.argmax(probs).item()

    print(
        f"{token:22} "
        f"Predicted: {LABELS[predicted]:8} "
        f"O: {probs[0].item():.3f} "
        f"B: {probs[1].item():.3f} "
        f"I: {probs[2].item():.3f}"
    )
