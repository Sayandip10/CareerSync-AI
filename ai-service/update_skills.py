
import json
from pathlib import Path

path = Path(__file__).resolve().parent / "models" / "technical_skills.json"

with open(path, "r", encoding="utf-8") as f:
    skills = json.load(f)

new_skills = [
    "Pandas",
    "NumPy",
    "Data Structures",
    "Algorithms",
    "Data Cleaning",
    "Data Analysis",
    "Data Preprocessing",
    "Scikit-learn",
    "Matplotlib",
    "Seaborn",
    "Flask",
    "Django",
    "FastAPI",
    "REST API",
    "PostgreSQL",
    "TensorFlow",
    "Keras",
    "OpenCV",
    "Natural Language Processing",
    "Computer Vision",
    "Power BI",
    "Tableau",
    "Linux",
    "Kubernetes",
    "Redis",
    "Next.js",
    "Tailwind CSS"
]

existing = {skill.casefold() for skill in skills}

added = []

for skill in new_skills:
    if skill.casefold() not in existing:
        skills.append(skill)
        existing.add(skill.casefold())
        added.append(skill)

with open(path, "w", encoding="utf-8") as f:
    json.dump(skills, f, indent=2, ensure_ascii=False)

print("New skills added:", len(added))
print("Total dictionary skills:", len(skills))
print("Added:", added)
