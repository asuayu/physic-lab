const displayMath = (element) => element.dataset.display === '1';

export function mathMarkup(element, macros, output = 'htmlAndMathml') {
  return window.katex.renderToString(element.dataset.tex ?? element.textContent, {
    displayMode: displayMath(element),
    macros: { ...macros },
    maxExpand: 1000,
    output,
    strict: 'ignore',
    throwOnError: true,
    trust: false,
  });
}

export function renderMath(root, macros = {}) {
  for (const element of root.querySelectorAll('.math-tex[data-tex]')) {
    try {
      element.innerHTML = mathMarkup(element, macros);
    } catch {
      element.textContent = element.dataset.tex;
      element.classList.add('gaokao-math-source');
    }
  }
  return root;
}

export function editionLabel(mode = 'student') {
  return mode === 'solution' ? '解析版' : '学生版';
}

export function sanitizeFilename(name) {
  return String(name || '高考物理选题').replace(/[<>:"/\\|?*]/g, '-').trim() || '高考物理选题';
}

export function exportHeading(question, index, { usePaperNumber = false } = {}) {
  if (usePaperNumber) {
    const label = question.number ? `第 ${question.number} 题` : `第 ${index + 1} 题`;
    const meta = [question.type, question.score ? `${question.score} 分` : ''].filter(Boolean).join(' · ');
    return meta ? `${label}（${meta}）` : label;
  }
  const source = question.title || `${question.year}年${question.region}第 ${question.number} 题`;
  return `${index + 1}. ${source}`;
}

function buildFragment(html) {
  if (typeof html !== 'string' || !html.trim()) return null;
  const container = document.createElement('div');
  container.innerHTML = html;
  for (const image of container.querySelectorAll('img')) image.loading = 'eager';
  return container;
}

export function exportBody(question) {
  const body = buildFragment(question.body) ?? document.createElement('div');
  for (const answer of body.querySelectorAll('.inline-answer')) {
    answer.textContent = '________';
    answer.className = 'answer-blank';
  }
  return body;
}

export function exportAnswer(question) {
  return buildFragment(question.answer);
}

export function exportMemo(question) {
  return buildFragment(question.memo);
}
