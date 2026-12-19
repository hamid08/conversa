# Conversa Web

Frontend application for **Conversa**, a minimal AI-powered conversation platform.

Built with Next.js, React, and TypeScript.

## Technology Stack

- **Next.js 16**
- **React 19**
- **TypeScript**
- **Tailwind CSS**
- **Lucide React** – Icons

## Features

- User authentication
- Conversation listing and navigation
- Message sending and display
- Threaded message presentation
- Real-time message updates using Server-Sent Events (SSE)

## Prerequisites

- Node.js and npm
- Conversa API running and accessible

## Installation & Setup

Install dependencies:

```bash
npm install
```

Create a `.env.local` file based on `.env.example`.

Configure the backend API URL:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

Make sure the backend API is running before starting the frontend.

## Running the Application

Start the development server:

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

The frontend expects the backend API to be accessible at:

```text
http://localhost:3001
```

## Production Build

Build the application:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

The production server uses port `3000` by default.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

## Backend Integration

The frontend communicates with the Conversa API through the configured `NEXT_PUBLIC_API_URL`.

Authentication, conversation management, message operations, and real-time updates are handled through the backend API.

The frontend uses HTTP requests for API operations and Server-Sent Events (SSE) for real-time conversation updates.

## License

Private project. All rights reserved.