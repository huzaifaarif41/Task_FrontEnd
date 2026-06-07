# ChatApp Frontend

Vue 3 + Vite frontend for ChatApp. It connects to the ASP.NET Core SignalR backend and provides authentication, rooms, direct messages, notifications, typing indicators, edit/delete actions, join requests, and themed chat UI.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Setup

```powershell
cd "C:\Users\Huzaifa Arif\Desktop\chat_App_Dirs\frontend\Chap_App_Dirs"
npm install
```

## Run Dev Server

```powershell
npm run dev
```

Default URL:

```text
http://localhost:5173
```

## Build

```powershell
npm run build
```

## Preview Production Build

```powershell
npm run preview
```

## Environment

Configure the backend API base URL with:

```text
VITE_API_BASE_URL=http://localhost:5000
```

Example file:

```text
.env.example
```

## Main Frontend Flow

1. User logs in or registers.
2. Frontend stores `chat_token` and `chat_username` in local storage.
3. Frontend creates a SignalR connection to the backend hub.
4. Frontend registers the current user with the hub.
5. Sidebar loads rooms, direct-message users, unread counts, and join requests.
6. Chat window renders selected room or direct message history.
7. Messages, typing indicators, edits, deletes, room members, seen/delivered states, and join request updates arrive through SignalR events.

## Important UI Features

- Usernames are limited to 3 to 20 characters.
- New and edited messages are limited to 500 characters.
- Long message text wraps inside the message bubble.
- Message area scrolls vertically.
- Scrollbars are themed to match the dark layout.
- Rooms and direct messages have their own themed scroll areas.
- Buttons use pointer cursor on hover.
- Disabled buttons show a disabled cursor.
- Group room header has a members info hover panel.
- Room admins can add users from the selected room panel.
- Users already in the selected room are hidden from the Add User dropdown.

The current build passes. Vite may show SignalR/Rolldown annotation warnings from `@microsoft/signalr`; these warnings come from dependency comments and do not fail the build.

See the root `README.md` for backend setup, tests, message format, real-time flow, and improvement plan.
