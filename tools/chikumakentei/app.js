const LEVELS = {
  1: { title: "誰でも解ける", stars: "★☆☆☆☆", file: "questions/level1.json" },
  2: { title: "千曲市民とかならギリ？解ける", stars: "★★☆☆☆", file: "questions/level2.json" },
  3: { title: "勉強すればいけるかな", stars: "★★★☆☆", file: "questions/level3.json" },
  4: { title: "難問", stars: "★★★★☆", file: "questions/level4.json" },
  5: { title: "クソ問", stars: "★★★★★", file: "questions/level5.json" }
};
const $ = (id) => document.getElementById(id);
const state = { level: 1, count: 5, pool: [], questions: [], index: 0, answers: [], retryMode: false };

function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function showView(name) {
  ["setupView", "quizView", "resultView"].forEach(id => $(id).classList.toggle("hidden", id !== name));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function selectedLevelLabel() {
  return `${LEVELS[state.level].stars}　${LEVELS[state.level].title}`;
}
async function loadQuestions(level) {
  const response = await fetch(LEVELS[level].file, { cache: "no-store" });
  if (!response.ok) throw new Error(`問題データを読み込めません (${response.status})`);
  const data = await response.json();
  if (!Array.isArray(data.questions)) throw new Error("JSONの形式が正しくありません。");
  return data.questions.filter(q => q.published !== false);
}
function updateAvailability() {
  $("availability").textContent = "問題データを確認しています…";
  $("startButton").disabled = true;
  loadQuestions(state.level).then(list => {
    const enough = list.length >= state.count;
    $("availability").textContent = `この難易度の公開中の問題：${list.length}問（選択中：${state.count}問）`;
    $("startButton").disabled = !enough;
    if (!enough) $("availability").textContent += " — 問題数が足りません。JSONに問題を追加してください。";
  }).catch(err => {
    $("availability").textContent = err.message;
    $("startButton").disabled = true;
  });
}
document.querySelectorAll(".difficulty-card").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".difficulty-card").forEach(b => b.classList.remove("selected"));
    button.classList.add("selected");
    state.level = Number(button.dataset.level);
    updateAvailability();
  });
});
document.querySelectorAll(".course-card").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".course-card").forEach(b => b.classList.remove("selected"));
    button.classList.add("selected");
    state.count = Number(button.dataset.count);
    updateAvailability();
  });
});
$("startButton").addEventListener("click", async () => {
  try {
    const list = await loadQuestions(state.level);
    if (list.length < state.count) return;
    state.pool = list;
    state.questions = shuffle(list).slice(0, state.count);
    state.questions = state.questions.map(q => ({ ...q, choices: shuffle(q.choices) }));
    state.index = 0;
    state.answers = [];
    state.retryMode = false;
    sessionStorage.removeItem("chikumaQuizSession");
    renderQuestion();
    showView("quizView");
  } catch (err) { alert(err.message); }
});
function saveSession() {
  const snapshot = {
    level: state.level, count: state.count, questions: state.questions,
    index: state.index, answers: state.answers, retryMode: state.retryMode
  };
  sessionStorage.setItem("chikumaQuizSession", JSON.stringify(snapshot));
}
function renderQuestion() {
  const q = state.questions[state.index];
  const total = state.questions.length;
  const progress = Math.round(((state.index + 1) / total) * 100);
  $("quizLevel").textContent = selectedLevelLabel();
  $("questionCounter").textContent = `第${state.index + 1}問 / 全${total}問`;
  $("progressPercent").textContent = `${progress}%`;
  $("progressFill").style.width = `${progress}%`;
  $("questionNumber").textContent = String(state.index + 1).padStart(2, "0");
  $("questionText").textContent = `${q.question}（${q.category || "総合"}）`;
  $("feedback").className = "feedback hidden";
  $("nextButton").classList.add("hidden");
  $("choices").innerHTML = "";
  const previous = state.answers[state.index];
  q.choices.forEach((choice, i) => {
    const button = document.createElement("button");
    button.className = "choice-button";
    button.innerHTML = `<span class="choice-key">${String.fromCharCode(65 + i)}</span><span></span>`;
    button.querySelector("span:last-child").textContent = choice.text;
    button.addEventListener("click", () => answerQuestion(choice.id));
    if (previous) {
      button.disabled = true;
      if (choice.id === q.choices.find(c => c.isCorrect).id) button.classList.add("correct");
      if (choice.id === previous.selectedChoiceId && !previous.isCorrect) button.classList.add("incorrect");
    }
    $("choices").appendChild(button);
  });
  if (previous) showFeedback(previous);
  saveSession();
}
function answerQuestion(choiceId) {
  if (state.answers[state.index]) return;
  const q = state.questions[state.index];
  const selected = q.choices.find(c => c.id === choiceId);
  const correct = q.choices.find(c => c.isCorrect);
  const result = {
    questionId: q.id, selectedChoiceId: choiceId,
    isCorrect: Boolean(selected && selected.isCorrect),
    correctChoiceId: correct.id
  };
  state.answers[state.index] = result;
  [...$("choices").children].forEach((button, i) => {
    button.disabled = true;
    const choice = q.choices[i];
    if (choice.isCorrect) button.classList.add("correct");
    if (choice.id === choiceId && !choice.isCorrect) button.classList.add("incorrect");
  });
  showFeedback(result);
  saveSession();
}
function showFeedback(result) {
  const q = state.questions[state.index];
  const correct = q.choices.find(c => c.isCorrect);
  const feedback = $("feedback");
  feedback.className = `feedback ${result.isCorrect ? "is-correct" : "is-wrong"}`;
  const title = result.isCorrect ? "正解！" : "不正解";
  const answerText = `正解：${correct.text}`;
  feedback.innerHTML = "";
  const strong = document.createElement("strong"); strong.textContent = title;
  const answer = document.createElement("p"); answer.textContent = answerText;
  const explanation = document.createElement("p"); explanation.textContent = q.explanation || "解説は準備中です。";
  explanation.style.marginTop = "7px";
  feedback.append(strong, answer, explanation);
  $("nextButton").textContent = state.index === state.questions.length - 1 ? "結果を見る →" : "次の問題へ →";
  $("nextButton").classList.remove("hidden");
}
$("nextButton").addEventListener("click", () => {
  if (!state.answers[state.index]) return;
  if (state.index < state.questions.length - 1) {
    state.index++;
    renderQuestion();
  } else renderResults();
});
function renderResults() {
  const rows = state.questions.map((q, i) => ({ q, result: state.answers[i] }));
  const correct = rows.filter(r => r.result && r.result.isCorrect);
  const wrong = rows.filter(r => !r.result || !r.result.isCorrect);
  $("scoreText").textContent = `${correct.length} / ${rows.length}問`;
  $("rateText").textContent = `${Math.round(correct.length / rows.length * 100)}%`;
  $("correctCount").textContent = `${correct.length}問`;
  $("wrongCount").textContent = `${wrong.length}問`;
  renderResultList("correctList", correct, true);
  renderResultList("wrongList", wrong, false);
  $("retryButton").disabled = wrong.length === 0;
  $("retryButton").textContent = wrong.length ? "間違えた問題にもう一度挑戦 →" : "全問正解！再挑戦する問題はありません";
  sessionStorage.removeItem("chikumaQuizSession");
  showView("resultView");
}
function renderResultList(targetId, rows, isCorrectList) {
  const target = $(targetId); target.innerHTML = "";
  if (!rows.length) {
    const empty = document.createElement("div"); empty.className = "empty-result";
    empty.textContent = isCorrectList ? "正解した問題はありません。" : "間違えた問題はありません。";
    target.appendChild(empty); return;
  }
  rows.forEach(({q, result}) => {
    const item = document.createElement("article"); item.className = "result-item";
    const title = document.createElement("strong"); title.textContent = `${q.question}（${q.category || "総合"}）`;
    const chosen = q.choices.find(c => c.id === result.selectedChoiceId);
    const correct = q.choices.find(c => c.isCorrect);
    const answer = document.createElement("p"); answer.className = "answer-line";
    answer.textContent = `あなたの回答：${chosen ? chosen.text : "未回答"} ／ 正解：${correct.text}`;
    const explanation = document.createElement("p"); explanation.textContent = `解説：${q.explanation || "解説は準備中です。"}`;
    item.append(title, answer, explanation); target.appendChild(item);
  });
}
$("retryButton").addEventListener("click", () => {
  const wrongIds = new Set(state.questions.filter((q, i) => !state.answers[i]?.isCorrect).map(q => q.id));
  const wrongQuestions = state.questions.filter(q => wrongIds.has(q.id));
  if (!wrongQuestions.length) return;
  state.questions = shuffle(wrongQuestions).map(q => ({...q, choices: shuffle(q.choices)}));
  state.count = state.questions.length;
  state.index = 0; state.answers = []; state.retryMode = true;
  renderQuestion(); showView("quizView");
});
$("homeButton").addEventListener("click", () => showView("setupView"));
$("quitButton").addEventListener("click", () => {
  if (confirm("今回の挑戦を終了して、設定画面に戻りますか？")) {
    sessionStorage.removeItem("chikumaQuizSession"); showView("setupView");
  }
});
updateAvailability();
