(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const subjects = ["HTML","CSS","JavaScript","Python","Java","SQL","DBMS","Data Structures and Algorithms","OOP","Operating Systems","Computer Networks","React","Spring Boot"];
  let quiz = null, quizIndex = 0, quizAnswers = [], interview = null;
  const sampleQuestions = {
    Java: [{question:"Which concept allows one class to acquire properties of another?",options:["Encapsulation","Inheritance","Polymorphism","Abstraction"],answer:1,explanation:"Inheritance allows a class to reuse and extend another class."},{question:"Which keyword is used to create an object in Java?",options:["class","this","new","static"],answer:2,explanation:"The new keyword creates an object."}],
    SQL: [{question:"Which SQL command retrieves data from a table?",options:["GET","SELECT","FETCH ALL","OPEN"],answer:1,explanation:"SELECT is used to retrieve rows from a table."}],
    JavaScript: [{question:"Which keyword declares a block-scoped variable that can be reassigned?",options:["const","let","static","define"],answer:1,explanation:"let declares a block-scoped variable that can be reassigned."}],
    HTML: [{question:"What does HTML stand for?",options:["HyperText Markup Language","HighText Machine Language","HyperTool Multi Language","Home Tool Markup Language"],answer:0,explanation:"HTML stands for HyperText Markup Language."}],
    CSS: [{question:"Which CSS property changes text colour?",options:["font-style","text-decoration","color","background"],answer:2,explanation:"The color property sets the foreground text colour."}]
  };
  function toast(message) { const el=$("#toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),3200); }
  function escapeHTML(s) { return String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function setLoading(el, text="Preparing your session...") { el.innerHTML=`<div class="loading"><span class="spinner"></span>${escapeHTML(text)}</div>`; }
  function dateLabel(iso) { return new Date(iso).toLocaleDateString(undefined,{day:"numeric",month:"short"}); }
  function go(page) {
    $$(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
    $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    const labels={dashboard:"Dashboard",quiz:"Topic quizzes",interview:"Mock interview",progress:"Your progress",profile:"Profile & settings"};
    $("#pageHeading").textContent=labels[page]||"Dashboard";
    $("#sidebar").classList.remove("open");
    if(page==="dashboard") renderDashboard(); if(page==="progress") renderProgress(); if(page==="profile") renderProfile();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function setupNav() {
    $$("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
    $("#menuButton").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
    $("#themeButton").addEventListener("click",toggleTheme);
    $("#profileTheme").addEventListener("click",toggleTheme);
  }
  function toggleTheme() { const next=PPStore.get().theme==="dark"?"light":"dark"; PPStore.setTheme(next); applyTheme(); }
  function applyTheme() { const dark=PPStore.get().theme==="dark"; document.body.classList.toggle("dark",dark); $("#profileTheme").classList.toggle("on",dark); }
  function renderDashboard() {
    const d=PPStore.get(), q=d.quizzes, i=d.interviews, avg=q.length?Math.round(q.reduce((s,x)=>s+x.score,0)/q.length):0;
    $("#statQuizzes").textContent=q.length; $("#statInterviews").textContent=i.length; $("#statAverage").textContent=avg+"%";
    const progress=Math.min(100,Math.round((q.length+i.length)/20*100)); $("#statProgress").textContent=progress+"%"; $("#progressFill").style.width=progress+"%";
    const today=new Date().toDateString(), done=[...q,...i].filter(x=>new Date(x.date).toDateString()===today).length, goal=Number(d.profile.goal||3);
    $("#goalCount").innerHTML=`${Math.min(done,goal)}<span>/${goal}</span>`; $("#goalFill").style.width=Math.min(100,done/goal*100)+"%";
    $("#goalMessage").textContent=done>=goal?"Daily goal complete. Great work!":"You’re making progress. Keep going.";
    const topics=["Java","SQL","JavaScript"]; $("#recommendedTopics").innerHTML=topics.map((t,n)=>`<div class="topic-row"><span class="topic-bullet">${["J","S","JS"][n]}</span><div><strong>${t}</strong><small>${n===0?"Core programming concepts":n===1?"Queries and database fundamentals":"Language fundamentals"}</small></div></div>`).join("");
    const items=[...q.map(x=>({...x,type:"Quiz",title:x.topic,score:x.score+"%"})),...i.map(x=>({...x,type:"Interview",title:x.role,score:x.score+"/10"}))].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,4);
    $("#recentActivity").innerHTML=items.length?items.map(x=>`<div class="activity-item"><div class="activity-main"><span class="topic-bullet">${x.type==="Quiz"?"Q":"I"}</span><div><strong>${escapeHTML(x.title)} ${x.type}</strong><small>${dateLabel(x.date)} · ${x.type}</small></div></div><span class="activity-score">${x.score}</span></div>`).join(""):`<div class="empty-state">Your practice activity will appear here.</div>`;
  }
  function setupQuiz() {
    $("#quizSubject").innerHTML=subjects.map(s=>`<option>${s}</option>`).join("");
    $("#generateQuiz").addEventListener("click",generateQuiz);
  }
  async function generateQuiz() {
    const topic=$("#quizSubject").value,difficulty=$("#quizDifficulty").value,count=Number($("#quizAmount").value),container=$("#quizContainer");
    setLoading(container,"Generating your "+topic+" quiz with Gemini AI...");
    $("#quizStatus").textContent="";
    try {
      let questions;
      try { questions=await PPGemini.generateQuiz(topic,difficulty,count,PPStore.recentQuestions(topic)); }
      catch(err) {
        if(!["Failed to fetch"].includes(err.message) && !err.message.includes("not configured")) throw err;
        const demoBank=sampleQuestions[topic]||[];
        if(demoBank.length < count) throw new Error("Gemini AI is not connected, and there are not enough unique demo questions for this topic. Add your Gemini API key to generate realistic, varied questions. See the README for setup instructions.");
        questions=demoBank.slice(0,count);
        const prior=PPStore.recentQuestions(topic).map(x=>String(x).toLowerCase());
        if(questions.some(q=>prior.includes(q.question.toLowerCase()))) throw new Error("You have already practised these demo questions. Connect Gemini AI to generate a fresh set of questions.");
        $("#quizStatus").textContent="Demo question bank: these are fixed practice questions. Connect Gemini AI for varied, scenario-based questions.";
      }
      quiz={topic,difficulty,questions}; quizIndex=0; quizAnswers=Array(questions.length).fill(null); renderQuestion();
    } catch(err) { container.innerHTML=`<div class="panel"><p class="status-error">${escapeHTML(err.message)}</p><button class="button button-primary" onclick="document.getElementById('generateQuiz').click()">Try again</button></div>`; }
  }
  function renderQuestion() {
    const q=quiz.questions[quizIndex],chosen=quizAnswers[quizIndex];
    $("#quizContainer").innerHTML=`<div class="quiz-card"><div class="quiz-card-top"><span class="pill" style="background:var(--purple-soft);color:var(--purple)">${escapeHTML(quiz.topic)} · ${escapeHTML(quiz.difficulty)}</span><span class="question-count">QUESTION ${quizIndex+1} OF ${quiz.questions.length}</span></div><div class="progress-track"><span style="width:${(quizIndex+1)/quiz.questions.length*100}%"></span></div><div class="question-card"><h3>${escapeHTML(q.question)}</h3><div class="option-list">${q.options.map((o,n)=>`<label class="option ${chosen!==null&&chosen!==undefined?(n===q.answer?"correct":n===chosen?"incorrect":""):""}"><input type="radio" name="quizOption" value="${n}" ${chosen===n?"checked":""} ${chosen!==null&&chosen!==undefined?"disabled":""}><span>${escapeHTML(o)}</span></label>`).join("")}</div>${chosen!==null&&chosen!==undefined?`<div class="feedback"><strong>${chosen===q.answer?"Correct!":"Not quite."}</strong> ${escapeHTML(q.explanation||"Review this concept and try another question.")}</div>`:""}</div><div class="quiz-actions"><span class="muted small">${quizAnswers.filter(x=>x!==null).length} answered</span>${chosen===null||chosen===undefined?`<button id="checkAnswer" class="button button-primary" disabled>Check answer</button>`:`<button id="nextQuestion" class="button button-primary">${quizIndex===quiz.questions.length-1?"View results":"Next question"} →</button>`}</div></div>`;
    const check=$("#checkAnswer"); if(check){$$('input[name="quizOption"]').forEach(r=>r.addEventListener("change",()=>{quizAnswers[quizIndex]=Number(r.value);check.disabled=false;}));check.addEventListener("click",()=>renderQuestion());}
    const next=$("#nextQuestion"); if(next) next.addEventListener("click",()=>{if(quizIndex<quiz.questions.length-1){quizIndex++;renderQuestion();}else finishQuiz();});
  }
  function finishQuiz() {
    const correct=quiz.questions.filter((q,n)=>quizAnswers[n]===q.answer).length,score=Math.round(correct/quiz.questions.length*100);
    PPStore.addQuiz({topic:quiz.topic,difficulty:quiz.difficulty,total:quiz.questions.length,correct,score,questions:quiz.questions.map(q=>q.question)});
    $("#quizContainer").innerHTML=`<div class="report-card"><span class="pill" style="background:var(--purple-soft);color:var(--purple)">QUIZ COMPLETED</span><h2 style="font:800 26px 'Plus Jakarta Sans';margin:15px 0 5px">${score}%</h2><p class="muted">You answered ${correct} out of ${quiz.questions.length} questions correctly.</p><div class="progress-track"><span style="width:${score}%"></span></div><p>${score>=80?"Excellent work! Keep challenging yourself.":score>=50?"Good effort. Review the explanations and practise again.":"Keep learning. Revisit the fundamentals and try another round."}</p><button id="retakeQuiz" class="button button-primary">Practise again</button></div>`;
    $("#retakeQuiz").addEventListener("click",generateQuiz); renderDashboard(); toast("Your quiz result has been saved.");
  }
  function setupInterview(){ $("#startInterview").addEventListener("click",startInterview); }
  async function startInterview() {
    interview={role:$("#interviewRole").value,level:$("#interviewLevel").value,questions:[],evaluations:[],current:null};
    $("#interviewContainer").innerHTML=""; await nextInterviewQuestion();
  }
  async function nextInterviewQuestion() {
    const box=$("#interviewContainer"); setLoading(box,"Preparing your next interview question...");
    try {
      const data=await PPGemini.interviewQuestion(interview.role,interview.level,interview.questions.map(q=>q.question));
      interview.current=data; interview.questions.push(data); renderInterviewQuestion();
    } catch(err) {
      if(err.message.includes("not configured")||err.message==="Failed to fetch") {
        const fallback=["Tell me about yourself and your technical background.","Explain a project you have worked on and your contribution.","How do you approach debugging a problem?","What is one technical concept you recently learned?","Why are you interested in this role?"];
        interview.current={question:fallback[interview.questions.length]||fallback[4],category:"General"}; interview.questions.push(interview.current); renderInterviewQuestion(true);
      } else { box.innerHTML=`<div class="panel status-error">${escapeHTML(err.message)}</div>`; }
    }
  }
  function renderInterviewQuestion(demo=false) {
    const n=interview.questions.length;
    $("#interviewContainer").innerHTML=`<div class="question-card"><div class="interview-meta"><span>${escapeHTML(interview.role)} · ${escapeHTML(interview.level)}</span><span>QUESTION ${n} OF 5</span></div><div class="progress-track"><span style="width:${n/5*100}%"></span></div><h3 style="margin-top:20px">${escapeHTML(interview.current.question)}</h3><p class="muted small">${demo?"Demo interview question":"Take a moment to structure your response. Your answer will be evaluated by Gemini AI."}</p><textarea id="interviewAnswer" class="answer-box" placeholder="Type your answer here..."></textarea><div class="quiz-actions"><span class="muted small">Be clear and use examples where possible.</span><button id="submitInterviewAnswer" class="button button-primary">Submit answer →</button></div></div>`;
    $("#submitInterviewAnswer").addEventListener("click",evaluateCurrent);
  }
  async function evaluateCurrent() {
    const answer=$("#interviewAnswer").value.trim(); if(answer.length<10){toast("Please write a little more before submitting.");return;}
    const box=$("#interviewContainer"); setLoading(box,"Evaluating your answer...");
    try {
      let result;
      try { result=await PPGemini.evaluateAnswer(interview.role,interview.level,interview.current.question,answer); }
      catch(err) {
        if(err.message.includes("not configured")||err.message==="Failed to fetch") result={score:5,technicalCorrectness:5,clarity:5,communication:5,relevance:5,completeness:5,strengths:["You attempted the question and communicated a response."],weaknesses:["AI evaluation is unavailable until Gemini is configured."],improvements:["Add a clear structure, technical details and a practical example."],idealAnswer:"Configure Gemini to receive a role-specific sample answer."};
        else throw err;
      }
      interview.evaluations.push({question:interview.current.question,answer,result});
      renderEvaluation(result);
    } catch(err){box.innerHTML=`<div class="panel status-error">${escapeHTML(err.message)} <button class="button button-primary" id="retryEval">Retry</button></div>`;$("#retryEval").addEventListener("click",evaluateCurrent);}
  }
  function renderEvaluation(r) {
    const labels=[["Technical",r.technicalCorrectness],["Clarity",r.clarity],["Communication",r.communication],["Relevance",r.relevance],["Completeness",r.completeness]];
    $("#interviewContainer").innerHTML=`<div class="report-card"><div class="panel-heading"><div><div class="eyebrow">AI ANSWER FEEDBACK</div><h3>How did you do?</h3></div><div class="stat-value">${r.score}/10</div></div><div class="evaluation-grid">${labels.map(([l,v])=>`<div class="evaluation-score"><strong>${v}/10</strong><span>${l}</span></div>`).join("")}</div>${reportSection("Strengths",r.strengths)}${reportSection("Areas to improve",r.weaknesses)}${reportSection("Suggestions",r.improvements)}${reportSection("Sample answer",r.idealAnswer)}<div class="quiz-actions"><span class="muted small">Question ${interview.questions.length} of 5</span><button id="continueInterview" class="button button-primary">${interview.questions.length>=5?"View interview report":"Next question →"}</button></div></div>`;
    $("#continueInterview").addEventListener("click",()=>interview.questions.length>=5?finishInterview():nextInterviewQuestion());
  }
  function reportSection(title,content){const arr=Array.isArray(content)?content:null;return `<div class="report-section"><h4>${title}</h4>${arr?`<ul>${arr.map(x=>`<li>${escapeHTML(x)}</li>`).join("")}</ul>`:`<p>${escapeHTML(content||"Not provided.")}</p>`}</div>`;}
  function finishInterview() {
    const avg=Math.round(interview.evaluations.reduce((s,x)=>s+x.result.score,0)/interview.evaluations.length*10)/10;
    PPStore.addInterview({role:interview.role,level:interview.level,score:avg,questionCount:interview.evaluations.length});
    $("#interviewContainer").innerHTML=`<div class="report-card"><span class="pill" style="background:var(--purple-soft);color:var(--purple)">INTERVIEW COMPLETE</span><h2 style="font:800 27px 'Plus Jakarta Sans'">${avg}/10</h2><p class="muted">Your overall score across ${interview.evaluations.length} evaluated answers.</p>${interview.evaluations.map((e,n)=>`<div class="activity-item"><div class="activity-main"><span class="topic-bullet">${n+1}</span><div><strong>${escapeHTML(e.question)}</strong><small>${escapeHTML(e.result.strengths?.[0]||"Answer evaluated")}</small></div></div><span class="activity-score">${e.result.score}/10</span></div>`).join("")}<button id="newInterview" class="button button-primary">Start another interview</button></div>`;
    $("#newInterview").addEventListener("click",startInterview);renderDashboard();toast("Your interview report has been saved.");
  }
  function renderProgress() {
    const d=PPStore.get(),q=d.quizzes,i=d.interviews,avg=q.length?Math.round(q.reduce((s,x)=>s+x.score,0)/q.length):0;
    $("#progressQuizTotal").textContent=q.length;$("#progressInterviewTotal").textContent=i.length;$("#progressAverage").textContent=avg+"%";
    const recent=q.slice(0,7).reverse();$("#scoreChart").innerHTML=recent.length?recent.map(x=>`<div class="bar-col"><b>${x.score}%</b><div class="bar" style="height:${Math.max(3,x.score)}%"></div><small>${escapeHTML(x.topic.slice(0,7))}</small></div>`).join(""):`<div class="empty-state">Complete a quiz to see your score chart.</div>`;
    const grouped={};q.forEach(x=>{grouped[x.topic]??=[];grouped[x.topic].push(x.score);});
    const entries=Object.entries(grouped).sort((a,b)=>b[1].length-a[1].length);
    $("#subjectBreakdown").innerHTML=entries.length?entries.map(([name,scores])=>{const value=Math.round(scores.reduce((a,b)=>a+b,0)/scores.length);return `<div class="breakdown-row"><span>${escapeHTML(name)}</span><div class="progress-track"><span style="width:${value}%"></span></div><strong>${value}%</strong></div>`}).join(""):`<div class="empty-state">Your subject-wise performance will appear here.</div>`;
    const all=[...q.map(x=>({...x,type:"Quiz",title:x.topic,score:x.score+"%"})),...i.map(x=>({...x,type:"Interview",title:x.role,score:x.score+"/10"}))].sort((a,b)=>new Date(b.date)-new Date(a.date));
    $("#historyList").innerHTML=all.length?all.map(x=>`<div class="history-item"><div class="activity-main"><span class="topic-bullet">${x.type==="Quiz"?"Q":"I"}</span><div><strong>${escapeHTML(x.title)}</strong><small>${x.type} · ${dateLabel(x.date)}</small></div></div><span class="activity-score">${x.score}</span></div>`).join(""):`<div class="empty-state">No practice sessions yet. Start a quiz or mock interview.</div>`;
  }
  function renderProfile() {
    const p=PPStore.get().profile;$("#profileName").value=p.name;$("#profileRole").value=p.role;$("#profileLevel").value=p.level;$("#profileGoal").value=String(p.goal);$("#profileTheme").classList.toggle("on",PPStore.get().theme==="dark");
  }
  function setupProfile() {
    $("#profileForm").addEventListener("submit",e=>{e.preventDefault();PPStore.updateProfile({name:$("#profileName").value.trim()||"Student",role:$("#profileRole").value,level:$("#profileLevel").value,goal:Number($("#profileGoal").value)});renderHeader();toast("Your preferences have been saved.");});
    $("#resetData").addEventListener("click",()=>{if(confirm("Reset all saved quiz and interview progress on this browser? This cannot be undone.")){PPStore.reset();applyTheme();renderHeader();renderDashboard();renderProgress();renderProfile();toast("Your local learning data has been reset.");}});
  }
  function renderHeader(){const name=PPStore.get().profile.name||"Student";$("#headerName").textContent=name;$("#avatarInitial").textContent=name[0].toUpperCase();}
  function init(){setupNav();setupQuiz();setupInterview();setupProfile();applyTheme();renderHeader();renderDashboard();$("#todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});$("#year").textContent=new Date().getFullYear();}
  init();
})();