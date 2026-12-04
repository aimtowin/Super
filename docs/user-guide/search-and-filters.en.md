**English** | [简体中文](search-and-filters.md)

# Search and filters

> Applies to 2.5.6 · Screenshots from the 2.5.6 packaged build

The search box decides *what* to find; the filter row decides *where* to look. Both apply to the current browse scope only.

## Search box and scope

**Where to start**

- The search box on the same row as the workspace tabs, with the placeholder “Search”.
- The `?` beside it: hover or focus for the syntax reminder. Clear the current input with the clear button, and use `×` to clear search history.

**What to do**

- The query runs about 200 ms after typing stops; press `Enter` to submit immediately.
- Clicking the box opens recent searches as suggestions, useful for repeating common queries.

**Limits**

- Search only runs in the current browse scope: the current folder or collection, the include-descendants choice, and the active filters together define the candidate set. Typing never silently switches to the whole library.
- It covers file name, tags, description (including AI description), source URL, author, folder path and searchable metadata; plain terms are case-insensitive substring matches.
- Results load progressively in pages. History keeps the last 20 queries of up to 512 characters each and is only for re-querying, never saved results.
- A read failure shows an error state instead of an empty “no matches” result.

![The workspace search box and its syntax hint](../assets/ui/live-2.5.6/2.5.6-search.png)

## Search syntax

**Where to start**

- The hover hint on the `?` beside the search box.

**What to do**

| Syntax | Meaning | Example |
| --- | --- | --- |
| Space | All terms in the group must match | `poster blue` |
| `\|` | Any branch may match | `poster \| cover` |
| Leading `-` | Exclude the term | `-tag:draft` |
| Double quotes | Keep spaces and `\|` inside a phrase | `"hero concept"` |
| `field:value` | Search one field only | `author:Jane` |

Supported field aliases:

- File name: `name:`, `filename:`
- Tags: `tag:`, `tags:`
- Description: `desc:`, `description:`
- Source URL: `source:`, `url:`, `link:`, `source_url:`
- Author: `author:`
- Folder path: `path:`, `folder:`, `folder_path:`
- Metadata: `meta:`, `metadata:`, `metadata_text:`

```text
name:"hero concept" -tag:sketch | author:Jane
```

**Limits**

- Without a field, the term is looked up across all searchable fields above.
- Width, height, long edge and duration are structured filters, not search operators.

## Filter dimensions

**Where to start**

- The filter row above the canvas: Color, Tags, Shape, Rating, AI analysis, Favorites only, Format, More.
- The sort control sits at the right end of the same row (next section).

**What to do**

- A single click opens a dimension panel (hovering no longer opens it); clicking the same button again closes it, clicking another dimension switches directly, and clicking outside or pressing `Esc` closes it. Since 2.5.5 the panel animates in over 180ms, and the animation is skipped when the system asks for reduced motion.
- The include/exclude switch sits in the panel header.
- Shift-click multiselects within a dimension: Shift-click adds, Shift-clicking an already selected value removes it. A plain click replaces that dimension's selection, and clicking the only selected value clears the dimension.
- There is no longer a click-to-pause behaviour on dimension buttons: clear filters from the panel controls, the remove button on an active filter chip, or "Clear all".
- “Favorites only” is a one-click toggle rather than a panel.

**Limits**

- Different dimensions combine with AND; multiple values in one dimension combine with OR.
- The color panel matches the dominant colors of an asset's palette rather than one main color; you can type a HEX value and adjust tolerance, which is not a professional color-difference metric.
- “AI analysis” filters by confirmed analysis results and is unrelated to embedded PNG generation markers.
- In “More”, favorite, source URL, availability, long edge, width, height and duration each combine on their own field; do not read a numeric range as several discrete values.

![The color palette: multiselect and include or exclude](../assets/ui/live-2.5.6/2.5.6-filter-color.png)

![Tag filtering: search, top tags and recent filters](../assets/ui/live-2.5.6/2.5.6-filter-tags.png)

![More filters: favorite, source URL, availability and resolution ranges](../assets/ui/live-2.5.6/2.5.6-filter-more.png)

## Active conditions and clearing

**Where to start**

- The condition strip sits under the filter row; panels that support multiselect show “Click to select; Shift-click to add or remove” at the top.

**What to do**

- Every active condition appears as a removable chip, prefixed with “Exclude” when it excludes.
- “Clear all” removes every filter condition at once.

**Limits**

- The strip lists active conditions only; paused dimensions are not shown.
- `Ctrl+I` on Windows inverts the asset selection in the current scope; it never edits filter rules. Include and exclude apply only to the selected set of that dimension.

## Sorting

**Where to start**

- The sort control at the right end of the filter row; the button shows the current field and an ascending or descending glyph.

**What to do**

1. Click to open the sort panel.
2. Choose the direction first: ascending or descending.
3. Primary fields: shuffle, name, modified time, file size, resolution, duration.
4. More fields: created time, rating, color, author.

**Limits**

- The sidebar tree has its own sort: Ribbon “Home” → folder group has a 1:1 icon capsule that cycles manual / name ascending / name descending, and its full explanation only appears in the bottom-right hover hint.
- Sidebar sorting only reorders the tree; it does not affect canvas asset order. Canvas sorting is stored with smart collections.

## Smart collections and generation markers

**Where to start**

- Save: create a smart collection from the collections block while search and filters are active.
- View: left navigation → “Smart collections”.

**What to do**

- A smart collection stores the query, filters and sort definition, and is evaluated live against the current library when opened.

**Limits**

- A smart collection stores query conditions, not a member list; importing never writes into it.
- If a PNG carries supported embedded generation metadata, a generation badge appears and its parameters can be inspected. No badge does not mean the image is not AI-generated, nor that it has been AI-analyzed.
- Batch tag entry splits on English or Chinese commas, up to 32 names at a time; review the split before submitting.

## Related pages

- [Basics](basics.en.md)——organizing, browsing and file operations
- [AI analysis and search](ai.en.md)——natural-language search and temporary smart collections
- [Viewers](viewers.en.md)——previewing and stepping through results