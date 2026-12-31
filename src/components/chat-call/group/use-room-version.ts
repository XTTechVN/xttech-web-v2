'use client';

import { useEffect, useReducer } from 'react';
import { RoomEvent, type Room } from 'livekit-client';

const EVENTS = [
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.TrackSubscribed,
  RoomEvent.TrackUnsubscribed,
  RoomEvent.TrackMuted,
  RoomEvent.TrackUnmuted,
  RoomEvent.LocalTrackPublished,
  RoomEvent.LocalTrackUnpublished,
  RoomEvent.ActiveSpeakersChanged,
  RoomEvent.ConnectionStateChanged,
] as const;

/** Phòng LiveKit tự đổi bên trong: vẽ lại khi có người vào/ra, bật/tắt mic camera, đổi người đang nói */
export function useRoomVersion(room: Room | null) {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!room) return;
    EVENTS.forEach((event) => room.on(event, bump));
    bump();
    return () => EVENTS.forEach((event) => void room.off(event, bump));
  }, [room]);
}
