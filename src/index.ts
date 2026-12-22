/* ==========================================================================
   sigproui — public API
   ========================================================================== */

// Core utilities (useful when building custom components)
export { cn, mergeClass } from "./core/cn.ts";
export type { ClassValue, ReactiveClass } from "./core/cn.ts";
export { cva } from "./core/variants.ts";
export type { VariantMap, VariantOptions } from "./core/variants.ts";
export {
  toISO,
  startOfDay,
  endOfDay,
  addDays,
  addMonths,
  addYears,
  sameDay,
  startOfWeek,
} from "./core/dates.ts";
export { formatFileSize } from "./core/format.ts";
export { relativeTime } from "./core/time.ts";
export { parseCsv } from "./core/csv.ts";
export type { CsvOptions } from "./core/csv.ts";
export { parseXlsx } from "./core/xlsx.ts";
export type {
  ImportData,
  ImportOptions,
  ImportRow,
  ImportValue,
} from "./core/tabular.ts";
export { normalizeHex, DEFAULT_COLOR } from "./core/color.ts";
export { fold } from "./core/text.ts";
export { clamp } from "./core/math.ts";
export { readProp, propGetter } from "./core/props.ts";
export { useStateValue } from "./core/state.ts";
export type { StateControls } from "./core/state.ts";
export { isChildArg } from "./core/args.ts";
// i18n state auto-registers its built-in dictionaries on first import.
export { locale, addLang, t } from "./lang/index.ts";
export {
  dateFormatter,
  formatWith,
  formatDate,
  formatHour,
  formatDateTime,
} from "./lang/format.ts";
export { request, db } from "./helpers/request.ts";

// Components — forms & basics
export { Button } from "./components/button.ts";
export type {
  ButtonProps,
  ButtonVariant,
  ButtonSize,
} from "./components/button.ts";
export { Input, Textarea } from "./components/input.ts";
export type { InputProps, InputSize, TextareaProps } from "./components/input.ts";
export { FileUpload } from "./components/file-upload.ts";
export type {
  FileUploadProps,
  FileUploadStatus,
} from "./components/file-upload.ts";
export { Import, parseImportFile } from "./components/import.ts";
export type { ImportProps } from "./components/import.ts";
export { Label } from "./components/label.ts";
export type { LabelProps } from "./components/label.ts";
export { Field, FieldGroup } from "./components/field.ts";
export type {
  FieldProps,
  FieldGroupProps,
  FieldOrientation,
} from "./components/field.ts";
export { Form } from "./components/form.ts";
export type { FormProps } from "./components/form.ts";
export { Kbd } from "./components/kbd.ts";
export type { KbdProps } from "./components/kbd.ts";
export { Join, Addon } from "./components/join.ts";
export type { JoinProps, AddonProps } from "./components/join.ts";
export { Toolbar } from "./components/toolbar.ts";
export type { ToolbarProps } from "./components/toolbar.ts";
export { Marker } from "./components/marker.ts";
export type {
  MarkerProps,
  MarkerVariant,
} from "./components/marker.ts";
export { Separator } from "./components/separator.ts";
export type {
  SeparatorProps,
  SeparatorOrientation,
} from "./components/separator.ts";
export { Badge } from "./components/badge.ts";
export type { BadgeProps, BadgeVariant, BadgePosition } from "./components/badge.ts";
export { Tag } from "./components/tag.ts";
export type { TagProps, TagVariant } from "./components/tag.ts";
export { Skeleton } from "./components/misc.ts";
export type { SkeletonProps } from "./components/misc.ts";
export { Checkbox } from "./components/checkbox.ts";
export type { CheckboxProps } from "./components/checkbox.ts";
export { Spinner } from "./components/spinner.ts";
export type { SpinnerProps, SpinnerSize, SpinnerVariant } from "./components/spinner.ts";
export { Switch } from "./components/switch.ts";
export type { SwitchProps } from "./components/switch.ts";
export { RadioGroup } from "./components/radio-group.ts";
export type { RadioGroupProps, RadioItem } from "./components/radio-group.ts";
export { Toggle } from "./components/toggle.ts";
export type { ToggleProps, ToggleVariant, ToggleSize } from "./components/toggle.ts";
export { ToggleGroup } from "./components/toggle-group.ts";
export type {
  ToggleGroupProps,
  ToggleGroupSingleProps,
  ToggleGroupMultipleProps,
  ToggleGroupItem,
} from "./components/toggle-group.ts";
export { ScrollArea } from "./components/scroll-area.ts";
export type {
  ScrollAreaProps,
  ScrollAreaOrientation,
} from "./components/scroll-area.ts";
export { Progress } from "./components/progress.ts";
export type { ProgressProps } from "./components/progress.ts";
export { Slider } from "./components/slider.ts";
export type { SliderProps } from "./components/slider.ts";
export { Select } from "./components/select.ts";
export type {
  SelectProps,
  SelectSingleProps,
  SelectMultipleProps,
  SelectItem,
  SelectSize,
} from "./components/select.ts";
export { Dialog, Modal } from "./components/dialog.ts";
export type { DialogProps } from "./components/dialog.ts";
export { Drawer, Sheet } from "./components/sheet.ts";
export type { DrawerProps, DrawerSide, SheetProps, SheetSide } from "./components/sheet.ts";
export { Winbox } from "./components/winbox.ts";
export type {
  WinboxProps,
  WinboxPosition,
  WinboxSize,
} from "./components/winbox.ts";
export { Viewer } from "./components/viewer.ts";
export type { ViewerProps, ViewerImage } from "./components/viewer.ts";

