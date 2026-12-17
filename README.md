# PrepPilot AI

A responsive AI-assisted interview preparation platform built with HTML5, CSS3, vanilla JavaScript, Node.js/Express and the Google Gemini API.

## Features
- Dashboard with quiz, interview, average-score and learning-progress statistics.
- Topic quizzes across HTML, CSS, JavaScript, Python, Java, SQL, DBMS, DSA, OOP, OS, Networks, React and Spring Boot.
- Difficulty and question-count selection, answer explanations, scoring and saved quiz history.
- Five-question mock interviews for common developer roles.
- AI answer evaluation with scores for technical correctness, clarity, communication, relevance and completeness.
- Progress history, subject-wise performance and profile preferences.
- Light/dark appearance and LocalStorage persistence.
- Gemini API key stays on the server, not in browser JavaScript.

## Requirements
- Node.js 18 or later.
- A Gemini API key from Google AI Studio to enable live AI features.

## Run locally (Windows PowerShell)
1. Extract the ZIP folder.
2. Open the extracted `preppilot-ai` folder in VS Code.
3. Open Terminal in VS Code.
4. Run:
   ```powershell
   npm install
   ```
5. Copy `.env.example` to `.env`.
   ```powershell
   Copy-Item .env.example .env
   ```
6. Open `.env` and replace `replace_with_your_gemini_api_key` with your own key.
7. Start the app:
   ```powershell
   npm start
   ```
8. Open `http://localhost:3000`.

Never paste your API key into `public/js` files, commit `.env`, or share it in screenshots. If a key has already been published in a public repository, revoke it and create a new one.

## Deploy
This app requires a Node.js server because Gemini requests are proxied through `/api/gemini`. Deploy the repository to a Node-compatible host such as Render or Railway, set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` as environment variables in the host dashboard, and deploy. Do not upload `.env`.

## Data and privacy
Quiz and interview history are saved in the browser's LocalStorage. This starter version does not include accounts, cloud sync or a database. Clearing browser data removes local progress. Do not store sensitive personal information.

## Current limitations
- The interview report evaluates each submitted answer individually. It is a learning aid, not a hiring decision.
- When Gemini is not configured, the app uses limited sample/demo questions and clearly labels the fallback in the quiz flow.
- This project is a single-page interface with sidebar navigation rather than separate HTML pages.
