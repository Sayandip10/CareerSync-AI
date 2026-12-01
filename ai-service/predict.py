
import torch
from load_model import model, vocab, device

LABELS = ["O", "B-SKILL", "I-SKILL"]


def clean_resume_token(token):
    return token.strip('",;:!?()[]{}').lower()


def predict_resume_skills(text):
    tokens = text.split()

    if not tokens:
        return []

    cleaned_tokens = [
        clean_resume_token(token)
        for token in tokens
    ]

    predictions = []

    # Process text in chunks of 64 tokens
    for start in range(0, len(tokens), 64):
        chunk_tokens = tokens[start:start + 64]
        chunk_cleaned = cleaned_tokens[start:start + 64]

        input_ids = [
            vocab.get(token, vocab["<UNK>"])
            for token in chunk_cleaned
        ]

        input_tensor = torch.tensor(
            [input_ids],
            dtype=torch.long,
            device=device
        )

        lengths = torch.tensor([len(input_ids)])

        with torch.no_grad():
            logits = model(input_tensor, lengths)
            label_ids = torch.argmax(logits, dim=-1)[0].tolist()

        predictions.extend(
            (token, LABELS[label_id])
            for token, label_id in zip(chunk_tokens, label_ids)
        )

    return predictions


def get_unique_skills(predictions):
    skills = []
    current_skill = []

    for token, label in predictions:
        if label == "B-SKILL":
            if current_skill:
                skills.append(" ".join(current_skill))
            current_skill = [token]

        elif label == "I-SKILL" and current_skill:
            current_skill.append(token)

        else:
            if current_skill:
                skills.append(" ".join(current_skill))
                current_skill = []

    if current_skill:
        skills.append(" ".join(current_skill))

    unique = []
    seen = set()

    for skill in skills:
        skill = skill.strip('",;:!?()[]{}')
        if skill.casefold() not in seen:
            unique.append(skill)
            seen.add(skill.casefold())

    return unique


if __name__ == "__main__":
    resume = """
    I am a full stack developer experienced in
    Python, JavaScript, React.js, Node.js, MongoDB,
    Express.js, Git, Docker and AWS.

    I have also worked with Machine Learning,
    Deep Learning, PyTorch and SQL.
    """

    predictions = predict_resume_skills(resume)

    print("\nDetected skills:")
    print(get_unique_skills(predictions))

    print("\nToken predictions:")
    for token, label in predictions:
        print(f"{token:20} {label}")