// Components — layout & data
export { Theme } from "./components/theme.ts";
export type { ThemeProps } from "./components/theme.ts";
export { Card } from "./components/card.ts";
export type { CardProps } from "./components/card.ts";
export { Alert } from "./components/alert.ts";
export type { AlertProps, AlertStyle, AlertVariant } from "./components/alert.ts";
export { Empty } from "./components/empty.ts";
export type { EmptyProps, EmptyVariant } from "./components/empty.ts";
export { Aura } from "./components/aura.ts";
export type { AuraProps, AuraSize, AuraVariant } from "./components/aura.ts";
export { Message } from "./components/message.ts";
export type {
  MessageProps,
  MessageItem,
  MessageFile,
  FileItem,
  MessageAlign,
  MessageKind,
  MessageGroupPosition,
  MessageStatus,
  MessageVariant,
  MessageFormat,
  MessageReply,
  MessageReaction,
  MessageImage,
  MessageImageInput,
  MessageLinkPreview,
} from "./components/message.ts";
export { Markdown } from "./components/markdown.ts";
export type { MarkdownProps } from "./components/markdown.ts";
export { List } from "./components/list.ts";
export type { ListProps, ListItem } from "./components/list.ts";
export { Item } from "./components/item.ts";
export type { ItemProps, ListTag, ListTagInput } from "./components/item.ts";
export { Indicator } from "./components/indicator.ts";
export type { IndicatorProps, IndicatorVariant, IndicatorSize } from "./components/indicator.ts";
export { Fab } from "./components/fab.ts";
export type { FabProps, FabDirection } from "./components/fab.ts";
export { Emoji, EmojiPicker } from "./components/emoji-picker.ts";
export type { EmojiProps, EmojiPickerProps } from "./components/emoji-picker.ts";
export { emojiData } from "./components/emoji-data.ts";
export { Icon, registerIcon, iconNames } from "./components/icon.ts";
export type { IconProps, IconName, RegisterIconOptions } from "./components/icon.ts";
export { Editor, sanitizeHtml } from "./components/editor.ts";
export type { EditorProps } from "./components/editor.ts";
export { Avatar, AvatarGroup } from "./components/avatar.ts";
export type {
  AvatarProps,
  AvatarPresence,
  AvatarGroupProps,
} from "./components/avatar.ts";
export { AspectRatio } from "./components/aspect-ratio.ts";
export type { AspectRatioProps } from "./components/aspect-ratio.ts";
export { Table } from "./components/table.ts";
export type { TableProps, TableColumn } from "./components/table.ts";
export { Tabs } from "./components/tabs.ts";
export type { TabsProps, TabItem } from "./components/tabs.ts";
export { Accordion } from "./components/accordion.ts";
export type {
  AccordionProps,
  AccordionSingleProps,
  AccordionMultipleProps,
  AccordionItem,
  AccordionSize,
} from "./components/accordion.ts";
export { Collapsible } from "./components/collapsible.ts";
export type { CollapsibleProps } from "./components/collapsible.ts";
export { Tree } from "./components/tree.ts";
export type { TreeProps, TreeItem } from "./components/tree.ts";
export { Breadcrumb } from "./components/breadcrumb.ts";
export type { BreadcrumbProps, BreadcrumbItem } from "./components/breadcrumb.ts";
export { Pagination } from "./components/pagination.ts";
export type { PaginationProps, PaginationSize } from "./components/pagination.ts";

// Components — overlays
export { Popover } from "./components/popover.ts";
export type { PopoverProps } from "./components/popover.ts";
export { DropdownMenu } from "./components/dropdown-menu.ts";
export type { DropdownMenuProps } from "./components/dropdown-menu.ts";
export { ContextMenu } from "./components/context-menu.ts";
export type { ContextMenuProps } from "./components/context-menu.ts";
export { Menu } from "./components/menu.ts";
export type { MenuEntry, MenuItem, MenuProps, MenuSize } from "./components/menu.ts";
export { Tooltip } from "./components/tooltip.ts";
export type { TooltipProps } from "./components/tooltip.ts";
export { HoverCard } from "./components/hover-card.ts";
export type { HoverCardProps } from "./components/hover-card.ts";
export { Command, CommandDialog } from "./components/command.ts";
export type {
  CommandProps,
  CommandItem,
  CommandDialogProps,
} from "./components/command.ts";
export { toast, dismissToast, Toaster } from "./components/toast.ts";
export type {
  ToastOptions,
  ToastStyle,
  ToastVariant,
  ToasterPosition,
  ToasterProps,
} from "./components/toast.ts";

