import { describe, expect, test } from "bun:test";
import { RoomEvent, Track } from "livekit-client";
import type { Room } from "livekit-client";
import { createLiveKitCallMedia } from "../src/livekit.ts";
import type { LiveKitCallRequest } from "../src/livekit.ts";
import type {
  ChatCall,
  ChatCallMediaState,
} from "../src/apps/chat-model.ts";

interface FakeTrack {
  attached: HTMLVideoElement[];
  detached: HTMLVideoElement[];
  attach(element: HTMLVideoElement): HTMLVideoElement;
  detach(element: HTMLVideoElement): HTMLVideoElement;
}

const makeTrack = (): FakeTrack => {
  const attached: HTMLVideoElement[] = [];
  const detached: HTMLVideoElement[] = [];
  return {
    attached,
    detached,
    attach(element) {
      attached.push(element);
      return element;
    },
    detach(element) {
      detached.push(element);
      return element;
    },
  };
};

interface FakeParticipant {
  identity: string;
  sid: string;
  name?: string;
  metadata?: string;
  attributes: Record<string, string>;
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
  isScreenShareEnabled: boolean;
  isSpeaking: boolean;
  publications: Map<string, { videoTrack?: FakeTrack }>;
  getTrackPublication(source: string): { videoTrack?: FakeTrack } | undefined;
  setMicrophoneEnabled(enabled: boolean): Promise<void>;
  setCameraEnabled(enabled: boolean): Promise<void>;
  setScreenShareEnabled(enabled: boolean): Promise<void>;
}

const makeParticipant = (
  identity: string,
  actions: string[] = [],
  extra: Partial<FakeParticipant> = {},
): FakeParticipant => {
  const participant: FakeParticipant = {
    identity,
    sid: `sid-${identity}`,
    attributes: {},
    isMicrophoneEnabled: false,
    isCameraEnabled: false,
    isScreenShareEnabled: false,
    isSpeaking: false,
    publications: new Map(),
    getTrackPublication(source) {
      return participant.publications.get(source);
    },
    async setMicrophoneEnabled(enabled) {
      actions.push(`mic:${enabled}`);
      participant.isMicrophoneEnabled = enabled;
    },
    async setCameraEnabled(enabled) {
      actions.push(`camera:${enabled}`);
      participant.isCameraEnabled = enabled;
    },
    async setScreenShareEnabled(enabled) {
      actions.push(`screen:${enabled}`);
      participant.isScreenShareEnabled = enabled;
    },
    ...extra,
  };
  return participant;
};

const makeRoom = (localIdentity = "me") => {
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>();
  const localActions: string[] = [];
  const local = makeParticipant(localIdentity, localActions);
  const remoteParticipants = new Map<string, FakeParticipant>();
  let connectArgs: [string, string, unknown] | null = null;
  let disconnectCount = 0;

  const emit = (event: string, ...args: unknown[]): void => {
    for (const listener of listeners.get(event) ?? []) listener(...args);
  };

  const room = {
    localParticipant: local,
    remoteParticipants,
    state: "disconnected",
    on(event: string, listener: (...args: unknown[]) => void) {
      let set = listeners.get(event);
      if (!set) {
        set = new Set();
        listeners.set(event, set);
      }
      set.add(listener);
    },
    off(event: string, listener: (...args: unknown[]) => void) {
      listeners.get(event)?.delete(listener);
    },
    async connect(serverUrl: string, token: string, options?: unknown) {
      connectArgs = [serverUrl, token, options];
      room.state = "connected";
      emit(RoomEvent.Connected);
    },
    async disconnect() {
      disconnectCount += 1;
      room.state = "disconnected";
      emit(RoomEvent.Disconnected);
    },
    emit,
  };

  return {
    room: room as unknown as Room,
    raw: room,
    local,
    localActions,
    remoteParticipants,
    emit,
    get connectArgs() {
      return connectArgs;
    },
    get disconnectCount() {
      return disconnectCount;
    },
  };
};

const callOf = (patch: Partial<ChatCall> = {}): ChatCall => ({
  id: "call-1",
  conversationId: "c-direct",
  kind: "video",
  status: "active",
  startedBy: "me",
  startedAt: new Date("2026-03-12T10:00:00"),
  inviteeIds: ["me", "ana"],
  ...patch,
});

