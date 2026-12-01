
from predict import predict_resume_skills

skills = ["Pandas", "NumPy", "Express.js"]

for skill in skills:
    sentences = [
        f"I know {skill}",
        f"I know {skill}.",
        f"I know {skill},",
        f"Skills: {skill}",
        f"Experienced with {skill} for projects",
        f"Technical skills include {skill}"
    ]

    print(f"\n{'=' * 50}")
    print(f"TESTING: {skill}")
    print("=" * 50)

    for sentence in sentences:
        predictions = predict_resume_skills(sentence)

        token, label = next(
            (
                (token, label)
                for token, label in predictions
                if token.lower().strip(".,") == skill.lower()
            ),
            (None, "NOT FOUND")
        )

        print(f"{sentence:45} -> {label}")
