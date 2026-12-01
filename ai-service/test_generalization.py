
from hybrid_predict import predict_hybrid_skills

test_resumes = {
    "Frontend Developer": """
        Frontend developer experienced in React.js,
        JavaScript, TypeScript, HTML, CSS,
        Next.js and Redux.
    """,

    "Backend Developer": """
        Backend engineer skilled in Java,
        Spring Boot, Hibernate, PostgreSQL,
        Redis and REST API development.
    """,

    "Data Scientist": """
        Data scientist experienced with Python,
        Pandas, NumPy, Scikit-learn,
        TensorFlow, Matplotlib and Seaborn.
    """,

    "DevOps Engineer": """
        DevOps engineer with experience in
        Docker, Kubernetes, AWS, Terraform,
        Jenkins and Linux.
    """,

    "Cybersecurity Engineer": """
        Security engineer experienced in
        penetration testing, Wireshark,
        Burp Suite, Nmap and SIEM.
    """,

    "Mobile Developer": """
        Mobile application developer skilled in
        Flutter, Dart, Kotlin, Swift and Firebase.
    """
}

for role, resume in test_resumes.items():
    print("\n" + "=" * 55)
    print("ROLE:", role)

    skills = predict_hybrid_skills(resume)

    print("DETECTED SKILLS:", skills)
    print("TOTAL:", len(skills))
