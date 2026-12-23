import { Room, RoomEvent, Track } from "livekit-client";
import type {
  Participant,
  RoomConnectOptions,
  RoomOptions,
} from "livekit-client";
import type {
  ChatCall,
  ChatCallConnection,
  ChatCallKind,
  ChatCallMediaFactory,
  ChatCallMediaState,
  ChatCallParticipantMedia,
  ChatCallTrackSource,
} from "./apps/chat-model.ts";

/** Minimal call info available before credentials are requested. */
export interface LiveKitCallContext {
  call: ChatCall;
  kind: ChatCallKind;
  userId: string;
}

/** Call context handed to the token resolver and room factory. */
export interface LiveKitCallRequest extends LiveKitCallContext {
  /** LiveKit identity for this participant (defaults to `userId`). */
  identity: string;
  /** LiveKit room name (defaults to `call.id`). */
  roomName: string;
}

/** Credentials returned by the app's token endpoint. */
export interface LiveKitTokenResponse {
  token: string;
  /** Overrides the `serverUrl` option when present. */
  serverUrl?: string;
  /** Optional server-confirmed room name. */
  roomName?: string;
}

/** LiveKit participant fields needed for identity/avatar mapping. */
export interface LiveKitParticipantInfo {
  identity: string;
  name?: string;
  metadata?: string;
  attributes?: Readonly<Record<string, string>>;
}

export interface LiveKitParticipantMapping {
  /**
   * Map a LiveKit participant to the app user id Chat renders. Useful when
   * `identity` is unique per device (`user:device`) or carries another suffix.
   * Defaults to `participant.identity`.
   */
  userId?: (participant: LiveKitParticipantInfo) => string;
  /**
   * LiveKit identity requested for the local participant. Defaults to the
   * Chat user id. The backend must sign the token with the same identity.
   */
  identity?:
    | string
    | ((context: LiveKitCallContext & { roomName: string }) => string);
  /**
   * Avatar URL shown in call tiles. Defaults to `attributes.avatar` or
   * `metadata.avatar`.
   */
  avatar?: (participant: LiveKitParticipantInfo) => string | undefined;
}

export interface LiveKitCallMediaOptions {
  /**
   * LiveKit URL (`wss://...`). It can also be returned by the token resolver,
   * which is useful when the backend chooses the project/region per call.
   */
  serverUrl?: string;
  /**
   * Resolve the LiveKit token for a call. Call your own backend here; the
   * endpoint must verify conversation/call membership before signing a token.
   * Return either the raw token string or `{ token, serverUrl?, roomName? }`.
   */
  token: (
    request: LiveKitCallRequest,
  ) => string | LiveKitTokenResponse | Promise<string | LiveKitTokenResponse>;
  /**
   * Room name sent to the token resolver. Defaults to `call.id`. Keep it in
   * sync with the room name your backend uses when issuing tokens/webhooks.
   */
  roomName?: string | ((context: LiveKitCallContext) => string);
  /** Options passed to `new Room(options)` unless `createRoom` is provided. */
  roomOptions?: RoomOptions | ((request: LiveKitCallRequest) => RoomOptions);
  /** Options passed to `room.connect(url, token, options)`. */
  connectOptions?: RoomConnectOptions;
  /**
   * Publish the microphone on connect (and the camera for video calls).
   * Default true.
   */
  autoPublish?: boolean;
  /** Identity/avatar mapping between LiveKit participants and Chat users. */
  participants?: LiveKitParticipantMapping;
  /**
   * Advanced: provide the `Room` instance yourself (custom extensions, tests).
   * Defaults to `new Room(roomOptions)`.
   */
  createRoom?: (request: LiveKitCallRequest) => Room;
}

interface VideoBinding {
  userId: string;
  source: ChatCallTrackSource;
  track?: Track;
}

