import { useRef, useState } from 'react';

/**
 * Type for meeting object from useMeeting hook
 * This is inferred from the actual meeting object structure
 */
type MeetingInstance = {
  localParticipant?: {
    getVideoTracks?: () => MediaStreamTrack[];
    getAudioTracks?: () => MediaStreamTrack[];
  };
  enableWebcam?: () => Promise<void>;
  unmuteMic?: () => Promise<void>;
  [key: string]: any; // Allow other properties
};

/**
 * Custom hook for managing media relay between rooms
 * 
 * This hook captures media tracks from the primary room and allows
 * reusing them in a secondary room for relay purposes.
 */
export function useMediaRelay() {
  const [isRelaying, setIsRelaying] = useState(false);
  const capturedTracksRef = useRef<{
    videoTrack?: MediaStreamTrack;
    audioTrack?: MediaStreamTrack;
  }>({});

  /**
   * Capture media tracks from the current meeting
   * These tracks will be reused for relay
   */
  const captureTracks = async (meeting: MeetingInstance | null | undefined) => {
    if (!meeting) {
      console.warn('Meeting instance is not available');
      return;
    }

    try {
      const localParticipant = meeting?.localParticipant;
      
      if (!localParticipant) {
        console.warn('Local participant not available');
        return;
      }

      // Get video track
      const videoTrack = localParticipant?.getVideoTracks?.()?.[0];
      if (videoTrack) {
        capturedTracksRef.current.videoTrack = videoTrack;
      }

      // Get audio track
      const audioTrack = localParticipant?.getAudioTracks?.()?.[0];
      if (audioTrack) {
        capturedTracksRef.current.audioTrack = audioTrack;
      }

      console.log('Captured tracks for relay:', {
        hasVideo: !!capturedTracksRef.current.videoTrack,
        hasAudio: !!capturedTracksRef.current.audioTrack
      });
    } catch (error) {
      console.error('Error capturing tracks:', error);
    }
  };

  /**
   * Publish captured tracks to a target meeting
   * This enables media relay functionality
   */
  const publishTracksToMeeting = async (targetMeeting: MeetingInstance | null | undefined) => {
    if (!targetMeeting) {
      console.warn('Target meeting instance is not available');
      return;
    }

    try {
      const { videoTrack, audioTrack } = capturedTracksRef.current;

      if (videoTrack && targetMeeting.enableWebcam) {
        // Publish video track to target meeting
        await targetMeeting.enableWebcam();
        // Note: VideoSDK may not directly support publishing existing tracks
        // This is a limitation - we enable webcam which creates new tracks
        // In a true relay scenario, you'd need SDK support for track reuse
        console.log('Video track relay attempted (may be limited by SDK)');
      }

      if (audioTrack && targetMeeting.unmuteMic) {
        // Publish audio track to target meeting
        await targetMeeting.unmuteMic();
        // Similar limitation - SDK creates new tracks rather than reusing
        console.log('Audio track relay attempted (may be limited by SDK)');
      }

      setIsRelaying(true);
    } catch (error) {
      console.error('Error publishing tracks to relay meeting:', error);
      setIsRelaying(false);
    }
  };

  /**
   * Stop media relay
   */
  const stopRelay = () => {
    capturedTracksRef.current = {};
    setIsRelaying(false);
  };

  return {
    isRelaying,
    captureTracks,
    publishTracksToMeeting,
    stopRelay,
    capturedTracks: capturedTracksRef.current
  };
}
