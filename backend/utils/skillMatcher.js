
const skillAliases = {
    react: "react.js",
    reactjs: "react.js",
    "react js": "react.js",
    "react.js": "react.js",

    nodejs: "node.js",
    "node js": "node.js",
    "node.js": "node.js",

    expressjs: "express.js",
    "express js": "express.js",
    "express.js": "express.js",

    js: "javascript",
    "mongo db": "mongodb",
    postgres: "postgresql",
    ml: "machine learning",
    dl: "deep learning",

    "data structures and algorithms": "dsa",
    "data structures & algorithms": "dsa",

    "scikit learn": "scikit-learn",
    sklearn: "scikit-learn",
    "power bi": "power bi"
};

const knownSkills = [
    "Python", "JavaScript", "TypeScript",
    "React.js", "Node.js", "Express.js",
    "MongoDB", "SQL", "MySQL", "PostgreSQL",
    "Pandas", "NumPy", "PyTorch", "TensorFlow",
    "Machine Learning", "Deep Learning",
    "Data Structures", "Algorithms", "DSA",
    "Git", "GitHub", "Docker", "AWS",
    "HTML", "CSS", "Java", "C++", "C#",
    "Data Cleaning", "Data Analysis",
    "Data Visualization", "Data Preprocessing",
    "Scikit-learn", "NLP", "Natural Language Processing",
    "Computer Vision", "Neural Networks",
    "REST API", "FastAPI", "Flask", "Django",
    "Next.js", "Redux", "Tailwind CSS",
    "Problem Solving", "Communication",
    "Teamwork", "Leadership", "Time Management",
    "Project Management", "Recruitment",
    "Customer Service", "Sales", "Marketing",
    "Accounting", "Financial Analysis",
    "Microsoft Excel", "Power BI", "Tableau",
    "Human Resources", "Content Writing",
    "Digital Marketing", "SEO",
    "Prompt Engineering", "RAG",
    "Transformers", "Regression",
    "Predictive Analytics"
];

const normalizeSkill = (skill) => {
    if (typeof skill !== "string") return "";

    const normalized = skill
        .toLowerCase()
        .trim()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ");

    return skillAliases[normalized] || normalized;
};

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const containsSkill = (text, skill) => {
    const escaped = escapeRegex(skill);

    return new RegExp(
        `(^|[^a-zA-Z0-9])${escaped}(?=$|[^a-zA-Z0-9])`,
        "i"
    ).test(text);
};

const skillVariants = (skill) => {
    const canonical = normalizeSkill(skill);

    return [
        skill,
        canonical,
        ...Object.keys(skillAliases).filter(
            (alias) => skillAliases[alias] === canonical
        )
    ];
};

const extractJobSkills = (requirements = []) => {
    if (!Array.isArray(requirements)) return [];

    const extracted = new Map();

    for (const requirement of requirements) {
        if (typeof requirement !== "string") continue;

        const text = requirement.trim();
        if (!text) continue;

        const normalized = normalizeSkill(text);

        // Standalone requirements can include skills
        // outside our predefined dictionary.
        const isStandalone =
            text.length <= 60 &&
            !/[.!?;:]/.test(text) &&
            !/\b(required|experience|knowledge|ability|proficient|familiar|must|should|years?)\b/i.test(text) &&
            text.split(/\s+/).length <= 5;

        if (isStandalone) {
            extracted.set(normalized, text);
            continue;
        }

        // Recognize skills inside longer job descriptions.
        for (const skill of knownSkills) {
            if (
                skillVariants(skill).some((variant) =>
                    containsSkill(text, variant)
                )
            ) {
                const key = normalizeSkill(skill);
                extracted.set(key, skill);
            }
        }
    }

    return [...extracted.values()];
};

const hasSkill = (resumeSet, requiredSkill) => {
    const required = normalizeSkill(requiredSkill);

    if (resumeSet.has(required)) return true;

    for (const resumeSkill of resumeSet) {
        if (
            resumeSkill.startsWith(required + ":") ||
            resumeSkill.startsWith(required + " (")
        ) {
            return true;
        }
    }

    return false;
};

export const compareSkills = (
    resumeSkills = [],
    jobRequirements = []
) => {
    const resumeSet = new Set(
        (Array.isArray(resumeSkills) ? resumeSkills : [])
            .filter((skill) => typeof skill === "string")
            .map(normalizeSkill)
            .filter(Boolean)
    );

    const requiredSkills = extractJobSkills(jobRequirements);

    const matchingSkills = [];
    const missingSkills = [];

    for (const skill of requiredSkills) {
        if (hasSkill(resumeSet, skill)) {
            matchingSkills.push(skill);
        } else {
            missingSkills.push(skill);
        }
    }

    const totalRequirements = requiredSkills.length;

    const matchPercentage = totalRequirements
        ? Math.round(
            (matchingSkills.length / totalRequirements) * 100
        )
        : null;

    return {
        matchPercentage,
        matchingSkills,
        missingSkills,
        totalRequirements,
        matchedCount: matchingSkills.length
    };
};
