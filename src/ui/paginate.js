// Word-wraps text to a pixel width and splits it into pages of at most `maxLines` lines.
// Pure: `measure(string) -> width in picture pixels` is injected (canvas measureText in the
// browser, a fake in tests), so nothing here touches the DOM. Text is never dropped or cut:
// a word wider than a whole line is split by characters. Each page is lines joined by "\n".
export function wrapLines(text, measure, maxWidth) {
  const lines = [];
  for (const paragraph of String(text).split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const trial = line ? `${line} ${word}` : word;
      if (measure(trial) <= maxWidth) { line = trial; continue; }
      if (line) lines.push(line);
      let rest = word;
      while (measure(rest) > maxWidth) { // a single word wider than the box
        let n = [...rest].length - 1;
        while (n > 1 && measure([...rest].slice(0, n).join("")) > maxWidth) n -= 1;
        lines.push([...rest].slice(0, n).join(""));
        rest = [...rest].slice(n).join("");
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
}

export function paginate(text, measure, maxWidth, maxLines) {
  const lines = wrapLines(text, measure, maxWidth);
  const pages = [];
  for (let i = 0; i < lines.length; i += maxLines) pages.push(lines.slice(i, i + maxLines).join("\n"));
  return pages.length ? pages : [""];
}
