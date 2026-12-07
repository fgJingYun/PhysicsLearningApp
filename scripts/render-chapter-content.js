const contentContainer = document.querySelector("#chapter-content");
const contentType = contentContainer?.dataset.contentType;
const contentItems = window.chapterContent?.[contentType];

if (!contentContainer || !Array.isArray(contentItems)) {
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
