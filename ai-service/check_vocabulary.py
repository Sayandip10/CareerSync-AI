
from load_model import vocab

skills = [
    "python",
    "javascript",
    "react.js",
    "node.js",
    "express.js",
    "pandas",
    "numpy",
    "machine",
    "learning",
    "docker",
    "aws",
    "algorithms"
]

print("\n=== VOCABULARY CHECK ===")

for skill in skills:
    if skill in vocab:
        print(f"{skill:20} FOUND - ID: {vocab[skill]}")
    else:
        print(f"{skill:20} NOT FOUND - Uses <UNK>")
