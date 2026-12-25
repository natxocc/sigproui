import { addLang } from "../lang/index.ts";

/** Notifier strings live with the component; importing Notifier registers them. */
addLang({
  en: {
    "ig.notifier.title": "Notifications",
    "ig.notifier.open": "Open notifications",
    "ig.notifier.close": "Close notifications",
    "ig.notifier.triggerLabel": "Notifications: {count} unread",
    "ig.notifier.triggerLabelEmpty": "Notifications",
    "ig.notifier.unreadCount": "{count} unread",
    "ig.notifier.empty": "You're all caught up",
    "ig.notifier.unread": "Unread",
    "ig.notifier.critical": "Critical",
    "ig.notifier.high": "High",
    "ig.notifier.error.generic": "Could not complete this action.",
  },
  es: {
    "ig.notifier.title": "Notificaciones",
    "ig.notifier.open": "Abrir notificaciones",
    "ig.notifier.close": "Cerrar notificaciones",
    "ig.notifier.triggerLabel": "Notificaciones: {count} sin leer",
    "ig.notifier.triggerLabelEmpty": "Notificaciones",
    "ig.notifier.unreadCount": "{count} sin leer",
    "ig.notifier.empty": "Estás al día",
    "ig.notifier.unread": "Sin leer",
    "ig.notifier.critical": "Crítica",
    "ig.notifier.high": "Alta",
    "ig.notifier.error.generic": "No se pudo completar la acción.",
  },
  ca: {
    "ig.notifier.title": "Notificacions",
    "ig.notifier.open": "Obre les notificacions",
    "ig.notifier.close": "Tanca les notificacions",
    "ig.notifier.triggerLabel": "Notificacions: {count} sense llegir",
    "ig.notifier.triggerLabelEmpty": "Notificacions",
    "ig.notifier.unreadCount": "{count} sense llegir",
    "ig.notifier.empty": "Estàs al dia",
    "ig.notifier.unread": "Sense llegir",
    "ig.notifier.critical": "Crítica",
    "ig.notifier.high": "Alta",
    "ig.notifier.error.generic": "No s'ha pogut completar l'acció.",
  },
});
