# AWS Certified Cloud Practitioner

I am preparing for the AWS Certified Cloud Practitioner exam (CLF-C02). This repo has my question bank and a local web app for taking practice exams.

## Practice app

Needs Node.js 24.

```bash
cd web
npm install
npm run seed
npm run dev
```

Open <http://localhost:3000>. `npm run seed` imports the questions into SQLite; run it again after editing the question bank. Past results are kept.

- **Exam:** 65 random questions in 90 minutes, split across the four exam domains. Submits itself when time runs out.
- **Practice:** choose a domain, number of questions and type (mixed, only wrong or only not attempted), and see the answer after each one.
- **Focus on weak spots:** both modes favour questions you last got wrong or have not attempted yet.
- **Results:** score by domain and a review of every question.
- **Submissions and history:** past attempts, score trend and accuracy by domain.
- **Questions:** search the full question bank, and filter by domain or by wrong, not attempted and right.

Built with Next.js and SQLite. There is no login, and results stay on this computer in `web/data/`, which is not committed.

## What is in this repo

| Path | Content |
|---|---|
| [docs/aws-clf-c02-questions-answers.md](docs/aws-clf-c02-questions-answers.md) | 950 questions with answers, grouped by domain |
| [docs/exam-app-plan.md](docs/exam-app-plan.md) | Task tracker for the app |
| [web/](web/) | The practice app |

Most questions are community-written, so some answers may be wrong or out of date. The question bank lists the disputed ones in Appendix B.

## Udemy video

I have watched this course: <https://ibm-learning.udemy.com/course/aws-certified-cloud-practitioner-new/learn/lecture/19891628#overview>

## Ref

- <https://github.com/kananinirav/AWS-Certified-Cloud-Practitioner-Notes/blob/master/practice-exam/exams.md>
- <https://github.com/Ditectrev/Amazon-Web-Services-AWS-Certified-Cloud-Practitioner-CLF-C02-Practice-Tests-Exams-Questions-Answers>
- [AWS official sample questions (PDF, 2020, for the earlier CLF-C01 exam)](https://d1.awsstatic.com/training-and-certification/docs-cloud-practitioner/AWS-Certified-Cloud-Practitioner_Sample-Questions.pdf)
