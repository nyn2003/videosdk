import { useMemo } from 'react';
import { useMeeting } from '@videosdk.live/react-sdk';
import ParticipantView from './ParticipantView';
import Controls from './Controls';

interface RoomProps {
  roomId: string;
  onLeave: () => void;
}

/**
 * Room Component
 * Displays all participants in a room and provides controls.
 * VideoSDK's participants Map includes the local participant; we exclude them
 * and deduplicate by id so each participant appears exactly once.
 */
export default function Room({ roomId, onLeave }: RoomProps) {
  const { localParticipant, participants } = useMeeting();

  const remoteParticipants = useMemo(() => {
    const all = participants
      ? (participants instanceof Map
          ? Array.from(participants.values())
          : Array.isArray(participants)
            ? participants
            : Object.values(participants))
      : [];
    const localId = localParticipant?.id;
    const remotes = localId ? all.filter((p) => p.id !== localId) : all;
    // Deduplicate by participant.id so each participant appears exactly once
    const byId = new Map(remotes.map((p) => [p.id, p]));
    return Array.from(byId.values());
  }, [participants, localParticipant?.id]);

  return (
    <div style={{ 
      padding: '20px',
      border: '2px solid #646cff',
      borderRadius: '8px',
      margin: '20px 0',
      backgroundColor: '#1e1e1e'
    }}>
      <h2 style={{ marginTop: 0, color: '#646cff' }}>Room: {roomId}</h2>
      
      <div style={{ 
        display: 'flex', 
        flexWrap: 'wrap', 
        justifyContent: 'center',
        gap: '10px'
      }}>
        {/* Local Participant (only once) */}
        {localParticipant && (
          <ParticipantView 
            participantId={localParticipant.id} 
            isLocal={true}
          />
        )}
        
        {/* Remote Participants only — SDK's participants Map includes local, so we filter to avoid duplicate "You" / same name */}
        {remoteParticipants.map((participant) => (
          <ParticipantView 
            key={participant.id} 
            participantId={participant.id}
            isLocal={false}
          />
        ))}
      </div>
      
      <Controls onLeave={onLeave} />
    </div>
  );
}
