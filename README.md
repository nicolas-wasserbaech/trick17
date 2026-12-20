<p align="center">
  <img src="src/assets/trick17-logo.png" alt="Trick17 logo: a playing card showing a 17 and a spade" width="160">
</p>

# Trick17

A web app that uses an LLM to automatically turn lecture slides into flashcards. Upload your slides, and Trick17 creates a study set for your exam, based on what the slides actually say.

**Live app**: https://trick17.lovable.app

You can try it without an account. The app's interface is in German.

## Screenshots

**Flashcards** generated from a set of lecture slides on measurement technology:

![Trick17 flashcard view: a sidebar with slide sets and folders, and a flashcard showing a question, with buttons for bookmarks and navigation](docs/screenshots/flashcards.png)

**Multiple-choice quiz** from the same slides:

![Trick17 multiple-choice view: a question with four answer options, all marked correct, and a progress indicator for 14 questions](docs/screenshots/mc-quiz.png)

## Features

- **Flashcards from slides**: the LLM is instructed to cover all relevant content, stay close to the original wording and not add outside information.
- **Multiple-choice quizzes**: questions with four options and one or more correct answers, plus a few transfer questions.
- **Control over generation**: deselect individual slides and add your own instructions, such as "focus on chapter 3".
- **AI chat**: ask about the current card, question or slide. If you point out a mistake, the chat can correct the card or question for you.
- **Bookmarks**: mark difficult cards and review only those.
- **Accounts**: sign in to save your sets and organize them in folders. Guest sets are lost when the page is reloaded.

Besides PDF, the app accepts Word (`.docx`), Markdown, Jupyter notebooks and plain text files.

## How it works

1. The browser extracts the text from the uploaded file, slide by slide.
2. The text of the selected slides is sent to a Supabase Edge Function, which prompts the LLM (Gemini 3 Flash).
3. The LLM returns the cards as structured data through a function call, so the app can use them directly.
4. Sets are stored in the database for signed-in users, or kept in memory for guests.

**Limitations:** only text is sent to the LLM. It is told that a slide contains images, but cannot see them. Text beyond 60,000 characters per upload is cut off. As with any LLM output, check the cards against your slides.

## Tech stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Postgres, authentication, file storage, Edge Functions)
- **LLM**: Gemini 3 Flash through the Lovable AI Gateway
- **Document parsing**: PDF.js, Mammoth

## Run locally

You need Node.js and npm.

```sh
git clone <this-repository-url>
cd <repository-name>
npm install
npm run dev
```

The frontend connects to the Supabase project configured in `.env`. To use your own backend, change the values there, apply the database migrations and deploy the functions in `supabase/functions` with a `LOVABLE_API_KEY` secret.

Run the tests with `npm test`.

