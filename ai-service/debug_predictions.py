
from predict import predict_resume_skills, get_unique_skills
from load_model import technical_skills

resume = """
Python developer experienced in JavaScript,
React.js, Node.js, Express.js, MongoDB,
SQL, Pandas, NumPy, Machine Learning,
Deep Learning, PyTorch, Data Structures,
Algorithms, Git, Docker and AWS.
"""

predictions = predict_resume_skills(resume)

print("\n=== NEURAL NETWORK PREDICTIONS ===")

for token, label in predictions:
    print(f"{token:25} {label}")

print("\n=== EXTRACTED NEURAL SKILLS ===")
neural_skills = get_unique_skills(predictions)
print(neural_skills)

print("\n=== DICTIONARY CHECK ===")

known = {skill.casefold() for skill in technical_skills}

for skill in [
    "Pandas",
    "NumPy",
    "Data Structures",
    "Algorithms",
    "Machine Learning",
    "Deep Learning"
]:
    status = "FOUND" if skill.casefold() in known else "MISSING"
    print(f"{skill:25} {status}")
