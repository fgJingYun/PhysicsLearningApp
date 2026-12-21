const contentContainer = document.querySelector("#chapter-content");
const contentType = contentContainer?.dataset.contentType;

if (!contentContainer) {
  throw new Error("Chapter content container is missing.");
}

if (contentType === "notes") {
  const markdownSource = document.querySelector("#chapter-markdown");

  if (!(markdownSource instanceof HTMLScriptElement) || markdownSource.type !== "text/markdown") {
    throw new Error("Chapter notes Markdown source is missing or invalid.");
  }

  const markdown = (markdownSource.textContent ?? "").replace(/<\\\/script\s*>/gi, "</script>");
  contentContainer.replaceChildren(renderMarkdown(markdown));
} else {
  const contentItems = window.chapterContent?.[contentType];

  if (!Array.isArray(contentItems)) {
    throw new Error("Chapter content is missing or invalid.");
  }

  contentContainer.replaceChildren();
  const list = contentType === "questions" ? document.createElement("ol") : null;

  for (const text of contentItems) {
    const item = document.createElement(list ? "li" : "p");
    item.textContent = text;
    (list ?? contentContainer).append(item);
  }

  if (list) {
    contentContainer.append(list);
  }
}

function renderMarkdown(markdown) {
  const fragment = document.createDocumentFragment();
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^ {0,3}```([\w-]*)\s*$/);
    if (fence) {
      const codeLines = [];
      index += 1;
      while (index < lines.length && !/^ {0,3}```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      const code = document.createElement("code");
      if (fence[1]) {
        code.className = `language-${fence[1]}`;
      }
      code.textContent = codeLines.join("\n");
      const pre = document.createElement("pre");
      pre.append(code);
      fragment.append(pre);
      continue;
    }

    const heading = line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const element = document.createElement(`h${heading[1].length}`);
      appendInlineMarkdown(element, heading[2]);
      fragment.append(element);
      index += 1;
      continue;
    }

    if (/^\s*(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/.test(line)) {
      fragment.append(document.createElement("hr"));
      index += 1;
      continue;
    }

    if (isTableStart(lines, index)) {
      const headers = parseTableRow(lines[index]);
      const alignments = parseTableRow(lines[index + 1]).map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        return left && right ? "center" : right ? "right" : "left";
      });
      const wrapper = document.createElement("div");
      wrapper.className = "markdown-table";
      const table = document.createElement("table");
      const thead = document.createElement("thead");
      const headerRow = document.createElement("tr");

      headers.forEach((text, column) => {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.style.textAlign = alignments[column];
        appendInlineMarkdown(cell, text);
        headerRow.append(cell);
      });
      thead.append(headerRow);
      table.append(thead);

      const tbody = document.createElement("tbody");
      index += 2;
      while (index < lines.length && lines[index].trim() && lines[index].includes("|")) {
        const cells = parseTableRow(lines[index]);
        const row = document.createElement("tr");
        headers.forEach((_, column) => {
          const cell = document.createElement("td");
          cell.style.textAlign = alignments[column];
          appendInlineMarkdown(cell, cells[column] ?? "");
          row.append(cell);
        });
        tbody.append(row);
        index += 1;
      }
      table.append(tbody);
      wrapper.append(table);
      fragment.append(wrapper);
      continue;
    }

    if (/^ {0,3}>/.test(line)) {
      const quoteLines = [];
      while (index < lines.length && /^ {0,3}>/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^ {0,3}> ?/, ""));
        index += 1;
      }
      const quote = document.createElement("blockquote");
      quote.append(renderMarkdown(quoteLines.join("\n")));
      fragment.append(quote);
      continue;
    }

    const listMatch = line.match(/^\s*(?:(\d+)[.)]|([-+*]))\s+(.+)$/);
    if (listMatch) {
      const isOrdered = Boolean(listMatch[1]);
      const list = document.createElement(isOrdered ? "ol" : "ul");
      if (isOrdered && Number(listMatch[1]) !== 1) {
        list.start = Number(listMatch[1]);
      }
      while (index < lines.length) {
        const itemMatch = lines[index].match(/^\s*(?:(\d+)[.)]|([-+*]))\s+(.+)$/);
        if (!itemMatch || Boolean(itemMatch[1]) !== isOrdered) {
          break;
        }
        const item = document.createElement("li");
        appendInlineMarkdown(item, itemMatch[3]);
        list.append(item);
        index += 1;
      }
      fragment.append(list);
      continue;
    }

    const paragraphLines = [line.trim()];
    index += 1;
    while (
      index < lines.length
      && lines[index].trim()
      && !startsMarkdownBlock(lines[index])
      && !isTableStart(lines, index)
    ) {
      paragraphLines.push(lines[index].trim());
      index += 1;
    }
    const paragraph = document.createElement("p");
    appendInlineMarkdown(paragraph, paragraphLines.join(" "));
    fragment.append(paragraph);
  }

  return fragment;
}

