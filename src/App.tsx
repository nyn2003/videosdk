import { useState, useCallback, useRef, useEffect } from 'react';
import { MeetingProvider, useMeeting } from '@videosdk.live/react-sdk';
import Room from './components/Room';
import { useMediaRelay } from './hooks/useMediaRelay';
import { createMeeting } from './utils/meetingUtils';
import './App.css';

const VIDEOSDK_TOKEN = import.meta.env.VITE_VIDEOSDK_TOKEN;

if (!VIDEOSDK_TOKEN) {
  console.error('VITE_VIDEOSDK_TOKEN is not set in environment variables');
}

// Room names (we'll create actual meeting IDs for these)
const ROOM_A_NAME = 'room-a';
const ROOM_B_NAME = 'room-b';

/**
 * MeetingContainer Component
 * Handles the actual meeting logic within MeetingProvider context.
 * Reports the meeting instance to parent so parent can call leave() before switching rooms.
 * Calls leave() on unmount so we always leave the current room when this component is torn down.
 */
function MeetingContainer({
  roomId,
  onLeave,
  onMeetingReady,
  isRelayMode = false,
}: {
  roomId: string;
  onLeave: () => void;
  onMeetingReady?: (meeting: any) => void;
  isRelayMode?: boolean;
}) {
  const { join, leave, meeting } = useMeeting();
  const { captureTracks, publishTracksToMeeting, isRelaying } = useMediaRelay();
  const hasJoinedRef = useRef(false);

  // Tell parent about meeting so it can call leave() before switching rooms
  useEffect(() => {
    if (meeting) {
      onMeetingReady?.(meeting);
    }
  }, [meeting, onMeetingReady]);

  // When we unmount (e.g. user switched rooms), leave the meeting so we're removed from the previous room
  useEffect(() => {
    return () => {
      try {
        leave();
      } catch (e) {
        // ignore if meeting already torn down
      }
    };
  }, [leave]);

  // Reset join flag when roomId changes
  useEffect(() => {
    hasJoinedRef.current = false;
  }, [roomId]);

  // Auto-join meeting when meeting object is available
  useEffect(() => {
    if (!hasJoinedRef.current && meeting) {
      hasJoinedRef.current = true;
      join();
    }
  }, [meeting, join]);

  // Handle relay mode
  const handleRelaySetup = useCallback(async () => {
    if (isRelayMode && meeting) {
      await captureTracks(meeting);
    }
  }, [isRelayMode, meeting, captureTracks]);

  useEffect(() => {
    if (isRelayMode && meeting) {
      handleRelaySetup();
    }
  }, [isRelayMode, meeting, handleRelaySetup]);

  return <Room roomId={roomId} onLeave={onLeave} />;
}

/**
 * Main App Component
 * Manages room switching and media relay logic
 */
