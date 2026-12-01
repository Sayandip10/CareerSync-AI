
from predict import predict_resume_skills

test_sentences = [
    "I know Pandas.",
    "I know NumPy.",
    "I know Express.js.",
    "My technical skills include Python, Pandas, NumPy and Express.js.",
    "I used Pandas and NumPy for data analysis.",
    "I built REST APIs using Node.js and Express.js.",
    "Skills: Python, Pandas, NumPy, Express.js, MongoDB."
]

for sentence in test_sentences:
    print("\n" + "=" * 60)
    print("Sentence:", sentence)

    predictions = predict_resume_skills(sentence)

    for token, label in predictions:
        if token.lower().strip(".,") in [
            "pandas", "numpy", "express.js"
        ]:
            print(f"{token:15} -> {label}")
   