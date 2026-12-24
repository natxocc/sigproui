/* ==========================================================================
   ignaui — Apps public API
   The full applications: Chat, Dashboard, FileManager, Gantt, History,
   Kanban, Mail, Notifier, Scheduler. Import the components from
   "ignaui/apps" and the Apps stylesheet with:

     import "ignaui/theme.css";
     import "ignaui/components.css";
     import "ignaui/apps.css";

   The root entry "ignaui" re-exports the same names (plus every component),
   so either entry works — pick the one that matches your mental model.
   ========================================================================== */

export {
  chatTime,
  chatDate,
  chatUser,
  chatUserName,
  chatMember,
  chatMemberRole,
  chatMembers,
  chatDirectCounterpart,
  chatConversationTitle,
  chatConversationAvatar,
  chatPermissions,
  chatPresenceText,
  chatLastSeenExact,
  sortChatMessages,
  chatTopLevelMessages,
  chatConversationMessages,
  chatThreadReplies,
  chatThreadRoot,
  isChatMessageReadBy,
  chatReceiptSummary,
  chatMessageMentions,
  chatMentionsText,
  chatUnreadCount,
  chatLastMessage,
  chatLastActivity,
  sortChatConversations,
  filterChatConversations,
  chatThreadSummary,
  chatMessagePreview,
  chatSearchMessages,
  chatConversationPresence,
  chatSystemText,
  upsertChatReceipt,
  markChatRead,
  markChatConversationRead,
  toggleChatReaction,
  setChatReaction,
  appendChatMessage,
  updateChatMessage,
  deleteChatMessage,
  toggleChatPin,
  updateChatConversation,
  addChatMembers,
  removeChatMember,
  setChatMemberRole,
  updateChatUser,
  findDirectConversation,
  chatThreadParticipants,
  newChatId,
  chatActiveCall,
  chatCallDuration,
  chatCallInvited,
  emptyChatCallMediaState,
  createSimulatedCallConnection,
} from "./chat-model.ts";
export type {
  ChatDate,
  ChatPresence,
  ChatUser,
  ChatConversationKind,
  ChatMemberRole,
  ChatMember,
  ChatTyping,
  ChatConversation,
  ChatReceipt,
  ChatReaction,
  ChatSystemEventType,
  ChatSystemEvent,
  ChatMessageDelivery,
  ChatMessage,
  ChatConversationFilter,
  ChatClientEvent,
  ChatPermissions,
  ChatReceiptSummary,
  ChatThreadSummary,
  ChatThreadParticipants as ChatThreadParticipantCount,
  ChatUploadedFile,
  ChatUploadContext,
  ChatUploadResult,
  ChatUploadHandler,
  ChatCallKind,
  ChatCallStatus,
  ChatCallParticipantState,
  ChatCallTrackSource,
  ChatCallParticipant,
  ChatCall,
  ChatCallParticipantMedia,
  ChatCallMediaState,
  ChatCallMediaContext,
  ChatCallConnection,
  ChatCallMediaFactory,
} from "./chat-model.ts";

export { Chat } from "./chat.ts";
export type { ChatProps } from "./chat.ts";

export { Dashboard } from "./dashboard.ts";
export type {
  DashboardProps,
  DashboardPosition,
  DashboardSize,
  DashboardWidget,
  DashboardWidgetContext,
  DashboardWidgetType,
} from "./dashboard.ts";
export {
  addDashboardWidget,
  compactDashboardWidgets,
  dashboardCollides,
  findDashboardSpot,
  moveDashboardWidget,
  removeDashboardWidget,
  resizeDashboardWidget,
  resolveDashboardLayout,
  updateDashboardWidget,
} from "./dashboard.ts";
export {
  appLinkWidget,
  defaultDashboardCatalog,
  kpiWidget,
  noteWidget,
} from "./dashboard.ts";
export type { AppLinkWidgetOptions } from "./dashboard.ts";

