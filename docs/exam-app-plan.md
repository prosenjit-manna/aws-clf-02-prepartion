# CLF-C02 exam practice app: task tracker

A box is ticked only once that item works.

### Phase 1: Setup
- [x] 1.1 Create the tracking file in `docs/`
- [x] 1.2 Scaffold `web/` with Next.js, TypeScript and Tailwind (without a nested git repo)
- [x] 1.3 Add `better-sqlite3`; git-ignore the database, `node_modules` and `.next`
- [x] 1.4 Shared layout and navigation, light and dark

### Phase 2: Database and seeder
- [x] 2.1 Schema and connection (`web/src/lib/db.ts`)
- [x] 2.2 Markdown parser: domain, options, answers, notes, explanation, sources (`web/scripts/seed.ts`)
- [x] 2.3 `npm run seed`: one transaction, safe to re-run, stops with a clear message on a malformed question
- [x] 2.4 Confirm 950 questions: 136 / 226 / 385 / 203 by domain

### Phase 3: Exam engine
- [x] 3.1 Random pick by domain weights, no repeats within an exam (`web/src/lib/exam.ts`)
- [x] 3.2 Start, save answer, flag and submit as server actions
- [x] 3.3 Scoring, total and per domain
- [x] 3.4 Server-side time limit: late answers rejected, expired exams submitted when next opened

### Phase 4: Exam preparation UI
- [x] 4.1 Home page with both modes and resume
- [x] 4.2 Question screen: single choice, multiple choice with a "Select TWO" limit, saved on each click
- [x] 4.3 Countdown, question grid, flagging, submit confirmation
- [x] 4.4 Practice mode: choose domain and question count, instant feedback
- [x] 4.5 Usable by keyboard and on a phone

### Phase 5: Results and lists
- [x] 5.1 Result page with domain breakdown and question review
- [x] 5.2 Submissions list with mode filter
- [x] 5.3 History: score trend and domain accuracy, exams separate from practice
- [x] 5.4 All questions: search, domain filter, pages

### Phase 6: Final check
- [x] 6.1 Lint, type check and production build pass
- [x] 6.2 Full run-through in the running app (see below)
- [x] 6.3 Setup and run steps added to the tracking file

### Phase 7: Focus on weak spots
- [x] 7.1 Exams and practice favour questions last answered wrong or not attempted yet
- [x] 7.2 Domain split kept; wrong ones take up to half the places so new ones still appear
- [x] 7.3 Home page shows how many are wrong and not attempted
- [x] 7.4 Questions page: filter by wrong, not attempted or right
- [x] 7.5 Practice: only wrong or only not attempted questions
- [x] 7.6 Result review: separate filters for wrong and not attempted

### Phase 8: Mobile app (React Native)
- [x] 8.1 Expo app in `mobile/` with SQLite on the phone, no login, works offline
- [x] 8.2 Questions bundled from the same Markdown file and parser as the web app
- [x] 8.3 Question updates imported on the next start, results kept
- [x] 8.4 Exam: 65 questions by domain, 90 minutes, auto-submit, flags, resume
- [x] 8.5 Practice: domain, count and question type, instant feedback
- [x] 8.6 Favour wrong and not attempted questions
- [x] 8.7 Result review, submissions, history, and all questions with search and filters
- [x] 8.8 Checked on an iOS simulator and an Android emulator, in light and dark

## Setup and run

### Web app

Needs Node.js 24. From the `web` folder:

```bash
npm install
npm run seed
npm run dev
```

Open <http://localhost:3000>.

- **Update the questions:** edit `docs/aws-clf-c02-questions-answers.md`, then run `npm run seed` again. Your results are kept.
- **Your data:** everything is in `web/data/`, which git ignores. To back it up, stop the app and copy that folder.
- **Faster version:** run `npm run build`, then `npm start`.

### Mobile app

Needs Node.js 24, plus Xcode (iOS) or Android Studio (Android) for a simulator. From the `mobile` folder:

```bash
npm install
npm start
```

Then press `i` for iOS or `a` for Android, or scan the QR code with the Expo Go app on your phone. Expo Go must support Expo SDK 58.

- **Update the questions:** edit the Markdown file, then run `npm run questions`. The app imports them the next time it starts.
- **Your data:** it stays on the phone and is separate from the web app. Deleting the app (or Expo Go) deletes it.
