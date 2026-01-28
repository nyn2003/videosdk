/**
 * Utility function to create or get a VideoSDK meeting
 * VideoSDK requires meetings to be created via API before joining
 */
export async function createMeeting(token: string): Promise<string> {
  try {
    // Try the v2/rooms endpoint first
    const response = await fetch('https://api.videosdk.live/v2/rooms', {
      method: 'POST',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      // If v2 fails, the SDK might handle meeting creation automatically
      // In that case, we'll return null and let the SDK handle it
      if (response.status === 404 || response.status === 401) {
        console.warn('Meeting creation API returned error. SDK may handle meeting creation automatically.');
        throw new Error(`API Error: ${response.status} - Token may be invalid or expired`);
      }
      const errorText = await response.text();
      throw new Error(`Failed to create meeting: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.roomId || data.meetingId || data.id;
  } catch (error) {
    console.error('Error creating meeting:', error);
    throw error;
  }
}

/**
 * Get a meeting ID for a room name
 * Creates a new meeting if it doesn't exist, or returns existing one
 * For demo purposes, we'll create meetings dynamically
 */
export async function getOrCreateMeetingId(roomName: string, token: string): Promise<string> {
  // For simplicity, create a new meeting each time
  // In production, you might want to cache or reuse meeting IDs
  try {
    const meetingId = await createMeeting(token);
    console.log(`Created meeting for ${roomName}: ${meetingId}`);
    return meetingId;
  } catch (error) {
    console.error(`Failed to create meeting for ${roomName}:`, error);
    // Fallback: use room name as meeting ID (may not work, but allows testing)
    console.warn(`Falling back to room name as meeting ID: ${roomName}`);
    return roomName;
  }
}
