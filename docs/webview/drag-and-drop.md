# Drag and drop in the WebView shells

Status: lessons on the course page can be reordered by dragging. Nothing below is implemented in the
shells yet.

## What the web does

`SortableList` (`apps/web/src/components/SortableList/`) is built on dnd-kit. Each row can be dragged
by its handle with:

- the mouse (starts after a 5px move);
- a finger (starts after a 200ms hold);
- the keyboard (Space or Enter, then the arrow keys).

The ↑/↓ buttons in every row move it without dragging. They work wherever dragging does not.

Only the handle starts a drag. It has `touch-action: none`, so a finger on the handle never scrolls the
page. The rest of the row keeps the default, so swiping there scrolls as usual. The handle also has
`user-select: none` and `-webkit-touch-callout: none`, so the hold neither selects text nor opens the
iOS callout menu.

## What the shells must do

- **iOS (WKWebView):** do not turn on link previews (`allowsLinkPreview`) for the page, or a long
  press on a row link opens a preview instead of letting the user drag from the handle next to it.
  The web side already suppresses the callout on the handle itself.
- **Android (System WebView):** if the shell wraps the WebView in a `SwipeRefreshLayout`,
  pull-to-refresh takes over a downward drag that starts near the top of the page. Turn
  pull-to-refresh off on screens with sortable lists, or let the page turn it off while a drag is
  active through a bridge message (`src/lib/platform`). That message does not exist yet.
- **Both:** the WebView must deliver touch events to the page as they come (no gesture recognizer
  on top of the WebView that swallows long presses).
