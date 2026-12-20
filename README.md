# Pulse - Real-Time Global Chat

Pulse is a small, modern chat app with a single global room. It exists to show how real-time
communication with **Socket.IO** works end to end:

- Sign up with only a display name, an avatar icon and an avatar color (no passwords, no email)
- Send messages that appear instantly for everyone
- See who is online and who has left (online / offline members list)
- See who is typing ("Alex, Sarah and 2 others are typing...")
- Connection indicator (Connected / Reconnecting / Disconnected) with automatic resync
- Four themes: Light, Dark, Midnight and Forest
- Responsive layout: the members list becomes a drawer on small screens

There is no database. All data lives in the server's memory and is gone when the server restarts.

## Technology stack

| Part     | Technologies                                                            |
| -------- | ----------------------------------------------------------------------- |
| Frontend | React 19, Vite, JavaScript, plain CSS (CSS variables), Socket.IO Client, Lucide React |
| Backend  | Node.js, Express, Socket.IO, JavaScript (ES modules)                    |
| Storage  | In-memory JavaScript `Map`, `Set` and arrays                            |

## Project structure

```
.
├── package.json              # helper scripts to run both apps together
├── server/
│   ├── .env.example
│   └── src/
│       ├── index.js          # Express + Socket.IO setup, CORS, /health
│       ├── config.js         # environment variables and timing settings
│       ├── data/
│       │   ├── constants.js  # allowed avatars, colors and length limits
│       │   └── store.js      # in-memory users, sessions, messages, typing
│       ├── sockets/
│       │   ├── index.js            # wires handlers to each connection
│       │   ├── sessionHandlers.js  # register, resume, leave, presence
│       │   ├── messageHandlers.js  # send messages, load history
│       │   ├── typingHandlers.js   # typing start / stop with auto-expiry
│       │   └── broadcast.js        # helpers that push state to all clients
│       └── utils/
│           ├── validation.js       # validates all client input
│           └── socketHelpers.js    # safe handler wrapper, auth lookup
└── client/
    ├── .env.example
    └── src/
        ├── main.jsx, App.jsx
        ├── context/ChatContext.jsx  # the socket connection and shared chat state
        ├── pages/                   # SignUpPage, ChatPage, SplashPage
        ├── components/              # Header, MessageList, MessageInput, UsersSidebar, ...
        ├── hooks/                   # useTheme, useTypingEmitter, useDismiss
        ├── utils/                   # socket instance, avatars, formatting, session storage
        └── styles/                  # themes.css (CSS variables) and component styles
```

## Getting started

Requirements: **Node.js 22.9 or newer** and npm.

### 1. Install

```bash
npm run install:all
```

This installs the root helper (`concurrently`) and the dependencies of `server/` and `client/`.
You can also install each part on its own with `npm install` inside `server/` and `client/`.

### 2. Run both apps

```bash
npm run dev
```

Then open **http://localhost:5173**. To try the real-time features, open a second browser window
(or a private window) next to the first one and sign up as another person.

### Run the backend only

```bash
cd server
npm run dev      # restarts on file changes
# or
npm start
```

The server listens on http://localhost:3001. `GET /health` returns basic counts.

### Run the frontend only

```bash
cd client
npm run dev
```

Vite serves the app on http://localhost:5173. `npm run build` creates a production build in `client/dist`.

## Environment variables

Both apps work without any configuration. To change the defaults, copy the example files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**server/.env**

| Variable              | Default                                           | Description                                  |
| --------------------- | ------------------------------------------------- | -------------------------------------------- |
| `PORT`                | `3001`                                            | Port of the HTTP and Socket.IO server        |
| `CLIENT_ORIGIN`       | `http://localhost:5173,http://127.0.0.1:5173`     | Comma-separated origins allowed by CORS      |
| `DISCONNECT_GRACE_MS` | `3000`                                            | How long a user stays online after their last tab disconnects |

**client/.env**

| Variable          | Default                 | Description                 |
| ----------------- | ----------------------- | --------------------------- |
| `VITE_SERVER_URL` | `http://localhost:3001` | URL of the Pulse backend    |

## How Socket.IO communication works

The browser opens one Socket.IO connection, managed in `client/src/context/ChatContext.jsx`.
The server is always the source of truth. The client never adds a message or a user on its own;
it only shows what the server sends.

```
 Browser A                       Server                         Browser B
    |  message:send {content} ---->  |                               |
    |                                |  validate, create message     |
    |  <---- message:new {message}   |  ---- message:new {message} ->|
    |  <---- ack {ok, message}       |                               |
```

