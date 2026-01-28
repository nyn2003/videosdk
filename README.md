# VideoSDK Room Switching Demo

A React web application demonstrating participant room switching capabilities using VideoSDK React SDK. This project showcases both normal room switching and media relay functionality.

## Features

- ✅ Join Room A or Room B
- ✅ Normal room switching (leave current room, join new room)
- ✅ Media relay room switching (maintain connection to primary room while connecting to secondary room)
- ✅ Real-time audio/video display for local and remote participants
- ✅ Mic and webcam controls
- ✅ No page reload required - all switching handled via React state and VideoSDK APIs

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- VideoSDK account with valid token

## Project Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```env
VITE_VIDEOSDK_TOKEN=your_videosdk_token_here
```

**Important:** Replace `your_videosdk_token_here` with your actual VideoSDK token. The token should be a valid JWT token generated from your VideoSDK dashboard.

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or the port shown in your terminal).

### 4. Build for Production

```bash
npm run build
```

### 5. Create Repo and Push to Remote (repo name: `videosdk`)

From the project root:

```bash
git init
git add .
git commit -m "Initial commit: VideoSDK room switching demo"
git remote add origin https://github.com/YOUR_USERNAME/videosdk.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username (or org). For full options (SSH, one-liner, org repos), see [GIT_SETUP.md](./GIT_SETUP.md).

## Project Structure

```
src/
├── components/
│   ├── ParticipantView.tsx    # Displays individual participant audio/video
│   ├── Controls.tsx           # Meeting controls (mic, webcam, leave)
│   └── Room.tsx              # Room container displaying all participants
├── hooks/
│   └── useMediaRelay.ts      # Custom hook for media relay functionality
├── App.tsx                   # Main application component
├── main.tsx                  # Application entry point
└── App.css                   # Application styles
```

## How It Works

### Normal Room Switching

**Process:**

1. User clicks "Switch to Room A" or "Switch to Room B"
2. The application calls `leave()` on the current meeting instance
3. React state is updated with the new `roomId`
4. A new `MeetingProvider` is mounted with the new room ID
5. The meeting automatically joins the new room (via `joinWithoutUserInteraction={true}`)

**Characteristics:**
- ✅ Clean transition between rooms
- ⚠️ Brief AV interruption during switch (expected behavior)
- ✅ No page reload required
- ✅ State managed entirely in React

### Media Relay Room Switching

**Concept:**
Media relay allows a participant to maintain their connection to Room A while simultaneously connecting to Room B. The same audio/video tracks from Room A are reused and published to Room B, allowing participants in Room B to see/hear the relayed participant.

**Implementation:**
1. User clicks "Relay My Media to Room B"
2. The application maintains the existing `MeetingProvider` for Room A
3. A second `MeetingProvider` is created for Room B
4. Both providers are rendered simultaneously
5. The `useMediaRelay` hook attempts to capture tracks from Room A and publish them to Room B

**Characteristics:**
- ✅ Dual connection maintained
- ⚠️ SDK limitations may prevent full track reuse
- ✅ Concept demonstrated even if relay is partial
- ✅ Both rooms visible simultaneously in UI

---

## Normal Switching vs Media Relay Switching

| Aspect | Normal Switching | Media Relay Switching |
|--------|------------------|------------------------|
| **What it does** | Leaves the current room and joins another. You are in one room at a time. | Stays in the current room and also joins a second room. You are in two rooms at once. |
| **Connections** | One active meeting (one `MeetingProvider`). | Two active meetings (two `MeetingProviders`). |
| **How you switch** | Click "Switch to Room A" or "Switch to Room B". The app calls `leave()` on the current meeting, then joins the target room. | Click "Relay My Media to Room B". The app keeps the current room and mounts a second `MeetingProvider` for the target room. |
| **AV during switch** | Brief interruption (1–3 s) while leaving and rejoining. | No interruption; you keep your main room and add a second. |
| **Use case** | Moving from one room to another (e.g. breakout rooms, waiting room → main room). | Being in two rooms at once (e.g. broadcasting yourself into another room, “ghost” or observer in a second room). |
| **Leaving** | You are removed from the previous room when you switch. | You remain in the first room; you can leave the relay room separately or turn off relay. |
| **UI** | Single "Room: …" section. One set of participants. | Two sections when relay is on: primary room + relay room. |
| **Complexity** | Single meeting lifecycle: leave → join. | Two meeting lifecycles, track capture/relay logic, and cleanup for both. |

**When to use which**

- **Normal switching:** Use when you want to move from Room A to Room B and stop being in Room A (e.g. “Switch to Room B”).
- **Media relay:** Use when you want to stay in Room A but also appear or listen in Room B (e.g. “Relay My Media to Room B”).

---

## Limitations and Challenges

### Normal Room Switching

1. **AV Interruption**
   - Brief interruption occurs when leaving one room and joining another
   - This is expected behavior and cannot be avoided with normal switching
   - Duration: typically 1-3 seconds

2. **State Synchronization**
   - Must ensure proper cleanup of previous meeting before joining new one
   - React state updates must be synchronized with VideoSDK lifecycle

### Media Relay Room Switching

1. **SDK Limitations**
   - VideoSDK React SDK may not fully support reusing existing MediaStreamTracks
   - The SDK typically creates new tracks when enabling mic/webcam
   - True track reuse may require lower-level WebRTC APIs

2. **Dual Connection Complexity**
   - Managing two `MeetingProvider` instances simultaneously
   - Ensuring proper cleanup when relay is stopped
   - Potential resource consumption (bandwidth, CPU)

3. **Track Capture Challenges**
   - Capturing tracks from one meeting and publishing to another
   - SDK may not expose direct track access APIs
   - May require workarounds or partial implementations

4. **Best-Effort Implementation**
   - The current implementation demonstrates the concept
   - Full relay functionality may require SDK updates or alternative approaches
   - Comments in code indicate where SDK limitations exist
