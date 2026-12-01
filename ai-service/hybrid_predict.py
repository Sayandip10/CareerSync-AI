
import re

from load_model import technical_skills
from predict import predict_resume_skills, get_unique_skills


def normalize_skill(skill):
    return re.sub(r"\s+", " ", skill.strip()).casefold()


def clean_skill(skill):
    return skill.strip(' \t\n\r,;:!?()[]{}')


def skill_pattern(skill):
    return (
        r"(?<!\w)"
        + re.escape(skill)
        + r"(?!\w)"
    )


def predict_hybrid_skills(text):
    predictions = predict_resume_skills(text)
    neural_skills = get_unique_skills(predictions)

    # Build recognized technical skill dictionary
    recognized = {}

    for skill in technical_skills:
        cleaned = clean_skill(skill)
        key = normalize_skill(cleaned)

        if key:
            recognized[key] = cleaned

    detected = {}

    # Match dictionary skills in resume text
    for key, skill in recognized.items():
        if re.search(
            skill_pattern(skill),
            text,
            flags=re.IGNORECASE
        ):
            detected[key] = skill

    # Keep neural predictions only if recognized
    for skill in neural_skills:
        cleaned = clean_skill(skill)
        key = normalize_skill(cleaned)

        if key in recognized:
            detected[key] = recognized[key]

    # Remove shorter overlapping skill names
    skills = list(detected.values())
    filtered = []

    for skill in skills:
        overlapping = any(
            skill.casefold() != other.casefold()
            and re.search(
                skill_pattern(skill),
                other,
                flags=re.IGNORECASE
            )
            for other in skills
        )

        if not overlapping:
            filtered.append(skill)

    return filtered


if __name__ == "__main__":
    resume = """
    I am experienced in Python, JavaScript,
    React.js, Node.js, MongoDB, Express.js,
    Git, Docker, AWS, Machine Learning,
    Deep Learning, PyTorch, SQL,
    Pandas and NumPy.
    """

    skills = predict_hybrid_skills(resume)

    print("\nDetected skills:")
    print(skills)
    
    print("\nTotal detected:", len(skills))
