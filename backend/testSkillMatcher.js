
import { compareSkills } from "./utils/skillMatcher.js";

const resumeSkills = [
    "Python",
    "JavaScript",
    "React.js",
    "MongoDB",
    "Machine Learning: Supervised Learning",
    "PyTorch",
    "Pandas",
    "NumPy"
];

const jobRequirements = [
    "Strong fundamentals in Python programming",
    "Working knowledge of Python libraries such as Pandas and NumPy",
    "Good understanding of SQL queries, joins and database concepts",
    "Good knowledge of Machine Learning algorithms and concepts",
    "Understanding of data cleaning, preprocessing and exploratory data analysis"
];

console.log(
    JSON.stringify(
        compareSkills(resumeSkills, jobRequirements),
        null,
        2
    )
);