function App() {
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const [relayRoom, setRelayRoom] = useState<string | null>(null);
  const [isRelayMode, setIsRelayMode] = useState(false);
  const [isCreatingMeeting, setIsCreatingMeeting] = useState(false);
  const [meetingIds, setMeetingIds] = useState<{ [key: string]: string }>({});
  const meetingRef = useRef<any>(null);
  const relayMeetingRef = useRef<any>(null);

  const setMeetingRef = useCallback((meeting: any) => {
    meetingRef.current = meeting;
  }, []);

  /**
   * Get or create meeting ID for a room name
   */
  const getOrCreateMeetingId = useCallback(async (roomName: string): Promise<string | null> => {
    // Check if we already have a meeting ID for this room
    if (meetingIds[roomName]) {
      return meetingIds[roomName];
    }

    // Create a new meeting
    if (!VIDEOSDK_TOKEN) {
      console.error('VideoSDK token not available');
      return null;
    }

    try {
      setIsCreatingMeeting(true);
      const meetingId = await createMeeting(VIDEOSDK_TOKEN);
      setMeetingIds(prev => ({ ...prev, [roomName]: meetingId }));
      return meetingId;
    } catch (error) {
      console.error(`Failed to create meeting for ${roomName}:`, error);
      // Fallback: use room name as meeting ID (may not work, but allows testing)
      console.warn(`Falling back to room name as meeting ID: ${roomName}`);
      return roomName;
    } finally {
      setIsCreatingMeeting(false);
    }
  }, [meetingIds]);

  /**
   * Normal Room Switching
   * Leaves current room and joins new room
   */
  const handleNormalSwitch = useCallback(async (targetRoomName: string) => {
    // Get the actual meeting ID for the target room
    const targetMeetingId = meetingIds[targetRoomName] || await getOrCreateMeetingId(targetRoomName);
    
    if (!targetMeetingId) {
      console.error(`Failed to get meeting ID for ${targetRoomName}`);
      return;
    }

    if (currentRoom === targetMeetingId) {
      console.log(`Already in ${targetRoomName}`);
      return;
    }

    // Leave current room before switching so we're removed from the previous room
    if (currentRoom) {
      try {
        meetingRef.current?.leave();
      } catch (error) {
        console.error('Error leaving room:', error);
      }
      meetingRef.current = null;
    }

    // Update state to trigger new room join
    setCurrentRoom(targetMeetingId);
    setIsRelayMode(false);
    setRelayRoom(null);
  }, [currentRoom, meetingIds, getOrCreateMeetingId]);

  /**
   * Media Relay Room Switching
   * Maintains connection to Room A while also connecting to Room B
   */
  const handleMediaRelay = useCallback(async (targetRoomName: string) => {
    if (!currentRoom) {
      console.error('No primary room to relay from');
      return;
    }

    // Get or create meeting ID for target room
    const targetMeetingId = meetingIds[targetRoomName] || await getOrCreateMeetingId(targetRoomName);
    
    if (!targetMeetingId) {
      console.error(`Failed to get meeting ID for ${targetRoomName}`);
      return;
    }

    if (currentRoom === targetMeetingId) {
      console.log('Cannot relay to the same room');
      return;
    }

    // Set relay mode
    setIsRelayMode(true);
    setRelayRoom(targetMeetingId);

    console.log(`Media Relay: Staying in ${currentRoom}, also connecting to ${targetMeetingId}`);
    // Note: Full media relay requires dual MeetingProvider setup
    // This is a simplified implementation showing the concept
  }, [currentRoom, meetingIds, getOrCreateMeetingId]);

  /**
   * Join a room
   */
  const handleJoinRoom = useCallback(async (roomName: string) => {
    if (currentRoom === roomName) {
      console.log(`Already in ${roomName}`);
      return;
    }

    // Leave current room before joining another so we're removed from the previous room
    if (currentRoom) {
      try {
        meetingRef.current?.leave();
      } catch (error) {
        console.error('Error leaving room:', error);
      }
      meetingRef.current = null;
    }

    // Get or create meeting ID
    const meetingId = await getOrCreateMeetingId(roomName);
    if (!meetingId) {
      console.error(`Failed to get meeting ID for ${roomName}`);
      return;
    }

    setCurrentRoom(meetingId);
    setIsRelayMode(false);
    setRelayRoom(null);
  }, [currentRoom, getOrCreateMeetingId]);

  /**
   * Leave current room
   */
  const handleLeaveRoom = useCallback(() => {
    if (meetingRef.current) {
      try {
        meetingRef.current.leave();
      } catch (error) {
        console.error('Error leaving room:', error);
      }
      meetingRef.current = null;
    }
    setCurrentRoom(null);
    setRelayRoom(null);
    setIsRelayMode(false);
  }, []);

  // Generate meeting config
  const getMeetingConfig = useCallback((roomId: string) => {
    return {
      meetingId: roomId,
      micEnabled: true,
      webcamEnabled: true,
      name: `User-${Date.now()}`,
    };
  }, []);

  return (
    <div style={{ 
      padding: '20px', 
      maxWidth: '1400px', 
      margin: '0 auto',
      minHeight: '100vh'
    }}>
      <h1 style={{ textAlign: 'center', color: '#646cff' }}>
        VideoSDK Room Switching Demo
      </h1>

      {/* Control Buttons */}
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        gap: '15px',
        marginBottom: '30px',
        padding: '20px',
        border: '2px solid #646cff',
        borderRadius: '8px',
        backgroundColor: '#1e1e1e'
      }}>
        <div style={{ marginBottom: '10px' }}>
          <h3 style={{ marginTop: 0, color: '#646cff' }}>Join Rooms</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button 
              onClick={() => handleJoinRoom(ROOM_A_NAME)}
              disabled={isCreatingMeeting || currentRoom === meetingIds[ROOM_A_NAME]}
              style={{
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: currentRoom === meetingIds[ROOM_A_NAME] ? '#4caf50' : '#646cff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: (isCreatingMeeting || currentRoom === meetingIds[ROOM_A_NAME]) ? 'not-allowed' : 'pointer',
                opacity: (isCreatingMeeting || currentRoom === meetingIds[ROOM_A_NAME]) ? 0.7 : 1
              }}
            >
              {isCreatingMeeting ? 'Creating...' : 'Join Room A'}
            </button>
            <button 
              onClick={() => handleJoinRoom(ROOM_B_NAME)}
              disabled={isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME]}
              style={{
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: currentRoom === meetingIds[ROOM_B_NAME] ? '#4caf50' : '#646cff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: (isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME]) ? 'not-allowed' : 'pointer',
                opacity: (isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME]) ? 0.7 : 1
              }}
            >
              {isCreatingMeeting ? 'Creating...' : 'Join Room B'}
            </button>
          </div>
        </div>

        <div>
          <h3 style={{ marginTop: 0, color: '#646cff' }}>Normal Room Switching</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button 
              onClick={() => handleNormalSwitch(ROOM_A_NAME)}
              disabled={!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_A_NAME]}
              style={{
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: (!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_A_NAME]) ? '#666' : '#ff9800',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: (!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_A_NAME]) ? 'not-allowed' : 'pointer'
              }}
            >
              Switch to Room A
            </button>
            <button 
              onClick={() => handleNormalSwitch(ROOM_B_NAME)}
              disabled={!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME]}
              style={{
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: (!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME]) ? '#666' : '#ff9800',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: (!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME]) ? 'not-allowed' : 'pointer'
              }}
            >
              Switch to Room B
            </button>
          </div>
        </div>

        <div>
          <h3 style={{ marginTop: 0, color: '#646cff' }}>Media Relay</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button 
              onClick={() => handleMediaRelay(ROOM_B_NAME)}
              disabled={!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME] || isRelayMode}
              style={{
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: (!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME] || isRelayMode) ? '#666' : '#9c27b0',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: (!currentRoom || isCreatingMeeting || currentRoom === meetingIds[ROOM_B_NAME] || isRelayMode) ? 'not-allowed' : 'pointer'
              }}
            >
              Relay My Media to Room B
            </button>
          </div>
          {isRelayMode && (
            <p style={{ color: '#9c27b0', marginTop: '10px', fontSize: '0.9em' }}>
              ⚠️ Relay Mode Active: Connected to {currentRoom} and {relayRoom}
              <br />
              <small>Note: Full media relay may be limited by SDK capabilities</small>
            </p>
          )}
        </div>

        {currentRoom && (
          <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#2a2a2a', borderRadius: '4px' }}>
            <strong>Current Room:</strong> {currentRoom}
            {isRelayMode && relayRoom && (
              <span> | <strong>Relay Room:</strong> {relayRoom}</span>
            )}
          </div>
        )}
      </div>

      {/* Meeting Provider and Room Display — key ensures stable identity per room */}
      {currentRoom && (
        <MeetingProvider
          key={currentRoom}
          config={{
            meetingId: currentRoom,
            micEnabled: true,
            webcamEnabled: true,
            // Unique name per join so multiple tabs/windows get different labels
            name: `User-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          }}
          token={VIDEOSDK_TOKEN}
          joinWithoutUserInteraction={true}
        >
          <MeetingContainer
            roomId={currentRoom}
            onLeave={handleLeaveRoom}
            onMeetingReady={setMeetingRef}
            isRelayMode={isRelayMode}
          />
        </MeetingProvider>
      )}

      {/* Relay Room Display (if in relay mode) */}
      {isRelayMode && relayRoom && (
        <div style={{ marginTop: '30px' }}>
          <MeetingProvider
            key={`relay-${relayRoom}`}
            config={{
              meetingId: relayRoom,
              micEnabled: true,
              webcamEnabled: true,
              name: `User-Relay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            }}
            token={VIDEOSDK_TOKEN}
            joinWithoutUserInteraction={true}
          >
            <MeetingContainer 
              roomId={relayRoom} 
              onLeave={() => {
                setIsRelayMode(false);
                setRelayRoom(null);
              }}
              isRelayMode={false}
            />
          </MeetingProvider>
        </div>
      )}

      {!currentRoom && (
        <div style={{ 
          textAlign: 'center', 
          padding: '40px',
          color: '#888',
          fontSize: '18px'
        }}>
          No room joined. Click "Join Room A" or "Join Room B" to start.
        </div>
      )}
    </div>
  );
}

export default App;
