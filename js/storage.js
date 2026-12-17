(() => {
  const KEY = "preppilot_ai_v1";
  const defaults = { profile: { name: "Student", role: "Java Developer", level: "Fresher", goal: 3 }, theme: "light", quizzes: [], interviews: [] };
  function read() {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
    catch { return structuredClone(defaults); }
  }
  let data = read();
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }
  window.PPStore = {
    get: () => data,
    updateProfile(profile) { data.profile = { ...data.profile, ...profile }; save(); },
    setTheme(theme) { data.theme = theme; save(); },
    addQuiz(item) { data.quizzes.unshift({ ...item, id: crypto.randomUUID(), date: new Date().toISOString() }); data.quizzes = data.quizzes.slice(0,100); save(); },
    recentQuestions(topic) { return data.quizzes.filter(q => q.topic === topic).flatMap(q => q.questions || []).slice(-80); },
    addInterview(item) { data.interviews.unshift({ ...item, id: crypto.randomUUID(), date: new Date().toISOString() }); data.interviews = data.interviews.slice(0,100); save(); },
    reset() { data = structuredClone(defaults); save(); }
  };
})();