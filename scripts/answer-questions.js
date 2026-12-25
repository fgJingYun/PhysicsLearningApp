for (const question of document.querySelectorAll(".question-card")) {
  const explanationContent = question.dataset.explanation ?? "";
  const youtubeUrlPattern = /https:\/\/www\.youtube\.com\/watch\?v=[\w-]+(?:&[^\s<>"']*)?/g;
  const videoUrls = [...explanationContent.matchAll(youtubeUrlPattern)].map(
    ([url]) => url,
  );
  const buttons = [...question.querySelectorAll(".answer-button")];
  const correctAnswers = question.dataset.correctAnswer
    ?.split(",")
    .map((answer) => answer.trim())
    .filter(Boolean);
  const hasValidAnswers =
    correctAnswers?.length > 0 &&
    new Set(correctAnswers).size === correctAnswers.length &&
    correctAnswers.every((answer) =>
      buttons.some((button) => button.dataset.answer === answer),
    );
  const feedback = question.querySelector(".answer-feedback");
  const explanation = question.querySelector(".explanation-box");
  const explanationText = explanation?.querySelector("p");

  if (!buttons.length || !feedback || !explanation || !explanationText) {
    throw new Error("Question is missing its answer buttons, feedback, or explanation elements.");
  }

  for (const url of videoUrls) {
    const videoLink = document.createElement("a");
    videoLink.className = "link-button video-link-button";
    videoLink.href = url;
    videoLink.target = "_blank";
    videoLink.rel = "noopener noreferrer";
    videoLink.textContent = "觀看影片詳解";
    explanation.append(videoLink);
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (correctAnswers?.length > 1) {
        button.setAttribute(
          "aria-pressed",
          String(button.getAttribute("aria-pressed") !== "true"),
        );
      } else {
        for (const option of buttons) {
          option.setAttribute("aria-pressed", String(option === button));
        }
      }

      const selectedButtons = buttons.filter(
        (option) => option.getAttribute("aria-pressed") === "true",
      );
      const hasAnswer = selectedButtons.length === correctAnswers?.length;
      const isConfigured = hasValidAnswers && Boolean(question.dataset.explanation);

      for (const option of buttons) {
        const isCorrectAnswer = correctAnswers?.includes(option.dataset.answer) ?? false;
        const isSelected = selectedButtons.includes(option);

        option.classList.toggle("is-selected", isSelected);
        option.classList.toggle("is-correct", isConfigured && hasAnswer && isCorrectAnswer);
        option.classList.toggle(
          "is-incorrect",
          isConfigured && hasAnswer && isSelected && !isCorrectAnswer,
        );
      }

      if (!isConfigured) {
        feedback.textContent =
          "本題尚未完成答案設定，請檢查 data-correct-answer 與 data-explanation。";
        feedback.classList.toggle("is-correct", false);
        feedback.classList.toggle("is-incorrect", false);
        feedback.hidden = false;
        explanation.hidden = true;
        return;
      }

      if (!hasAnswer) {
        feedback.hidden = true;
        explanation.hidden = true;
        return;
      }

      const isCorrect = selectedButtons.every((option) =>
        correctAnswers.includes(option.dataset.answer),
      );
      feedback.textContent = isCorrect
        ? "答對了！"
        : `答錯了，正確答案是 ${correctAnswers.join("、")}。`;
      feedback.classList.toggle("is-correct", isCorrect);
      feedback.classList.toggle("is-incorrect", !isCorrect);
      feedback.hidden = false;
      explanationText.textContent = explanationContent
        .replace(youtubeUrlPattern, "")
        .replace(/影片詳解：\s*/g, "")
        .trim();
      explanation.hidden = false;
    });
  }
}
