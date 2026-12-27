// Content script for Jira pages
import {
  CopyFormat,
  DEFAULT_SETTINGS,
  FORMAT_LABELS,
  getSecondaryFormat,
  loadSettings,
  onSettingsChanged
} from './settings';
import { formatShortcut, isSameShortcut, shortcutFromEvent } from './shortcut';

interface JiraInfo {
  ticketNumber: string;
  url: string;
}

// CSS class used for every injected button (id can't be reused across the
// multiple breadcrumb containers that exist in floating-card mode).
const BUTTON_CLASS = 'jira-md-copy-btn';
const NOTIFICATION_CLASS = 'jira-md-copy-notification';

const TICKET_PATTERN = /[A-Z][A-Z0-9_]+-\d+/;

// Containers that hold the current issue's breadcrumb (full page and floating card).
const CONTAINER_SELECTORS = [
  '[data-testid="issue.views.issue-base.foundation.breadcrumbs.breadcrumb-current-issue-container"]',
  '[data-test-id="issue.views.issue-base.foundation.breadcrumbs.breadcrumb-current-issue-container"]',
  '#key-val'
];

// The anchor inside a container that points at the issue itself.
const ISSUE_LINK_SELECTORS = [
  '[data-testid="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]',
  '[data-test-id="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]',
  'a[href*="/browse/"]'
];

// The heading that holds the ticket name. It sits outside the breadcrumb container.
const SUMMARY_SELECTORS = [
  '[data-testid="issue.views.issue-base.foundation.summary.heading"]',
  '[data-test-id="issue.views.issue-base.foundation.summary.heading"]',
  '#summary-val'
];

let settings = DEFAULT_SETTINGS;

function getContainers(): Element[] {
  return Array.from(document.querySelectorAll(CONTAINER_SELECTORS.join(',')));
}

function createJiraInfo(ticketNumber: string): JiraInfo {
  return { ticketNumber, url: `${window.location.origin}/browse/${ticketNumber}` };
}

// Get Jira ticket info from a specific breadcrumb container. Only the key is
// read from the DOM: window.location is the board URL in floating-card mode, and
// both it and the issue link can carry query parameters. Matching the pattern
// also keeps the injected button's own text out of the key.
function getInfoFromContainer(container: Element): JiraInfo | null {
  let link: Element | null = null;
  for (const selector of ISSUE_LINK_SELECTORS) {
    link = container.querySelector(selector);
    if (link) break;
  }

  const match =
    link?.textContent?.match(TICKET_PATTERN) ?? container.textContent?.match(TICKET_PATTERN);
  return match ? createJiraInfo(match[0]) : null;
}

// The breadcrumb container of the issue the user is most likely looking at.
// Prefer a visible one (the floating card sits on top of / instead of the board).
function getActiveContainer(): Element | null {
  const containers = getContainers();
  const visible = containers.filter((c) => (c as HTMLElement).offsetParent !== null);
  const ordered = (visible.length ? visible : containers).reverse();
  return ordered.find((c) => getInfoFromContainer(c) !== null) ?? null;
}

function getActiveJiraInfo(): JiraInfo | null {
  const container = getActiveContainer();
  if (container) return getInfoFromContainer(container);

  // Boards and backlogs put the open issue in the `selectedIssue` parameter.
  const { pathname, search } = window.location;
  const candidate =
    pathname.match(/\/browse\/([^/]+)/)?.[1] ?? new URLSearchParams(search).get('selectedIssue');
  const match = candidate?.match(TICKET_PATTERN);
  return match ? createJiraInfo(match[0]) : null;
}

// Get the ticket name for a breadcrumb container from the closest heading around
// it. The search stops once it reaches another ticket's breadcrumb, as a heading
// found from there could belong to that ticket.
function findTicketName(container: Element | null, ticketNumber: string): string | null {
  for (let scope = container?.parentElement; scope; scope = scope.parentElement) {
    const hasOtherTicket = Array.from(
      scope.querySelectorAll(CONTAINER_SELECTORS.join(','))
    ).some((c) => {
      const info = getInfoFromContainer(c);
      return info !== null && info.ticketNumber !== ticketNumber;
    });
    if (hasOtherTicket) break;

    const heading = scope.querySelector(SUMMARY_SELECTORS.join(','));
    const name = heading?.textContent?.replace(/\s+/g, ' ').trim();
    if (name) return name;
  }

  // The heading is gone while the name is being edited. On a full issue page the
  // tab title is "[TICKET-123] Ticket name - Jira".
  const prefix = `[${ticketNumber}] `;
  if (!document.title.startsWith(prefix)) return null;
  return document.title.slice(prefix.length).replace(/ - [^-]*$/, '').trim() || null;
}

function truncateName(name: string): string {
  // Split by code point so that an emoji is never cut in half.
  const chars = Array.from(name);
  const maxLength = settings.maxNameLength;
  if (chars.length <= maxLength) return name;

  const cut = chars.slice(0, maxLength - 1).join('');
  // Drop the last, possibly partial, word unless that removes too much.
  const lastSpace = cut.lastIndexOf(' ');
  const kept = lastSpace > cut.length / 2 ? cut.slice(0, lastSpace) : cut;
  return `${kept.trimEnd()}…`;
}

function createMarkdownLink(info: JiraInfo): string {
  return `[${info.ticketNumber}](${info.url})`;
}

function createHtmlLink(url: string, label: string): string {
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  return link.outerHTML;
}

