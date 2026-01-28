import { useMeeting } from '@videosdk.live/react-sdk';

interface ControlsProps {
  onLeave: () => void;
}

/**
 * Controls Component
 * Provides meeting controls (mic, webcam, leave)
 */
export default function Controls({ onLeave }: ControlsProps) {
  const { toggleMic, toggleWebcam, leave, micOn, webcamOn } = useMeeting();

  return (
    <div style={{ 
      display: 'flex', 
      gap: '10px', 
      justifyContent: 'center', 
      marginTop: '20px',
      flexWrap: 'wrap'
    }}>
      <button onClick={toggleMic} style={{ 
        backgroundColor: micOn ? '#4caf50' : '#f44336',
        color: 'white',
        border: 'none',
        padding: '10px 20px',
        borderRadius: '4px',
        cursor: 'pointer'
      }}>
        {micOn ? '🔊 Mic On' : '🔇 Mic Off'}
      </button>
      
      <button onClick={toggleWebcam} style={{ 
        backgroundColor: webcamOn ? '#4caf50' : '#f44336',
        color: 'white',
        border: 'none',
        padding: '10px 20px',
        borderRadius: '4px',
        cursor: 'pointer'
      }}>
        {webcamOn ? '📹 Webcam On' : '📹 Webcam Off'}
      </button>
      
      <button onClick={() => {
        leave();
        onLeave();
      }} style={{ 
        backgroundColor: '#f44336',
        color: 'white',
        border: 'none',
        padding: '10px 20px',
        borderRadius: '4px',
        cursor: 'pointer'
      }}>
        Leave Room
      </button>
    </div>
  );
}
