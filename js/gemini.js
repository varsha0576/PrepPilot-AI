(() => {
  async function ask(prompt, jsonMode = true) {
    const response = await fetch("/api/gemini", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, jsonMode })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "AI request failed.");
    if (!jsonMode) return data.text;
    try { return JSON.parse(data.text); }
    catch { throw new Error("The AI response was not valid JSON. Please try again."); }
  }
  function extractArray(data) {
    const value = data?.questions ?? data?.items;
    if (!Array.isArray(value)) throw new Error("The AI response did not contain the expected question list.");
    return value;
  }
  const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  function validateQuestions(questions, count, excluded = []) {
    if (questions.length !== Number(count)) throw new Error("The AI returned an unexpected number of questions. Please generate again.");
    const seen = new Set(excluded.map(normalize));
    for (const q of questions) {
      if (!q.question || !Array.isArray(q.options) || q.options.length !== 4 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3 || !q.explanation) {
        throw new Error("The AI returned an incomplete question. Please generate again.");
      }
      const key = normalize(q.question);
      if (seen.has(key)) throw new Error("A repeated question was detected. Please generate another quiz.");
      seen.add(key);
    }
    return questions;
  }
  window.PPGemini = {
    async generateQuiz(topic, difficulty, count, previousQuestions = []) {
      const avoid = previousQuestions.slice(-80);
      const prompt = `Act as a senior technical interviewer and assessment author. Create exactly ${count} distinct multiple-choice questions for ${topic}, difficulty ${difficulty}, for a realistic job interview practice test.\n\nQuality requirements:\n- Test practical understanding, not just definitions. Use realistic code snippets, debugging situations, output prediction, design trade-offs, SQL cases, or workplace scenarios where appropriate for ${topic}.\n- Match the requested difficulty: easy tests fundamentals; medium requires applying concepts; hard requires reasoning about edge cases, performance, architecture, or tricky behaviour.\n- Cover different subtopics. Do not make several questions about the same fact.\n- Every question must have one unambiguous best answer and three plausible, technically credible distractors.\n- Never use vague filler, trick wording, repeated templates, or questions that merely rephrase another question.\n- Explanations must explain why the correct answer is right, and mention the key reasoning.\n- Use fresh questions and avoid these previously shown questions: ${JSON.stringify(avoid)}\n\nReturn valid JSON only in this exact shape: {"questions":[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"..."}]}. answer is a zero-based integer. Do not include A/B/C/D prefixes in options. No markdown.`;
      let data = await ask(prompt);
      let questions = extractArray(data);
      try { return validateQuestions(questions, count, avoid); }
      catch (firstError) {
        // One controlled regeneration gives the model a chance to replace duplicates or malformed items.
        data = await ask(`${prompt}\n\nIMPORTANT: Your previous response failed validation: ${firstError.message}. Generate a completely fresh set. Ensure every question is unique both within this set and against the excluded list.`);
        questions = extractArray(data);
        return validateQuestions(questions, count, avoid);
      }
    },
    async interviewQuestion(role, level, previous = []) {
      const prompt = `You are conducting a realistic ${role} interview for a ${level} candidate. Ask exactly one focused question that a real hiring manager or technical interviewer would ask. Vary the interview across technical fundamentals, practical problem-solving, project decisions, debugging, and role-relevant scenarios. Do not ask generic filler questions. Avoid repeating or paraphrasing these earlier questions: ${JSON.stringify(previous)}. Return JSON only: {"question":"...","category":"Technical, Project, Problem-solving, or Behavioural"}.`;
      const data = await ask(prompt);
      if (!data.question) throw new Error("Could not generate an interview question.");
      if (previous.map(normalize).includes(normalize(data.question))) throw new Error("The interview generated a repeated question. Please continue again.");
      return data;
    },
    async evaluateAnswer(role, level, question, answer) {
      const prompt = `Act as a fair technical interviewer evaluating a ${level} candidate for a ${role} role. Assess only the answer given, not assumptions about the candidate.\nQuestion: ${question}\nCandidate answer: ${answer}\nReturn JSON only: {"score":0,"technicalCorrectness":0,"clarity":0,"communication":0,"relevance":0,"completeness":0,"strengths":["..."],"weaknesses":["..."],"improvements":["..."],"idealAnswer":"..."}. Scores are integers from 0 to 10. Give specific, technically accurate feedback. Do not over-reward vague answers. For a fresher, accept correct fundamentals even without industry experience. The ideal answer should be concise but interview-ready.`;
      const data = await ask(prompt);
      ["score","technicalCorrectness","clarity","communication","relevance","completeness"].forEach(k => { if (!Number.isFinite(data[k])) throw new Error("The AI evaluation was incomplete. Please retry."); });
      return data;
    }
  };
})();
