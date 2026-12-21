import { describe, expect, test } from "bun:test";
import { messageGroupPositions, type MessageItem } from "../src/components/message.ts";

describe("messageGroupPositions", () => {
  test("groups consecutive messages from the same author and side", () => {
    const items: MessageItem[] = [
      { authorId: "ana", content: "one" },
      { authorId: "ana", content: "two" },
      { authorId: "ana", content: "three" },
      { authorId: "you", align: "end", content: "reply" },
    ];
    expect(messageGroupPositions(items)).toEqual(["first", "middle", "last", "single"]);
  });

  test("breaks a group when the author, side or kind changes", () => {
    const items: MessageItem[] = [
      { authorId: "ana", content: "one" },
      { authorId: "ana", align: "end", content: "same author, other side" },
      { authorId: "ana", content: "back on start" },
      { kind: "system", authorId: "ana", content: "joined" },
      { authorId: "ana", content: "after system" },
    ];
    expect(messageGroupPositions(items)).toEqual([
      "single",
      "single",
      "single",
      "single",
      "single",
    ]);
  });

  test("items without authorId stay single", () => {
    const items: MessageItem[] = [
      { content: "one" },
      { content: "two" },
      { authorId: "", content: "empty id" },
    ];
    expect(messageGroupPositions(items)).toEqual(["single", "single", "single"]);
  });

  test("dividers split otherwise matching authors", () => {
    const items: MessageItem[] = [
      { authorId: "ana", content: "one" },
      { authorId: "ana", content: "two" },
      { kind: "divider", content: "Today" },
      { authorId: "ana", content: "three" },
    ];
    expect(messageGroupPositions(items)).toEqual(["first", "last", "single", "single"]);
  });
});