export { FileManager } from "./file-manager.ts";
export type { FileManagerProps } from "./file-manager.ts";
export {
  fileManagerCanManage,
  fileManagerCanMove,
  fileManagerFold,
  fileManagerFolderChain,
  fileManagerFolderTree,
  fileManagerIcon,
  fileManagerIsDescendant,
  fileManagerIsTextPreview,
  fileManagerKind,
  fileManagerModifiedTime,
  fileManagerSubtreeIds,
  fileManagerUniqueName,
  fileManagerVisibleEntries,
} from "./file-manager-model.ts";
export type {
  FileManagerEntry,
  FileManagerFolderNode,
  FileManagerKind,
  FileManagerLayout,
  FileManagerSortDirection,
  FileManagerSortKey,
  FileManagerView,
} from "./file-manager-model.ts";

export { Gantt } from "./gantt.ts";
export type { GanttProps, GanttScale, GanttGroupBy } from "./gantt.ts";

export { InMemoryHistoryService, createHistoryDemo } from "./history-demo.ts";
export type {
  HistoryDemo,
  HistoryDemoOptions,
  InMemoryHistoryOptions,
} from "./history-demo.ts";

export {
  HISTORY_CATEGORIES,
  HISTORY_OUTCOMES,
  HISTORY_SEVERITIES,
  HISTORY_SORT_KEYS,
  buildHistoryFacets,
  emptyHistoryFacets,
  filterHistoryEvents,
  historyMatchesQuery,
  normalizeHistoryEvent,
  queryHistoryEvents,
  sortHistoryEvents,
  toHistoryMs,
} from "./history-model.ts";
export type {
  HistoryActor,
  HistoryActorFacet,
  HistoryActorType,
  HistoryCategory,
  HistoryChange,
  HistoryDate,
  HistoryEvent,
  HistoryEventInput,
  HistoryFacetCount,
  HistoryFacets,
  HistoryGateway,
  HistoryOutcome,
  HistoryPage,
  HistoryQuery,
  HistoryResource,
  HistorySeverity,
  HistorySort,
  HistorySortDir,
  HistorySortKey,
} from "./history-model.ts";

export { History } from "./history.ts";
export type { HistoryProps } from "./history.ts";

export { KanbanCardDetail } from "./kanban-card-detail.ts";
export type { KanbanCardDetailProps } from "./kanban-card-detail.ts";

export {
  moveKanbanCard,
  addKanbanCard,
  updateKanbanCard,
  removeKanbanCard,
  duplicateKanbanCard,
  addKanbanActivity,
  sortKanbanCards,
  diffKanbanBoards,
  kanbanBoardsEqual,
  kanbanDependsOnCycle,
  kanbanUserKey,
  kanbanUserName,
  kanbanUserAvatar,
  kanbanChecklistStats,
  kanbanAttachmentsCount,
  kanbanCommentsCount,
} from "./kanban-model.ts";
export type {
  KanbanColumn,
  KanbanCard,
  KanbanCardType,
  KanbanUser,
  KanbanPermissions,
  KanbanChange,
  KanbanSavePayload,
  KanbanActivity,
  KanbanSort,
  KanbanSwimlaneBy,
  KanbanMove,
  KanbanChecklist,
  KanbanChecklistItem,
  KanbanChecklistProgress,
  KanbanPriority,
  KanbanFilters,
  KanbanDueFilter,
  KanbanComment,
  KanbanAttachment,
} from "./kanban-model.ts";

export { Kanban } from "./kanban.ts";
export type { KanbanProps, KanbanView } from "./kanban.ts";

export { createMailDemo, createMailDemoSeed } from "./mail-demo.ts";
export type { MailDemo } from "./mail-demo.ts";

export {
  resolveMailCapabilities,
  createMemoryMailGateway,
} from "./mail-gateway.ts";
export type {
  MailGateway,
  MailGatewayCapabilities,
  MailListQuery,
  MailMessagePage,
  MailSendResult,
  MemoryMailGateway,
  MemoryMailGatewayOptions,
  MemoryMailGatewaySeed,
} from "./mail-gateway.ts";

