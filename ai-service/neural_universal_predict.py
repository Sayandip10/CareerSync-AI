
import re

from predict import predict_resume_skills, get_unique_skills
from universal_predict import (
    predict_universal_skills,
    is_negative_context,
    normalize_skill,
    universal_skills,
    skill_aliases,
)


def clean_skill(skill):
    skill = re.sub(r"\s+", " ", str(skill).strip())
    return skill.strip(' \t\n\r,;:!?()[]{}.')


def skill_key(skill):
    return clean_skill(skill).casefold()


# Recognized skills and canonical names
RECOGNIZED_SKILLS = {}

for skill in universal_skills:
    canonical = normalize_skill(skill)
    RECOGNIZED_SKILLS[skill_key(skill)] = canonical
    RECOGNIZED_SKILLS[skill_key(canonical)] = canonical

for alias, canonical in skill_aliases.items():
    RECOGNIZED_SKILLS[skill_key(alias)] = canonical
    RECOGNIZED_SKILLS[skill_key(canonical)] = canonical


def find_skill_spans(text, skill):
    pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
    return list(re.finditer(pattern, text, re.I))


def predict_neural_universal_skills(text):
    text = str(text)

    # Step 1: Universal dictionary extraction
    universal = predict_universal_skills(text)

    combined = {}

    for skill in universal:
        canonical = normalize_skill(skill)
        combined[skill_key(canonical)] = canonical

    # Step 2: Custom BiLSTM predictions
    predictions = predict_resume_skills(text)
    neural = get_unique_skills(predictions)

    # Step 3: Validate neural predictions
    for raw_skill in neural:
        skill = clean_skill(raw_skill)
        key = skill_key(skill)

        if len(skill) < 2:
            continue

        # Reject unknown words predicted as skills
        if key not in RECOGNIZED_SKILLS:
            continue

        canonical = RECOGNIZED_SKILLS[key]

        # Check the skill appears in the resume
        spans = find_skill_spans(text, skill)

        if not spans:
            continue

        # Reject negative contexts
        if not any(
            not is_negative_context(
                text, match.start(), match.end()
            )
            for match in spans
        ):
            continue

        # Normalize and remove duplicates
        combined.setdefault(skill_key(canonical), canonical)

    return sorted(combined.values(), key=str.casefold)


if __name__ == "__main__":
    examples = [
        "Experienced in Python, JavaScript and MongoDB.",
        "Developed applications using React.js and Node.js.",
        "Built specialized systems using unfamiliar technical tools.",
        "I know Python but not Docker.",
        "I have never used Kubernetes, but I know AWS.",
        "Experienced in Recruitment, Payroll and Employee Relations."
    ]

    for text in examples:
        print("\nResume:", text)
        print("Detected:", predict_neural_universal_skills(text))