// When `html` is given, rich text apps paste it and the others paste `text`.
async function copyToClipboard(text: string, html?: string): Promise<boolean> {
  try {
    if (html === undefined) {
      await navigator.clipboard.writeText(text);
    } else {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' })
        })
      ]);
    }
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);

    // Fallback for browsers/contexts where the async clipboard API is unavailable.
    const previousFocus = document.activeElement;
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.select();

    // Copying the textarea only gives plain text, so set both formats here.
    const onCopy = (e: ClipboardEvent) => {
      if (html === undefined || !e.clipboardData) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      e.clipboardData.setData('text/plain', text);
      e.clipboardData.setData('text/html', html);
    };
    window.addEventListener('copy', onCopy, true);

    try {
      // Returns false, without throwing, when the copy is refused.
      return document.execCommand('copy');
    } catch (error) {
      return false;
    } finally {
      window.removeEventListener('copy', onCopy, true);
      textArea.remove();
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus({ preventScroll: true });
      }
    }
  }
}

function showNotification(message: string, isSuccess: boolean = true) {
  document.querySelector(`.${NOTIFICATION_CLASS}`)?.remove();

  const notification = document.createElement('div');
  notification.className = NOTIFICATION_CLASS;
  notification.setAttribute('role', 'status');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    background-color: ${isSuccess ? '#36B37E' : '#FF5630'};
    color: white;
    border-radius: 4px;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    font-size: 14px;
    font-weight: 500;
    transition: opacity 0.3s;
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.opacity = '0';
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 2000);
}

// The container is only used to find the ticket name, so it can be missing.
async function copyTicket(format: CopyFormat, info: JiraInfo | null, container: Element | null) {
  if (!info) {
    showNotification('Could not find Jira ticket information', false);
    return;
  }

  let success: boolean;
  let message: string;
  if (format === 'markdown') {
    const markdownLink = createMarkdownLink(info);
    success = await copyToClipboard(markdownLink);
    message = `Copied: ${markdownLink}`;
  } else {
    const name = findTicketName(container, info.ticketNumber);
    const label = name ? `${info.ticketNumber}: ${truncateName(name)}` : info.ticketNumber;
    success = await copyToClipboard(`${label} - ${info.url}`, createHtmlLink(info.url, label));
    message = `Copied link: ${label}`;
  }

  if (success) {
    showNotification(message);
  } else {
    showNotification('Failed to copy to clipboard', false);
  }
}

function updateButtonLabel(button: HTMLButtonElement) {
  const label = `Copy as ${FORMAT_LABELS[settings.mainFormat]}`;
  const { mainShortcut, secondaryShortcut } = settings;
  const lines = [mainShortcut ? `${label} (${formatShortcut(mainShortcut)})` : label];

  const secondary = getSecondaryFormat(settings);
  if (secondary) {
    const keys = secondaryShortcut ? `, ${formatShortcut(secondaryShortcut)}` : '';
    lines.push(`Shift+click${keys}: copy as ${FORMAT_LABELS[secondary]}`);
  }

  button.title = lines.join('\n');
  button.setAttribute('aria-label', label);
}

// Listens in the capture phase so that Jira and the browser don't also act on
// the key press.
function handleShortcut(e: KeyboardEvent) {
  const pressed = shortcutFromEvent(e);
  if (!pressed) return;

  let format: CopyFormat | null = null;
  if (isSameShortcut(pressed, settings.mainShortcut)) {
    format = settings.mainFormat;
  } else if (isSameShortcut(pressed, settings.secondaryShortcut)) {
    format = getSecondaryFormat(settings);
  }
  if (!format) return;

  e.preventDefault();
  e.stopPropagation();
  if (!e.repeat) copyTicket(format, getActiveJiraInfo(), getActiveContainer());
}

function createCopyButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.className = BUTTON_CLASS;
  button.type = 'button';
  button.textContent = '📋';
  updateButtonLabel(button);
  button.style.cssText = `
    margin-left: 0px;
    padding: 2px 4px;
    background-color: transparent;
    color: white;
    border: none;
    border-radius: 2px;
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
    transition: background-color 0.2s;
    vertical-align: middle;
  `;

  button.addEventListener('mouseenter', () => {
    button.style.backgroundColor = '#0066ff50';
  });

  button.addEventListener('mouseleave', () => {
    button.style.backgroundColor = 'transparent';
  });

  // Shift+click would otherwise extend the page's text selection to the button.
  button.addEventListener('mousedown', (e) => {
    if (e.shiftKey) e.preventDefault();
  });

  button.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Resolve info from this button's own container so the floating card and
    // the full page each copy their own ticket.
    const container = button.closest(CONTAINER_SELECTORS.join(','));
    const format = (e.shiftKey && getSecondaryFormat(settings)) || settings.mainFormat;
    const info = container ? getInfoFromContainer(container) : getActiveJiraInfo();
    await copyTicket(format, info, container);
  });

  return button;
}

function injectCopyButtons() {
  for (const container of getContainers()) {
    // Scope the "already injected" check to this container — multiple
    // containers (e.g. floating card + page) can coexist.
    if (container.querySelector(`.${BUTTON_CLASS}`)) {
      continue;
    }

    if (!getInfoFromContainer(container)) {
      continue;
    }

    const button = createCopyButton();
    container.appendChild(button);
  }
}

async function initialize() {
  onSettingsChanged((changed) => {
    settings = changed;
    document
      .querySelectorAll<HTMLButtonElement>(`.${BUTTON_CLASS}`)
      .forEach(updateButtonLabel);
  });
  settings = await loadSettings();
  window.addEventListener('keydown', handleShortcut, true);

  // Wait for Jira's dynamic content to render before injecting.
  setTimeout(() => {
    injectCopyButtons();
  }, 250);

  // Re-inject button when navigating within Jira (SPA navigation) or when a
  // floating issue card opens/closes. Jira mutates the DOM constantly, so bursts
  // of mutations are grouped into one check.
  let pending = false;
  const observer = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      injectCopyButtons();
    }, 100);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}
