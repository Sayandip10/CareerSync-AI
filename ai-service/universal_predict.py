import json
import re
from pathlib import Path

MODEL_DIR = Path(__file__).resolve().parent / "models"

with open(MODEL_DIR / "universal_skills.json", encoding="utf-8") as f:
    universal_skills = json.load(f)

with open(MODEL_DIR / "skill_aliases.json", encoding="utf-8") as f:
    skill_aliases = json.load(f)


def normalize_skill(skill):
    skill = str(skill).strip()
    return skill_aliases.get(skill.casefold(), skill)


def is_negative_context(text, start, end):
    prefix = text[:start]

    boundaries = list(re.finditer(
        r"[.!?;\n]|\b(?:but|however|although|yet)\b",
        prefix,
        re.I
    ))

    left = boundaries[-1].end() if boundaries else 0
    clause_prefix = text[left:start].strip()

    patterns = [
        r"\bno experience (?:with|in|using)\b",
        r"\bnever (?:used|worked with|learned)\b",
        r"\bnot (?:worked with|used|familiar with|skilled in)\b",
        r"\b(?:want|plan|planning|hope) to (?:learn|study)\b",
        r"\bdo not know\b",
        r"\bdon't know\b",
        r"\bnot\s*$",
        r"\bwithout\s*$",
        r"\bno\s*$"
    ]

    return any(
        re.search(pattern, clause_prefix, re.I)
        for pattern in patterns
    )


def predict_universal_skills(text):
    text = str(text)
    matches = []

    for skill in sorted(universal_skills, key=len, reverse=True):
        pattern = (
            r"(?<![A-Za-z0-9_])"
            + re.escape(skill)
            + r"(?![A-Za-z0-9_])"
        )

        for match in re.finditer(pattern, text, re.I):
            matches.append((
                match.start(),
                match.end(),
                normalize_skill(skill)
            ))

    matches.sort(key=lambda x: (-(x[1] - x[0]), x[0]))

    selected = []

    for start, end, skill in matches:
        if not any(
            start < e and end > s
            for s, e, _ in selected
        ):
            selected.append((start, end, skill))

    return sorted({
        skill
        for start, end, skill in selected
        if not is_negative_context(text, start, end)
    })


if __name__ == "__main__":
    sample = (
        "Experienced in Python, React.js, Docker, "
        "Recruitment and Payroll."
    )

    print("Detected skills:", predict_universal_skills(sample))