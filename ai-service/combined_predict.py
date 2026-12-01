from hybrid_predict import predict_hybrid_skills
from universal_predict import predict_universal_skills


def predict_combined_skills(text):
    # Universal extractor handles skill aliases and negative context.
    universal_skills = predict_universal_skills(text)

    # Custom-trained BiLSTM + technical dictionary.
    hybrid_skills = predict_hybrid_skills(text)

    # Only retain neural/hybrid suggestions that pass
    # the universal extractor's context checks.
    allowed = {skill.casefold() for skill in universal_skills}

    combined = {
        skill.casefold(): skill
        for skill in universal_skills
    }

    for skill in hybrid_skills:
        if skill.casefold() in allowed:
            combined.setdefault(skill.casefold(), skill)

    return sorted(combined.values(), key=str.casefold)