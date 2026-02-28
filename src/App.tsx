import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { 
  BookOpen, 
  Megaphone, 
  MessageCircle, 
  Search, 
  Volume2, 
  RefreshCw, 
  Sparkles, 
  Lightbulb, 
  ArrowRight, 
  ArrowLeft, 
  Cloud, 
  Layout, 
  PenTool, 
  CheckCircle2, 
  Star, 
  Wand2, 
  Loader2,
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
  Bot,
  Users,
  Presentation,
  FileText,
  Printer,
  Download,
  Eye,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

// --- Types & Constants ---

type WritingMode = 'narrative' | 'persuasive' | 'opinion' | 'info';
type AppStep = 'ROLE_SELECT' | 'GROUP_SELECT' | 'TEACHER_LOGIN' | 'TEACHER_DASHBOARD' | 'LOGIN' | 'PORTFOLIO' | 'SELECT' | 'BRAINSTORM' | 'ORGANIZE' | 'WRITE' | 'REVISE';

interface User {
  id: number;
  name: string;
  group_id?: number;
}

interface Group {
  id: number;
  name: string;
}

interface Project {
  id: number;
  user_id: number;
  mode: WritingMode;
  prompt: string;
  brainstorm: { text: string; status: 'pending' | 'accepted' | 'rejected' }[];
  organizer: Record<string, string>;
  writing: string;
  feedback: { stars: string[]; wish: string } | null;
  step: AppStep;
  updated_at: string;
}

interface ModeData {
  label: string;
  prompts: string[];
  starters: string[];
  icon: ReactNode;
  color: string;
  support: string;
  organizerFields: { id: string; label: string; placeholder: string }[];
}

const writingData: Record<WritingMode, ModeData> = {
  narrative: {
    label: "Story Writing",
    prompts: [
      "A dog who discovers he can talk to squirrels.",
      "The day the gravity in the gym stopped working.",
      "Finding a secret map in your desk.",
      "The refrigerator that only opens if you tell it a joke.",
      "A tree that grows different kinds of candy every season.",
      "The time you woke up and realized you were 2 inches tall.",
      "A mysterious door appears in the back of your closet.",
      "Your shadow starts acting on its own!"
    ],
    starters: [
      "Once upon a time...", 
      "Suddenly, the ground began to shake...", 
      "I couldn't believe my eyes when...", 
      "It all started on a rainy Tuesday...", 
      "Without warning, a bright light filled the room...",
      "Deep in the heart of the forest...",
      "The old clock struck midnight and then..."
    ],
    icon: <BookOpen className="w-5 h-5" />,
    color: "bg-purple-100 border-purple-200 text-purple-700",
    support: "Think about your 'Story Arc': Introduction, Rising Action, Climax, and Resolution. Use your 5 senses!",
    organizerFields: [
      { id: 'hook', label: 'The Hook', placeholder: 'Grab the reader\'s attention! (e.g., A loud noise, a question)' },
      { id: 'characters', label: 'Characters', placeholder: 'Who is in your story? What do they look and act like?' },
      { id: 'setting', label: 'Setting', placeholder: 'Where and when does it happen? Describe the sights and sounds.' },
      { id: 'problem', label: 'The Big Problem', placeholder: 'What goes wrong? What is the character trying to do?' },
      { id: 'events', label: 'Important Events', placeholder: 'What happens next? List 2-3 things that lead to the end.' },
      { id: 'resolution', label: 'The Ending', placeholder: 'How is the problem fixed? How does the character feel now?' },
    ]
  },
  persuasive: {
    label: "Persuasive Writing",
    prompts: [
      "Should students have a 3-day weekend?",
      "Why we should have a class pet.",
      "Should dessert be served with every lunch?",
      "Should video games be part of school lessons?",
      "Why we need more trees on our playground.",
      "Should students be allowed to choose their own seats?",
      "Why recycling should be mandatory for everyone.",
      "Should homework be banned in elementary school?"
    ],
    starters: [
      "I strongly believe that...", 
      "One major reason why is...", 
      "Others should agree because...", 
      "In addition to that...", 
      "To conclude, it is clear that...",
      "Imagine a world where...",
      "It is important to remember that..."
    ],
    icon: <Megaphone className="w-5 h-5" />,
    color: "bg-blue-100 border-blue-200 text-blue-700",
    support: "Use the OREO method: Opinion, Reason, Example, Opinion! Try to use 'Persuasive Words' like: must, definitely, and essential.",
    organizerFields: [
      { id: 'opinion', label: 'My Opinion', placeholder: 'State your position clearly. What do you want to change?' },
      { id: 'reason1', label: 'Reason #1', placeholder: 'Give your strongest reason why.' },
      { id: 'example1', label: 'Example/Evidence', placeholder: 'Provide a fact or a story that proves your reason.' },
      { id: 'reason2', label: 'Reason #2', placeholder: 'Give another reason to support your opinion.' },
      { id: 'example2', label: 'Example/Evidence', placeholder: 'Provide another fact or example.' },
      { id: 'conclusion', label: 'Conclusion', placeholder: 'Restate your opinion in a new way and give a call to action!' },
    ]
  },
  opinion: {
    label: "Opinion Writing",
    prompts: [
      "What is the best superpower to have?",
      "Is it better to be an only child or have siblings?",
      "What is the best season of the year?",
      "What is the most delicious fruit in the world?",
      "Which is better: reading a book or watching a movie?",
      "What is the best sport to play or watch?",
      "If you could live anywhere, where would it be?",
      "What is the best topping for a pizza?"
    ],
    starters: [
      "In my opinion...", 
      "I feel this way because...", 
      "The best part about this is...", 
      "I prefer...", 
      "For these reasons, I think...",
      "If I had to choose, I would pick...",
      "Many people like different things, but I think..."
    ],
    icon: <MessageCircle className="w-5 h-5" />,
    color: "bg-pink-100 border-pink-200 text-pink-700",
    support: "Focus on 'Because' statements to explain your feelings! Use 'Opinion Starters' like: I prefer, I think, and I feel.",
    organizerFields: [
      { id: 'topic', label: 'The Topic', placeholder: 'What are you sharing your opinion about?' },
      { id: 'opinion', label: 'My Opinion', placeholder: 'How do you feel about this topic?' },
      { id: 'reason1', label: 'Reason 1', placeholder: 'Why do you feel this way? Use a "because" statement.' },
      { id: 'reason2', label: 'Reason 2', placeholder: 'Give another reason for your opinion.' },
      { id: 'reason3', label: 'Reason 3', placeholder: 'One more reason to help people understand.' },
      { id: 'closing', label: 'Closing Thought', placeholder: 'Wrap up your thoughts with a final sentence.' },
    ]
  },
  info: {
    label: "Informational Writing",
    prompts: [
      "How do bees make honey?",
      "Explain how a volcano erupts.",
      "What are the three layers of the Earth?",
      "How do penguins stay warm in the snow?",
      "Why do we have seasons on Earth?",
      "How to make your favorite sandwich.",
      "The life cycle of a butterfly.",
      "Interesting facts about the planet Mars."
    ],
    starters: [
      "Did you know that...", 
      "One interesting fact is...", 
      "According to my research...", 
      "Furthermore...", 
      "In summary, this shows...",
      "To begin with...",
      "It is fascinating to learn that..."
    ],
    icon: <Search className="w-5 h-5" />,
    color: "bg-green-100 border-green-200 text-green-700",
    support: "Focus on facts and clear explanations! Use 'Transition Words' like: First, Next, Also, and Finally.",
    organizerFields: [
      { id: 'topic', label: 'The Topic', placeholder: 'What are you teaching the reader about?' },
      { id: 'intro', label: 'Introduction', placeholder: 'Introduce your topic with a "Hook" (a question or a cool fact).' },
      { id: 'fact1', label: 'Key Fact #1', placeholder: 'Tell us something important about your topic.' },
      { id: 'detail1', label: 'Extra Detail', placeholder: 'Add more information about Fact #1.' },
      { id: 'fact2', label: 'Key Fact #2', placeholder: 'Tell us another important thing.' },
      { id: 'detail2', label: 'Extra Detail', placeholder: 'Add more information about Fact #2.' },
      { id: 'summary', label: 'Summary', placeholder: 'Summarize the most important things the reader learned.' },
    ]
  }
};

// --- AI Service ---

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function getBrainstormIdeas(prompt: string, mode: string, studentIdea: string) {
  try {
    const model = "gemini-3-flash-preview";
    const modeInstructions = {
      narrative: "Focus on exciting adjectives, sensory details (sights, sounds), and action words.",
      persuasive: "Focus on strong reasons, persuasive words (essential, definitely), and potential examples.",
      opinion: "Focus on feeling words, personal preferences, and 'because' statements.",
      info: "Focus on facts, technical vocabulary related to the topic, and clear descriptive words."
    }[mode as WritingMode] || "";

    const response = await genAI.models.generateContent({
      model,
      contents: `You are a Grade 4 teacher. A student is writing a ${mode} piece about: "${prompt}". 
      The student's first idea is: "${studentIdea}".
      
      Instructions for this mode: ${modeInstructions}

      1. Correct the spelling of the student's idea if it's wrong.
      2. Provide 6 more short, exciting words or 2-word phrases that match or follow the student's idea to help them brainstorm. 
      
      Return ONLY a JSON object with:
      - 'correctedIdea': the student's idea with correct spelling.
      - 'isCorrected': boolean, true if you changed the spelling.
      - 'suggestions': array of 6 strings.`,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}") as { correctedIdea: string; isCorrected: boolean; suggestions: string[] };
  } catch (error) {
    console.error("AI Error:", error);
    return { correctedIdea: studentIdea, isCorrected: false, suggestions: ["Ideas", "Writing", "Fun", "Creativity"] };
  }
}

async function getOrganizerHelp(prompt: string, mode: string, fieldLabel: string, currentPlan: Record<string, string>, brainstormIdeas: string[]) {
  try {
    const model = "gemini-3-flash-preview";
    const modeGoals = {
      narrative: "Building a clear story arc with a hook, problem, and resolution.",
      persuasive: "Using the OREO method (Opinion, Reason, Example, Opinion) to convince the reader.",
      opinion: "Expressing personal feelings clearly with supporting reasons.",
      info: "Teaching the reader with clear facts and an organized structure."
    }[mode as WritingMode] || "";

    const context = Object.entries(currentPlan)
      .filter(([_, val]) => val.trim() !== "")
      .map(([id, val]) => `${id}: ${val}`)
      .join('\n');
    
    const ideasContext = brainstormIdeas.join(", ");

    const response = await genAI.models.generateContent({
      model,
      contents: `You are a Grade 4 teacher helping a student with their ${mode} plan.
      Topic: "${prompt}"
      Goal for this mode: ${modeGoals}
      Brainstorm Ideas they liked: "${ideasContext}"
      What they have planned so far:
      ${context}

      The student is stuck on the "${fieldLabel}" section. 
      Provide a "partialSentence" (a sentence starter that might include some of their ideas) and 3 "options" to finish that sentence.
      Make it exciting, supportive, and appropriate for a 9-year-old.
      Return ONLY JSON with 'partialSentence' (string) and 'options' (array of 3 strings).`,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}") as { partialSentence: string; options: string[] };
  } catch (error) {
    console.error("AI Error:", error);
    return { 
      partialSentence: "I think that...", 
      options: ["it would be amazing.", "everyone would love it.", "it is a great idea."] 
    };
  }
}

async function getRevisionFeedback(prompt: string, mode: string, text: string) {
  try {
    const model = "gemini-3-flash-preview";
    const criteria = {
      narrative: "Check for a clear beginning/middle/end, sensory details, and if the problem was solved.",
      persuasive: "Check if they stated an opinion, gave reasons, and used persuasive language.",
      opinion: "Check if their opinion is clear and if they explained 'why' using reasons.",
      info: "Check for clear facts, an introduction, and if they taught the reader something new."
    }[mode as WritingMode] || "";

    const response = await genAI.models.generateContent({
      model,
      contents: `You are a Grade 4 teacher. Review this ${mode} writing based on the prompt: "${prompt}".
      Criteria for this mode: ${criteria}
      
      Writing: "${text}"
      
      Provide feedback in a "2 Stars and a Wish" format. 
      - Stars: Two specific things they did well (e.g., 'Great use of adjectives!', 'Your opinion is very clear!').
      - Wish: One specific thing they can work on next time to improve this specific type of writing.
      
      The feedback should be encouraging, specific, and appropriate for a 9-10 year old.
      Return ONLY JSON with 'stars' (array of 2 strings) and 'wish' (string).`,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}") as { stars: string[]; wish: string };
  } catch (error) {
    console.error("AI Error:", error);
    return { stars: ["You started your writing!", "You used good words."], wish: "Try adding more details to your middle section." };
  }
}

async function getSpellingCheck(text: string) {
  try {
    const model = "gemini-3-flash-preview";
    const response = await genAI.models.generateContent({
      model,
      contents: `You are a Grade 4 spelling helper. 
      Check the following writing for spelling and basic grammar mistakes.
      Fix the mistakes but KEEP the student's original voice, tone, and vocabulary. Do not make it sound like an adult wrote it. 
      Only fix spelling and clear grammar errors.
      
      Writing: "${text}"
      
      Return ONLY a JSON object with:
      - 'correctedText': the fixed writing.
      - 'changesMade': boolean, true if you fixed anything.`,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}") as { correctedText: string; changesMade: boolean };
  } catch (error) {
    console.error("AI Error:", error);
    return { correctedText: text, changesMade: false };
  }
}

// --- Main Component ---

export default function App() {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [students, setStudents] = useState<User[]>([]);
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  // Step State
  const [step, setStep] = useState<AppStep>('ROLE_SELECT');
  
  // Portfolio State
  const [userProjects, setUserProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Teacher State
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherTab, setTeacherTab] = useState<'assignment' | 'portfolios' | 'showcase'>('assignment');
  const [allStudentProjects, setAllStudentProjects] = useState<any[]>([]);
  const [selectedProjectForView, setSelectedProjectForView] = useState<any | null>(null);
  const [activeAssignment, setActiveAssignment] = useState<{ mode: WritingMode; topic: string; is_active: number } | null>(null);
  const [teacherGroup, setTeacherGroup] = useState<Group | null>(null);

  // Group State
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  // Mode State
  const [mode, setMode] = useState<WritingMode>('narrative');
  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // Brainstorm State
  const [studentBrainstormInput, setStudentBrainstormInput] = useState('');
  const [brainstormIdeas, setBrainstormIdeas] = useState<{ text: string; status: 'pending' | 'accepted' | 'rejected' }[]>([]);
  const [isBrainstormLoading, setIsBrainstormLoading] = useState(false);
  const [showCorrectionFlash, setShowCorrectionFlash] = useState(false);
  
  // Organizer State
  const [organizerData, setOrganizerData] = useState<Record<string, string>>({});
  const [aiAssistedFields, setAiAssistedFields] = useState<Set<string>>(new Set());
  const [isOrganizerLoading, setIsOrganizerLoading] = useState<string | null>(null);
  
  // Stuck Modal State
  const [stuckModal, setStuckModal] = useState<{
    isOpen: boolean;
    fieldId: string;
    fieldLabel: string;
    partialSentence: string;
    options: string[];
  }>({
    isOpen: false,
    fieldId: '',
    fieldLabel: '',
    partialSentence: '',
    options: []
  });
  
  // Writing State
  const [writingText, setWritingText] = useState('');
  const [isSpellingLoading, setIsSpellingLoading] = useState(false);
  const [showSpellingFlash, setShowSpellingFlash] = useState(false);
  
  // Feedback State
  const [feedback, setFeedback] = useState<{ stars: string[]; wish: string } | null>(null);
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(false);

  // --- Helpers ---

  useEffect(() => {
    fetch('/api/groups')
      .then(res => res.json())
      .then(setGroups);
  }, []);

  const fetchStudents = async (groupId: number) => {
    const res = await fetch(`/api/students?group_id=${groupId}`);
    const data = await res.json();
    setStudents(data);
  };

  const fetchActiveAssignment = async (groupId: number) => {
    const res = await fetch(`/api/assignment?group_id=${groupId}`);
    const data = await res.json();
    if (data.is_active) {
      setActiveAssignment(data);
    } else {
      setActiveAssignment(null);
    }
  };

  const handleTeacherLogin = async () => {
    const res = await fetch('/api/teacher/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: teacherPassword })
    });
    const data = await res.json();
    if (data.success) {
      setStep('TEACHER_DASHBOARD');
      setTeacherPassword('');
      setLoginError('');
      const group = groups.find(g => g.id === data.teacher.group_id);
      if (group) setTeacherGroup(group);
      fetchAllStudentProjects(data.teacher.group_id);
    } else {
      setLoginError('Incorrect password!');
    }
  };

  const fetchAllStudentProjects = async (groupId: number) => {
    const res = await fetch(`/api/teacher/all-projects?group_id=${groupId}`);
    const data = await res.json();
    setAllStudentProjects(data);
  };

  const saveAssignment = async (mode: WritingMode, topic: string, isActive: boolean) => {
    if (!teacherGroup) return;
    await fetch('/api/assignment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, topic, is_active: isActive, group_id: teacherGroup.id })
    });
    setActiveAssignment(isActive ? { mode, topic, is_active: 1 } : null);
  };

  const handleSpellingCheck = async () => {
    if (!writingText.trim()) return;
    setIsSpellingLoading(true);
    const result = await getSpellingCheck(writingText);
    if (result.changesMade) {
      setWritingText(result.correctedText);
      setShowSpellingFlash(true);
      setTimeout(() => setShowSpellingFlash(false), 3000);
    }
    setIsSpellingLoading(false);
  };

  const fetchProjects = async (userId: number) => {
    const res = await fetch(`/api/projects/${userId}`);
    const data = await res.json();
    setUserProjects(data);
  };

  const handleLogin = async (name: string) => {
    if (!selectedGroup) return;
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin: loginPin, group_id: selectedGroup.id })
    });
    const data = await res.json();
    if (data.success) {
      setCurrentUser(data.user);
      setStep('PORTFOLIO');
      fetchProjects(data.user.id);
      setLoginPin('');
      setLoginError('');
    } else {
      setLoginError('Incorrect PIN. Try again!');
    }
  };

  const saveProject = async (overrideStep?: AppStep) => {
    if (!currentUser) return;
    setIsSaving(true);
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: currentProjectId,
        user_id: currentUser.id,
        mode,
        prompt: currentPrompt,
        brainstorm: brainstormIdeas,
        organizer: organizerData,
        writing: writingText,
        feedback,
        step: overrideStep || step
      })
    });
    const data = await res.json();
    if (data.success) {
      setCurrentProjectId(data.id);
      fetchProjects(currentUser.id);
      setLastSaved(new Date());
    }
    setIsSaving(false);
  };

  const deleteProject = async (id: number) => {
    if (!confirm("Are you sure you want to delete this project?")) return;
    await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (currentUser) fetchProjects(currentUser.id);
    if (currentProjectId === id) {
      handleNewProject();
    }
  };

  const handleNewProject = () => {
    setCurrentProjectId(null);
    setWritingText('');
    setOrganizerData({});
    setBrainstormIdeas([]);
    setFeedback(null);
    setAiAssistedFields(new Set());

    if (activeAssignment?.is_active) {
      setMode(activeAssignment.mode);
      setCurrentPrompt(activeAssignment.topic);
      setStep('BRAINSTORM');
    } else {
      setStep('SELECT');
    }
  };

  // Auto-save effect
  useEffect(() => {
    if (!currentUser || (step !== 'WRITE' && step !== 'ORGANIZE')) return;

    const timer = setTimeout(() => {
      saveProject();
    }, 5000); // Auto-save after 5 seconds of inactivity

    return () => clearTimeout(timer);
  }, [writingText, organizerData, currentUser, step]);

  const loadProject = (project: Project) => {
    setCurrentProjectId(project.id);
    setMode(project.mode);
    setCurrentPrompt(project.prompt);
    setBrainstormIdeas(project.brainstorm);
    setOrganizerData(project.organizer);
    setWritingText(project.writing);
    setFeedback(project.feedback);
    setStep(project.step);
    // Re-calculate AI assisted fields
    const assisted = new Set<string>();
    Object.keys(project.organizer).forEach(key => {
      if (project.organizer[key].includes("AI Assisted") || project.organizer[key].length > 100) { // Simple heuristic
        // Note: In a real app we'd store aiAssistedFields in DB
      }
    });
  };

  const generatePrompt = useCallback(() => {
    const prompts = writingData[mode].prompts;
    setCurrentPrompt(prevPrompt => {
      let newPrompt = prompts[Math.floor(Math.random() * prompts.length)];
      if (prompts.length > 1) {
        while (newPrompt === prevPrompt) {
          newPrompt = prompts[Math.floor(Math.random() * prompts.length)];
        }
      }
      return newPrompt;
    });
  }, [mode]);

  useEffect(() => {
    if (step === 'SELECT') generatePrompt();
  }, [mode, step, generatePrompt]);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleStartBrainstorm = () => {
    setStep('BRAINSTORM');
    setBrainstormIdeas([]);
    setStudentBrainstormInput('');
    saveProject('BRAINSTORM');
  };

  const handleGenerateBrainstorm = async () => {
    if (!studentBrainstormInput.trim()) return;
    
    setIsBrainstormLoading(true);
    const result = await getBrainstormIdeas(currentPrompt, mode, studentBrainstormInput);
    
    if (result.isCorrected) {
      setShowCorrectionFlash(true);
      setTimeout(() => setShowCorrectionFlash(false), 4000);
    }

    const newIdeas = [
      { text: result.correctedIdea, status: 'accepted' as const },
      ...result.suggestions.map(text => ({ text, status: 'pending' as const }))
    ];
    setBrainstormIdeas(newIdeas);
    setIsBrainstormLoading(false);
    // Auto-save after generating ideas
    if (currentUser) {
      fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentProjectId,
          user_id: currentUser.id,
          mode,
          prompt: currentPrompt,
          brainstorm: newIdeas,
          organizer: organizerData,
          writing: writingText,
          feedback,
          step: 'BRAINSTORM'
        })
      }).then(res => res.json()).then(data => {
        if (data.success) setCurrentProjectId(data.id);
      });
    }
  };

  const handleBrainstormVote = (index: number, status: 'accepted' | 'rejected') => {
    const newIdeas = brainstormIdeas.map((idea, i) => i === index ? { ...idea, status } : idea);
    setBrainstormIdeas(newIdeas);
    saveProject('BRAINSTORM');
  };

  const handleStartOrganize = () => {
    setStep('ORGANIZE');
    saveProject('ORGANIZE');
  };

  const handleGetOrganizerHelp = async (fieldId: string, fieldLabel: string) => {
    setIsOrganizerLoading(fieldId);
    
    const acceptedIdeas = brainstormIdeas
      .filter(i => i.status === 'accepted')
      .map(i => i.text);

    const help = await getOrganizerHelp(currentPrompt, mode, fieldLabel, organizerData, acceptedIdeas);
    
    setStuckModal({
      isOpen: true,
      fieldId,
      fieldLabel,
      partialSentence: help.partialSentence,
      options: help.options
    });
    
    setIsOrganizerLoading(null);
  };

  const handleApplyStuckOption = (option: string) => {
    const fullSentence = stuckModal.partialSentence + option;
    const newData = { 
      ...organizerData, 
      [stuckModal.fieldId]: (organizerData[stuckModal.fieldId] || '') + (organizerData[stuckModal.fieldId] ? ' ' : '') + fullSentence 
    };
    setOrganizerData(newData);
    setAiAssistedFields(prev => new Set(prev).add(stuckModal.fieldId));
    setStuckModal(prev => ({ ...prev, isOpen: false }));
    
    // Save with new data
    if (currentUser) {
      fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentProjectId,
          user_id: currentUser.id,
          mode,
          prompt: currentPrompt,
          brainstorm: brainstormIdeas,
          organizer: newData,
          writing: writingText,
          feedback,
          step: 'ORGANIZE'
        })
      }).then(res => res.json()).then(data => {
        if (data.success) setCurrentProjectId(data.id);
      });
    }
  };

  const handleStartWrite = () => {
    setStep('WRITE');
    // Pre-fill writing text if empty with some structure or starters
    if (!writingText) {
      const starters = writingData[mode].starters;
      setWritingText(starters[0] + " ");
    }
    saveProject('WRITE');
  };

  const handleGetFeedback = async () => {
    setStep('REVISE');
    setIsFeedbackLoading(true);
    const result = await getRevisionFeedback(currentPrompt, mode, writingText);
    setFeedback(result);
    setIsFeedbackLoading(false);
    
    // Save feedback
    if (currentUser) {
      fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentProjectId,
          user_id: currentUser.id,
          mode,
          prompt: currentPrompt,
          brainstorm: brainstormIdeas,
          organizer: organizerData,
          writing: writingText,
          feedback: result,
          step: 'REVISE'
        })
      }).then(res => res.json()).then(data => {
        if (data.success) setCurrentProjectId(data.id);
      });
    }
  };

  const currentData = writingData[mode];

  // --- Render Steps ---

  const renderRoleSelect = () => (
    <div className="max-w-md mx-auto space-y-8 py-12">
      <div className="text-center space-y-2">
        <div className="w-20 h-20 bg-lavender rounded-3xl flex items-center justify-center mx-auto shadow-sm border-2 border-lavender-dark">
          <Sparkles className="w-10 h-10 text-purple-600" />
        </div>
        <h2 className="text-3xl font-bold text-purple-800">Writing Lab</h2>
        <p className="text-gray-500">Who is using the lab today?</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <button
          onClick={() => setStep('GROUP_SELECT')}
          className="p-8 rounded-[32px] bg-white border-4 border-lavender hover:border-purple-400 hover:bg-purple-50 transition-all group text-center shadow-xl"
        >
          <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
            <PenTool className="w-8 h-8 text-purple-600" />
          </div>
          <h3 className="text-2xl font-bold text-purple-800">Student</h3>
          <p className="text-purple-400 text-sm">Start your writing adventure!</p>
        </button>

        <button
          onClick={() => setStep('TEACHER_LOGIN')}
          className="p-8 rounded-[32px] bg-white border-4 border-mint hover:border-green-400 hover:bg-green-50 transition-all group text-center shadow-xl"
        >
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
            <Layout className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-green-800">Teacher</h3>
          <p className="text-green-400 text-sm">Manage class assignments</p>
        </button>
      </div>
    </div>
  );

  const renderGroupSelect = () => (
    <div className="max-w-md mx-auto space-y-8 py-12">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-purple-800">Select Your Class</h2>
        <p className="text-gray-500">Which group are you in?</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {groups.map(group => (
          <button
            key={group.id}
            onClick={() => {
              setSelectedGroup(group);
              fetchStudents(group.id);
              fetchActiveAssignment(group.id);
              setStep('LOGIN');
            }}
            className="p-6 rounded-2xl bg-white border-2 border-lavender hover:border-purple-400 hover:bg-purple-50 transition-all font-bold text-xl text-purple-700 shadow-sm"
          >
            {group.name}
          </button>
        ))}
        <button
          onClick={() => setStep('ROLE_SELECT')}
          className="mt-4 py-4 text-gray-400 font-bold hover:text-gray-600"
        >
          Back
        </button>
      </div>
    </div>
  );

  const renderTeacherLogin = () => (
    <div className="max-w-md mx-auto space-y-8 py-12">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-green-800">Teacher Login</h2>
        <p className="text-gray-500">Enter your password to access the dashboard.</p>
      </div>

      <div className="bg-white p-8 rounded-[32px] shadow-xl border border-mint space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-green-400 uppercase tracking-widest">Password</label>
          <input
            type="password"
            value={teacherPassword}
            onChange={(e) => setTeacherPassword(e.target.value)}
            className="w-full p-4 rounded-xl border-2 border-mint focus:border-green-400 focus:ring-0 text-center text-xl"
            onKeyDown={(e) => e.key === 'Enter' && handleTeacherLogin()}
          />
        </div>

        {loginError && (
          <p className="text-red-500 text-sm font-bold text-center">{loginError}</p>
        )}

        <div className="flex flex-col gap-3">
          <button
            onClick={handleTeacherLogin}
            className="w-full py-4 bg-green-600 text-white rounded-xl font-bold shadow-lg hover:bg-green-700 transition-all"
          >
            Login
          </button>
          <button
            onClick={() => setStep('ROLE_SELECT')}
            className="w-full py-4 text-gray-400 font-bold hover:text-gray-600"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );

  const renderTeacherDashboard = () => {
    const renderAssignmentTab = () => (
      <div className="bg-white p-8 rounded-[40px] shadow-xl border-4 border-mint space-y-8">
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-green-700 flex items-center gap-2">
            <Megaphone className="w-5 h-5" /> Current Assignment
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Writing Mode</label>
              <select 
                className="w-full p-4 rounded-xl border-2 border-mint bg-white font-medium"
                value={activeAssignment?.mode || 'narrative'}
                onChange={(e) => setActiveAssignment(prev => ({ ...prev!, mode: e.target.value as WritingMode }))}
              >
                {(Object.keys(writingData) as WritingMode[]).map(m => (
                  <option key={m} value={m}>{writingData[m].label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Topic / Prompt</label>
              <input 
                type="text"
                className="w-full p-4 rounded-xl border-2 border-mint font-medium"
                placeholder="e.g., Why we need more trees..."
                value={activeAssignment?.topic || ''}
                onChange={(e) => setActiveAssignment(prev => ({ ...prev!, topic: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-green-50 rounded-2xl border border-green-100">
            <input 
              type="checkbox"
              id="isActive"
              className="w-6 h-6 rounded border-2 border-green-400 text-green-600 focus:ring-green-500"
              checked={!!activeAssignment?.is_active}
              onChange={(e) => setActiveAssignment(prev => ({ ...prev!, is_active: e.target.checked ? 1 : 0 }))}
            />
            <label htmlFor="isActive" className="font-bold text-green-800">
              Lock students into this assignment
            </label>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => saveAssignment(activeAssignment?.mode || 'narrative', activeAssignment?.topic || '', !!activeAssignment?.is_active)}
            className="flex-1 py-4 bg-green-600 text-white rounded-2xl font-bold shadow-lg hover:bg-green-700 transition-all flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" /> Save Assignment
          </button>
        </div>

        <div className="bg-purple-50 p-6 rounded-3xl border border-purple-100">
          <h4 className="text-purple-800 font-bold mb-2">How it works:</h4>
          <ul className="text-sm text-purple-600 space-y-1 list-disc list-inside">
            <li>When "Lock" is active, students skip the topic selection.</li>
            <li>They will be automatically assigned the mode and topic you set.</li>
            <li>Turn off "Lock" to allow students to choose their own prompts again.</li>
          </ul>
        </div>
      </div>
    );

    const renderPortfoliosTab = () => (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-purple-800 flex items-center gap-2">
            <Users className="w-6 h-6" /> Student Portfolios
          </h3>
          <button 
            onClick={fetchAllStudentProjects}
            className="p-2 text-purple-600 hover:bg-purple-50 rounded-full transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {allStudentProjects.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border-2 border-dashed border-gray-200 text-gray-400">
              No student projects found yet.
            </div>
          ) : (
            allStudentProjects.map((project) => (
              <div 
                key={project.id}
                className="bg-white p-6 rounded-3xl border border-lavender hover:shadow-md transition-all flex justify-between items-center"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-purple-800">{project.student_name}</span>
                    <span className="text-[10px] bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full font-bold uppercase">
                      {project.mode}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-1">{project.prompt}</p>
                  <p className="text-[10px] text-gray-400 mt-1">
                    Last updated: {new Date(project.updated_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setSelectedProjectForView(project)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="View Work"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => {
                      setSelectedProjectForView(project);
                      setTimeout(() => window.print(), 100);
                    }}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Print to PDF"
                  >
                    <Printer className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );

    const renderShowcaseTab = () => (
      <div className="space-y-8">
        <div className="bg-gradient-to-br from-purple-600 to-blue-600 p-8 rounded-[40px] text-white text-center">
          <Presentation className="w-16 h-16 mx-auto mb-4 opacity-80" />
          <h3 className="text-3xl font-bold mb-2">Student Showcase</h3>
          <p className="text-purple-100">Introduce the Writing Lab to your class!</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-8 rounded-3xl border border-lavender space-y-4">
            <div className="w-12 h-12 bg-mint rounded-2xl flex items-center justify-center">
              <Lightbulb className="text-green-600" />
            </div>
            <h4 className="text-xl font-bold text-gray-800">Step 1: Brainstorm</h4>
            <p className="text-gray-600 text-sm leading-relaxed">
              Show the kids how the AI helps them come up with ideas. Explain that they are the boss—they get to "Thumbs Up" the ideas they like!
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-lavender space-y-4">
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
              <Layout className="text-blue-600" />
            </div>
            <h4 className="text-xl font-bold text-gray-800">Step 2: Plan</h4>
            <p className="text-gray-600 text-sm leading-relaxed">
              Demonstrate the Story Planner. Show how clicking "I'm stuck!" gives them a sentence starter to get their pencil moving.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-lavender space-y-4">
            <div className="w-12 h-12 bg-pink-50 rounded-2xl flex items-center justify-center">
              <PenTool className="text-pink-600" />
            </div>
            <h4 className="text-xl font-bold text-gray-800">Step 3: Write</h4>
            <p className="text-gray-600 text-sm leading-relaxed">
              Explain that the AI is their coach. It watches their spelling and helps them use the great ideas they brainstormed earlier.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-lavender space-y-4">
            <div className="w-12 h-12 bg-yellow-50 rounded-2xl flex items-center justify-center">
              <Star className="text-yellow-600" />
            </div>
            <h4 className="text-xl font-bold text-gray-800">Step 4: Celebrate</h4>
            <p className="text-gray-600 text-sm leading-relaxed">
              Show the "2 Stars and a Wish" feedback. Emphasize that it's all about getting better and celebrating what they did well.
            </p>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[40px] border-4 border-dashed border-purple-200 text-center space-y-4">
          <h4 className="text-xl font-bold text-purple-800">Ready to start?</h4>
          <p className="text-gray-500">Project this on the board and walk through a sample project together!</p>
          <button 
            onClick={() => {
              // Create a dummy showcase project
              const dummyProject = {
                student_name: "Sample Student",
                mode: "narrative",
                prompt: "The Secret Door in the Library",
                brainstorm: [{ text: "Dusty books", status: "accepted" }, { text: "Glowing key", status: "accepted" }],
                organizer: { "setting": "A magical library at midnight", "characters": "A curious 4th grader named Sam" },
                writing: "Sam found a tiny golden key behind a shelf of dusty books. When he turned it in the secret door, the library began to glow...",
                feedback: { stars: ["Great use of adjectives!", "Excellent hook!"], wish: "Try to describe how Sam felt when the door opened." },
                updated_at: new Date().toISOString()
              };
              setSelectedProjectForView(dummyProject);
            }}
            className="px-8 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-all"
          >
            Launch Demo Project
          </button>
        </div>
      </div>
    );

    return (
      <div className="max-w-4xl mx-auto space-y-8 py-8 no-print">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-green-800">Teacher Dashboard</h2>
            <p className="text-gray-600">Class: <span className="text-green-600 font-black">{teacherGroup?.name}</span></p>
          </div>
          <button
            onClick={() => setStep('ROLE_SELECT')}
            className="px-6 py-2 bg-gray-100 text-gray-500 rounded-xl font-bold hover:bg-gray-200 transition-all"
          >
            Exit
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1 bg-gray-100 rounded-2xl w-fit">
          <button 
            onClick={() => setTeacherTab('assignment')}
            className={`px-6 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${teacherTab === 'assignment' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Megaphone className="w-4 h-4" /> Assignment
          </button>
          <button 
            onClick={() => setTeacherTab('portfolios')}
            className={`px-6 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${teacherTab === 'portfolios' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Users className="w-4 h-4" /> Portfolios
          </button>
          <button 
            onClick={() => setTeacherTab('showcase')}
            className={`px-6 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${teacherTab === 'showcase' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Presentation className="w-4 h-4" /> Showcase
          </button>
        </div>

        {teacherTab === 'assignment' && renderAssignmentTab()}
        {teacherTab === 'portfolios' && renderPortfoliosTab()}
        {teacherTab === 'showcase' && renderShowcaseTab()}

        {/* Project Detail Modal */}
        <AnimatePresence>
          {selectedProjectForView && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm no-print">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[40px] shadow-2xl overflow-hidden flex flex-col"
              >
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                  <div>
                    <h3 className="text-xl font-bold text-purple-800">{selectedProjectForView.student_name}'s Writing</h3>
                    <p className="text-sm text-gray-500">{selectedProjectForView.prompt}</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => window.print()}
                      className="p-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all flex items-center gap-2 font-bold"
                    >
                      <Printer className="w-5 h-5" /> Print to PDF
                    </button>
                    <button 
                      onClick={() => setSelectedProjectForView(null)}
                      className="p-3 bg-gray-200 text-gray-600 rounded-xl hover:bg-gray-300 transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Brainstorming Ideas</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedProjectForView.brainstorm?.filter((i: any) => i.status === 'accepted').map((idea: any, i: number) => (
                          <span key={i} className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full border border-blue-100 text-sm font-medium">
                            {idea.text}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">The Plan</h4>
                      <div className="space-y-2">
                        {Object.entries(selectedProjectForView.organizer || {}).map(([key, value]) => (
                          <div key={key} className="p-3 bg-orange-50 rounded-xl border border-orange-100">
                            <p className="text-[10px] font-bold text-orange-400 uppercase">{key}</p>
                            <p className="text-sm text-orange-800">{value as string}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Final Writing</h4>
                    <div className="p-8 bg-white border-2 border-lavender rounded-3xl shadow-inner min-h-[200px] whitespace-pre-wrap leading-relaxed text-lg italic font-serif">
                      {selectedProjectForView.writing}
                    </div>
                  </div>

                  {selectedProjectForView.feedback && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-6 bg-yellow-50 rounded-3xl border border-yellow-100">
                        <h4 className="text-xs font-bold text-yellow-600 uppercase mb-3">Stars</h4>
                        <ul className="space-y-2">
                          {selectedProjectForView.feedback.stars.map((s: string, i: number) => (
                            <li key={i} className="text-sm text-yellow-800 flex items-start gap-2">
                              <Star className="w-3 h-3 fill-yellow-500 mt-1 shrink-0" /> {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100">
                        <h4 className="text-xs font-bold text-blue-600 uppercase mb-3">Wish</h4>
                        <p className="text-sm text-blue-800">{selectedProjectForView.feedback.wish}</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Print View (Hidden normally) */}
        {selectedProjectForView && (
          <div className="print-only p-12 space-y-12 text-black bg-white">
            <div className="border-b-4 border-black pb-6 flex justify-between items-end">
              <div>
                <h1 className="text-4xl font-black uppercase tracking-tighter">Writing Lab Portfolio</h1>
                <p className="text-xl font-bold mt-2">Author: {selectedProjectForView.student_name}</p>
              </div>
              <div className="text-right">
                <p className="font-bold uppercase text-sm">Date: {new Date(selectedProjectForView.updated_at).toLocaleDateString()}</p>
                <p className="font-bold uppercase text-sm">Mode: {selectedProjectForView.mode}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-bold border-b-2 border-gray-200 pb-2">Topic & Prompt</h2>
              <p className="text-lg italic">{selectedProjectForView.prompt}</p>
            </div>

            <div className="grid grid-cols-2 gap-12">
              <div className="space-y-4">
                <h2 className="text-2xl font-bold border-b-2 border-gray-200 pb-2">Brainstorming</h2>
                <div className="flex flex-wrap gap-2">
                  {selectedProjectForView.brainstorm?.filter((i: any) => i.status === 'accepted').map((idea: any, i: number) => (
                    <span key={i} className="px-3 py-1 border border-black rounded-full text-sm font-bold">
                      {idea.text}
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <h2 className="text-2xl font-bold border-b-2 border-gray-200 pb-2">The Plan</h2>
                <div className="space-y-4">
                  {Object.entries(selectedProjectForView.organizer || {}).map(([key, value]) => (
                    <div key={key}>
                      <p className="text-xs font-bold uppercase text-gray-500">{key}</p>
                      <p className="text-sm">{value as string}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-bold border-b-2 border-gray-200 pb-2">Final Masterpiece</h2>
              <div className="text-xl leading-relaxed whitespace-pre-wrap font-serif italic p-8 border-2 border-gray-100 rounded-3xl">
                {selectedProjectForView.writing}
              </div>
            </div>

            {selectedProjectForView.feedback && (
              <div className="grid grid-cols-2 gap-12 pt-8">
                <div className="p-6 border-2 border-gray-200 rounded-3xl">
                  <h2 className="text-xl font-bold mb-4 uppercase tracking-widest">Stars</h2>
                  <ul className="space-y-2">
                    {selectedProjectForView.feedback.stars.map((s: string, i: number) => (
                      <li key={i} className="text-sm font-medium">&bull; {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-6 border-2 border-gray-200 rounded-3xl">
                  <h2 className="text-xl font-bold mb-4 uppercase tracking-widest">Wish</h2>
                  <p className="text-sm font-medium">{selectedProjectForView.feedback.wish}</p>
                </div>
              </div>
            )}

            <div className="pt-12 text-center text-gray-400 text-xs font-bold uppercase tracking-widest">
              Generated by Grade 4 Writing Lab AI
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLogin = () => (
    <div className="max-w-md mx-auto space-y-8 py-12">
      <div className="text-center space-y-2">
        <div className="w-20 h-20 bg-lavender rounded-3xl flex items-center justify-center mx-auto shadow-sm border-2 border-lavender-dark">
          <BookOpen className="w-10 h-10 text-purple-600" />
        </div>
        <h2 className="text-3xl font-bold text-purple-800">Class {selectedGroup?.name}</h2>
        <p className="text-gray-500">Pick your name and enter your PIN to start.</p>
      </div>

      <div className="bg-white p-8 rounded-[32px] shadow-xl border border-lavender space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-purple-400 uppercase tracking-widest">Select Student</label>
          <div className="grid grid-cols-2 gap-2">
            {students.map(s => (
              <button
                key={s.id}
                onClick={() => handleLogin(s.name)}
                className="p-3 rounded-xl border-2 border-lavender hover:border-purple-400 hover:bg-purple-50 transition-all font-bold text-purple-700"
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-purple-400 uppercase tracking-widest">Enter PIN</label>
          <input
            type="password"
            maxLength={4}
            value={loginPin}
            onChange={(e) => setLoginPin(e.target.value)}
            placeholder="****"
            className="w-full p-4 rounded-xl border-2 border-lavender focus:border-purple-400 focus:ring-0 text-center text-2xl tracking-[1em]"
          />
        </div>

        {loginError && (
          <p className="text-red-500 text-sm font-bold text-center animate-bounce">{loginError}</p>
        )}

        <div className="flex flex-col gap-3">
          <button
            onClick={() => setStep('GROUP_SELECT')}
            className="w-full py-4 text-gray-400 font-bold hover:text-gray-600"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );

  const renderPortfolio = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-purple-800">Hi, {currentUser?.name}!</h2>
          <p className="text-gray-500">Here are all your amazing writing projects.</p>
        </div>
        <button
          onClick={handleNewProject}
          className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-all"
        >
          <Sparkles className="w-5 h-5" /> New Project
        </button>
      </div>

      {userProjects.length === 0 ? (
        <div className="text-center py-20 bg-lavender/30 rounded-[40px] border-2 border-dashed border-lavender">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
            <PenTool className="text-purple-300 w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-purple-400">No projects yet!</h3>
          <p className="text-purple-300">Click "New Project" to start your first masterpiece.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {userProjects.map(project => (
            <motion.div
              layout
              key={project.id}
              className="bg-white p-6 rounded-3xl border border-lavender shadow-sm hover:shadow-md transition-all group relative"
            >
              <div className="flex justify-between items-start mb-4">
                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${writingData[project.mode].color} border`}>
                  {writingData[project.mode].label}
                </span>
                <button 
                  onClick={() => deleteProject(project.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 transition-opacity"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              <h3 className="font-bold text-purple-900 mb-2 line-clamp-2">{project.prompt}</h3>
              <p className="text-xs text-gray-400 mb-4">Last saved: {new Date(project.updated_at).toLocaleDateString()}</p>
              
              <div className="flex items-center justify-between">
                <div className="flex -space-x-1">
                  {project.step === 'REVISE' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                  {project.writing.length > 0 && <PenTool className="w-4 h-4 text-pink-400" />}
                </div>
                <button
                  onClick={() => loadProject(project)}
                  className="text-sm font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1"
                >
                  Open <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );

  const renderSelect = () => (
    <div className="space-y-8">
      <div className="p-4 bg-white/50 border-b border-lavender-dark overflow-x-auto rounded-2xl">
        <div className="flex justify-center gap-2 min-w-max px-2">
          {(Object.keys(writingData) as WritingMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-200 font-medium text-sm
                ${mode === m 
                  ? 'bg-purple-600 text-white shadow-md scale-105' 
                  : 'bg-lavender text-purple-700 hover:bg-lavender-dark'
                }`}
            >
              {writingData[m].icon}
              {writingData[m].label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <motion.div
        key={mode + currentPrompt}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="space-y-6"
      >
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${currentData.color} border`}>
            {currentData.label}
          </span>
        </div>

        <h2 className="text-3xl md:text-4xl font-semibold text-gray-800 leading-tight">
          {currentPrompt}
        </h2>

        <div className="bg-mint p-6 rounded-2xl border border-mint-dark shadow-inner">
          <div className="flex items-start gap-3 mb-4">
            <Lightbulb className="w-5 h-5 text-yellow-600 mt-1 shrink-0" />
            <p className="text-sm font-medium text-green-800 italic">{currentData.support}</p>
          </div>
          <div className="space-y-3">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Sentence Starters:</p>
            <div className="flex flex-wrap gap-2">
              {currentData.starters.map((s, i) => (
                <span key={i} className="bg-white px-3 py-1 rounded-lg text-sm border border-mint-dark text-gray-600">{s}</span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
        <button onClick={() => setStep('PORTFOLIO')} className="flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-gray-200 text-gray-500 rounded-xl font-bold hover:bg-gray-50 transition-all">
          <ArrowLeft className="w-5 h-5" /> Portfolio
        </button>
        <button onClick={generatePrompt} className="flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-purple-200 text-purple-600 rounded-xl font-bold hover:bg-lavender transition-all">
          <RefreshCw className="w-5 h-5" /> New Idea
        </button>
        <button onClick={() => speak(currentPrompt)} className="flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-purple-200 text-purple-600 rounded-xl font-bold hover:bg-lavender transition-all">
          <Volume2 className="w-5 h-5" /> Listen
        </button>
        <button onClick={handleStartBrainstorm} className="flex items-center justify-center gap-2 px-8 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-all active:scale-95">
          Start Writing <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  const renderBrainstorm = () => (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-purple-800 flex items-center justify-center gap-2">
          <Cloud className="text-blue-400" /> Idea Cloud
        </h2>
        <p className="text-gray-600 mt-2">First, tell me one idea you have about "{currentPrompt}"</p>
      </div>

      <AnimatePresence>
        {showCorrectionFlash && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-yellow-100 border-2 border-yellow-400 p-4 rounded-2xl text-center shadow-md flex items-center justify-center gap-2 max-w-md mx-auto"
          >
            <Sparkles className="text-yellow-600 w-5 h-5" />
            <p className="text-yellow-800 font-bold">I fixed the spelling for you! ✨</p>
          </motion.div>
        )}
      </AnimatePresence>

      {brainstormIdeas.length === 0 ? (
        <div className="max-w-md mx-auto space-y-4">
          <input
            type="text"
            value={studentBrainstormInput}
            onChange={(e) => setStudentBrainstormInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerateBrainstorm()}
            placeholder="Type one word or idea here..."
            className="w-full p-4 rounded-xl border-2 border-blue-200 focus:border-blue-400 focus:ring-0 text-center text-lg"
          />
          <button
            onClick={handleGenerateBrainstorm}
            disabled={!studentBrainstormInput.trim() || isBrainstormLoading}
            className="w-full py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-all disabled:opacity-50"
          >
            {isBrainstormLoading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Let's Brainstorm!"}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="min-h-[300px] flex flex-wrap justify-center items-center gap-4 p-8 bg-blue-50/50 rounded-3xl border-2 border-dashed border-blue-200">
            <AnimatePresence>
              {brainstormIdeas.map((idea, i) => (
                <motion.div
                  key={idea.text + i}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`relative group px-6 py-3 rounded-full shadow-sm border-2 font-bold transition-all
                    ${idea.status === 'accepted' ? 'bg-white border-green-400 text-green-600 scale-105' : 
                      idea.status === 'rejected' ? 'bg-gray-100 border-gray-200 text-gray-300 opacity-50' : 
                      'bg-white border-blue-200 text-blue-600'}`}
                >
                  {idea.text}
                  
                  {idea.status === 'pending' && (
                    <div className="absolute -top-4 -right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleBrainstormVote(i, 'accepted')}
                        className="p-1.5 bg-green-500 text-white rounded-full hover:bg-green-600 shadow-md"
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => handleBrainstormVote(i, 'rejected')}
                        className="p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-md"
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <p className="text-center text-sm text-gray-500 italic">
            Thumbs up the ideas you like! Only the green ones will be saved for your writing.
          </p>
        </div>
      )}

      <div className="flex justify-between items-center pt-4">
        <button onClick={() => setStep('SELECT')} className="flex items-center gap-2 text-gray-500 font-bold hover:text-purple-600">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <button 
          onClick={handleStartOrganize} 
          disabled={brainstormIdeas.filter(i => i.status === 'accepted').length === 0}
          className="flex items-center gap-2 px-8 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-all disabled:opacity-50"
        >
          Next: Plan <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  const renderOrganize = () => (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-purple-800 flex items-center justify-center gap-2">
          <Layout className="text-orange-400" /> Story Planner
        </h2>
        <p className="text-gray-600 mt-2">Fill in your plan before you start writing.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {currentData.organizerFields.map((field) => (
          <div key={field.id} className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-bold text-purple-700 uppercase tracking-wider flex items-center gap-2">
                {field.label}
                {aiAssistedFields.has(field.id) && (
                  <span className="flex items-center gap-1 text-[10px] bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full border border-orange-200">
                    <Bot className="w-3 h-3" /> AI Assisted
                  </span>
                )}
              </label>
              <button
                onClick={() => handleGetOrganizerHelp(field.id, field.label)}
                disabled={isOrganizerLoading !== null}
                className="text-xs font-bold text-blue-500 hover:text-blue-700 flex items-center gap-1 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100 transition-colors disabled:opacity-50"
              >
                {isOrganizerLoading === field.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <HelpCircle className="w-3 h-3" />}
                I'm stuck!
              </button>
            </div>
            <textarea
              value={organizerData[field.id] || ''}
              onChange={(e) => setOrganizerData({ ...organizerData, [field.id]: e.target.value })}
              placeholder={field.placeholder}
              className={`w-full p-4 rounded-xl border-2 focus:ring-0 transition-all min-h-[80px]
                ${aiAssistedFields.has(field.id) ? 'bg-orange-50/30 border-orange-200' : 'border-lavender focus:border-purple-400'}`}
            />
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center pt-4">
        <button onClick={() => setStep('BRAINSTORM')} className="flex items-center gap-2 text-gray-500 font-bold hover:text-purple-600">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <button onClick={handleStartWrite} className="flex items-center gap-2 px-8 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-all">
          Next: Write <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  const renderWrite = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-purple-800 flex items-center gap-2">
            <PenTool className="text-pink-400" /> Writing Time!
          </h2>
          <p className="text-sm text-gray-500 mt-1 italic">Prompt: {currentPrompt}</p>
        </div>
        <div className="flex gap-2">
           <button
             onClick={handleSpellingCheck}
             disabled={isSpellingLoading || !writingText.trim()}
             className="flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-xl font-bold border-2 border-yellow-200 hover:bg-yellow-200 transition-all disabled:opacity-50 shadow-sm"
           >
             {isSpellingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
             Spelling Magic
           </button>
           <button onClick={() => speak(writingText)} className="p-2 bg-lavender text-purple-600 rounded-lg hover:bg-lavender-dark transition-colors border border-lavender-dark">
            <Volume2 className="w-5 h-5" />
           </button>
        </div>
      </div>

      <AnimatePresence>
        {showSpellingFlash && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-yellow-50 border border-yellow-200 p-3 rounded-xl text-center flex items-center justify-center gap-2"
          >
            <Sparkles className="text-yellow-600 w-4 h-4" />
            <p className="text-yellow-800 text-sm font-bold">I fixed your spelling and grammar! ✨</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Helper Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
            <h3 className="text-xs font-bold text-blue-600 uppercase mb-2 flex items-center gap-1">
              <Cloud className="w-3 h-3" /> Ideas
            </h3>
            <div className="flex flex-wrap gap-1">
              {brainstormIdeas.filter(i => i.status === 'accepted').map((idea, i) => (
                <span key={i} className="text-[10px] bg-white px-2 py-0.5 rounded border border-blue-100 text-blue-500">{idea.text}</span>
              ))}
            </div>
          </div>
          
          <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 max-h-[300px] overflow-y-auto">
            <h3 className="text-xs font-bold text-orange-600 uppercase mb-2 flex items-center gap-1">
              <Layout className="w-3 h-3" /> Plan
            </h3>
            {currentData.organizerFields.map(f => (
              <div key={f.id} className="mb-2">
                <div className="flex items-center gap-1">
                  <p className="text-[10px] font-bold text-orange-400 uppercase">{f.label}</p>
                  {aiAssistedFields.has(f.id) && <Bot className="w-2 h-2 text-orange-400" />}
                </div>
                <p className={`text-[11px] line-clamp-2 ${aiAssistedFields.has(f.id) ? 'text-orange-600 italic' : 'text-orange-700'}`}>
                  {organizerData[f.id] || '...'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Editor */}
        <div className="lg:col-span-3">
          <textarea
            value={writingText}
            onChange={(e) => setWritingText(e.target.value)}
            className="w-full h-[400px] p-8 rounded-3xl border-2 border-lavender focus:border-purple-400 focus:ring-0 text-lg leading-relaxed shadow-inner font-sans"
            placeholder="Start your masterpiece here..."
          />
        </div>
      </div>

      <div className="flex justify-between items-center pt-4">
        <button onClick={() => setStep('ORGANIZE')} className="flex items-center gap-2 text-gray-500 font-bold hover:text-purple-600">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <button 
          onClick={handleGetFeedback} 
          disabled={!writingText.trim()}
          className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-bold shadow-lg hover:bg-green-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Check My Work <Wand2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  const renderRevise = () => (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-purple-800 flex items-center justify-center gap-2">
          <CheckCircle2 className="text-green-500" /> Review Time
        </h2>
        <p className="text-gray-600 mt-2">Let's see how you did!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Student Work */}
        <div className="bg-white p-6 rounded-3xl border border-lavender shadow-sm max-h-[400px] overflow-y-auto">
          <h3 className="text-sm font-bold text-purple-400 uppercase mb-4">Your Writing:</h3>
          <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{writingText}</p>
        </div>

        {/* AI Feedback */}
        <div className="space-y-6">
          {isFeedbackLoading ? (
            <div className="bg-mint p-12 rounded-3xl border-2 border-dashed border-mint-dark flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-10 h-10 text-green-500 animate-spin" />
              <p className="text-green-700 font-bold animate-pulse">Teacher AI is reading...</p>
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="bg-yellow-50 p-6 rounded-3xl border border-yellow-100">
                <h3 className="text-sm font-bold text-yellow-600 uppercase mb-4 flex items-center gap-2">
                  <Star className="w-4 h-4 fill-yellow-500" /> 2 Stars
                </h3>
                <ul className="space-y-3">
                  {feedback?.stars.map((star, i) => (
                    <li key={i} className="flex items-start gap-2 text-yellow-800 font-medium">
                      <div className="w-2 h-2 bg-yellow-400 rounded-full mt-2 shrink-0" />
                      {star}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100">
                <h3 className="text-sm font-bold text-blue-600 uppercase mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> 1 Wish
                </h3>
                <p className="text-blue-800 font-medium leading-relaxed">
                  {feedback?.wish}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center pt-4">
        <button onClick={() => setStep('WRITE')} className="flex items-center gap-2 text-gray-500 font-bold hover:text-purple-600">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <div className="flex gap-4">
          <button 
            onClick={() => saveProject()} 
            className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-purple-200 text-purple-600 rounded-xl font-bold hover:bg-lavender transition-all"
          >
            {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />} Save
          </button>
          <button 
            onClick={() => setStep('PORTFOLIO')} 
            className="flex items-center gap-2 px-8 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-all"
          >
            Finish & Portfolio <CheckCircle2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-mint p-4 md:p-8 flex flex-col items-center">
      {/* Progress Bar */}
      {!['ROLE_SELECT', 'GROUP_SELECT', 'TEACHER_LOGIN', 'TEACHER_DASHBOARD', 'LOGIN', 'PORTFOLIO'].includes(step) && (
        <div className="w-full max-w-3xl mb-8 flex justify-between px-4">
          {['SELECT', 'BRAINSTORM', 'ORGANIZE', 'WRITE', 'REVISE'].map((s, i) => (
            <div key={s} className="flex flex-col items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all
                ${step === s ? 'bg-purple-600 text-white scale-125 ring-4 ring-purple-100' : 
                  ['SELECT', 'BRAINSTORM', 'ORGANIZE', 'WRITE', 'REVISE'].indexOf(step) > i ? 'bg-green-500 text-white' : 'bg-white text-gray-300 border border-gray-200'}`}
              >
                {['SELECT', 'BRAINSTORM', 'ORGANIZE', 'WRITE', 'REVISE'].indexOf(step) > i ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-tighter ${step === s ? 'text-purple-600' : 'text-gray-400'}`}>{s}</span>
            </div>
          ))}
        </div>
      )}

      <motion.div 
        layout
        className="w-full max-w-5xl bg-white rounded-[40px] shadow-2xl overflow-hidden border border-lavender-dark"
      >
        {/* Stuck Modal */}
        <AnimatePresence>
          {stuckModal.isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-purple-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden border-4 border-lavender"
              >
                <div className="bg-lavender p-6 text-center border-b border-lavender-dark">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm">
                    <Bot className="text-purple-600 w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-purple-800">Need a hand with your {stuckModal.fieldLabel}?</h3>
                  <p className="text-purple-600 text-sm">I've got some ideas for you!</p>
                </div>
                
                <div className="p-8 space-y-6">
                  <div className="bg-purple-50 p-4 rounded-2xl border border-purple-100">
                    <p className="text-xs font-bold text-purple-400 uppercase mb-2">Sentence Starter:</p>
                    <p className="text-lg font-medium text-purple-900 leading-relaxed italic">
                      "{stuckModal.partialSentence}..."
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">How should it end?</p>
                    {stuckModal.options.map((option, i) => (
                      <button
                        key={i}
                        onClick={() => handleApplyStuckOption(option)}
                        className="w-full text-left p-4 rounded-xl border-2 border-lavender hover:border-purple-400 hover:bg-purple-50 transition-all group flex items-center justify-between"
                      >
                        <span className="text-gray-700 font-medium">{option}</span>
                        <ArrowRight className="w-4 h-4 text-purple-300 group-hover:text-purple-500 group-hover:translate-x-1 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-gray-50 text-center border-t border-gray-100">
                  <button 
                    onClick={() => setStuckModal(prev => ({ ...prev, isOpen: false }))}
                    className="text-sm font-bold text-gray-400 hover:text-gray-600"
                  >
                    I'll try it on my own!
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="bg-lavender p-6 text-center border-b border-lavender-dark relative">
          <h1 className="text-2xl md:text-3xl font-bold text-purple-800 flex items-center justify-center gap-2">
            <Sparkles className="text-yellow-500" />
            Writing Lab: Grade 4
          </h1>
          {currentUser && (
            <button 
              onClick={() => {
                if (confirm("Log out?")) {
                  setCurrentUser(null);
                  setStep('ROLE_SELECT');
                  handleNewProject();
                }
              }}
              className="absolute right-6 top-1/2 -translate-y-1/2 text-xs font-bold text-purple-400 hover:text-purple-600"
            >
              LOGOUT ({currentUser.name})
            </button>
          )}
          {isSaving && (
            <div className="absolute left-6 top-1/2 -translate-y-1/2 flex items-center gap-2 text-[10px] font-bold text-purple-400 uppercase tracking-widest">
              <Loader2 className="w-3 h-3 animate-spin" /> Auto-saving...
            </div>
          )}
          {!isSaving && lastSaved && (step === 'WRITE' || step === 'ORGANIZE') && (
            <div className="absolute left-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-green-400 uppercase tracking-widest">
              Saved at {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6 md:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {step === 'ROLE_SELECT' && renderRoleSelect()}
              {step === 'GROUP_SELECT' && renderGroupSelect()}
              {step === 'TEACHER_LOGIN' && renderTeacherLogin()}
              {step === 'TEACHER_DASHBOARD' && renderTeacherDashboard()}
              {step === 'LOGIN' && renderLogin()}
              {step === 'PORTFOLIO' && renderPortfolio()}
              {step === 'SELECT' && renderSelect()}
              {step === 'BRAINSTORM' && renderBrainstorm()}
              {step === 'ORGANIZE' && renderOrganize()}
              {step === 'WRITE' && renderWrite()}
              {step === 'REVISE' && renderRevise()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 text-center text-[10px] text-gray-400 border-t border-gray-100 uppercase tracking-widest font-bold">
          Empowering Grade 4 Authors &bull; AI-Powered Writing Coach
        </div>
      </motion.div>

      {/* Background decoration */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 pointer-events-none opacity-20">
        <div className="absolute top-10 left-10 w-64 h-64 bg-purple-300 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-green-200 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>
    </div>
  );
}
