function parseJsonQuestions(text, base) {
  try {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr
      .map((q) => ({
        branch: String(q?.branch || base.branch).trim(),
        subject: String(q?.subject || base.subject).trim(),
        year: String(q?.year || base.year).trim(),
        semester: String(q?.semester || base.semester).trim(),
        question: String(q?.question || "").trim(),
        answer: String(q?.answer || "").trim(),
        tip: String(q?.tip || "").trim(),
      }))
      .filter((q) => q.question && q.answer);
  } catch {
    return [];
  }
}

function parsePipeDelimitedQuestions(lines, base) {
  return lines
    .filter((l) => l.includes("|"))
    .map((line) => {
      const [
        question = "",
        answer = "",
        rowSubject = "",
        rowBranch = "",
        tip = "",
      ] = line.split("|").map((p) => p.trim());
      return {
        question,
        answer,
        subject: rowSubject || base.subject,
        branch: rowBranch || base.branch,
        year: base.year,
        semester: base.semester,
        tip,
      };
    })
    .filter((q) => q.question && q.answer);
}

// Supports both same-line ("Q: ... – A: ...") and multi-line ("Q1. ...\nAns: ...") formats
function parseQaFormatQuestions(lines, base) {
  const qaItems = [];
  let current = null;
  let field = null;

  for (const line of lines) {
    const sameLineMatch = line.match(
      /^(?:Question\s*\d*|Q\.?\s*\d*|\d+)\s*[.:)-]\s*(.+?)\s*(?:[–—-]\s*)?(?:Ans(?:wer)?|Solution|A)\s*[.:)-]\s*(.*)$/i,
    );
    const aMatch = line.match(/^(?:Ans(?:wer)?|Solution|A)\s*[.:)-]\s*(.+)/i);
    const tMatch = line.match(/^(?:Examiner\s+)?Tip\s*[.:)-]\s*(.+)/i);
    const qMatch = line.match(/^(?:Question\s*\d*|Q\.?\s*\d*|\d+)\s*[.:)-]\s*(.+)/i);

    if (sameLineMatch) {
      if (current?.question && current?.answer) qaItems.push(current);
      current = {
        ...base,
        question: sameLineMatch[1].trim(),
        answer: sameLineMatch[2].trim(),
        tip: "",
      };
      field = "answer";
    } else if (aMatch && current) {
      current.answer = current.answer
        ? `${current.answer} ${aMatch[1].trim()}`
        : aMatch[1].trim();
      field = "answer";
    } else if (tMatch && current) {
      current.tip = tMatch[1].trim();
      field = "tip";
    } else if (qMatch && !aMatch) {
      if (current?.question && current?.answer) qaItems.push(current);
      current = {
        ...base,
        question: qMatch[1].trim(),
        answer: "",
        tip: "",
      };
      field = "question";
    } else if (current && field) {
      current[field] = `${current[field]} ${line}`.trim();
    }
  }

  if (current?.question && current?.answer) qaItems.push(current);
  return qaItems;
}

function parseQuestionMarkFallback(lines, base) {
  const smartItems = [];
  let active = null;

  for (const line of lines) {
    const cleaned = line
      .replace(/^(?:Question\s*\d*|Q\.?\s*\d*|\d+)\s*[.:)-]\s*/i, "")
      .trim();
    const looksLikeQuestion =
      cleaned.length > 8 &&
      (cleaned.endsWith("?") ||
        /^(?:Question\s*\d+|Q\.?\s*\d+|\d+\s*[.)])\s+/i.test(line));

    if (looksLikeQuestion) {
      if (active?.question && active?.answer) smartItems.push(active);
      active = { ...base, question: cleaned, answer: "", tip: "" };
    } else if (active) {
      const ansText = line
        .replace(/^(?:Ans(?:wer)?|A|Solution)\s*[.:)-]\s*/i, "")
        .trim();
      active.answer = active.answer ? `${active.answer} ${ansText}` : ansText;
    }
  }

  if (active?.question && active?.answer) smartItems.push(active);
  return smartItems;
}

export function parseVivaText(raw, department, subject, year = "All", semester = "All") {
  const text = String(raw || "").trim();
  if (!text) return [];

  const base = {
    subject: subject || "General Lab Viva",
    branch: department || "General / All Branches",
    year: year || "All",
    semester: semester || "All",
  };

  if (text.startsWith("[") || text.startsWith("{")) {
    return parseJsonQuestions(text, base);
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  const pipeItems = parsePipeDelimitedQuestions(lines, base);
  if (pipeItems.length > 0) return pipeItems;

  const qaItems = parseQaFormatQuestions(lines, base);
  if (qaItems.length > 0) return qaItems;

  return parseQuestionMarkFallback(lines, base);
}