interface RoomEmitter {
  on(event: string, listener: (...args: unknown[]) => void): void;
  off(event: string, listener: (...args: unknown[]) => void): void;
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const participantInfo = (participant: Participant): LiveKitParticipantInfo => ({
  identity: participant.identity,
  name: participant.name,
  metadata: participant.metadata,
  attributes: participant.attributes,
});

const defaultAvatar = (info: LiveKitParticipantInfo): string | undefined => {
  const attribute = info.attributes?.avatar;
  if (typeof attribute === "string" && attribute.trim()) return attribute;
  if (!info.metadata) return undefined;
  try {
    const parsed: unknown = JSON.parse(info.metadata);
    if (parsed && typeof parsed === "object" && "avatar" in parsed) {
      const value = (parsed as { avatar?: unknown }).avatar;
      if (typeof value === "string" && value.trim()) return value;
    }
  } catch {}
  return undefined;
};

const resolveRoomName = (
  option: LiveKitCallMediaOptions["roomName"],
  context: LiveKitCallContext,
): string => {
  if (typeof option === "function") {
    const value = option(context);
    if (value.trim()) return value.trim();
  } else if (option && option.trim()) {
    return option.trim();
  }
  return context.call.id;
};

const resolveIdentity = (
  option: LiveKitParticipantMapping["identity"],
  context: LiveKitCallContext & { roomName: string },
): string => {
  if (typeof option === "function") {
    const value = option(context);
    if (value.trim()) return value.trim();
  } else if (option && option.trim()) {
    return option.trim();
  }
  return context.userId;
};

/**
 * LiveKit adapter for `Chat`'s `callMedia` prop.
 *
 * It turns a `ChatCallConnection` into a `livekit-client` Room: fetches the
 * token from your backend, connects, publishes mic/camera, maps participants
 * and tracks to Chat's media state, and attaches remote/local video tracks to
 * the overlay's `<video>` elements.
 *
 *   import { createLiveKitCallMedia } from "sigproui/livekit";
 *
 *   const callMedia = createLiveKitCallMedia({
 *     serverUrl: "wss://my-project.livekit.cloud",
 *     token: async ({ call, userId, identity, roomName }) => {
 *       const res = await fetch(`/api/calls/${call.id}/token`, {
 *         method: "POST",
 *         headers: { "content-type": "application/json" },
 *         body: JSON.stringify({ userId, identity, roomName }),
 *       });
 *       return res.json(); // { token, serverUrl? }
 *     },
 *   });
 *
 *   Chat({ ..., calls, callMedia });
 *
 * Keep `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` on the server; the browser only
 * receives short-lived tokens scoped to the call room.
 */
export function createLiveKitCallMedia(
  options: LiveKitCallMediaOptions,
): ChatCallMediaFactory {
  if (!options || typeof options.token !== "function") {
    throw new Error("createLiveKitCallMedia requires a token resolver");
  }

  return (context): ChatCallConnection => {
    const roomName = resolveRoomName(options.roomName, context);
    const identity = resolveIdentity(options.participants?.identity, {
      ...context,
      roomName,
    });
    const request: LiveKitCallRequest = { ...context, identity, roomName };

    let room: Room | null = null;
    let closed = false;
    let connected = false;
    let connecting = true;
    let lastError: string | undefined;
    let detachRoomEvents: (() => void) | null = null;

    const listeners = new Set<(state: ChatCallMediaState) => void>();
    const bindings = new Map<HTMLVideoElement, VideoBinding>();

    let state: ChatCallMediaState = {
      connected: false,
      connecting: true,
      microphoneOn: false,
      cameraOn: false,
      screenSharing: false,
      participants: [{ userId: context.userId, connected: false }],
    };

    const snapshot = (): ChatCallMediaState => ({
      ...state,
      participants: state.participants.map((participant) => ({ ...participant })),
    });

    const emit = (): void => {
      for (const listener of listeners) listener(snapshot());
    };

    const participantEntries = (): Array<{ userId: string; participant: Participant }> => {
      if (!room) return [];
      const entries: Array<{ userId: string; participant: Participant }> = [];
      const add = (participant: Participant): void => {
        const info = participantInfo(participant);
        const mapped = options.participants?.userId?.(info);
        const userId = mapped ?? (participant.identity || context.userId);
        entries.push({ userId, participant });
      };
      if (room.localParticipant) add(room.localParticipant);
      const remotes = room.remoteParticipants;
      if (remotes && typeof remotes.values === "function") {
        for (const participant of remotes.values()) add(participant);
      }
      return entries;
    };

    const toParticipantMedia = (
      participant: Participant,
      isLocal: boolean,
    ): ChatCallParticipantMedia => {
      const info = participantInfo(participant);
      const mapped = options.participants?.userId?.(info);
      const userId =
        mapped ?? (participant.identity || (isLocal ? context.userId : participant.sid));
      const avatar = options.participants?.avatar?.(info) ?? defaultAvatar(info);
      return {
        userId,
        ...(participant.name ? { name: participant.name } : {}),
        ...(avatar ? { avatar } : {}),
        microphoneOn: participant.isMicrophoneEnabled,
        cameraOn: participant.isCameraEnabled,
        screenSharing: participant.isScreenShareEnabled,
        speaking: participant.isSpeaking,
        connected: isLocal ? connected : true,
      };
    };

    const resolveTrack = (
      participant: Participant,
      source: ChatCallTrackSource,
    ): Track | undefined => {
      const liveSource =
        source === "screen" ? Track.Source.ScreenShare : Track.Source.Camera;
      return participant.getTrackPublication(liveSource)?.videoTrack;
    };

    const applyVideoBindings = (): void => {
      if (bindings.size === 0) return;
      const entries = participantEntries();
      for (const [video, binding] of bindings) {
        const entry = entries.find((item) => item.userId === binding.userId);
        const track = entry ? resolveTrack(entry.participant, binding.source) : undefined;
        if (binding.track && binding.track !== track) {
          try {
            binding.track.detach(video);
          } catch {}
          binding.track = undefined;
        }
        if (track && binding.track !== track) {
          try {
            track.attach(video);
            binding.track = track;
          } catch {}
        }
      }
    };

    const detachAllVideos = (): void => {
      for (const [video, binding] of bindings) {
        if (!binding.track) continue;
        try {
          binding.track.detach(video);
        } catch {}
        binding.track = undefined;
      }
      bindings.clear();
    };

    const refreshState = (): void => {
      if (closed) return;
      const entries = participantEntries();
      const participants: ChatCallParticipantMedia[] =
        entries.length > 0
          ? entries.map(({ participant }) =>
              toParticipantMedia(participant, participant === room?.localParticipant),
            )
          : [{ userId: context.userId, connected: false }];
      const local = room?.localParticipant;
      state = {
        connected,
        connecting,
        ...(lastError ? { error: lastError } : {}),
        microphoneOn: local?.isMicrophoneEnabled ?? false,
        cameraOn: local?.isCameraEnabled ?? false,
        screenSharing: local?.isScreenShareEnabled ?? false,
        participants,
      };
      applyVideoBindings();
      emit();
    };

    const attachRoomEvents = (target: Room): void => {
      const emitter = target as unknown as RoomEmitter;
      const guard = (): boolean => !closed && room === target;
      const onChange = (): void => {
        if (guard()) refreshState();
      };
      const onConnected = (): void => {
        if (!guard()) return;
        connected = true;
        connecting = false;
        refreshState();
      };
      const onDisconnected = (): void => {
        if (!guard()) return;
        connected = false;
        connecting = false;
        refreshState();
      };
      const onReconnecting = (): void => {
        if (!guard()) return;
        connecting = true;
        refreshState();
      };
      const onReconnected = (): void => {
        if (!guard()) return;
        connected = true;
        connecting = false;
        refreshState();
      };
      const pairs: Array<[RoomEvent, () => void]> = [
        [RoomEvent.Connected, onConnected],
        [RoomEvent.Disconnected, onDisconnected],
        [RoomEvent.Reconnecting, onReconnecting],
        [RoomEvent.Reconnected, onReconnected],
        [RoomEvent.ParticipantConnected, onChange],
        [RoomEvent.ParticipantDisconnected, onChange],
        [RoomEvent.TrackPublished, onChange],
        [RoomEvent.TrackSubscribed, onChange],
        [RoomEvent.TrackUnsubscribed, onChange],
        [RoomEvent.TrackUnpublished, onChange],
        [RoomEvent.TrackMuted, onChange],
        [RoomEvent.TrackUnmuted, onChange],
        [RoomEvent.LocalTrackPublished, onChange],
        [RoomEvent.LocalTrackUnpublished, onChange],
        [RoomEvent.ActiveSpeakersChanged, onChange],
        [RoomEvent.ParticipantNameChanged, onChange],
        [RoomEvent.ParticipantMetadataChanged, onChange],
        [RoomEvent.ParticipantAttributesChanged, onChange],
      ];
      for (const [event, handler] of pairs) emitter.on(event, handler);
      detachRoomEvents = () => {
        for (const [event, handler] of pairs) emitter.off(event, handler);
      };
    };

    const runLocalToggle = async (
      action: () => Promise<unknown> | unknown,
    ): Promise<void> => {
      if (closed) return;
      try {
        await action();
        lastError = undefined;
      } catch (error) {
        lastError = errorMessage(error);
      } finally {
        if (!closed) refreshState();
      }
    };

    const disconnect = async (): Promise<void> => {
      if (closed) return;
      closed = true;
      connected = false;
      connecting = false;
      const detach = detachRoomEvents;
      detachRoomEvents = null;
      detach?.();
      const currentRoom = room;
      room = null;
      detachAllVideos();
      if (currentRoom) {
        try {
          await currentRoom.disconnect();
        } catch {}
      }
      lastError = undefined;
      state = {
        connected: false,
        connecting: false,
        microphoneOn: false,
        cameraOn: false,
        screenSharing: false,
        participants: state.participants.map((participant) => ({
          ...participant,
          connected: false,
        })),
      };
      emit();
    };

    const connection: ChatCallConnection = {
      async connect(): Promise<void> {
        if (closed || room) return;
        lastError = undefined;
        connected = false;
        connecting = true;
        refreshState();
        let pendingRoom: Room | null = null;
        try {
          const response = await options.token(request);
          if (closed) return;
          const token = typeof response === "string" ? response : response?.token;
          const serverUrl =
            (typeof response === "string" ? undefined : response?.serverUrl) ??
            options.serverUrl;
          if (!token) throw new Error("LiveKit token resolver returned no token");
          if (!serverUrl) {
            throw new Error(
              "LiveKit serverUrl is required: set `serverUrl` or return it from `token`",
            );
          }
          const confirmedRoomName =
            (typeof response === "string" ? undefined : response?.roomName) ?? roomName;
          const finalRequest: LiveKitCallRequest =
            confirmedRoomName === roomName ? request : { ...request, roomName: confirmedRoomName };
          const roomOptions =
            typeof options.roomOptions === "function"
              ? options.roomOptions(finalRequest)
              : options.roomOptions;
          const newRoom = options.createRoom
            ? options.createRoom(finalRequest)
            : new Room(roomOptions);
          pendingRoom = newRoom;
          room = newRoom;
          attachRoomEvents(newRoom);
          await newRoom.connect(serverUrl, token, options.connectOptions);
          if (closed) {
            try {
              await newRoom.disconnect();
            } catch {}
            return;
          }
          connected = true;
          connecting = false;
          if (options.autoPublish !== false) {
            const local = newRoom.localParticipant;
            if (local) {
              await runLocalToggle(() => local.setMicrophoneEnabled(true));
              if (context.kind === "video" && !closed && local.setCameraEnabled) {
                await runLocalToggle(() => local.setCameraEnabled(true));
              }
            }
          }
          if (!closed) refreshState();
        } catch (error) {
          if (closed) return;
          const detach = detachRoomEvents;
          detachRoomEvents = null;
          detach?.();
          if (pendingRoom) {
            try {
              await pendingRoom.disconnect();
            } catch {}
            if (room === pendingRoom) room = null;
          }
          connected = false;
          connecting = false;
          lastError = errorMessage(error);
          refreshState();
          throw error;
        }
      },

      disconnect,

      setMicrophoneEnabled(enabled: boolean): Promise<void> {
        const local = room?.localParticipant;
        if (!local) return Promise.resolve();
        return runLocalToggle(() => local.setMicrophoneEnabled(enabled));
      },

      setCameraEnabled(enabled: boolean): Promise<void> {
        const local = room?.localParticipant;
        if (!local) return Promise.resolve();
        return runLocalToggle(() => local.setCameraEnabled(enabled));
      },

      setScreenShareEnabled(enabled: boolean): Promise<void> {
        const local = room?.localParticipant;
        if (!local) return Promise.resolve();
        return runLocalToggle(() => local.setScreenShareEnabled(enabled));
      },

      onStateChange(listener: (state: ChatCallMediaState) => void): () => void {
        listeners.add(listener);
        listener(snapshot());
        return () => listeners.delete(listener);
      },

      attachVideo(
        userId: string,
        source: ChatCallTrackSource,
        video: HTMLVideoElement,
      ): void {
        const previous = bindings.get(video);
        if (previous?.track) {
          try {
            previous.track.detach(video);
          } catch {}
        }
        bindings.set(video, { userId, source });
        applyVideoBindings();
      },

      detachVideo(video: HTMLVideoElement): void {
        const binding = bindings.get(video);
        if (binding?.track) {
          try {
            binding.track.detach(video);
          } catch {}
        }
        bindings.delete(video);
      },
    };

    return connection;
  };
}
