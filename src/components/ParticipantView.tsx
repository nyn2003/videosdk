import { useEffect, useRef } from 'react';
import { useParticipant } from '@videosdk.live/react-sdk';

interface ParticipantViewProps {
  participantId: string;
  isLocal?: boolean;
}

/**
 * ParticipantView Component
 * Displays audio/video for a single participant (local or remote)
 */
export default function ParticipantView({ participantId, isLocal = false }: ParticipantViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const {
    micOn,
    webcamOn,
    micStream,
    webcamStream,
    displayName,
    consumeWebcamStreams,
    consumeMicStreams,
  } = useParticipant(participantId);

  // For remote participants, request webcam/mic streams so they start flowing
  useEffect(() => {
    if (!isLocal) {
      consumeWebcamStreams?.();
      consumeMicStreams?.();
    }
  }, [isLocal, consumeWebcamStreams, consumeMicStreams]);

  // Handle webcam stream
  // VideoSDK useParticipant returns Stream objects (not MediaStream). Stream has a .track (MediaStreamTrack).
  useEffect(() => {
    if (!videoRef.current) return;

    if (webcamStream && webcamOn) {
      let streamToUse: MediaStream | null = null;

      if (webcamStream instanceof MediaStream) {
        streamToUse = webcamStream;
      } else if (webcamStream instanceof MediaStreamTrack) {
        streamToUse = new MediaStream([webcamStream]);
      } else if ((webcamStream as { track?: MediaStreamTrack }).track) {
        // VideoSDK Stream type: has .track (MediaStreamTrack)
        const track = (webcamStream as { track: MediaStreamTrack }).track;
        streamToUse = new MediaStream([track]);
      }

      if (streamToUse) {
        videoRef.current.srcObject = streamToUse;
        videoRef.current.play().catch((error) => {
          console.error('Error playing video:', error);
        });
      } else {
        videoRef.current.srcObject = null;
      }
    } else {
      videoRef.current.srcObject = null;
    }
  }, [webcamStream, webcamOn]);

  // Handle mic stream
  // VideoSDK useParticipant returns Stream objects (not MediaStream). Stream has a .track (MediaStreamTrack).
  useEffect(() => {
    if (!audioRef.current) return;

    if (micStream && micOn) {
      let streamToUse: MediaStream | null = null;

      if (micStream instanceof MediaStream) {
        streamToUse = micStream;
      } else if (micStream instanceof MediaStreamTrack) {
        streamToUse = new MediaStream([micStream]);
      } else if ((micStream as { track?: MediaStreamTrack }).track) {
        // VideoSDK Stream type: has .track (MediaStreamTrack)
        const track = (micStream as { track: MediaStreamTrack }).track;
        streamToUse = new MediaStream([track]);
      }

      if (streamToUse) {
        audioRef.current.srcObject = streamToUse;
        audioRef.current.play().catch((error) => {
          console.error('Error playing audio:', error);
        });
      } else {
        audioRef.current.srcObject = null;
      }
    } else {
      audioRef.current.srcObject = null;
    }
  }, [micStream, micOn]);

  return (
    <div style={{ 
      border: '2px solid #646cff', 
      borderRadius: '8px', 
      padding: '10px', 
      margin: '10px',
      backgroundColor: '#1a1a1a',
      minWidth: '300px'
    }}>
      <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
        {isLocal ? 'You' : displayName || `Participant ${participantId.slice(0, 8)}`}
      </div>
      <div style={{ marginBottom: '4px', fontSize: '0.9em' }}>
        Mic: {micOn ? '🟢 On' : '🔴 Off'} | Webcam: {webcamOn ? '🟢 On' : '🔴 Off'}
      </div>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        style={{
          width: '100%',
          maxWidth: '400px',
          borderRadius: '4px',
          backgroundColor: '#000',
          minHeight: '225px',
          objectFit: 'contain',
          ...(isLocal ? { transform: 'scaleX(-1)', WebkitTransform: 'scaleX(-1)' } : {})
        }}
      />
      <audio ref={audioRef} autoPlay playsInline muted={isLocal} />
    </div>
  );
}