export {
  isMailAddress,
  parseMailAddress,
  parseMailAddressList,
  mailAddressLabel,
  formatMailAddress,
  formatMailAddressList,
  mailAddressKey,
  uniqueMailAddresses,
  mailTime,
  mailDate,
  mailMessageDate,
  mailReplySubject,
  mailForwardSubject,
  mailPlainText,
  mailMessagePreview,
  mailSenderName,
  mailMessageDateLabel,
  mailNewDraft,
  mailQuoteHtml,
  mailQuoteText,
  mailReplyRecipients,
  mailReplyDraft,
  mailThreadKey,
  mailThreadMessages,
  mailThreadSummaries,
  parseMailSearchQuery,
  mailMessageMatchesQuery,
  queryMailMessages,
  mailUnreadCount,
  mailMailboxCounts,
  mailDateBucket,
  mailGroupByDate,
  mailPatchFlags,
  mailMoveMessages,
  mailRemoveMessages,
  mailDraftReferences,
  mailDraftRecipientCount,
  mailSentMessageFromDraft,
  mailNormalizeDraft,
} from "./mail-model.ts";
export type {
  MailDate,
  MailAddress,
  MailFolderRole,
  MailIdentity,
  MailAccount,
  MailMailbox,
  MailAttachment,
  MailMessageFlags,
  MailMessage,
  MailDraft,
  MailSortField,
  MailQuery,
  MailView,
  MailClientEvent,
  MailCapabilities,
  MailReplyMode,
  MailReplyOptions,
  MailDateBucket,
} from "./mail-model.ts";

export { createMailStore } from "./mail-store.ts";
export type { MailStore, MailStoreOptions } from "./mail-store.ts";

export { Mail } from "./mail.ts";
export type { MailProps } from "./mail.ts";

export { createNotifierDemo } from "./notifier-demo.ts";
export type { NotifierDemo, NotifierDemoSource } from "./notifier-demo.ts";

export {
  NOTIFIER_MODES,
  notifierMs,
  shouldInterruptNotifier,
  sortNotifierNotices,
  notifierFilterMatches,
  notifierCounts,
  notifierPriorityRank,
} from "./notifier-model.ts";
export type {
  NotifierDate,
  NotifierPriority,
  NotifierMode,
  NotifierStatus,
  NotifierFilter,
  NotifierTarget,
  NotifierAction,
  NotifierSuggestion,
  NotifierNoticeInput,
  NotifierNotice,
  NotifierSourceEvent,
  NotifierActionOutcome,
  NotifierSource,
  NotifierSnapshot,
  NotifierAlert,
  NotifierActionResult,
  NotifierShortcut,
  NotifierCounts,
} from "./notifier-model.ts";

export { Notifier } from "./notifier.ts";
export type { NotifierProps } from "./notifier.ts";

export { Scheduler } from "./scheduler.ts";
export type {
  SchedulerProps,
  SchedulerView,
  SchedulerRange,
  SchedulerEventField,
  CalendarEvent,
  CalendarEventTag,
  CalendarEventStatus,
  CalendarEventFreeBusy,
  CalendarEventPrivacy,
  CalendarEventPartstat,
  CalendarEventRecurrenceFrequency,
  CalendarInfo,
  EventReminder,
  EventAttendee,
  EventRecurrence,
} from "./scheduler.ts";

export { createImapBridgeGateway } from "./mail-imap-bridge.ts";
export type {
  ImapBridgeFetch,
  ImapBridgeGatewayOptions,
} from "./mail-imap-bridge.ts";

export { createJmapGateway, createStalwartJmapGateway } from "./mail-jmap.ts";
export type { JmapFetch, JmapGatewayOptions } from "./mail-jmap.ts";

export {
  cardReminderTriggers,
  normalizeReminderRules,
  reminderTriggersAt,
  zonedDateTimeToUtc,
  isReminderDue,
  KANBAN_REMINDER_OPTIONS,
  EVENT_REMINDER_OPTIONS,
} from "./reminders.ts";
export type {
  ReminderRule,
  ReminderTrigger,
  KanbanReminderOption,
  CardReminderInput,
} from "./reminders.ts";
