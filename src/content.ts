/**
 * Site content. Prose for the intro lives in src/pages/Home.tsx because it has
 * inline links; everything list-shaped is here.
 */

export const email = "arihantbedagkar@gmail.com";
export const resumeUrl = "/resume.pdf";

export const links = {
  github: "https://github.com/arihantb",
  linkedin: "https://www.linkedin.com/in/arihantbedagkar",
  leetcode: "https://leetcode.com/arihantb",
};

export interface Entry {
  period: string;
  title: string;
  place?: string;
  note?: string;
  href?: string;
  linkLabel?: string;
  tags?: string[];
}

export const work: Entry[] = [
  {
    period: "2026 – now",
    title: "PhD, Computer Science",
    place: "IIT Bombay",
    note: "Explainable AI systems; currently working on problems around decision tree ensembles. Advised by Prof. Ashutosh Gupta. Started January 2026.",
  },
  {
    period: "2021 – now",
    title: "Research Scientist",
    place: "TCS Research (TRDDC), Pune",
    note: "Data Mapping Co-Pilot: language models plus program synthesis for schema matching and data transformation. Three proofs of concept and a pilot so far; on migration projects it has cut effort by about 40%.",
  },
  {
    period: "2021",
    title: "Software Engineering Intern",
    place: "Amazon",
    note: "Turned a manual workflow into REST services on AWS, saving roughly ₹2.8M a year, and added Kinesis-based business metrics for monitoring.",
  },
  {
    period: "2017 – 21",
    title: "B.Tech, Computer Science",
    place: "Walchand College of Engineering, Sangli",
  },
];

export const writing: Entry[] = [
  {
    period: "2025",
    title: "LLM Driven Smart Assistant for Data Mapping",
    place: "ICSE 2025, Software Engineering in Practice",
    href: "https://icse2025-seip.hotcrp.com/doc/icse2025-seip-paper150.pdf",
    linkLabel: "PDF",
  },
];

export const projects: Entry[] = [
  {
    period: "2022",
    title: "Cube Ninja",
    note: "A solve timer and algorithm trainer for speedcubers.",
    tags: ["Algorithms", "Timer", "Speedcubing"],
  },
  {
    period: "2021",
    title: "Abstractive review summarisation",
    note: "A pointer-generator seq2seq model that condenses Amazon product reviews into a few sentences, with sentiment.",
    href: "https://github.com/arihantb/abstractive-review-summarization",
    linkLabel: "code",
    tags: ["Python", "PyTorch", "Seq2Seq", "NLP"],
  },
  {
    period: "2020",
    title: "Alzheimer's screening game",
    note: "An orienteering game in Unity; how players navigate feeds an ensemble classifier for early detection.",
    href: "https://github.com/arihantb/alzheimers-disease-detection",
    linkLabel: "code",
    tags: ["Unity", "C#", "Ensemble ML"],
  },
  {
    period: "2020",
    title: "Voice prescription",
    note: "Speech-to-text with MFCC features and DTW that drafts a prescription from a doctor's dictation.",
    tags: ["Audio DSP", "MFCC", "DTW"],
  },
  {
    period: "2019",
    title: "Weather station",
    note: "Arduino sensors and an ARIMA forecast for the neighbourhood, served from EC2.",
    href: "https://github.com/arihantb/weather-monitoring-station",
    linkLabel: "code",
    tags: ["Arduino", "ARIMA", "AWS EC2"],
  },
];
