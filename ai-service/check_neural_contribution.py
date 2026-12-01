
from universal_predict import predict_universal_skills
from neural_universal_predict import predict_neural_universal_skills

samples = [
    "Experienced in Python, JavaScript and MongoDB.",
    "Skilled in Recruitment, Payroll and Employee Relations.",
    "I have never used Docker, but I know Kubernetes.",
    "Developed applications using React.js and Node.js.",
    "Built specialized systems using unfamiliar technical tools."
]

for text in samples:
    universal = predict_universal_skills(text)
    combined = predict_neural_universal_skills(text)

    original = {s.casefold() for s in universal}

    neural_added = [
        skill for skill in combined
        if skill.casefold() not in original
    ]

    print("\nResume:", text)
    print("Universal:", universal)
    print("Neural + Universal:", combined)
    print("New neural skills:", neural_added)