function isTableStart(lines, index) {
  if (index + 1 >= lines.length || !lines[index].includes("|")) {
    return false;
  }

  const headers = parseTableRow(lines[index]);
  const separators = parseTableRow(lines[index + 1]);
  return headers.length > 0
    && headers.length === separators.length
    && separators.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function parseTableRow(line) {
  const row = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return row.split("|").map((cell) => cell.trim());
}

function startsMarkdownBlock(line) {
  return /^ {0,3}(?:#{1,6}\s|```|>|$)/.test(line)
    || /^\s*(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/.test(line)
    || /^\s*(?:(?:\d+)[.)]|[-+*])\s+/.test(line);
}

function appendInlineMarkdown(parent, markdown) {
  const patterns = [
    { regex: /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/, type: "image" },
    { regex: /^\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/, type: "link" },
    { regex: /^(`+)([\s\S]+?)\1/, type: "code" },
    { regex: /^(\*\*|__)(.+?)\1/, type: "strong" },
    { regex: /^~~(.+?)~~/, type: "del" },
    { regex: /^(\*|_)(.+?)\1/, type: "em" }
  ];
  let index = 0;
  let text = "";

  const flushText = () => {
    if (text) {
      parent.append(document.createTextNode(text));
      text = "";
    }
  };

  while (index < markdown.length) {
    let token;
    let matchedPattern;
    const remaining = markdown.slice(index);

    for (const pattern of patterns) {
      token = pattern.regex.exec(remaining);
      if (token) {
        matchedPattern = pattern;
        break;
      }
    }

    if (!token) {
      text += markdown[index];
      index += 1;
      continue;
    }

    flushText();
    if (matchedPattern.type === "image") {
      const src = safeMarkdownUrl(token[2], false);
      if (src) {
        const image = document.createElement("img");
        image.src = src;
        image.alt = token[1];
        if (token[3]) {
          image.title = token[3];
        }
        parent.append(image);
      } else {
        text += token[0];
      }
    } else if (matchedPattern.type === "link") {
      const href = safeMarkdownUrl(token[2], true);
      if (href) {
        const link = document.createElement("a");
        link.href = href;
        if (token[3]) {
          link.title = token[3];
        }
        appendInlineMarkdown(link, token[1]);
        parent.append(link);
      } else {
        text += token[0];
      }
    } else {
      const element = document.createElement(matchedPattern.type);
      if (matchedPattern.type === "code") {
        element.textContent = token[2];
      } else {
        appendInlineMarkdown(element, matchedPattern.type === "del" ? token[1] : token[2]);
      }
      parent.append(element);
    }
    index += token[0].length;
  }

  flushText();
}

function safeMarkdownUrl(destination, allowMailto) {
  try {
    const url = new URL(destination, document.baseURI);
    const allowedProtocols = ["http:", "https:", new URL(document.baseURI).protocol];
    if (allowMailto) {
      allowedProtocols.push("mailto:");
    }
    return allowedProtocols.includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
