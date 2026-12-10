for (const question of document.querySelectorAll(".question-card")) {
  const buttons = [...question.querySelectorAll(".answer-button")];
  const correctAnswer = question.dataset.correctAnswer;
  const correctButton = buttons.find((button) => button.dataset.answer === correctAnswer);
  const feedback = question.querySelector(".answer-feedback");
  const explanation = question.querySelector(".explanation-box");
  const explanationText = explanation?.querySelector("p");

  if (
    !correctButton ||
    !question.dataset.explanation ||
    !feedback ||
    !explanation ||
    !explanationText
  ) {
    throw new Error("Question is missing an answer, feedback, or explanation.");
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const isCorrect = button === correctButton;

      for (const option of buttons) {
        option.setAttribute("aria-pressed", String(option === button));
        option.classList.toggle("is-correct", option === correctButton);
        option.classList.toggle("is-incorrect", option === button && !isCorrect);
      }

      feedback.textContent = isCorrect
        ? "答對了！"
        : `答錯了，正確答案是 ${correctAnswer}。`;
      feedback.classList.toggle("is-correct", isCorrect);
      feedback.classList.toggle("is-incorrect", !isCorrect);
      feedback.hidden = false;

      explanationText.textContent = question.dataset.explanation;
      explanation.hidden = false;
    });
  }
}
