https://ai-chatbot-two-dusky-52.vercel.app/

# My AI

A simple AI chat app I built with plain HTML, CSS and JavaScript on the front, and Node.js + Express on the back. The AI replies come from Google's Gemini API.

![My AI screenshot](Screenshot_2026-12-12-00-45-58-42_40deb401b9ffe8e1df2f1cc5ba480b12.jpg)

## What it can do

- Chat with an AI and get replies in the same language you write in
- Keeps the conversation context, so you can ask follow-up questions
- Sidebar with chat history, search, and a delete button for each chat
- Code in replies is shown in proper code blocks, with a copy button
- Dark and light theme (it remembers your choice)
- Export any chat as a `.txt` file
- Suggestion buttons on the welcome screen
- Works on mobile, the sidebar slides in from the side
- Your chats are saved in the browser, so they are still there after a refresh

## Built with

- **Frontend:** HTML, CSS, vanilla JavaScript
- **Backend:** Node.js, Express
- **AI:** Google Gemini API
- **Extras:** `dotenv` for secrets, `cors`, `express-rate-limit` to protect the API quota

## Project structure

```
my-ai-backend/
├── public/              frontend files
│   ├── index.html
│   ├── style.css
│   └── script.js
├── server.js            backend (Express server and the /api/chat route)
├── package.json
├── .env.example         sample env file (no real key in it)
├── .gitignore
└── README.md
```

## Getting started

You need [Node.js](https://nodejs.org) version 18 or newer.

**1. Clone the repo**

```bash
git clone https://github.com/Anas8432/REPO-NAME.git
cd REPO-NAME
```

**2. Install packages**

```bash
npm install
```

**3. Add your API key**

Get a free key from [Google AI Studio](https://aistudio.google.com/apikey). Then copy `.env.example` to a new file called `.env` and fill it in:

```
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=5000
```

Never share your `.env` file or push it to GitHub. It is already listed in `.gitignore`.

**4. Start the server**

```bash
npm run dev
```

Now open [http://localhost:5000](http://localhost:5000) in your browser. The backend also serves the frontend, so there is nothing else to start.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Your Gemini API key |
| `GEMINI_MODEL` | No | Model name. Default is `gemini-2.5-flash` |
| `PORT` | No | Port for the server. Default is `5000` |

## API

**`POST /api/chat`**

Request body:

```json
{
  "message": "What is a closure in JavaScript?",
  "history": [
    { "role": "user", "content": "Hi" },
    { "role": "assistant", "content": "Hello! How can I help?" }
  ]
}
```

Response:

```json
{ "reply": "A closure is..." }
```

If something goes wrong, you get `{ "error": "..." }` with a message that the chat window shows.

**`GET /api/health`** returns the server status and the model in use.

A few limits are built in: messages can be up to 8000 characters, the last 20 messages are sent as context, and each IP can make 30 requests per minute.

## Common problems

- **`GEMINI_API_KEY is missing`**: check that the file is named `.env` (not `.env.txt`) and sits next to `server.js`.
- **Port already in use**: change `PORT` in `.env` to something else, like `5001`.
- **"Gemini rejected the request"**: your API key or model name is wrong. Model names change over time, so check the current list in Google AI Studio.
- **"Quota reached"**: the free limit is used up. Wait a while and try again.

## Author

Made by [Anas](https://github.com/Anas8432).github.com/Anas8432).