1. **Signing in.** The client sends `user:register`. The server validates the data, creates
   the user, and answers with a secret **session token** plus a full snapshot (users, latest
   messages, typing users). The socket then joins the chat room. Only signed-in sockets are in
   that room, so visitors on the sign-up screen receive nothing.
2. **Sessions.** The token is kept in `sessionStorage`. Each time the socket connects (first
   load, page refresh or automatic reconnect), the client sends `session:resume` with the token.
   The server attaches the new socket to the *existing* user, so no duplicate is created, and
   sends a fresh snapshot. Anything missed while offline appears.
3. **Identity.** The token is separate from the public user id that everyone can see. The server
   finds the sender from the socket's session and ignores any `userId` or `username` in a payload.
4. **Acknowledgements.** Actions use Socket.IO acknowledgements with a timeout. The message
   input is cleared only after the server confirms delivery. While disconnected, sending is
   disabled and a banner explains that messages cannot be sent.

### Socket events

**Client to server** (events marked *ack* answer through an acknowledgement callback)

| Event              | Payload               | Description |
| ------------------ | --------------------- | ----------- |
| `user:register`    | `{ name, avatar, avatarColor }` | *ack* Validates and creates a user. Answers `{ ok, sessionToken, user, users, messages, hasMore, typing }` or `{ ok: false, error }` |
| `session:resume`   | `{ sessionToken }`    | *ack* Re-attaches this socket to an existing user and returns the same snapshot |
| `message:send`     | `{ content }`         | *ack* Validates (1 to 1000 characters after trimming) and broadcasts the message |
| `messages:history` | `{ before }`          | *ack* Returns up to 50 messages older than message id `before` |
| `typing:start`     | none                  | The user is typing (sent at most every 3 seconds while typing) |
| `typing:stop`      | none                  | The user stopped typing (2 seconds idle, message sent, or input left) |
| `user:leave`       | none                  | *ack* Leave the chat: revokes the session and marks the user offline |

**Server to client** (only sent to signed-in sockets)

| Event            | Payload               | Description |
| ---------------- | --------------------- | ----------- |
| `message:new`    | message object        | A new chat message or system message ("Alex joined the chat.") |
| `users:update`   | array of users        | The full member list after anyone joins, leaves, connects or disconnects |
| `typing:update`  | `[{ id, name }]`      | Users currently typing (each client hides its own name) |
| `session:ended`  | `{ reason }`          | This user left the chat from another tab |

### Presence and typing details

- A user can have several tabs open. They are online while at least one tab is connected.
- When the last tab disconnects, the user stays online for a 3 second grace period. A page refresh
  therefore does not show "left" and "joined" messages. After the grace period the user moves to
  **Offline** and everyone sees "Name left the chat."
- Display names must be unique among online users, ignoring case.
- Typing state is cleared when a message is sent, when the user disconnects, or automatically
  after 5 seconds without a heartbeat, so it never gets stuck.

## In-memory storage and its limitations

`server/src/data/store.js` keeps everything in plain JavaScript structures:

| Data         | Structure                   | Fields |
| ------------ | --------------------------- | ------ |
| Users        | `Map` (id to user)          | `id`, `socketIds` (a `Set`, empty while offline), `name`, `avatar`, `avatarColor`, `isOnline`, `joinedAt`, `lastSeen` |
| Sessions     | `Map` (token to user id)    | secret token, never sent to other clients |
| Messages     | Array, oldest first         | `id`, `type` (`user` / `system`), `userId`, `username`, `avatar`, `avatarColor`, `content`, `createdAt` |
| Typing users | `Set` of user ids           | |

Limitations, which are expected for a learning project:

- **Restarting the server erases everything**: users, messages and sessions. Open browsers
  reconnect, find that their session is no longer valid, and ask the user to sign up again.
- Only the latest **1000 messages** are kept, to bound memory use.
- It runs as a single process. Several server instances would need a shared store
  (for example Redis with the Socket.IO Redis adapter).
- There is no real authentication. Anyone who has the session token of a tab can act as that user.
  The token stays in that tab's `sessionStorage` and is never broadcast.

## Themes

The theme selector (palette icon in the header and on the sign-up screen) switches between
Light, Dark, Midnight and Forest. Each theme is a set of CSS variables in
`client/src/styles/themes.css`. The choice is saved in `localStorage` and applied before React
renders, so the page never flashes the wrong theme.