// Components — trace
export { Trace, TraceCollapsible } from "./components/trace.ts";
export type {
  TraceProps,
  TraceItem,
  TraceStatus,
  TraceCollapsibleProps,
} from "./components/trace.ts";

// Components — data, input & navigation
export { Calendar, CalendarRange } from "./components/calendar.ts";
export type {
  CalendarProps,
  CalendarRangeProps,
  DateRange,
  WeekStart,
} from "./components/calendar.ts";
export type { PickerTrigger, PickerTriggerState } from "./components/_picker.ts";
export { DatePicker, DatePickerRange } from "./components/date-picker.ts";
export type {
  DatePickerProps,
  DatePickerRangeProps,
  DatePickerSize,
  DateRangePreset,
} from "./components/date-picker.ts";
export { Scheduler } from "./components/scheduler.ts";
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
} from "./components/scheduler.ts";
export { Combobox } from "./components/combobox.ts";
export type {
  ComboboxProps,
  ComboboxSingleProps,
  ComboboxMultipleProps,
  ComboboxItem,
  ComboboxSize,
} from "./components/combobox.ts";
export { InputOTP } from "./components/input-otp.ts";
export type { InputOTPProps, InputOTPMode } from "./components/input-otp.ts";
export { Resizable } from "./components/resizable.ts";
export type { ResizableProps } from "./components/resizable.ts";
export { Menubar } from "./components/menubar.ts";
export type { MenubarProps, MenubarMenu } from "./components/menubar.ts";
export { Nav } from "./components/nav.ts";
export type { NavProps } from "./components/nav.ts";
export { NavigationMenu } from "./components/navigation-menu.ts";
export type {
  NavigationMenuProps,
  NavigationItem,
} from "./components/navigation-menu.ts";
export { Carousel } from "./components/carousel.ts";
export type { CarouselProps } from "./components/carousel.ts";
export { DataTable, DataGrid } from "./components/data-table.ts";
export type {
  DataTableProps,
  DataTableCellStyle,
  DataTableRowStyle,
  DataTableColumn,
  DataTableColumnType,
  DataTableDateFormat,
  DataTableBatchEdit,
  DataTableBatchChange,
  DataTableSort,
  DataTableFilter,
  DataTableFilterOption,
  DataTableMode,
  DataTableSize,
  DataTableSelect,
  DataTableRange,
  DataTableCellRef,
  DataTableSelection,
  SortDir,
  FilterType,
} from "./components/data-table.ts";
export { buildXlsx, downloadXlsx } from "./components/data-table-xls.ts";
export { Sidebar } from "./components/sidebar.ts";
export type { SidebarProps, SidebarItem } from "./components/sidebar.ts";

export { ColorPicker } from "./components/color-picker.ts";
export type { ColorPickerProps } from "./components/color-picker.ts";

export { Color } from "./components/color.ts";
export type { ColorProps } from "./components/color.ts";

export { SpeedDial } from "./components/speed-dial.ts";
export type { SpeedDialProps, SpeedDialAction } from "./components/speed-dial.ts";
export { ScrollTop } from "./components/scroll-top.ts";
export type { ScrollTopProps } from "./components/scroll-top.ts";
export { Dock } from "./components/dock.ts";
export type { DockProps, DockItem } from "./components/dock.ts";

export { Knob } from "./components/knob.ts";
export type { KnobProps } from "./components/knob.ts";

export { Rating } from "./components/rating.ts";
export type { RatingProps } from "./components/rating.ts";

export { Steps } from "./components/steps.ts";
export type { StepsProps, StepsItem } from "./components/steps.ts";

export { SplitButton } from "./components/split-button.ts";
export type { SplitButtonProps } from "./components/split-button.ts";

export { Chart } from "./components/chart.ts";
export type { ChartProps, ChartType, ChartSeriesDef, ChartPointEvent, ChartBand, ChartLine, ChartYAxisId } from "./components/chart-types.ts";

export { createDnd, dropPosition, reorder, reorderById, moveTreeItem, isDescendantId } from "./core/dnd.ts";
export type { DropPosition, DragMove, TreeNodeLike, DndOptions, DndHandlers } from "./core/dnd.ts";
export { Drag } from "./components/drag.ts";
export type { DragProps } from "./components/drag.ts";
export {
  Kanban,
  moveKanbanCard,
  addKanbanCard,
  updateKanbanCard,
  removeKanbanCard,
  duplicateKanbanCard,
  addKanbanActivity,
  sortKanbanCards,
  diffKanbanBoards,
  kanbanBoardsEqual,
  kanbanUserKey,
  kanbanUserName,
  kanbanUserAvatar,
  kanbanChecklistStats,
  kanbanAttachmentsCount,
  kanbanCommentsCount,
} from "./components/kanban.ts";
export type {
  KanbanProps,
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
} from "./components/kanban.ts";
export { KanbanCardDetail } from "./components/kanban-card-detail.ts";
export type { KanbanCardDetailProps } from "./components/kanban-card-detail.ts";