describe("LiveKit call media adapter", () => {
  test("fetches credentials, connects, publishes media and maps state", async () => {
    const fake = makeRoom();
    const requests: LiveKitCallRequest[] = [];
    const roomRequests: LiveKitCallRequest[] = [];
    const states: ChatCallMediaState[] = [];
    const call = callOf();
    const media = createLiveKitCallMedia({
      serverUrl: "wss://lk.test",
      token: async (request) => {
        requests.push(request);
        return "jwt-token";
      },
      createRoom: (request) => {
        roomRequests.push(request);
        return fake.room;
      },
      connectOptions: { autoSubscribe: false },
    });
    const connection = media({ call, kind: "video", userId: "me" });
    const stop = connection.onStateChange((state) => states.push(state));

    expect(states[0]?.connecting).toBe(true);
    await connection.connect();

    expect(requests[0]).toMatchObject({
      call,
      kind: "video",
      userId: "me",
      identity: "me",
      roomName: "call-1",
    });
    expect(roomRequests[0]?.identity).toBe("me");
    expect(fake.connectArgs?.[0]).toBe("wss://lk.test");
    expect(fake.connectArgs?.[1]).toBe("jwt-token");
    expect(fake.connectArgs?.[2]).toEqual({ autoSubscribe: false });
    expect(fake.localActions).toEqual(["mic:true", "camera:true"]);

    const last = states[states.length - 1]!;
    expect(last.connected).toBe(true);
    expect(last.connecting).toBe(false);
    expect(last.microphoneOn).toBe(true);
    expect(last.cameraOn).toBe(true);
    expect(last.participants.find((participant) => participant.userId === "me")).toMatchObject({
      connected: true,
      microphoneOn: true,
      cameraOn: true,
    });

    await connection.setMicrophoneEnabled(false);
    await connection.setCameraEnabled(false);
    await connection.setScreenShareEnabled(true);
    expect(fake.localActions).toEqual([
      "mic:true",
      "camera:true",
      "mic:false",
      "camera:false",
      "screen:true",
    ]);
    const toggled = states[states.length - 1]!;
    expect(toggled.microphoneOn).toBe(false);
    expect(toggled.cameraOn).toBe(false);
    expect(toggled.screenSharing).toBe(true);

    await connection.disconnect();
    expect(fake.disconnectCount).toBe(1);
    expect(states[states.length - 1]?.connected).toBe(false);
    stop();
  });

  test("audio calls publish only the microphone", async () => {
    const fake = makeRoom();
    const media = createLiveKitCallMedia({
      serverUrl: "wss://lk.test",
      token: () => "token",
      createRoom: () => fake.room,
    });
    const connection = media({ call: callOf({ kind: "audio" }), kind: "audio", userId: "me" });
    await connection.connect();
    expect(fake.localActions).toEqual(["mic:true"]);
    await connection.disconnect();
  });

  test("tracks remote participants, speaking and media flags", async () => {
    const fake = makeRoom();
    const media = createLiveKitCallMedia({
      serverUrl: "wss://lk.test",
      token: () => "token",
      createRoom: () => fake.room,
    });
    const connection = media({ call: callOf(), kind: "video", userId: "me" });
    const states: ChatCallMediaState[] = [];
    connection.onStateChange((state) => states.push(state));
    await connection.connect();

    const remote = makeParticipant("ana", [], {
      name: "Ana López",
      metadata: JSON.stringify({ avatar: "https://cdn.test/ana.png" }),
      isMicrophoneEnabled: false,
      isCameraEnabled: true,
    });
    fake.remoteParticipants.set(remote.sid, remote);
    fake.emit(RoomEvent.ParticipantConnected, remote);

    let last = states[states.length - 1]!;
    expect(last.participants.find((participant) => participant.userId === "ana")).toMatchObject({
      name: "Ana López",
      avatar: "https://cdn.test/ana.png",
      cameraOn: true,
      microphoneOn: false,
      speaking: false,
      connected: true,
    });

    remote.isSpeaking = true;
    remote.isMicrophoneEnabled = true;
    fake.emit(RoomEvent.ActiveSpeakersChanged, [remote]);
    last = states[states.length - 1]!;
    expect(last.participants.find((participant) => participant.userId === "ana")).toMatchObject({
      speaking: true,
      microphoneOn: true,
    });

    fake.remoteParticipants.delete(remote.sid);
    fake.emit(RoomEvent.ParticipantDisconnected, remote);
    last = states[states.length - 1]!;
    expect(last.participants.some((participant) => participant.userId === "ana")).toBe(false);
    await connection.disconnect();
  });

  test("attaches and detaches camera and screen tracks by mapped user id", async () => {
    const fake = makeRoom("me:web");
    const media = createLiveKitCallMedia({
      token: async (request) => {
        expect(request.identity).toBe("me:web");
        return { token: "token", serverUrl: "wss://from-token.test", roomName: "srv-room" };
      },
      participants: {
        identity: ({ userId }) => `${userId}:web`,
        userId: (participant) => participant.attributes?.userId ?? participant.identity.split(":")[0]!,
        avatar: (participant) => participant.attributes?.avatar,
      },
      createRoom: (request) => {
        expect(request.roomName).toBe("srv-room");
        return fake.room;
      },
    });
    const connection = media({ call: callOf(), kind: "video", userId: "me" });
    await connection.connect();
    expect(fake.connectArgs?.[0]).toBe("wss://from-token.test");

    const cameraVideo = document.createElement("video");
    const screenVideo = document.createElement("video");
    connection.attachVideo("ana", "camera", cameraVideo);
    connection.attachVideo("ana", "screen", screenVideo);

    const remote = makeParticipant("ana:web", [], {
      attributes: { userId: "ana", avatar: "https://cdn.test/ana.png" },
    });
    const cameraTrack = makeTrack();
    const screenTrack = makeTrack();
    const localScreenTrack = makeTrack();
    remote.publications.set(Track.Source.Camera, { videoTrack: cameraTrack });
    remote.publications.set(Track.Source.ScreenShare, { videoTrack: screenTrack });
    fake.local.publications.set(Track.Source.ScreenShare, { videoTrack: localScreenTrack });
    fake.remoteParticipants.set(remote.sid, remote);
    fake.emit(RoomEvent.TrackSubscribed, cameraTrack, null, remote);

    expect(cameraTrack.attached).toEqual([cameraVideo]);
    expect(screenTrack.attached).toEqual([screenVideo]);

    remote.publications.delete(Track.Source.ScreenShare);
    fake.emit(RoomEvent.TrackUnsubscribed, screenTrack, null, remote);
    expect(screenTrack.detached).toEqual([screenVideo]);

    connection.detachVideo(cameraVideo);
    expect(cameraTrack.detached).toEqual([cameraVideo]);

    const localScreenVideo = document.createElement("video");
    connection.attachVideo("me", "screen", localScreenVideo);
    expect(localScreenTrack.attached).toEqual([localScreenVideo]);

    await connection.disconnect();
    expect(localScreenTrack.detached).toEqual([localScreenVideo]);
  });

  test("surfaces connection errors and accepts token/serverUrl overrides", async () => {
    const requests: LiveKitCallRequest[] = [];
    const states: ChatCallMediaState[] = [];
    const media = createLiveKitCallMedia({
      token: async (request) => {
        requests.push(request);
        return { token: "token", serverUrl: "wss://override.test" };
      },
      createRoom: () => makeRoom().room,
    });
    const connection = media({ call: callOf(), kind: "audio", userId: "me" });
    connection.onStateChange((state) => states.push(state));
    expect(requests).toHaveLength(0);
    await connection.connect();
    expect(requests).toHaveLength(1);
    await connection.disconnect();

    const failing = createLiveKitCallMedia({
      token: async () => {
        throw new Error("Membership denied");
      },
      createRoom: () => makeRoom().room,
    });
    const failingConnection = failing({ call: callOf(), kind: "audio", userId: "me" });
    const failingStates: ChatCallMediaState[] = [];
    failingConnection.onStateChange((state) => failingStates.push(state));
    let caught: unknown;
    try {
      await failingConnection.connect();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toBe("Membership denied");
    const last = failingStates[failingStates.length - 1]!;
    expect(last.connected).toBe(false);
    expect(last.connecting).toBe(false);
    expect(last.error).toBe("Membership denied");
    await failingConnection.disconnect();
  });

  test("requires a server URL and a token", async () => {
    const noServer = createLiveKitCallMedia({
      token: () => "token",
      createRoom: () => makeRoom().room,
    });
    const connection = noServer({ call: callOf(), kind: "audio", userId: "me" });
    await expect(connection.connect()).rejects.toThrow("serverUrl");
    await connection.disconnect();

    const noToken = createLiveKitCallMedia({
      serverUrl: "wss://lk.test",
      token: () => ({ token: "" }),
      createRoom: () => makeRoom().room,
    });
    const noTokenConnection = noToken({ call: callOf(), kind: "audio", userId: "me" });
    await expect(noTokenConnection.connect()).rejects.toThrow("token");
    await noTokenConnection.disconnect();
  });
});
